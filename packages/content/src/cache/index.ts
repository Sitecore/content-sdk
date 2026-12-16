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
} from './cache-tags';

export {
  type SitecoreEdgeRevalidateUpdate,
  type SitecoreEdgeRevalidateRequestBody,
  extractSitecoreEdgeContentId,
  isSitecoreDictionaryEntryUpdate,
  resolveSitecoreDictionarySiteNameFromIdentifier,
  type CollectSitecoreTagsFromEdgeBodyOptions,
  collectSitecoreTagsFromEdgeRevalidateRequestBody,
} from './edge-revalidation';

export { resolveConfiguredRevalidateSecret } from './revalidate-secret';
