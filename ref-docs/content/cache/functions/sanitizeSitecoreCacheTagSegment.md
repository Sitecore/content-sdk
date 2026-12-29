[**@sitecore-content-sdk/content**](../../README.md)

***

[@sitecore-content-sdk/content](../../README.md) / [cache](../README.md) / sanitizeSitecoreCacheTagSegment

# Function: sanitizeSitecoreCacheTagSegment()

> **sanitizeSitecoreCacheTagSegment**(`value`): `string`

Defined in: [content/src/cache/cache-tags.ts:17](https://github.com/Sitecore/content-sdk/blob/4b565a5b8467de47e52adab55b99fddc28e378d9/packages/content/src/cache/cache-tags.ts#L17)

**`Internal`**

Sanitizes a single segment for use inside Sitecore cache tags and cache keys.
Colons are reserved as delimiters; slashes and whitespace are normalized for stable keys.

## Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `value` | `string` | Raw segment (site name, locale, path segment, etc.). |

## Returns

`string`

Lowercased segment with reserved characters replaced by `_`.
