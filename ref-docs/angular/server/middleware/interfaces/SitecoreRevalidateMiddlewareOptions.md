[**@sitecore-content-sdk/angular**](../../../README.md)

***

[@sitecore-content-sdk/angular](../../../README.md) / [server/middleware](../README.md) / SitecoreRevalidateMiddlewareOptions

# Interface: SitecoreRevalidateMiddlewareOptions

Defined in: [packages/angular/src/server/middleware/sitecore-revalidate-middleware.ts:20](https://github.com/Sitecore/content-sdk/blob/7b5b37c12986e022365e2439ef7a2824d8f7a357/packages/angular/src/server/middleware/sitecore-revalidate-middleware.ts#L20)

Options for [createSitecoreRevalidateMiddleware](../functions/createSitecoreRevalidateMiddleware.md).

## Properties

### cache

> **cache**: [`LoaderCache`](../../../loaders/interfaces/LoaderCache.md)

Defined in: [packages/angular/src/server/middleware/sitecore-revalidate-middleware.ts:22](https://github.com/Sitecore/content-sdk/blob/7b5b37c12986e022365e2439ef7a2824d8f7a357/packages/angular/src/server/middleware/sitecore-revalidate-middleware.ts#L22)

Shared cache instance from createLoaderCache call

***

### defaultLocale?

> `optional` **defaultLocale?**: `string`

Defined in: [packages/angular/src/server/middleware/sitecore-revalidate-middleware.ts:26](https://github.com/Sitecore/content-sdk/blob/7b5b37c12986e022365e2439ef7a2824d8f7a357/packages/angular/src/server/middleware/sitecore-revalidate-middleware.ts#L26)

Locale fallback when an update has no `entity_culture`; default `'en'`.

***

### endpoint?

> `optional` **endpoint?**: `string`

Defined in: [packages/angular/src/server/middleware/sitecore-revalidate-middleware.ts:34](https://github.com/Sitecore/content-sdk/blob/7b5b37c12986e022365e2439ef7a2824d8f7a357/packages/angular/src/server/middleware/sitecore-revalidate-middleware.ts#L34)

Endpoint path; default `/api/revalidate`.

***

### secret?

> `optional` **secret?**: `string`

Defined in: [packages/angular/src/server/middleware/sitecore-revalidate-middleware.ts:24](https://github.com/Sitecore/content-sdk/blob/7b5b37c12986e022365e2439ef7a2824d8f7a357/packages/angular/src/server/middleware/sitecore-revalidate-middleware.ts#L24)

Default: `process.env.SITECORE_REVALIDATE_SECRET`

***

### sites?

> `optional` **sites?**: `SiteInfo`[]

Defined in: [packages/angular/src/server/middleware/sitecore-revalidate-middleware.ts:32](https://github.com/Sitecore/content-sdk/blob/7b5b37c12986e022365e2439ef7a2824d8f7a357/packages/angular/src/server/middleware/sitecore-revalidate-middleware.ts#L32)

Sites list (e.g. from `.sitecore/sites.json`), used to resolve which site a Dictionary entry
update (`entity_definition: "DictionaryEntry"`) belongs to, so only that site's
`sc:dict:<site>:<locale>` tag is marked stale instead of every configured site's.
