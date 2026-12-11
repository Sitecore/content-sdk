import type { DeepRequired, SitecoreConfigInput } from '@sitecore-content-sdk/content/config';
import { defineConfig as baseDefineConfig } from '@sitecore-content-sdk/content/config';
import type { ExpressRequest, ExpressResponse } from './http-types';

/**
 * Link-prefetch strategy for `scRouterLink`/`scRichText` links:
 * - `'eager'` (default) — prefetch as soon as the link renders.
 * - `'hover'` — prefetch only once the pointer dwells on the link (see `delayMs`); starts
 *   disabled and is enabled the moment the user shows intent.
 * - `'off'` — never prefetch.
 * @public
 */
export type LinkPrefetchMode = 'eager' | 'hover' | 'off';
/**
 * Reads `process.env` when running under Node; otherwise returns an empty object.
 * @returns {Record<string, string | undefined>} Environment map for merging into config.
 */
function getProcessEnv(): Record<string, string | undefined> {
  // Use globalThis so we do not need @types/node (lib tsconfig uses "types": []).
  const env = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process
    ?.env;
  return env ? env : {};
}

/**
 * Sitecore configuration input for Angular apps. Extends the base
 * {@link SitecoreConfigInput} with an `angular` section. `redirects.locales` is intentionally
 * omitted from the input — it is derived from `angular.locales` so there is a single
 * source of truth for the locale list.
 * @public
 */
export interface AngularSitecoreConfigInput extends Omit<SitecoreConfigInput, 'multisite'> {
  /** Angular-specific configuration. */
  angular?: {
    /**
     * Locales supported by the Angular app.
     * `defaultLanguage` is prepended automatically when absent.
     */
    locales?: string[];
    /**
     * Configuration for the ISR-like cache. Both fields default when omitted
     * (`enabled: true`, `revalidate: 300`).
     */
    loadersCache?: {
      /** Whether the cache is enabled. */
      enabled?: boolean;
      /** The global revalidate time in seconds. */
      revalidate?: number;
    };
    /**
     * Configuration for loader prefetch on `scRouterLink`/`scRichText` links. Both fields
     * default when omitted (`mode: 'eager'`, `delayMs: 100`). Can be overridden per-link via
     * each directive's `prefetch` input.
     */
    linkPrefetch?: {
      /** Prefetch strategy. See {@link LinkPrefetchMode}. */
      mode?: LinkPrefetchMode;
      /** Hover dwell time (ms) before prefetch fires when `mode: 'hover'`. */
      delayMs?: number;
    };
  };
  multisite?: {
    enabled?: boolean;
    /**
     * When this returns true, multisite resolution may read the `sc_site` cookie on a later request.
     * Returning true also allows the `sc_site` query parameter.
     */
    useCookieResolution?: (req?: ExpressRequest, res?: ExpressResponse) => boolean;
    /**
     * Controls whether the `sc_site` query string parameter is honored when resolving the site.
     * When this returns true and `?sc_site=` is present, its value is used as the site for the
     * current request. When it returns false, `?sc_site=` is ignored and the site is resolved as
     * usual: `sc_site` cookie (only if `useCookieResolution` allows it), then hostname, then
     * `defaultSite`. `?sc_site=` is still honored when `useCookieResolution` returns true.
     * Does not affect editing or preview requests.
     * @default true
     */
    useQueryResolution?: (req?: ExpressRequest, res?: ExpressResponse) => boolean;
  };
}

/**
 * Resolved Sitecore configuration for Angular apps. Extends the fully-resolved
 * {@link SitecoreConfig}; structurally still a `SitecoreConfig`, so existing callers that
 * type the value as `SitecoreConfig` continue to work. `redirects.locales` is intentionally
 * omitted at the type level — read the canonical locale list from `angular.locales`.
 * @public
 */
export type AngularSitecoreConfig = DeepRequired<AngularSitecoreConfigInput>;

/** Defaults applied to `angular.loadersCache` when input omits fields. */
const DEFAULT_ISR_CACHE = { enabled: true, revalidate: 300 } as const;

/**
 * Defaults applied to `angular.linkPrefetch` when input omits fields. `mode: 'eager'` prefetches
 * on render unless a consumer opts into `'hover'` or disables it with `'off'`.
 */
const DEFAULT_LINK_PREFETCH = { mode: 'eager', delayMs: 100 } as const;

/**
 * Ensures `defaultLanguage` is present in the locales list (prepended when missing) and
 * returns an empty-input fallback of `[defaultLanguage]`.
 * @param {string[]} input - Locales from `sitecore.config` (may be empty).
 * @param {string} defaultLanguage - Resolved `defaultLanguage` from the base config.
 * @returns {string[]} Locales with `defaultLanguage` guaranteed.
 */
function resolveLocales(input: string[], defaultLanguage: string): string[] {
  if (!input || input.length === 0) {
    return [defaultLanguage];
  }
  if (input.includes(defaultLanguage)) {
    return [...input];
  }
  return [defaultLanguage, ...input];
}

/**
 * Merges `clientEnv` (browser-safe `environment*.ts`) with `process.env` for server-only variables,
 * then delegates to the base content `defineConfig` and adds the Angular-specific config layer.
 *
 * - `angular.locales` is the single source of truth for the locale list; `defaultLanguage` is
 *   added when missing.
 * - `redirects.locales` is overwritten from `angular.locales` so the redirects proxy stays in sync.
 *
 * On Node/SSR, load `.env` in the app entry before importing `sitecore.config` (see
 * `load-env.ts` in the sample).
 * @param {AngularSitecoreConfigInput} [config] - Base Sitecore configuration input.
 * @param {Record<string, string | undefined>} [clientEnv] - Browser-safe env from `environment*.ts`.
 * @returns {AngularSitecoreConfig} Fully merged Sitecore configuration for Angular.
 * @public
 */
export function defineConfig(
  config: AngularSitecoreConfigInput = {},
  clientEnv: Record<string, string | undefined> = {}
): AngularSitecoreConfig {
  const { angular, ...baseInput } = config;
  const scConfig = baseDefineConfig(baseInput as SitecoreConfigInput, {
    ...clientEnv,
    ...getProcessEnv(),
  });

  const locales = resolveLocales(angular?.locales ?? [], scConfig.defaultLanguage);

  scConfig.redirects.locales = locales;

  const loadersCache = {
    enabled: angular?.loadersCache?.enabled ?? DEFAULT_ISR_CACHE.enabled,
    revalidate: angular?.loadersCache?.revalidate ?? DEFAULT_ISR_CACHE.revalidate,
  };

  const linkPrefetch = {
    mode: angular?.linkPrefetch?.mode ?? DEFAULT_LINK_PREFETCH.mode,
    delayMs: angular?.linkPrefetch?.delayMs ?? DEFAULT_LINK_PREFETCH.delayMs,
  };

  return {
    ...scConfig,
    angular: { locales, loadersCache, linkPrefetch },
  } as AngularSitecoreConfig;
}
