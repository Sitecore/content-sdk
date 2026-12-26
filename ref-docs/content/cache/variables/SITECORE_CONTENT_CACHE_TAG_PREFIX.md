[**@sitecore-content-sdk/content**](../../README.md)

***

[@sitecore-content-sdk/content](../../README.md) / [cache](../README.md) / SITECORE\_CONTENT\_CACHE\_TAG\_PREFIX

# Variable: SITECORE\_CONTENT\_CACHE\_TAG\_PREFIX

> `const` **SITECORE\_CONTENT\_CACHE\_TAG\_PREFIX**: `"sc"` = `'sc'`

Defined in: [content/src/cache/cache-tags.ts:8](https://github.com/Sitecore/content-sdk/blob/7b5b37c12986e022365e2439ef7a2824d8f7a357/packages/content/src/cache/cache-tags.ts#L8)

**`Internal`**

Stable prefix for Sitecore content cache tags (`sc:item:`, `sc:dict:`, and framework-specific tags).
Tags are deterministic for the same logical inputs so app code and invalidation webhooks stay aligned.
