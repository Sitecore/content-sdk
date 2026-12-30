[**@sitecore-content-sdk/content**](../../README.md)

***

[@sitecore-content-sdk/content](../../README.md) / [cache](../README.md) / CollectSitecoreTagsFromEdgeBodyOptions

# Type Alias: CollectSitecoreTagsFromEdgeBodyOptions

> **CollectSitecoreTagsFromEdgeBodyOptions** = `object`

Defined in: [content/src/cache/edge-revalidation.ts:121](https://github.com/Sitecore/content-sdk/blob/cd1fa313a04675802efe4a7a8935d6d698cda7d6/packages/content/src/cache/edge-revalidation.ts#L121)

Options for [collectSitecoreTagsFromEdgeRevalidateRequestBody](../functions/collectSitecoreTagsFromEdgeRevalidateRequestBody.md).

## Properties

### defaultLocale

> **defaultLocale**: `string`

Defined in: [content/src/cache/edge-revalidation.ts:125](https://github.com/Sitecore/content-sdk/blob/cd1fa313a04675802efe4a7a8935d6d698cda7d6/packages/content/src/cache/edge-revalidation.ts#L125)

Used when an update omits `entity_culture`.

***

### siteNames?

> `optional` **siteNames?**: readonly `string`[]

Defined in: [content/src/cache/edge-revalidation.ts:131](https://github.com/Sitecore/content-sdk/blob/cd1fa313a04675802efe4a7a8935d6d698cda7d6/packages/content/src/cache/edge-revalidation.ts#L131)

Configured site names (e.g. from `.sitecore/sites.json`), used only to resolve which site a
Dictionary entry update (`entity_definition: "DictionaryEntry"`) belongs to. When omitted (or when
an identifier matches none of them), that update's Dictionary tag is skipped rather than guessed.
