import { NextResponse, NextRequest } from 'next/server';
import {
  PersonalizeService,
  getPersonalizedRewrite,
  PersonalizeInfo,
  CdpHelper,
  DEFAULT_VARIANT,
  PERSONALIZE_TOKENS_HEADER,
  SSR_REWRITE_SEGMENT,
  collectPersonalizeExecutionTokens,
  encodePersonalizeTokens,
} from '@sitecore-content-sdk/content/personalize';
import { BOT_DETECTION_COOKIE } from '@sitecore-content-sdk/analytics-core/internal';
import { initContentSdk } from '@sitecore-content-sdk/core';
import { personalize } from '@sitecore-content-sdk/personalize';
import { analyticsPlugin } from '@sitecore-content-sdk/analytics-core';
import { personalizeServerPlugin } from '@sitecore-content-sdk/personalize';
import { analyticsProxyAdapter } from '../initialization/proxy/analytics-adapter';
import { ProxyBase, ProxyBaseConfig } from './proxy';
import { SitecoreConfig } from '../config';
import debug from '../debug';
import { personalizeProxyAdapter } from '../initialization/proxy/personalize-adapter';
import { FailedProxyExecution, ProxiesContext, SuccessfulProxyExecution } from './types';

// Headers Next.js sets on proxy responses that continue to the app, and on request header overrides.
const NEXT_HEADER_NAME = 'x-middleware-next';
const REWRITE_URL_HEADER_NAME = 'x-middleware-rewrite';
const REQUEST_OVERRIDE_PREFIX = 'x-middleware-request-';
const OVERRIDE_HEADERS_HEADER_NAME = 'x-middleware-override-headers';

/**
 * Information about executed proxy to be stored in the context
 * Used for describing successful execution with details about the personalization that was applied
 * @public
 */
export interface SuccessfulPersonalizeProxyExecution extends SuccessfulProxyExecution {
  identifiedVariantIds: string[];
  rewritePath: string;
}

/**
 * Represents the geolocation data used for personalization
 * @public
 */
export type PersonalizeGeoData = {
  city?: string;
  country?: string;
  region?: string;
};

/**
 * The interface for the PersonalizeProxy configuration.
 * @public
 */
export type PersonalizeProxyConfig = ProxyBaseConfig &
  SitecoreConfig['api']['edge'] &
  Omit<SitecoreConfig['personalize'], 'dynamicContent'> &
  Partial<Pick<SitecoreConfig['personalize'], 'dynamicContent'>> & {
    personalizeService?: PersonalizeService;
    getExtraUtmParams?: (req: NextRequest) => Partial<ExperienceParams['utm']>;
    extractGeoDataCb?: (req?: NextRequest) => Promise<PersonalizeGeoData> | PersonalizeGeoData;
    /**
     * Skip personalize proxy for bot requests marked by the bot tracking proxy.
     * Default is `true`.
     */
    skipForBot?: boolean;
  };

/**
 * Object model of Experience Context data
 */
export type ExperienceParams = {
  referrer: string;
  utm: {
    [key: string]: string | undefined;
    campaign: string | undefined;
    source: string | undefined;
    medium: string | undefined;
    content: string | undefined;
  };
};

/**
 * Object model of personalize execution data
 */
type PersonalizeExecution = {
  friendlyId: string;
  variantIds: string[];
};

/**
 * Proxy / handler to support Sitecore Personalize.
 *
 * When `dynamicContent` is enabled and Personalize returns tokens, the request is rewritten to the
 * app's per-request `_ssr` route with the tokens in the `x-sc-personalize-tokens` request header.
 * The proxy removes any client-sent `x-sc-personalize-tokens` header, and returns 404 for direct
 * requests to the `_ssr` route.
 * @public
 */
export class PersonalizeProxy extends ProxyBase {
  protected personalizeService: PersonalizeService | null;

  /**
   * @param {PersonalizeProxyConfig} [config] Personalize proxy config
   */
  constructor(protected config: PersonalizeProxyConfig) {
    super(config);

    // Validate edge config is present - personalize requires Edge platform
    if (!this.config.contextId && !this.config.clientContextId) {
      console.warn(
        '[PersonalizeProxy] Personalize proxy requires Edge configuration (contextId/clientContextId). ' +
          'Personalize features will be disabled. This is expected in local container development.'
      );
      // Set to null to indicate service is disabled
      this.personalizeService = null;
      return;
    }

    const graphQLOptions = {
      api: {
        edge: {
          contextId: this.config.contextId,
          clientContextId: this.config.clientContextId,
          edgeUrl: this.config.edgeUrl,
        },
      },
    };
    // NOTE: we provide native fetch for compatibility on Next.js Edge Runtime
    // (underlying default 'cross-fetch' is not currently compatible: https://github.com/lquixada/cross-fetch/issues/78)
    this.personalizeService =
      this.config.personalizeService ??
      new PersonalizeService({
        clientFactory: this.getClientFactory(graphQLOptions),
        timeout: this.config.edgeTimeout,
        scope: this.config.scope,
        fetch: fetch,
      });
  }

