[**@sitecore-content-sdk/content**](../../README.md)

***

[@sitecore-content-sdk/content](../../README.md) / [cache](../README.md) / normalizeSitecoreItemIdForCacheTag

# Function: normalizeSitecoreItemIdForCacheTag()

> **normalizeSitecoreItemIdForCacheTag**(`itemId`): `string`

Defined in: [content/src/cache/cache-tags.ts:33](https://github.com/Sitecore/content-sdk/blob/7b5b37c12986e022365e2439ef7a2824d8f7a357/packages/content/src/cache/cache-tags.ts#L33)

**`Internal`**

Normalizes a Sitecore item GUID for use in cache tags.
Lowercases, strips braces, and canonicalizes 32-character hex GUIDs to hyphenated form
so layout-service ids (`{guid}`) and Experience Edge identifiers (`GUID` without hyphens)
produce the same `sc:item:` tag.

## Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `itemId` | `string` | Sitecore item id or GUID string. |

## Returns

`string`

Normalized id segment.
