import {
  collectSitecoreTagsFromEdgeRevalidateRequestBody as collectSharedSitecoreTagsFromEdgeRevalidateRequestBody,
  extractSitecoreEdgeContentId,
  isSitecoreDictionaryEntryUpdate,
  resolveSitecoreDictionarySiteNameFromIdentifier,
  type CollectSitecoreTagsFromEdgeBodyOptions,
  type SitecoreEdgeRevalidateRequestBody,
  type SitecoreEdgeRevalidateUpdate,
} from '@sitecore-content-sdk/content/cache';
import debug from '../debug';

export {
  extractSitecoreEdgeContentId,
  isSitecoreDictionaryEntryUpdate,
  resolveSitecoreDictionarySiteNameFromIdentifier,
  type SitecoreEdgeRevalidateUpdate,
  type SitecoreEdgeRevalidateRequestBody,
  type CollectSitecoreTagsFromEdgeBodyOptions,
};

/**
 * Maps an Experience Edge webhook JSON body to Content SDK cache tag strings used by
 * {@link collectSitecorePageCacheTags} / {@link buildSitecoreItemCacheTag} (`sc:item:...`), so
 * `revalidateTag` matches tags registered during cached reads.
 * **`updates`** rows resolve to **`sc:item:…`** (locale from `entity_culture` or `defaultLocale`), except
 * rows where `entity_definition` is `"DictionaryEntry"`, which resolve to **`sc:dict:…`** scoped to the
 * site resolved from the identifier and the same locale. Route/variant tags are not inferred.
 * Unmatched Dictionary entry updates are skipped and logged on the `revalidate` debug namespace.
 * @param {SitecoreEdgeRevalidateRequestBody | null | undefined} body - Webhook JSON body (updates).
 * @param {CollectSitecoreTagsFromEdgeBodyOptions} options - Default locale, and site names for Dictionary entry updates.
 * @returns {string[]} Deduplicated cache tags.
 * @internal
 */
export function collectSitecoreTagsFromEdgeRevalidateRequestBody(
  body: SitecoreEdgeRevalidateRequestBody | null | undefined,
  options: CollectSitecoreTagsFromEdgeBodyOptions
): string[] {
  return collectSharedSitecoreTagsFromEdgeRevalidateRequestBody(body, {
    ...options,
    onUnresolvedDictionarySite:
      options.onUnresolvedDictionarySite ??
      ((identifier) => {
        debug.revalidate(
          'could not resolve site for Dictionary entry identifier %o, skipping',
          identifier
        );
      }),
  });
}