  /**
   * Name of the proxy, used as a key in the context to store information about executed proxies
   */
  get name() {
    return 'PersonalizeProxy';
  }

  handle = async (
    req: NextRequest,
    res: NextResponse,
    proxiesContext?: ProxiesContext
  ): Promise<NextResponse> => {
    // Only this proxy may set the tokens header: drop any value sent by the client. Responses that
    // do not continue to the app (for example a 401 from an earlier proxy) are returned unchanged.
    const continues = res.headers.has(NEXT_HEADER_NAME) || res.headers.has(REWRITE_URL_HEADER_NAME);
    // Only this proxy's rewrites may reach the per-request route. A direct request would get an
    // uncached render (or another ISR entry) for any path.
    if (continues && this.isSsrRoutePath(req.nextUrl.pathname)) {
      debug.personalize('direct request to the per-request route: %s', req.nextUrl.pathname);
      return new NextResponse(null, { status: 404 });
    }
    if (req.headers.has(PERSONALIZE_TOKENS_HEADER)) {
      if (continues) {
        res = this.withRequestHeaders(req, res);
      }
      // Proxies that run later and copy the incoming request headers must not see it either
      req.headers.delete(PERSONALIZE_TOKENS_HEADER);
    }

    if (!this.config.enabled) {
      debug.personalize('skipped (personalize proxy is disabled globally)');
      return res;
    }
    try {
      const skipForBot = this.config.skipForBot ?? true;
      const pathname = req.nextUrl.pathname;
      const language = this.getLanguage(req, res);
      const hostname = this.getHostHeader(req) || this.defaultHostname;
      const startTimestamp = Date.now();
      const cdpTimeout = this.config.cdpTimeout;
      const geo = this.config.extractGeoDataCb
        ? await this.config.extractGeoDataCb(req)
        : undefined;

      debug.personalize('personalize proxy start: %o', {
        pathname,
        language,
        hostname,
        ...(geo && { geo }),
        headers: this.extractDebugHeaders(req.headers),
      });

      if (this.disabled(req, res)) {
        debug.personalize('skipped (personalize proxy is disabled)');
        return res;
      }

      if (
        res.redirected || // Don't attempt to personalize a redirect
        this.isPreview(req) // No need to personalize for preview (layout data is already prepared for preview)
      ) {
        debug.personalize('skipped (%s)', res.redirected ? 'redirected' : 'preview');
        return res;
      }

      if (skipForBot && req.cookies.get(BOT_DETECTION_COOKIE)?.value) {
        debug.personalize('skipped (bot request)');
        return res;
      }

      const site = this.getSite(req, res);

      // Get personalization info from Experience Edge
      // personalizeService is guaranteed to be non-null here because disabled() check passed
      if (!this.personalizeService) {
        return res;
      }
      const personalizeInfo = await this.personalizeService.getPersonalizeInfo(
        pathname,
        language,
        site.name
      );
      if (!personalizeInfo) {
        // Likely an invalid route / language
        debug.personalize('skipped (personalize info not found)');
        return res;
      }

      if (personalizeInfo.variantIds.length === 0) {
        debug.personalize('skipped (no personalization configured)');
        return res;
      }

      if (this.isPrefetch(req)) {
        debug.personalize('skipped (prefetch)');
        // Personalized, but this is a prefetch request.
        // In this case, don't execute a personalize request; otherwise, the metrics for component A/B experiments would be inaccurate.
        // Disable preflight caching to force revalidation on client-side navigation (personalization WILL be influenced).
        // Note the reason we don't move this any earlier in the proxy is that we would then be sacrificing performance for non-personalized pages.
        res.headers.set('x-proxy-cache', 'no-cache');
        res.headers.set('Cache-Control', 'no-store, must-revalidate');
        return res;
      }

      await this.initPersonalizeServer({
        hostname,
        siteName: site.name,
        request: req,
        response: res,
      });

      const params = this.getExperienceParams(req);
      const executions = this.getPersonalizeExecutions(personalizeInfo, language);
      const { identifiedVariantIds, tokens } = await collectPersonalizeExecutionTokens(
        executions,
        (execution) =>
          this.personalize({
            friendlyId: execution.friendlyId,
            variantIds: execution.variantIds,
            params,
            language,
            timeout: cdpTimeout,
            ...(geo && { geo }),
          })
      );
      const encodedTokens = this.config.dynamicContent
        ? encodePersonalizeTokens(tokens)
        : undefined;

      if (identifiedVariantIds.length === 0 && !encodedTokens) {
        debug.personalize('skipped (no variant(s) identified)');
        return res;
      }

      // Path can be rewritten by previously executed proxy
      const basePath = this.getPathname(req, res);

      // Rewrite to persononalized path. Requests with tokens go to the app's per-request `_ssr` route.
      let rewritePath = getPersonalizedRewrite(basePath, identifiedVariantIds);
      let response: NextResponse;
      if (encodedTokens) {
        rewritePath = this.getSsrRewrite(rewritePath, res);
        response = this.withRequestHeaders(req, this.rewrite(rewritePath, req, res), encodedTokens);
        // The render contains visitor data: keep it out of shared caches
        response.headers.set('Cache-Control', 'private, no-store');
      } else {
        response = this.rewrite(rewritePath, req, res);
      }

      // Disable preflight caching to force revalidation on client-side navigation (personalization MAY be influenced).
      // See https://github.com/vercel/next.js/pull/32767
      response.headers.set('x-proxy-cache', 'no-cache');

      debug.personalize('personalize proxy end in %dms: %o', Date.now() - startTimestamp, {
        rewritePath,
        headers: this.extractDebugHeaders(response.headers),
      });

      const successfulExecution: SuccessfulPersonalizeProxyExecution = {
        executedSuccessfully: true,
        error: null,
        identifiedVariantIds: structuredClone(identifiedVariantIds),
        rewritePath,
      };

      proxiesContext?.set(this.name, successfulExecution);

      return response;
    } catch (error) {
      console.log('Personalize proxy failed:');
      console.log(error);

      const failedExecution: FailedProxyExecution = {
        executedSuccessfully: false,
        error,
      };

      proxiesContext?.set(this.name, failedExecution);

      return res;
    }
  };

