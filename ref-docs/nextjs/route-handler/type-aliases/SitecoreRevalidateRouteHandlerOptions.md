[**@sitecore-content-sdk/nextjs**](../../README.md)

***

[@sitecore-content-sdk/nextjs](../../README.md) / [route-handler](../README.md) / SitecoreRevalidateRouteHandlerOptions

# Type Alias: SitecoreRevalidateRouteHandlerOptions

> **SitecoreRevalidateRouteHandlerOptions** = `object`

Defined in: [nextjs/src/route-handler/sitecore-revalidate-route-handler.ts:26](https://github.com/Sitecore/content-sdk/blob/7b5b37c12986e022365e2439ef7a2824d8f7a357/packages/nextjs/src/route-handler/sitecore-revalidate-route-handler.ts#L26)

Options for [createSitecoreRevalidateRouteHandler](../functions/createSitecoreRevalidateRouteHandler.md).

## Properties

### cacheProfile?

> `optional` **cacheProfile?**: [`RevalidateTagCacheProfile`](RevalidateTagCacheProfile.md)

Defined in: [nextjs/src/route-handler/sitecore-revalidate-route-handler.ts:37](https://github.com/Sitecore/content-sdk/blob/7b5b37c12986e022365e2439ef7a2824d8f7a357/packages/nextjs/src/route-handler/sitecore-revalidate-route-handler.ts#L37)

Next.js `revalidateTag` cache profile (second argument). Default is `"max"` (recommended).
Other string values may match profiles from `cacheLife` in `next.config`; objects may use `{ expire }` per Next.js docs.

***

### defaultLocale?

> `optional` **defaultLocale?**: `string`

Defined in: [nextjs/src/route-handler/sitecore-revalidate-route-handler.ts:42](https://github.com/Sitecore/content-sdk/blob/7b5b37c12986e022365e2439ef7a2824d8f7a357/packages/nextjs/src/route-handler/sitecore-revalidate-route-handler.ts#L42)

Locale for item and dictionary tags when an update omits `entity_culture`.
Defaults to `'en'` when omitted.

***

### secret?

> `optional` **secret?**: `string`

Defined in: [nextjs/src/route-handler/sitecore-revalidate-route-handler.ts:32](https://github.com/Sitecore/content-sdk/blob/7b5b37c12986e022365e2439ef7a2824d8f7a357/packages/nextjs/src/route-handler/sitecore-revalidate-route-handler.ts#L32)

Shared secret for `POST /api/revalidate`. If omitted, the handler reads `process.env.SITECORE_REVALIDATE_SECRET`.
When a non-empty value is configured (here or via env), callers must send the same value in the
**`x-revalidate-secret`** header. When empty/omitted, revalidation proceeds without that header.

***

### sites?

> `optional` **sites?**: [`SiteInfo`](../../index/type-aliases/SiteInfo.md)[]

Defined in: [nextjs/src/route-handler/sitecore-revalidate-route-handler.ts:49](https://github.com/Sitecore/content-sdk/blob/7b5b37c12986e022365e2439ef7a2824d8f7a357/packages/nextjs/src/route-handler/sitecore-revalidate-route-handler.ts#L49)

Sites list (e.g. from `.sitecore/sites.json`), used to resolve which site a Dictionary entry
update (`entity_definition: "DictionaryEntry"`) belongs to, so only that site's
`sc:dict:<site>:<locale>` tag is revalidated instead of every configured site's. `generateSites`
always includes the configured default site.
