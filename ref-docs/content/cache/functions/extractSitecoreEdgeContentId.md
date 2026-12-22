[**@sitecore-content-sdk/content**](../../README.md)

***

[@sitecore-content-sdk/content](../../README.md) / [cache](../README.md) / extractSitecoreEdgeContentId

# Function: extractSitecoreEdgeContentId()

> **extractSitecoreEdgeContentId**(`identifier`): `string`

Defined in: [content/src/cache/edge-revalidation.ts:37](https://github.com/Sitecore/content-sdk/blob/6afcb43ddaeb5f0df25dc81ae97ffb72c7c9ac3b/packages/content/src/cache/edge-revalidation.ts#L37)

Strips Experience Edge style suffixes from an `identifier` so the value can be used as an item id in cache tags.
Handles `{GUID}`, `{GUID}-media`, `{GUID}-layout` style strings.

## Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `identifier` | `string` | Raw identifier from a webhook update row. |

## Returns

`string`

Identifier with a trailing `-media` or `-layout` suffix removed. Empty when `identifier` is not a string.