  protected disabled(req: NextRequest, res: NextResponse): boolean | undefined {
    // Check if API config is missing - if so, disable the proxy
    if (!this.personalizeService) {
      debug.personalize('skipped (personalize service not configured - edge config required)');
      return true;
    }
    // ignore files
    return req.nextUrl.pathname.includes('.') || super.disabled(req, res);
  }

  protected getExperienceParams(req: NextRequest): ExperienceParams {
    const extraParams = this.config.getExtraUtmParams ? this.config.getExtraUtmParams(req) : {};
    const utm = {
      campaign: req.nextUrl.searchParams.get('utm_campaign') || undefined,
      content: req.nextUrl.searchParams.get('utm_content') || undefined,
      medium: req.nextUrl.searchParams.get('utm_medium') || undefined,
      source: req.nextUrl.searchParams.get('utm_source') || undefined,
      ...extraParams,
    };
    return {
      // It's expected that the header name "referer" is actually a misspelling of the word "referrer"
      // req.referrer is used during fetching to determine the value of the Referer header of the request being made,
      // used as a fallback
      referrer: req.headers.get('referer') || req.referrer,
      utm,
    };
  }

  protected async initPersonalizeServer({
    hostname,
    siteName,
    request,
    response,
  }: {
    hostname: string;
    siteName: string;
    request: NextRequest;
    response: NextResponse;
  }): Promise<void> {
    await initContentSdk({
      config: {
        contextId: this.config.contextId,
        edgeUrl: this.config.edgeUrl,
        siteName,
      },
      plugins: [
        analyticsPlugin({
          options: {
            enableCookie: true,
            cookieDomain: hostname,
          },
          adapter: analyticsProxyAdapter(request, response),
        }),
        personalizeServerPlugin({
          options: {
            enablePersonalizeCookie: true,
          },
          adapter: personalizeProxyAdapter(request, response),
        }),
      ],
    });
  }

  protected async personalize({
    params,
    friendlyId,
    language,
    timeout,
    variantIds,
    geo,
  }: {
    params: ExperienceParams;
    friendlyId: string;
    language: string;
    timeout?: number;
    variantIds?: string[];
    geo?: PersonalizeGeoData;
  }) {
    debug.personalize('executing experience for %s %o', friendlyId, params);

    return (await personalize(
      {
        channel: this.config.channel || 'WEB',
        currency: this.config.currency ?? 'USD',
        friendlyId,
        params,
        language,
        pageVariantIds: variantIds,
        ...(geo && { geo }),
      },
      { timeout }
    )) as {
      variantId: string;
      tokens?: Record<string, string | number>;
    };
  }

