[**@sitecore-content-sdk/angular**](../../../README.md)

***

[@sitecore-content-sdk/angular](../../../README.md) / [server/middleware](../README.md) / extractSitecoreEdgeContentId

# Function: extractSitecoreEdgeContentId()

> **extractSitecoreEdgeContentId**(`identifier`): `string`

Defined in: packages/content/types/cache/edge-revalidation.d.ts:28

Strips Experience Edge style suffixes from an `identifier` so the value can be used as an item id in cache tags.
Handles `{GUID}`, `{GUID}-media`, `{GUID}-layout` style strings.

## Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `identifier` | `string` | Raw identifier from a webhook update row. |

## Returns

`string`

Identifier with a trailing `-media` or `-layout` suffix removed. Empty when `identifier` is not a string.
