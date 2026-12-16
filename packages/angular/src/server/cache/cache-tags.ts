import type { Page } from '@sitecore-content-sdk/content/client';
import {
  SITECORE_CONTENT_CACHE_TAG_PREFIX,
  buildSitecoreDictionaryCacheTag,
  buildSitecoreItemCacheTag,
  buildSitecoreItemCacheTagFromRouteData,
  dedupeSitecoreCacheTags,
  sanitizeSitecoreCacheTagSegment,
  type BuildSitecoreDictionaryCacheTagParams,
  type BuildSitecoreItemCacheTagParams,
} from '@sitecore-content-sdk/content/cache';
import type { CacheKeyDimensions } from './models';

export {
  SITECORE_CONTENT_CACHE_TAG_PREFIX,
  buildSitecoreItemCacheTag,
  type BuildSitecoreItemCacheTagParams,
  buildSitecoreDictionaryCacheTag,
  buildSitecoreItemCacheTagFromRouteData,
};

/**
 * Site and locale segments for Angular dictionary cache tags.
 * Same shape as {@link BuildSitecoreDictionaryCacheTagParams}.
 * @internal
 */
export type SitecoreDictionaryCacheTagParams = BuildSitecoreDictionaryCacheTagParams;

/**
 * Loader-cache self-tag for the dictionary loader: `sc:loader:dictionary:<site>:<locale>`.
 * @param {SitecoreDictionaryCacheTagParams} params - Site and locale segments.
 * @returns {string} Loader dictionary self-tag (same shape as the cache key).
 * @internal
 */
export function buildLoaderDictionaryCacheTag(params: SitecoreDictionaryCacheTagParams): string {
  const site = sanitizeSitecoreCacheTagSegment(params.site);
  const locale = sanitizeSitecoreCacheTagSegment(params.locale);
  return `${SITECORE_CONTENT_CACHE_TAG_PREFIX}:loader:dictionary:${site}:${locale}`;
}

/**
 * Site-wide fan-out tag: `sc:site:<site>`.
 * Invalidating this tag marks every cached entry for the site stale.
 * @param {string} site - Site name segment.
 * @returns {string} Site fan-out cache tag.
 * @internal
 */
export function buildSitecoreSiteCacheTag(site: string): string {
  return `${SITECORE_CONTENT_CACHE_TAG_PREFIX}:site:${sanitizeSitecoreCacheTagSegment(site)}`;
}

/**
 * Locale-wide fan-out tag: `sc:locale:<locale>`.
 * @param {string} locale - Locale segment.
 * @returns {string} Locale fan-out cache tag.
 * @internal
 */
export function buildSitecoreLocaleCacheTag(locale: string): string {
  return `${SITECORE_CONTENT_CACHE_TAG_PREFIX}:locale:${sanitizeSitecoreCacheTagSegment(locale)}`;
}

/**
 * Builds the full tag set written alongside a loader cache entry.
 * Always includes self-tag, `sc:site:<site>`, and `sc:locale:<locale>`. Conditionally adds
 * `sc:item:…` for page loaders and `sc:dict:…` for dictionary loaders. Custom tags are deduped.
 * @param {string} loaderId - Loader that produced the value.
 * @param {CacheKeyDimensions} dimensions - Key dimensions from {@link buildCacheKey}.
 * @param {string} cacheKey - Stored cache key (also used as a self-tag).
 * @param {unknown} [loaderValue] - Loader payload (page layout is inspected for item tags).
 * @param {string[]} [customTags] - Optional per-route tags from `loaderResolver(id, { tags })`.
 * @returns {string[]} Tag set to persist with the cache entry.
 * @internal
 */
export function buildLoaderCacheTags(
  loaderId: string,
  dimensions: CacheKeyDimensions,
  cacheKey: string,
  loaderValue?: unknown,
  customTags: string[] = []
): string[] {
  const tags: string[] = [
    cacheKey,
    buildSitecoreSiteCacheTag(dimensions.site),
    buildSitecoreLocaleCacheTag(dimensions.locale),
    ...customTags,
  ];

  if (loaderId === 'page') {
    const itemTag = buildPageItemTag(loaderValue, dimensions.locale);
    if (itemTag) {
      tags.push(itemTag);
    }
  }

  if (loaderId === 'dictionary') {
    tags.push(
      buildSitecoreDictionaryCacheTag({ site: dimensions.site, locale: dimensions.locale })
    );
  }

  return dedupeSitecoreCacheTags(tags);
}

/**
 * Extracts a page item tag from a loader payload when layout route data is present.
 * @param {unknown} value - Loader result (expected to be a page shape).
 * @param {string} fallbackLocale - Locale used when route language is absent.
 * @returns {string | null} Item cache tag, or `null` when no item id is available.
 * @internal
 */
function buildPageItemTag(value: unknown, fallbackLocale: string): string | null {
  if (!value || typeof value !== 'object') {
    return null;
  }
  const page = value as Page;
  return buildSitecoreItemCacheTagFromRouteData(page.layout?.sitecore?.route, fallbackLocale);
}
