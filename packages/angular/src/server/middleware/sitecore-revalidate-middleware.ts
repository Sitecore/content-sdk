import { resolveConfiguredRevalidateSecret as resolveSharedConfiguredRevalidateSecret } from '@sitecore-content-sdk/content/cache';
import type { SiteInfo } from '@sitecore-content-sdk/content/site';
import { secretsEqual } from '@sitecore-content-sdk/core/node-tools';
import { LoaderCache } from '../../loaders/models';
import { dedupeCacheStrings } from '../cache/utils';
import { readProcessEnv } from '../utils';
import { ExpressMiddleware, ExpressNextFunction, ExpressRequest, ExpressResponse } from './models';
import {
  collectSitecoreTagsFromEdgeRevalidateRequestBody,
  type SitecoreEdgeRevalidateRequestBody,
} from './sitecore-edge-webhook-revalidation';

const DEFAULT_SECRET_ENV_VAR = 'SITECORE_REVALIDATE_SECRET';
const DEFAULT_SECRET_HEADER = 'x-revalidate-secret';
const DEFAULT_ENDPOINT = '/api/revalidate';

/**
 * Returns a non-empty trimmed secret, or `undefined` when unset or whitespace-only.
 * Delegates to `resolveConfiguredRevalidateSecret` in `@sitecore-content-sdk/content/cache`.
 * @param {string | undefined} secretOption - Explicit secret from handler options.
 * @param {string | undefined} envValue - Secret from `process.env` (e.g. `SITECORE_REVALIDATE_SECRET`).
 * @returns {string | undefined} The resolved secret
 * @internal
 */
export function resolveConfiguredRevalidateSecret(
  secretOption: string | undefined,
  envValue: string | undefined
): string | undefined {
  return resolveSharedConfiguredRevalidateSecret(secretOption, envValue);
}

/**
 * Options for {@link createSitecoreRevalidateMiddleware}.
 * @public
 */
export interface SitecoreRevalidateMiddlewareOptions {
  /** Shared cache instance from createLoaderCache call */
  cache: LoaderCache;
  /** Default: `process.env.SITECORE_REVALIDATE_SECRET` */
  secret?: string;
  /** Locale fallback when an update has no `entity_culture`; default `'en'`. */
  defaultLocale?: string;
  /**
   * Sites list (e.g. from `.sitecore/sites.json`), used to resolve which site a Dictionary entry
   * update (`entity_definition: "DictionaryEntry"`) belongs to, so only that site's
   * `sc:dict:<site>:<locale>` tag is marked stale instead of every configured site's.
   */
  sites?: SiteInfo[];
  /** Endpoint path; default `/api/revalidate`. */
  endpoint?: string;
}

/**
 * Express middleware aligned with other frameworks' `createSitecoreRevalidateRouteHandler`.
 *
 * Handles `POST /api/revalidate` (configurable via `endpoint`):
 * - Authenticates with `SITECORE_REVALIDATE_SECRET` / `x-revalidate-secret` when configured.
 * - Parses Experience Edge webhook bodies via {@link collectSitecoreTagsFromEdgeRevalidateRequestBody},
 *   which resolves Dictionary entry updates to the specific site's dictionary tag using `sites`.
 * - Calls `LoaderCache.invalidate` (marks entries stale; does not delete).
 *
 * Response shape: `{ revalidated, tagsCount, marked, invocation_id, continues, durationMs }`.
 * @param {SitecoreRevalidateMiddlewareOptions} options - The options for the middleware
 * @returns {ExpressMiddleware} The middleware function
 * @public
 */
export function createSitecoreRevalidateMiddleware(
  options: SitecoreRevalidateMiddlewareOptions
): ExpressMiddleware {
  const { cache, secret, defaultLocale = 'en', sites, endpoint = DEFAULT_ENDPOINT } = options;
  const siteNames = sites?.map((site) => site.name) ?? [];

  return async (req: ExpressRequest, res: ExpressResponse, next: ExpressNextFunction) => {
    if (req.method !== 'POST' || req.path !== endpoint) {
      next();
      return;
    }

    const startTimestamp = Date.now();

    try {
      const configuredSecret = resolveConfiguredRevalidateSecret(
        secret,
        readProcessEnv(DEFAULT_SECRET_ENV_VAR)
      );

      const headers = req.headers as Record<string, string | string[] | undefined>;
      const providedSecret = headers[DEFAULT_SECRET_HEADER];
      const headerValue = Array.isArray(providedSecret) ? providedSecret[0] : providedSecret;
      if (configuredSecret && !secretsEqual(headerValue, configuredSecret)) {
        res.status(401).json({ error: 'Unauthorized.' });
        return;
      }

      const body = req.body;
      if (typeof body !== 'object' || body === null || Array.isArray(body)) {
        res.status(400).json({ error: 'Request body must be a JSON object.' });
        return;
      }

      const webhookBody = body as SitecoreEdgeRevalidateRequestBody;

      const tags = dedupeCacheStrings(
        collectSitecoreTagsFromEdgeRevalidateRequestBody(webhookBody, { defaultLocale, siteNames })
      );

      if (tags.length === 0) {
        res.status(400).json({
          error:
            'Provide non-empty `updates` (with identifiers) that resolve to at least one cache tag.',
        });
        return;
      }

      const marked = await cache.invalidate({ tags });

      res.status(200).json({
        revalidated: true,
        tagsCount: tags.length,
        marked,
        invocation_id: webhookBody.invocation_id ?? null,
        continues: webhookBody.continues ?? false,
        durationMs: Date.now() - startTimestamp,
      });
    } catch (error) {
      console.error('Sitecore revalidate middleware failed:', error);
      res.status(500).json({ error: 'Internal Server Error.' });
    }
  };
}
