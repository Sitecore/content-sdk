[**@sitecore-content-sdk/content**](../../README.md)

***

[@sitecore-content-sdk/content](../../README.md) / [cache](../README.md) / dedupeSitecoreCacheTags

# Function: dedupeSitecoreCacheTags()

> **dedupeSitecoreCacheTags**(`tags`): `string`[]

Defined in: [content/src/cache/cache-tags.ts:118](https://github.com/Sitecore/content-sdk/blob/cd1fa313a04675802efe4a7a8935d6d698cda7d6/packages/content/src/cache/cache-tags.ts#L118)

**`Internal`**

Deduplicates tag strings while preserving first-seen order.

## Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `tags` | `string`[] | Tag strings possibly containing duplicates. |

## Returns

`string`[]

Deduplicated tags.
