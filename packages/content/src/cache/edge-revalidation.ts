import {
  buildSitecoreDictionaryCacheTag,
  buildSitecoreItemCacheTag,
  dedupeSitecoreCacheTags,
} from './cache-tags';

/**
 * One content change entry as commonly seen in Experience Edge / Content Operations payloads.
 * Field names follow community OSR examples; production payloads may include additional fields.
 * @public
 */
export type SitecoreEdgeRevalidateUpdate = {
  identifier?: string;
  entity_definition?: string;
  operation?: string;
  entity_culture?: string;
};

/**
 * Request body shape for webhook-driven revalidation.
 * @public
 */
export type SitecoreEdgeRevalidateRequestBody = {
  invocation_id?: string;
  updates?: SitecoreEdgeRevalidateUpdate[];
  continues?: boolean;
};

/**
 * Strips Experience Edge style suffixes from an `identifier` so the value can be used as an item id in cache tags.
 * Handles `{GUID}`, `{GUID}-media`, `{GUID}-layout` style strings.
 * @param {string} identifier - Raw identifier from a webhook update row.
 * @returns {string} Identifier with a trailing `-media` or `-layout` suffix removed. Empty when `identifier` is not a string.
 * @public
 */
export function extractSitecoreEdgeContentId(identifier: string): string {
  if (!identifier || typeof identifier !== 'string') {
    return '';
  }
  const trimmed = identifier.trim();
  return trimmed.replace(/-(?:media|layout)$/i, '');
}

/**
 * `entity_definition` value Experience Edge sends for Dictionary entry updates.
 * @internal
 */
const DICTIONARY_ENTRY_ENTITY_DEFINITION = 'DictionaryEntry';

/**
 * Whether a webhook update row is a Dictionary entry change (`entity_definition: "DictionaryEntry"`).
 * @param {string} [entityDefinition] - `entity_definition` from a webhook update row.
 * @returns {boolean} `true` only for the exact Experience Edge value `DictionaryEntry`.
 * @public
 */
export function isSitecoreDictionaryEntryUpdate(entityDefinition?: string): boolean {
  return entityDefinition === DICTIONARY_ENTRY_ENTITY_DEFINITION;
}

/**
 * Resolves which configured site a Dictionary entry webhook `identifier` belongs to.
 *
 * Dictionary identifiers follow `<site name>-<dictionary folder id>-<value>-<language>`, but the
 * folder id, value, and language segments can themselves contain hyphens (and the value can contain
 * spaces), so splitting the identifier on `-` is not reliable. Instead this matches the identifier
 * against the known configured site names, preferring the longest name so a more specific name wins
 * over a shorter overlapping one (e.g. `my-site-2` over `my-site`).
 * @param {string} identifier - Raw `identifier` from a Dictionary entry update row.
 * @param {string[]} siteNames - Configured site names (e.g. from `.sitecore/sites.json`).
 * @returns {string | undefined} The matched site name, or `undefined` when no configured site name prefixes `identifier`.
 * @public
 */
export function resolveSitecoreDictionarySiteNameFromIdentifier(
  identifier: string,
  siteNames: readonly string[]
): string | undefined {
  const normalized = identifier.trim().toLowerCase();
  if (!normalized) {
    return undefined;
  }
  return matchSitecoreDictionarySiteName(normalized, sortSiteNamesByLengthDesc(siteNames));
}

/**
 * Sorts site names longest-first, for {@link matchSitecoreDictionarySiteName}.
 * @param {string[]} siteNames - Configured site names.
 * @returns {string[]} A new array sorted by descending name length.
 * @internal
 */
function sortSiteNamesByLengthDesc(siteNames: readonly string[]): string[] {
  return [...siteNames].sort((a, b) => b.length - a.length);
}

