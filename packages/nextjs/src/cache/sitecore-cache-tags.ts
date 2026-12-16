import {
  SITECORE_CONTENT_CACHE_TAG_PREFIX,
  sanitizeSitecoreCacheTagSegment,
  normalizeSitecoreItemIdForCacheTag,
  buildSitecoreItemCacheTag,
  type BuildSitecoreItemCacheTagParams,
  buildSitecoreDictionaryCacheTag,
  type BuildSitecoreDictionaryCacheTagParams,
  buildSitecoreItemCacheTagFromRouteData,
  dedupeSitecoreCacheTags,
} from '@sitecore-content-sdk/content/cache';

export {
  SITECORE_CONTENT_CACHE_TAG_PREFIX,
  sanitizeSitecoreCacheTagSegment,
  normalizeSitecoreItemIdForCacheTag,
  buildSitecoreItemCacheTag,
  type BuildSitecoreItemCacheTagParams,
  buildSitecoreDictionaryCacheTag,
  type BuildSitecoreDictionaryCacheTagParams,
  buildSitecoreItemCacheTagFromRouteData,
  dedupeSitecoreCacheTags,
};

/**
 * Parameters for {@link buildSitecoreRouteCacheTag}.
 * @internal
 */
export type BuildSitecoreRouteCacheTagParams = {
  site: string;
  locale: string;
  /**
   * Path segments after site/locale (e.g. `['about']` or `['products', 'sku-1']`).
   * Empty or omitted means the site home route for that locale.
   */
  pathSegments?: string[];
};

/**
 * Tag for a resolved route (site + language + logical path). Use for URL-level invalidation.
 * Next.js Cache Components only; Angular has no equivalent route tag.
 * @param {BuildSitecoreRouteCacheTagParams} params - Site, locale, and optional path segments.
 * @returns {string} `sc:route:<site>:<locale>:<path>`.
 * @internal
 */
export function buildSitecoreRouteCacheTag(params: BuildSitecoreRouteCacheTagParams): string {
  const site = sanitizeSitecoreCacheTagSegment(params.site);
  const locale = sanitizeSitecoreCacheTagSegment(params.locale);
  const segments = (params.pathSegments ?? []).map((segment) =>
    sanitizeSitecoreCacheTagSegment(segment)
  );
  const pathKey = segments.length > 0 ? segments.join('/') : '_';
  return `${SITECORE_CONTENT_CACHE_TAG_PREFIX}:route:${site}:${locale}:${pathKey}`;
}
