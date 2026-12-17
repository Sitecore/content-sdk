[**@sitecore-content-sdk/content**](../../README.md)

***

[@sitecore-content-sdk/content](../../README.md) / [cache](../README.md) / dedupeSitecoreCacheTags

# Function: dedupeSitecoreCacheTags()

> **dedupeSitecoreCacheTags**(`tags`): `string`[]

Defined in: [content/src/cache/cache-tags.ts:118](https://github.com/Sitecore/content-sdk/blob/f81eea6062d09159d530ff45bf5cf78c4e90999c/packages/content/src/cache/cache-tags.ts#L118)

**`Internal`**

Deduplicates tag strings while preserving first-seen order.

## Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `tags` | `string`[] | Tag strings possibly containing duplicates. |

## Returns

`string`[]

Deduplicated tags.
