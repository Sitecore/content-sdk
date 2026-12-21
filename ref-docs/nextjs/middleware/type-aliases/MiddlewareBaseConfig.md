[**@sitecore-content-sdk/nextjs**](../../README.md)

***

[@sitecore-content-sdk/nextjs](../../README.md) / [middleware](../README.md) / MiddlewareBaseConfig

# Type Alias: MiddlewareBaseConfig

> **MiddlewareBaseConfig** = `object`

Defined in: [nextjs/src/middleware/middleware.ts:21](https://github.com/Sitecore/content-sdk/blob/80d5e787e238e40a00c28e5e63404c2074733902/packages/nextjs/src/middleware/middleware.ts#L21)

The interface for the Middleware configuration.

## Properties

### defaultHostname?

> `optional` **defaultHostname**: `string`

Defined in: [nextjs/src/middleware/middleware.ts:32](https://github.com/Sitecore/content-sdk/blob/80d5e787e238e40a00c28e5e63404c2074733902/packages/nextjs/src/middleware/middleware.ts#L32)

Fallback hostname in case `host` header is not present

#### Default

```ts
localhost
```

***

### defaultLanguage?

> `optional` **defaultLanguage**: `string`

Defined in: [nextjs/src/middleware/middleware.ts:37](https://github.com/Sitecore/content-sdk/blob/80d5e787e238e40a00c28e5e63404c2074733902/packages/nextjs/src/middleware/middleware.ts#L37)

Fallback language in locale cannot be extracted from request URL

#### Default

```ts
'en'
```

***

### sites

> **sites**: [`SiteInfo`](../../index/type-aliases/SiteInfo.md)[]

Defined in: [nextjs/src/middleware/middleware.ts:41](https://github.com/Sitecore/content-sdk/blob/80d5e787e238e40a00c28e5e63404c2074733902/packages/nextjs/src/middleware/middleware.ts#L41)

Site resolution implementation by name/hostname

***

### skip()?

> `optional` **skip**: (`req`, `res`) => `boolean`

Defined in: [nextjs/src/middleware/middleware.ts:27](https://github.com/Sitecore/content-sdk/blob/80d5e787e238e40a00c28e5e63404c2074733902/packages/nextjs/src/middleware/middleware.ts#L27)

function, determines if middleware execution should be skipped, based on cookie, header, or other considerations

#### Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `req` | `NextRequest` | request object from middleware handler |
| `res` | `NextResponse` | response object from middleware handler |

#### Returns

`boolean`
