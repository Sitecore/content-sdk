import {
  collectSitecoreTagsFromEdgeRevalidateRequestBody as collectSharedSitecoreTagsFromEdgeRevalidateRequestBody,
  extractSitecoreEdgeContentId,
  isSitecoreDictionaryEntryUpdate,
  resolveSitecoreDictionarySiteNameFromIdentifier,
  type CollectSitecoreTagsFromEdgeBodyOptions,
  type SitecoreEdgeRevalidateRequestBody,
  type SitecoreEdgeRevalidateUpdate,
} from '@sitecore-content-sdk/content/cache';
import debug from '../../debug';

export {
  extractSitecoreEdgeContentId,
  isSitecoreDictionaryEntryUpdate,
  resolveSitecoreDictionarySiteNameFromIdentifier,
  type SitecoreEdgeRevalidateUpdate,
  type SitecoreEdgeRevalidateRequestBody,
  type CollectSitecoreTagsFromEdgeBodyOptions,
};

/**
 * Maps an Experience Edge webhook JSON body to Sitecore cache tag strings.
 *
 * Accepts `updates[]` rows with `identifier` (with optional `-media`/`-layout` suffixes) + `entity_culture`,
 * mapped to `sc:item:…` tags — except rows where `entity_definition` is `"DictionaryEntry"`, which map to
 * `sc:dict:<site>:<locale>` for the site resolved from the identifier via `siteNames` (skipped, with a
 * debug log, when no configured site matches). Only updates that are actually Dictionary changes
 * revalidate dictionary tags — a webhook for an unrelated item never touches them.
 * @param {SitecoreEdgeRevalidateRequestBody | null | undefined} body - Parsed webhook JSON body.
 * @param {CollectSitecoreTagsFromEdgeBodyOptions} options - Default locale, and site names for Dictionary entry updates.
 * @returns {string[]} Deduplicated Sitecore cache tags ready for `LoaderCache.invalidate`.
 * @public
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
          'sitecore revalidate: could not resolve site for Dictionary entry identifier %o, skipping',
          identifier
        );
      }),
  });
}
