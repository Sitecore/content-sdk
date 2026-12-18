[**@sitecore-content-sdk/content**](../../README.md)

***

[@sitecore-content-sdk/content](../../README.md) / [cache](../README.md) / dedupeSitecoreCacheTags

# Function: dedupeSitecoreCacheTags()

> **dedupeSitecoreCacheTags**(`tags`): `string`[]

Defined in: [content/src/cache/cache-tags.ts:118](https://github.com/Sitecore/content-sdk/blob/6afcb43ddaeb5f0df25dc81ae97ffb72c7c9ac3b/packages/content/src/cache/cache-tags.ts#L118)

**`Internal`**

Deduplicates tag strings while preserving first-seen order.

## Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `tags` | `string`[] | Tag strings possibly containing duplicates. |

## Returns

`string`[]

Deduplicated tags.