/**
 * Matches a normalized (trimmed, lowercased) identifier against site names already sorted
 * longest-first. Split out of {@link resolveSitecoreDictionarySiteNameFromIdentifier} so a request
 * with many Dictionary entry updates in one payload sorts `siteNames` once instead of per update.
 * @param {string} normalizedIdentifier - Identifier, already trimmed and lowercased.
 * @param {string[]} siteNamesByLengthDesc - Site names sorted longest-first.
 * @returns {string | undefined} The original configured site name, or `undefined` when none match.
 * @internal
 */
function matchSitecoreDictionarySiteName(
  normalizedIdentifier: string,
  siteNamesByLengthDesc: readonly string[]
): string | undefined {
  for (const siteName of siteNamesByLengthDesc) {
    const prefix = `${siteName.trim().toLowerCase()}-`;
    if (prefix.length > 1 && normalizedIdentifier.startsWith(prefix)) {
      return siteName;
    }
  }
  return undefined;
}

/**
 * Options for {@link collectSitecoreTagsFromEdgeRevalidateRequestBody}.
 * @public
 */
export type CollectSitecoreTagsFromEdgeBodyOptions = {
  /**
   * Used when an update omits `entity_culture`.
   */
  defaultLocale: string;
  /**
   * Configured site names (e.g. from `.sitecore/sites.json`), used only to resolve which site a
   * Dictionary entry update (`entity_definition: "DictionaryEntry"`) belongs to. When omitted (or when
   * an identifier matches none of them), that update's Dictionary tag is skipped rather than guessed.
   */
  siteNames?: readonly string[];
  /**
   * Called when a Dictionary entry update cannot be matched to a configured site.
   * Receives the normalized (trimmed, lowercased) identifier, which may be empty.
   * Framework wrappers use this to keep their existing debug log. The shared collector does not log.
   */
  onUnresolvedDictionarySite?: (identifier: string) => void;
};

/**
 * Maps an Experience Edge webhook JSON body to Content SDK cache tag strings.
 *
 * **`updates`** rows resolve to **`sc:item:…`** (locale from `entity_culture` or `defaultLocale`), except
 * rows where `entity_definition` is `"DictionaryEntry"`, which resolve to **`sc:dict:…`** scoped to the
 * site resolved from the identifier (see {@link resolveSitecoreDictionarySiteNameFromIdentifier}) and the
 * same locale. Route/variant tags are not inferred. Unmatched Dictionary entry updates are skipped.
 * @param {SitecoreEdgeRevalidateRequestBody | null | undefined} body - Webhook JSON body (updates).
 * @param {CollectSitecoreTagsFromEdgeBodyOptions} options - Default locale, site names, and an optional skip callback.
 * @returns {string[]} Deduplicated cache tags. Empty strings are removed.
 * @public
 */
export function collectSitecoreTagsFromEdgeRevalidateRequestBody(
  body: SitecoreEdgeRevalidateRequestBody | null | undefined,
  options: CollectSitecoreTagsFromEdgeBodyOptions
): string[] {
  const { defaultLocale, siteNames = [], onUnresolvedDictionarySite } = options;
  const siteNamesByLengthDesc = sortSiteNamesByLengthDesc(siteNames);
  const out: string[] = [];

  for (const update of body?.updates ?? []) {
    const locale = update?.entity_culture?.trim() || defaultLocale;

    if (isSitecoreDictionaryEntryUpdate(update?.entity_definition)) {
      const identifier = (update?.identifier ?? '').trim().toLowerCase();
      const site = identifier
        ? matchSitecoreDictionarySiteName(identifier, siteNamesByLengthDesc)
        : undefined;

      if (!site) {
        onUnresolvedDictionarySite?.(identifier);
        continue;
      }

      out.push(buildSitecoreDictionaryCacheTag({ site, locale }));
      continue;
    }

    const id = extractSitecoreEdgeContentId(update?.identifier ?? '');
    if (!id) {
      continue;
    }
    out.push(buildSitecoreItemCacheTag({ itemId: id, locale }));
  }

  return dedupeSitecoreCacheTags(out).filter(Boolean);
}