  /**
   * Aggregates personalize executions based on the provided route personalize information and language
   * @param {PersonalizeInfo} personalizeInfo the route personalize information
   * @param {string} language the language
   * @returns An array of personalize executions
   */
  protected getPersonalizeExecutions(
    personalizeInfo: PersonalizeInfo,
    language: string
  ): PersonalizeExecution[] {
    if (personalizeInfo.variantIds.length === 0) {
      return [];
    }
    const results: PersonalizeExecution[] = [];
    return personalizeInfo.variantIds.reduce((results, variantId) => {
      if (variantId.includes('_')) {
        // Component-level personalization in format "<ComponentID>_<VariantID>"
        const componentId = variantId.split('_')[0];
        const friendlyId = CdpHelper.getComponentFriendlyId(
          personalizeInfo.pageId,
          componentId,
          language,
          this.config.scope
        );
        const execution = results.find((x) => x.friendlyId === friendlyId);
        if (execution) {
          execution.variantIds.push(variantId);
        } else {
          // The default/control variant (format "<ComponentID>_default") is also a valid value returned by the execution
          const defaultVariant = `${componentId}${DEFAULT_VARIANT}`;
          results.push({
            friendlyId,
            variantIds: [defaultVariant, variantId],
          });
        }
      } else {
        // Embedded (page-level) personalization in format "<VariantID>"
        const friendlyId = CdpHelper.getPageFriendlyId(
          personalizeInfo.pageId,
          language,
          this.config.scope
        );
        const execution = results.find((x) => x.friendlyId === friendlyId);
        if (execution) {
          execution.variantIds.push(variantId);
        } else {
          results.push({
            friendlyId,
            variantIds: [variantId],
          });
        }
      }
      return results;
    }, results);
  }

  /**
   * Adds the per-request route segment to a rewrite path: first for the Pages Router
   * (`/_ssr/...`), after `/<site>/<locale>` for the App Router.
   * @param {string} rewritePath Personalized rewrite path
   * @param {NextResponse} res Current response
   * @returns {string} Rewrite path to the per-request route
   */
  private getSsrRewrite(rewritePath: string, res: NextResponse): string {
    const segments = rewritePath.split('/');
    segments.splice(this.isAppRouter(res) ? 3 : 1, 0, SSR_REWRITE_SEGMENT);
    return segments.join('/');
  }

  /**
   * True when a requested path contains the per-request route segment, also percent-encoded
   * (`%5Fssr`), which Next.js routes to the same page.
   * @param {string} pathname Requested pathname
   * @returns {boolean} Whether the path targets the per-request route
   */
  private isSsrRoutePath(pathname: string): boolean {
    return pathname.split('/').some((segment) => {
      try {
        return decodeURIComponent(segment) === SSR_REWRITE_SEGMENT;
      } catch {
        return false;
      }
    });
  }

  /**
   * Continues with the request headers, without any client-sent tokens header and with `encodedTokens`
   * when given. Rewrites, cookies and request headers set by earlier proxies (including headers they
   * removed) are kept.
   * @param {NextRequest} req Incoming request
   * @param {NextResponse} res Current response
   * @param {string} [encodedTokens] Encoded tokens to forward to the render
   * @returns {NextResponse} Response that forwards the request headers
   */
  private withRequestHeaders(
    req: NextRequest,
    res: NextResponse,
    encodedTokens?: string
  ): NextResponse {
    // Request headers set by an earlier proxy replace the incoming ones; Next.js forwards only the names
    // listed in the override header
    const overridden = res.headers.get(OVERRIDE_HEADERS_HEADER_NAME);
    const headers = new Headers(typeof overridden === 'string' ? undefined : req.headers);
    overridden?.split(',').forEach((name) => {
      const value = res.headers.get(`${REQUEST_OVERRIDE_PREFIX}${name.trim()}`);
      if (typeof value === 'string') {
        headers.set(name.trim(), value);
      }
    });
    headers.delete(PERSONALIZE_TOKENS_HEADER);
    if (encodedTokens) {
      headers.set(PERSONALIZE_TOKENS_HEADER, encodedTokens);
    }
    return NextResponse.next({ request: { headers }, headers: res.headers });
  }
}
