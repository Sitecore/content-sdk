[**@sitecore-content-sdk/content**](../../README.md)

***

[@sitecore-content-sdk/content](../../README.md) / [cache](../README.md) / SITECORE\_CONTENT\_CACHE\_TAG\_PREFIX

# Variable: SITECORE\_CONTENT\_CACHE\_TAG\_PREFIX

> `const` **SITECORE\_CONTENT\_CACHE\_TAG\_PREFIX**: `"sc"` = `'sc'`

Defined in: [content/src/cache/cache-tags.ts:8](https://github.com/Sitecore/content-sdk/blob/f81eea6062d09159d530ff45bf5cf78c4e90999c/packages/content/src/cache/cache-tags.ts#L8)

**`Internal`**

Stable prefix for Sitecore content cache tags (`sc:item:`, `sc:dict:`, and framework-specific tags).
Tags are deterministic for the same logical inputs so app code and invalidation webhooks stay aligned.
