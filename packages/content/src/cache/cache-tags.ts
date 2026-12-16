import type { RouteData } from '../layout/models';

/**
 * Stable prefix for Sitecore content cache tags (`sc:item:`, `sc:dict:`, and framework-specific tags).
 * Tags are deterministic for the same logical inputs so app code and invalidation webhooks stay aligned.
 * @internal
 */
export const SITECORE_CONTENT_CACHE_TAG_PREFIX = 'sc';

/**
 * Sanitizes a single segment for use inside Sitecore cache tags and cache keys.
 * Colons are reserved as delimiters; slashes and whitespace are normalized for stable keys.
 * @param {string} value - Raw segment (site name, locale, path segment, etc.).
 * @returns {string} Lowercased segment with reserved characters replaced by `_`.
 * @internal
 */
export function sanitizeSitecoreCacheTagSegment(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[/:\s]+/g, '_');
}

/**
 * Normalizes a Sitecore item GUID for use in cache tags.
 * Lowercases, strips braces, and canonicalizes 32-character hex GUIDs to hyphenated form
 * so layout-service ids (`{guid}`) and Experience Edge identifiers (`GUID` without hyphens)
 * produce the same `sc:item:` tag.
 * @param {string} itemId - Sitecore item id or GUID string.
 * @returns {string} Normalized id segment.
 * @internal
 */
export function normalizeSitecoreItemIdForCacheTag(itemId: string): string {
  const cleaned = itemId.trim().toLowerCase().replace(/[{}]/g, '');
  const hex = cleaned.replace(/-/g, '');
  if (/^[0-9a-f]{32}$/.test(hex)) {
    return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(
      16,
      20
    )}-${hex.slice(20)}`;
  }
  return cleaned;
}

/**
 * Parameters for {@link buildSitecoreItemCacheTag}.
 * @public
 */
export type BuildSitecoreItemCacheTagParams = {
  /** Sitecore item GUID or content id. */
  itemId: string;
  /** Locale/culture for the item tag. */
  locale: string;
};

/**
 * Tag for a layout/route item (and anything else keyed the same way). Use for item-level invalidation.
 * @param {BuildSitecoreItemCacheTagParams} params - Item id and locale.
 * @returns {string} `sc:item:<id>:<locale>`.
 * @public
 */
export function buildSitecoreItemCacheTag(params: BuildSitecoreItemCacheTagParams): string {
  const id = normalizeSitecoreItemIdForCacheTag(params.itemId);
  const locale = sanitizeSitecoreCacheTagSegment(params.locale);
  return `${SITECORE_CONTENT_CACHE_TAG_PREFIX}:item:${id}:${locale}`;
}

/**
 * Parameters for {@link buildSitecoreDictionaryCacheTag}.
 * @public
 */
export type BuildSitecoreDictionaryCacheTagParams = {
  /** Site name segment. */
  site: string;
  /** Locale segment. */
  locale: string;
};

/**
 * Tag for dictionary data scoped to site + locale.
 * @param {BuildSitecoreDictionaryCacheTagParams} params - Site and locale for the dictionary fetch.
 * @returns {string} `sc:dict:<site>:<locale>`.
 * @public
 */
export function buildSitecoreDictionaryCacheTag(
  params: BuildSitecoreDictionaryCacheTagParams
): string {
  const site = sanitizeSitecoreCacheTagSegment(params.site);
  const locale = sanitizeSitecoreCacheTagSegment(params.locale);
  return `${SITECORE_CONTENT_CACHE_TAG_PREFIX}:dict:${site}:${locale}`;
}

/**
 * Builds an item cache tag from Sitecore layout route data when `itemId` is present.
 * Prefers `itemLanguage` from Sitecore when set; otherwise uses `fallbackLocale`.
 * @param {RouteData | null | undefined} route - Route node from layout (item id and language).
 * @param {string} fallbackLocale - Locale used when `route.itemLanguage` is not set.
 * @returns {string | null} Item cache tag, or `null` when `route` is missing or `route.itemId` is not set.
 * @internal
 */
export function buildSitecoreItemCacheTagFromRouteData(
  route: RouteData | null | undefined,
  fallbackLocale: string
): string | null {
  if (!route?.itemId) {
    return null;
  }
  const locale = route.itemLanguage ? route.itemLanguage : fallbackLocale;
  return buildSitecoreItemCacheTag({ itemId: route.itemId, locale });
}

/**
 * Deduplicates tag strings while preserving first-seen order.
 * @param {string[]} tags - Tag strings possibly containing duplicates.
 * @returns {string[]} Deduplicated tags.
 * @internal
 */
export function dedupeSitecoreCacheTags(tags: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const tag of tags) {
    if (!seen.has(tag)) {
      seen.add(tag);
      out.push(tag);
    }
  }
  return out;
}
