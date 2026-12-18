[**@sitecore-content-sdk/content**](../../README.md)

***

[@sitecore-content-sdk/content](../../README.md) / [cache](../README.md) / buildSitecoreItemCacheTag

# Function: buildSitecoreItemCacheTag()

> **buildSitecoreItemCacheTag**(`params`): `string`

Defined in: [content/src/cache/cache-tags.ts:62](https://github.com/Sitecore/content-sdk/blob/6afcb43ddaeb5f0df25dc81ae97ffb72c7c9ac3b/packages/content/src/cache/cache-tags.ts#L62)

Tag for a layout/route item (and anything else keyed the same way). Use for item-level invalidation.

## Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `params` | [`BuildSitecoreItemCacheTagParams`](../type-aliases/BuildSitecoreItemCacheTagParams.md) | Item id and locale. |

## Returns

`string`

`sc:item:<id>:<locale>`.
