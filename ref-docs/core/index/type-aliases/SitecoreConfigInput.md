[**@sitecore-content-sdk/core**](../../README.md)

***

[@sitecore-content-sdk/core](../../README.md) / [index](../README.md) / SitecoreConfigInput

# Type Alias: SitecoreConfigInput

> **SitecoreConfigInput** = `object`

Defined in: [packages/core/src/sitecore-config.ts:15](https://github.com/Sitecore/content-sdk/blob/157dbfb7bd9ccf89ea1543033306d1847ebcc2ea/packages/core/src/sitecore-config.ts#L15)

Type to be used as config input in sitecore.config

## Properties

### api?

> `optional` **api?**: `object`

Defined in: [packages/core/src/sitecore-config.ts:21](https://github.com/Sitecore/content-sdk/blob/157dbfb7bd9ccf89ea1543033306d1847ebcc2ea/packages/core/src/sitecore-config.ts#L21)

API settings required to connect to Sitecore.
Both edge and local sets can be specified; the Content SDK app will choose
the correct credentials (Edge or local) at runtime.

#### edge?

> `optional` **edge?**: `object`

Edge endpoint credentials for connecting to an XM Cloud instance.

##### edge.clientContextId?

> `optional` **clientContextId?**: `string`

Optional identifier used to connect and retrieve data from XM Cloud instance in client-side functionality

##### edge.contextId

> **contextId**: `string`

A unified identifier used to connect and retrieve data from XM Cloud instance
Must be provided together with `clientContextId` to support both server-
side and browser-side data fetching.

##### edge.edgeUrl?

> `optional` **edgeUrl?**: `string`

XM Cloud endpoint that the app will communicate and retrieve data from

###### Default

```ts
https://edge-platform.sitecorecloud.io
```

#### local?

> `optional` **local?**: `object`

API endpoint credentials for connecting to a local Sitecore instance.

##### local.apiHost

> **apiHost**: `string`

Sitecore API hostname that the app connects to

##### local.apiKey

> **apiKey**: `string`

Sitecore API key used to connect to the GraphQL endpoint

##### local.path?

> `optional` **path?**: `string`

GraphQL endpoint path (appended to `apiHost` to form the full URL).

###### Default

```ts
/sitecore/api/graph/edge
```

***

### defaultLanguage?

> `optional` **defaultLanguage?**: `string`

Defined in: [packages/core/src/sitecore-config.ts:66](https://github.com/Sitecore/content-sdk/blob/157dbfb7bd9ccf89ea1543033306d1847ebcc2ea/packages/core/src/sitecore-config.ts#L66)

The default and fallback locale for your site.
Ensure it aligns with the framework-specific settings used in your application.

***

### defaultSite?

> `optional` **defaultSite?**: `string`

Defined in: [packages/core/src/sitecore-config.ts:70](https://github.com/Sitecore/content-sdk/blob/157dbfb7bd9ccf89ea1543033306d1847ebcc2ea/packages/core/src/sitecore-config.ts#L70)

Your default site name. When using the multisite feature this variable defines the fallback site.

***

### dictionary?

> `optional` **dictionary?**: `object`

Defined in: [packages/core/src/sitecore-config.ts:113](https://github.com/Sitecore/content-sdk/blob/157dbfb7bd9ccf89ea1543033306d1847ebcc2ea/packages/core/src/sitecore-config.ts#L113)

Settings for Dictionary Service

#### caching?

> `optional` **caching?**: `object`

Configure local memory caching for Dictionary Service requests

##### caching.enabled?

> `optional` **enabled?**: `boolean`

##### caching.timeout?

> `optional` **timeout?**: `number`

***

### disableCodeGeneration?

> `optional` **disableCodeGeneration?**: `boolean`

Defined in: [packages/core/src/sitecore-config.ts:224](https://github.com/Sitecore/content-sdk/blob/157dbfb7bd9ccf89ea1543033306d1847ebcc2ea/packages/core/src/sitecore-config.ts#L224)

Opt-out setting for code generation feature
Disables code extraction procedure

***

### editingSecret?

> `optional` **editingSecret?**: `string`

Defined in: [packages/core/src/sitecore-config.ts:75](https://github.com/Sitecore/content-sdk/blob/157dbfb7bd9ccf89ea1543033306d1847ebcc2ea/packages/core/src/sitecore-config.ts#L75)

Editing secret required for Sitecore editing and preview functionality.
Default comes from the SITECORE_EDITING_SECRET environment variable.

***

### layout?

> `optional` **layout?**: `object`

Defined in: [packages/core/src/sitecore-config.ts:97](https://github.com/Sitecore/content-sdk/blob/157dbfb7bd9ccf89ea1543033306d1847ebcc2ea/packages/core/src/sitecore-config.ts#L97)

Settings for Layout Service

#### formatLayoutQuery?

> `optional` **formatLayoutQuery?**: ((`siteName`, `itemPath`, `locale?`) => `string`) \| `null`

Override the first part of graphQL query for Layout Service (excluding the fields part).
The values are escaped for use inside a double-quoted GraphQL string literal.

##### Param

**siteName**

your site name

##### Param

**itemPath**

full path to Sitecore item/route

##### Param

**locale**

item/route language

##### Returns

custom layout query

##### Default

```ts
'layout(site: $site, routePath: $routePath, language: $language)' with values sent as GraphQL variables
```

***

### multisite?

> `optional` **multisite?**: `object`

Defined in: [packages/core/src/sitecore-config.ts:126](https://github.com/Sitecore/content-sdk/blob/157dbfb7bd9ccf89ea1543033306d1847ebcc2ea/packages/core/src/sitecore-config.ts#L126)

Settings for multisite functionality

#### enabled?

> `optional` **enabled?**: `boolean`

Enable multisite

**WARNING: Do NOT disable multisite in App Router applications.**

The App Router route structure requires the `[site]` segment in the path (`/[site]/[locale]/[[...path]]`).
Disabling this will break routing and cause 404 errors for regular requests.

Preview and Editing modes will still work (they bypass this check), but regular page requests will fail.

**For single-site setups**: Keep `enabled: true` and configure only one site in your sites configuration.
The middleware will always use that single site, achieving the desired single-site behavior.

##### Default

```ts
true
```

#### useCookieResolution?

> `optional` **useCookieResolution?**: (`req?`, `res?`) => `boolean`

When this returns true, multisite resolution may read the `sc_site` cookie on a later request.
The cookie is still written on every response so the following proxies can see the resolved site.
Returning true also allows the `sc_site` query parameter, because that query is what selects
the site the cookie keeps.

##### Parameters

| Parameter | Type |
| ------ | ------ |
| `req?` | `RequestInit` |
| `res?` | `ResponseInit` |

##### Returns

`boolean`

#### useQueryResolution?

> `optional` **useQueryResolution?**: (`req?`, `res?`) => `boolean`

Controls whether the `sc_site` query string parameter is honored when resolving the site.
When this returns true and `?sc_site=` is present, its value is used as the site for the
current request. When it returns false, `?sc_site=` is ignored and the site is resolved as
usual: `sc_site` cookie (only if `useCookieResolution` allows it), then hostname, then
`defaultSite`. `?sc_site=` is still honored when `useCookieResolution` returns true.
Does not affect editing or preview requests.

##### Parameters

| Parameter | Type |
| ------ | ------ |
| `req?` | `RequestInit` |
| `res?` | `ResponseInit` |

##### Returns

`boolean`

##### Default

```ts
true
```

***

### personalize?

> `optional` **personalize?**: `object`

Defined in: [packages/core/src/sitecore-config.ts:164](https://github.com/Sitecore/content-sdk/blob/157dbfb7bd9ccf89ea1543033306d1847ebcc2ea/packages/core/src/sitecore-config.ts#L164)

Settings for Personalize functionality

#### cdpTimeout?

> `optional` **cdpTimeout?**: `number`

Configuration for your Sitecore CDP endpoint
by default set by the PERSONALIZE_MIDDLEWARE_CDP_TIMEOUT environment variable (for personalize proxy)
if not set, will use the default value of 400ms

#### channel?

> `optional` **channel?**: `string`

The Sitecore CDP channel to use for events. Uses 'WEB' by default.

#### currency?

> `optional` **currency?**: `string`

Currency for CDP requests

##### Default

```ts
'USA'
```

#### edgeTimeout?

> `optional` **edgeTimeout?**: `number`

Configuration for your Sitecore Experience Edge endpoint
by default set by the PERSONALIZE_MIDDLEWARE_EDGE_TIMEOUT environment variable (for personalize proxy)
if not set, will use the default value of 400ms

#### enabled?

> `optional` **enabled?**: `boolean`

Enable personalize proxy

##### Default

```ts
process.env.NODE_ENV !== 'development'
```

#### scope?

> `optional` **scope?**: `string`

Optional Sitecore Personalize scope ID (to isolate data between environments)

***

### redirects?

> `optional` **redirects?**: `object`

Defined in: [packages/core/src/sitecore-config.ts:199](https://github.com/Sitecore/content-sdk/blob/157dbfb7bd9ccf89ea1543033306d1847ebcc2ea/packages/core/src/sitecore-config.ts#L199)

Settings for redirects functionality

#### enabled?

> `optional` **enabled?**: `boolean`

Enable redirects middleware

##### Default

```ts
process.env.NODE_ENV !== 'development'
```

#### locales?

> `optional` **locales?**: `string`[]

These are all the locales you support in your application.
These should match those in framework-specific configuration of your app.

***

### retries?

> `optional` **retries?**: `object`

Defined in: [packages/core/src/sitecore-config.ts:79](https://github.com/Sitecore/content-sdk/blob/157dbfb7bd9ccf89ea1543033306d1847ebcc2ea/packages/core/src/sitecore-config.ts#L79)

Retry configuration applied to Layout, Dictionary and ErrorPages services

#### count?

> `optional` **count?**: `number`

Number of retries for the GraphQL client.

##### Default

```ts
3
```

#### retryStrategy?

> `optional` **retryStrategy?**: [`RetryStrategy`](../interfaces/RetryStrategy.md)

Retry strategy for the client. By default, uses exponential
back-off factor of 2 for codes 429, 502, 503, 504, 520, 521, 522, 523, 524.

##### Default

```ts
DefaultRetryStrategy
```

***

### rewriteMediaUrls?

> `optional` **rewriteMediaUrls?**: `boolean` \| ((`value`) => `string`)

Defined in: [packages/core/src/sitecore-config.ts:219](https://github.com/Sitecore/content-sdk/blob/157dbfb7bd9ccf89ea1543033306d1847ebcc2ea/packages/core/src/sitecore-config.ts#L219)

Rewrite media/content URLs in layout data and in `SitecoreClient.getData` results
(media fields, rich text img/src, href, and other strings that contain a URL).
- When `true`: rewrite the default Experience Edge hostname (`edge.sitecorecloud.io`) to the custom hostname from `SITECORE_EXPERIENCE_EDGE_HOSTNAME`.
- When a function: transform each string value; the SDK traverses the response for you.
Relative paths and hostnames other than the default Experience Edge host are left unchanged by the default rewriter.

#### Default

```ts
false
```
