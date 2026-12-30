# @sitecore-content-sdk/nextjs

## 2.6.0

### Minor Changes

- Support BYOC components with a `url` data source when Next.js Cache Components is enabled. With `componentMap.cacheComponents: true` in `sitecore.cli.config.ts`, `generate-map` now registers `BYOCCacheComponentsServerWrapper` for `BYOCWrapper`. When `ComponentDataOverride` defines a data source with a `url`, the component fetches its data at request time behind `<Suspense>` while the rest of the page stays prerendered. BYOC components with no data source or inline data are still prerendered. Existing Cache Components apps get the fix on the next `generate-map` run. `hasBYOCDataSourceRequest`, `fetchBYOCComponentServerProps` and `BYOCServerWrapperProps` are now exported from `@sitecore-content-sdk/nextjs`. An invalid `ComponentDataOverride` JSON no longer throws in `fetchBYOCComponentServerProps`: an error is logged and the BYOC component renders without fetched data. ([46d052b](https://github.com/sitecore/content-sdk/commit/46d052bea460fd3da278abf86453005b33e15ed7))
- Add package capability exports and build-time capability discovery. Generated application metadata ([e2bacaf](https://github.com/sitecore/content-sdk/commit/e2bacaf0f5c83b2db3fd8f4245136fda44d91dad))
  now includes the capabilities supported and used by the application, and editing configuration
  endpoints expose the resolved capability keys.
- `multisite.useQueryResolution` controls whether the `sc_site` query parameter is honored for the current request. It defaults to enabled, so existing `?sc_site=` behavior is unchanged. Set it to `() => false` to ignore the query. Resolution then continues as usual: the `sc_site` cookie when `useCookieResolution` allows it, then the hostname. When `useCookieResolution` returns true, the query is still honored. ([157dbfb](https://github.com/sitecore/content-sdk/commit/157dbfb7bd9ccf89ea1543033306d1847ebcc2ea))
- Support SXA rendering variants for lazy (`next/dynamic`) components in a self-managed component map, without registering each variant. Pass the loaded module to the new `withVariants` helper and all of its named exports become available as variants: ([1558def](https://github.com/sitecore/content-sdk/commit/1558def88bf0f58a346d447c7a2ec9c7f86b7991))

  ```ts
  import dynamic from 'next/dynamic';
  import { withVariants } from '@sitecore-content-sdk/nextjs';

  const Promo = dynamic(() => import('src/components/Promo').then(withVariants));

  export const componentMap = new Map([['Promo', Promo]]);
  ```

  `withVariants` renders the export named in `rendering.params.FieldNames`, or the `default` / `Default` export when no variant is requested. An unknown variant renders `MissingComponent`; it never falls back to the default export. It is stateless: the variant is resolved from props on each render.

  Placeholders now pass SXA variant requests on to the component when the component map entry is a single component (function, class, `forwardRef` or `memo`, such as a `dynamic()` result) instead of a module object. This works on Pages Router and App Router, including `dynamic(..., { ssr: false })`. Module objects (`import * as X`, `{ ...X }`, `{ Default, One }`) are resolved as before: the variant export is used, or `MissingComponent` is rendered for an unknown variant. As a result, a variant request for a single component entry that does not use `withVariants` renders that component instead of `MissingComponent`.

  Lazy (`next/dynamic`) components require a self-managed component map; the generated map does not support them. The component registration and variants skills in the Next.js templates describe the self-managed setup. On App Router, a Client Component imported by the server map is bundled with the page, so to load its code on demand, register a small `'use client'` wrapper in both maps that exports each variant name as `dynamic(() => import('./PromoVariants').then(withVariants))`. Use `ssr: false` in that wrapper, not in the component maps: the maps are also imported on the server, where Next.js rejects `ssr: false`.

- Support FEaaS components when Next.js Cache Components is enabled. Set `componentMap.cacheComponents: true` in `sitecore.cli.config.ts` and `generate-map` registers `FEaaSCacheComponentsServerWrapper`, which renders FEaaS at request time behind Suspense while the rest of the page stays cached. The Cache Components template sets this flag. Existing Cache Components apps should add it on upgrade. The built-in `FEaaSServerWrapper` is unchanged. ([d7a3c5a](https://github.com/sitecore/content-sdk/commit/d7a3c5aad0610817ec39a8d7adbdbdc09d785aad))
- minor `@sitecore-content-sdk/content` dependency update:
  - Allow Design Studio code extraction on any build platform. `extractFiles()` accepts a new `enabled` option (`boolean | (() => boolean)`) that replaces the built-in deploy context detection, so code extraction can run on self-hosted CI/CD such as Azure DevOps, GitHub Actions or Jenkins, or be turned off explicitly, e.g. `extractFiles({ enabled: process.env.CI === 'true' })`. When `enabled` is not set, behavior is unchanged: extraction runs only on SitecoreAI Deploy, Vercel and Netlify builds. Sitecore config option `disableCodeGeneration` still takes precedence. `customValidateDeployContext` is deprecated in favor of `enabled`. ([f9db5f3](https://github.com/sitecore/content-sdk/commit/f9db5f3451cb95114e777724236aa897fcbb0783))
  - Share cache-tag naming and Experience Edge webhook parsing from `@sitecore-content-sdk/content/cache`, so Next.js and Angular call one implementation instead of keeping separate copies. ([f81eea6](https://github.com/sitecore/content-sdk/commit/f81eea6062d09159d530ff45bf5cf78c4e90999c))
  - `multisite.useQueryResolution` controls whether the `sc_site` query parameter is honored for the current request. It defaults to enabled, so existing `?sc_site=` behavior is unchanged. Set it to `() => false` to ignore the query. Resolution then continues as usual: the `sc_site` cookie when `useCookieResolution` allows it, then the hostname. When `useCookieResolution` returns true, the query is still honored. ([157dbfb](https://github.com/sitecore/content-sdk/commit/157dbfb7bd9ccf89ea1543033306d1847ebcc2ea))
- minor `@sitecore-content-sdk/core` dependency update:
  - Add package capability exports and build-time capability discovery. Generated application metadata
    now includes the capabilities supported and used by the application, and editing configuration
    endpoints expose the resolved capability keys. ([e2bacaf](https://github.com/sitecore/content-sdk/commit/e2bacaf0f5c83b2db3fd8f4245136fda44d91dad))
  - `multisite.useQueryResolution` controls whether the `sc_site` query parameter is honored for the current request. It defaults to enabled, so existing `?sc_site=` behavior is unchanged. Set it to `() => false` to ignore the query. Resolution then continues as usual: the `sc_site` cookie when `useCookieResolution` allows it, then the hostname. When `useCookieResolution` returns true, the query is still honored. ([157dbfb](https://github.com/sitecore/content-sdk/commit/157dbfb7bd9ccf89ea1543033306d1847ebcc2ea))
- minor `@sitecore-content-sdk/react` dependency update:

  - Support SXA rendering variants for lazy (`next/dynamic`) components in a self-managed component map, without registering each variant. Pass the loaded module to the new `withVariants` helper and all of its named exports become available as variants:

  ```ts
  import dynamic from 'next/dynamic';
  import { withVariants } from '@sitecore-content-sdk/nextjs';

  const Promo = dynamic(() => import('src/components/Promo').then(withVariants));

  export const componentMap = new Map([['Promo', Promo]]);
  ```

  `withVariants` renders the export named in `rendering.params.FieldNames`, or the `default` / `Default` export when no variant is requested. An unknown variant renders `MissingComponent`; it never falls back to the default export. It is stateless: the variant is resolved from props on each render.

  Placeholders now pass SXA variant requests on to the component when the component map entry is a single component (function, class, `forwardRef` or `memo`, such as a `dynamic()` result) instead of a module object. This works on Pages Router and App Router, including `dynamic(..., { ssr: false })`. Module objects (`import * as X`, `{ ...X }`, `{ Default, One }`) are resolved as before: the variant export is used, or `MissingComponent` is rendered for an unknown variant. As a result, a variant request for a single component entry that does not use `withVariants` renders that component instead of `MissingComponent`.

  Lazy (`next/dynamic`) components require a self-managed component map; the generated map does not support them. The component registration and variants skills in the Next.js templates describe the self-managed setup. On App Router, a Client Component imported by the server map is bundled with the page, so to load its code on demand, register a small `'use client'` wrapper in both maps that exports each variant name as `dynamic(() => import('./PromoVariants').then(withVariants))`. Use `ssr: false` in that wrapper, not in the component maps: the maps are also imported on the server, where Next.js rejects `ssr: false`. ([1558def](https://github.com/sitecore/content-sdk/commit/1558def88bf0f58a346d447c7a2ec9c7f86b7991))

- minor `@sitecore-content-sdk/search` dependency update:
  - Add the optional `max` property to `FacetField` to limit the number of values returned for a facet. Valid values are integers from 1 through 100; when omitted, the Search Runtime default of 10 is used. The value is sent as `facet.fields[].max` in the `SearchService.search()` request. ([6bf9292](https://github.com/sitecore/content-sdk/commit/6bf9292fdd107f1fb78908370ca4f0fc56a384ff))

### Patch Changes

- Next.js editing render now returns 400 for routes that resolve to a different host, so the render request stays on the editing host. ([e4d60e1](https://github.com/sitecore/content-sdk/commit/e4d60e1b6612d19d5b34d5ea3b0422cb0299ecae))
- Share cache-tag naming and Experience Edge webhook parsing from `@sitecore-content-sdk/content/cache`, so Next.js and Angular call one implementation instead of keeping separate copies. ([f81eea6](https://github.com/sitecore/content-sdk/commit/f81eea6062d09159d530ff45bf5cf78c4e90999c))
- `EditingRenderMiddleware` no longer sets a 3-second expiry on the Next.js preview data, so pages whose edit-mode layout is slow to fetch (large pages, or a cold CM behind `PreviewProxy`) no longer render as published content and leave Pages stuck loading. The Next.js preview cookies are only used for the internal page request and are now removed from the response before that request runs, so they also stay out of the browser when it fails. ([277aba5](https://github.com/sitecore/content-sdk/commit/277aba52fc922a53c26c7699f696691efc275f90))
- [App Router] Use the editing language as the route locale in editing and preview ([6afcb43](https://github.com/sitecore/content-sdk/commit/6afcb43ddaeb5f0df25dc81ae97ffb72c7c9ac3b))

  `LocaleProxy` now uses the editing language (`sc_lang`) when the path has no locale, matched case-insensitively to the configured locales, and only on preview requests. The editing language must be listed in `routing.locales`. In the `nextjs-app-router` and `nextjs-app-router-cache-components` templates, `Page` and `generateMetadata` share one cached page-data helper, so the title matches the rendered preview page and preview is requested once.

## 2.5.2

### Patch Changes

- Apply stricter origin verifications for Design Library messages, limiting them to frame parent only. ([64a292f](https://github.com/sitecore/content-sdk/commit/64a292ff6cc33bcaa7a73fc54ec9b97e8ac8872a))
- Design Library variant generation: server actions no longer accept generated component code or the Sitecore Edge URL from the client. The code is always fetched on the server from Sitecore Edge. ([9ddac64](https://github.com/sitecore/content-sdk/commit/9ddac64e1aa4b75139551aa70aadb5f5471c7015))
- Harden editing secret handling. An invalid editing secret no longer writes the sent or expected secret to debug logs. The message now points to the `SITECORE_EDITING_SECRET` environment variable on the editing host. The editing secret query parameter is also redacted from the request details logged when an editing render, FEAAS render, config or experimental features request starts. Editing and revalidate secrets are now compared in constant time (`crypto.timingSafeEqual`) to prevent timing attacks. ([ae8b737](https://github.com/sitecore/content-sdk/commit/ae8b73708863333e12f96bcac409715a63f7815b))
- Omit `javascript:` hrefs from `Link`. The link text still renders, a blocked URL is logged when that link is shown, and Pages editing chromes stay in place. React 19 blocks these URLs, so the component no longer passes them through to the anchor. ([bb96e63](https://github.com/sitecore/content-sdk/commit/bb96e6381dd66ae7c97bc8583c0e82af641e7b09))
- Stop writing the editing secret to debug logs through request headers. The value of that header is now replaced with `[redacted]` in debug output only, the header is still sent with the request. `NativeDataFetcher` also no longer logs the raw `Headers` object for the request in place of the redacted copy. ([8a22dff](https://github.com/sitecore/content-sdk/commit/8a22dff48c207529d104b04141920d0551e76319))

## 2.5.1

### Patch Changes

- Prevent and gate remote execution for Design Library server actions while in normal mode ([3bed6f2](https://github.com/sitecore/content-sdk/commit/3bed6f208a6c26f4869c9507dbeff792d9b37a6c))

## 2.5.0

### Minor Changes

- Add `sitecore-tools project experimental list` to show the experimental features available in the current Content SDK app. ([e1d0156](https://github.com/sitecore/content-sdk/commit/e1d01567743ba659061230b4c463eb068f9fd3da))
  The command reads the app's framework package (`@sitecore-content-sdk/nextjs` or `@sitecore-content-sdk/angular`) and prints each feature with its enabled status. Framework packages now export `experimentalFeaturesCatalog` from their `/experimental` entry.
- Schema.org & JSON-LD Support ([b858df1](https://github.com/sitecore/content-sdk/commit/b858df1f6f27c4f7a00a2d33c81c5e5233790233))
- minor `@sitecore-content-sdk/content` dependency update:

  - [angular] Metadata, Open Graph and Schema.org & JSON-LD Support

  - `@sitecore-content-sdk/content`: `resolvePageMetadataFields` (with `PageMetadataRouteFields` / `ResolvedPageMetadataFields`) moved from `@sitecore-content-sdk/nextjs` to `@sitecore-content-sdk/content/layout`, so every framework shares the same field-to-tag rules. `@sitecore-content-sdk/nextjs` keeps re-exporting `PageMetadataRouteFields`.
  - `@sitecore-content-sdk/angular`: added `PageMetadataService` + `<sc-page-meta-tags [route]>` (`<title>`, metadata and Open Graph `<meta>` tags via Angular's `Title`/`Meta` services) and `JsonLdSchemaService` + `<sc-json-ld-schema [page]>` (a single `<script type="application/ld+json">` in `<head>`, normal mode only). Re-exported the `PageMetadataFields`, `MetadataFields`, `OpenGraphFields`, `OpenGraphImageField(Value)` and `PageMetadataRouteFields` types.
  - Angular template: `LayoutComponent` renders both components; `RouteFields` extends `PageMetadataFields`. ([c7801c3](https://github.com/sitecore/content-sdk/commit/c7801c33fe661bb4b9b6f414c72a29794de8b26a))
    - Avoid throwing errors in scClient calls when context ID in browser is missing.

  * Replaces the GraphQL client used by scClient with no-op fallback in browser context, when public content ID is missing, preventing `getPage()`, `getDictionary()` and other GraphQL-bound method from throwing.
  * Adds a guard into `getHeadLinks()` call to return empty results when client context ID is missing, instead of throwing an error.
  * Client Context ID becomes required for rendering head links. ([5184ea7](https://github.com/sitecore/content-sdk/commit/5184ea7a4b946180169da0d19c7f8f7d61b0c8ec))

  - Apply `rewriteMediaUrls` to `SitecoreClient.getData` results so custom Experience Edge hostnames are rewritten in component GraphQL data. ([5509bcd](https://github.com/sitecore/content-sdk/commit/5509bcddfb4134f289ce04760ee3a119d66b3d04))
  - Schema.org & JSON-LD Support ([b858df1](https://github.com/sitecore/content-sdk/commit/b858df1f6f27c4f7a00a2d33c81c5e5233790233))

- minor `@sitecore-content-sdk/react` dependency update:
  - Schema.org & JSON-LD Support ([b858df1](https://github.com/sitecore/content-sdk/commit/b858df1f6f27c4f7a00a2d33c81c5e5233790233))

### Patch Changes

- [angular] Metadata, Open Graph and Schema.org & JSON-LD Support ([c7801c3](https://github.com/sitecore/content-sdk/commit/c7801c33fe661bb4b9b6f414c72a29794de8b26a))

  - `@sitecore-content-sdk/content`: `resolvePageMetadataFields` (with `PageMetadataRouteFields` / `ResolvedPageMetadataFields`) moved from `@sitecore-content-sdk/nextjs` to `@sitecore-content-sdk/content/layout`, so every framework shares the same field-to-tag rules. `@sitecore-content-sdk/nextjs` keeps re-exporting `PageMetadataRouteFields`.
  - `@sitecore-content-sdk/angular`: added `PageMetadataService` + `<sc-page-meta-tags [route]>` (`<title>`, metadata and Open Graph `<meta>` tags via Angular's `Title`/`Meta` services) and `JsonLdSchemaService` + `<sc-json-ld-schema [page]>` (a single `<script type="application/ld+json">` in `<head>`, normal mode only). Re-exported the `PageMetadataFields`, `MetadataFields`, `OpenGraphFields`, `OpenGraphImageField(Value)` and `PageMetadataRouteFields` types.
  - Angular template: `LayoutComponent` renders both components; `RouteFields` extends `PageMetadataFields`.

- Fix App Router redirect-map rules not matching locale-prefixed paths. `RedirectsProxy` now removes the request locale from the path before matching, so a rule like `^/page$` matches `/page`, `/en/page` and `/da/page`, even when that locale isn't listed in `redirects.locales`. A target locale taken from a regex capture keeps its configured casing (for example `en-CA`). ([96d3617](https://github.com/sitecore/content-sdk/commit/96d36170a4e88e0d43d2575e3412e8921e0a8da8))
- Added `getPathname` helper to `ProxyBase`. Updated `LocaleProxy`, `MultisiteProxy` and `PersonalizeProxy` to use this helper. ([2b0c7c2](https://github.com/sitecore/content-sdk/commit/2b0c7c2dea4daf4d4e45b5113312f81087c2ba09))
- Merge the `style` passed to `Image` and `NextImage` over the default empty image placeholder's inline styles, so the 48px minimum size can be overridden. ([f70de24](https://github.com/sitecore/content-sdk/commit/f70de24ceab6ebe2b6e95278899cac24b1268e03))
- Honor custom `modifyComponentProps` callbacks in the Next.js `Placeholder` after injecting component data. Use rendering UIDs for placeholder component and error boundary keys, falling back to the layout component name and index when no UID is available. ([643022e](https://github.com/sitecore/content-sdk/commit/643022e77d388c53e6d5088b238bfa3bdfc49fc1))
- `MultisiteProxy` now resolves the site from the unprefixed `site` query string parameter only for draft mode App Router requests, so third-party requests containing `?site=...` no longer override the resolved site or overwrite the `sc_site` cookie. ([d6b8d75](https://github.com/sitecore/content-sdk/commit/d6b8d754abd1b9d0b9c44ac6c3c4eb267322689a))

  If you need to force the site via query string, use the `sc_site` parameter (the supported one) instead of `site`. Site resolution in editing is unaffected.

- Enable Turbopack support for the component props loader in the Next.js Pages Router template, so `getComponentServerProps` is stripped from client bundles. Also fix the loader's package export path and make the webpack rule work on all platforms. ([f0d8e2f](https://github.com/sitecore/content-sdk/commit/f0d8e2f2a4d2702c275ba74dc0030e61bf69fd01))
- Expose `buildSitecoreItemCacheTag` since it is common to want cache GraphQL responses from Sitecore for a page and have them revalidate on publish. ([aafdea4](https://github.com/sitecore/content-sdk/commit/aafdea48268ff14c60c3419c32fb6aeb10a2b118))
- Fix `403 Forbidden` for `public` folder static files (e.g. `.svg`, `.woff2`) in Pages Builder editing mode. `PreviewProxy` now skips known static asset extensions, and the template `proxy.ts` matcher excludes them. ([39e7906](https://github.com/sitecore/content-sdk/commit/39e7906136a3f4d536b6cf742452481a0c9b6957))

## 2.4.1

### Patch Changes

- Fixed `next dev --webpack` / `next build --webpack` failing with `UnhandledSchemeError` for ([153a804](https://github.com/sitecore/content-sdk/commit/153a804dcbabe3b52165f62332fb6d61d99b1ffe))
  `node:events` when the generated `.sitecore/import-map.ts` imported `combineImportEntries`.

  `content/tools` stays the browser-safe entry for that helper. Pure component-map helpers now live
  apart from `glob`, and the Node-only `prepareComponentsForMap` / `buildComponentMapContent`
  helpers (which depend on `path`) are exported from `content/node-tools`.

- Sitecore webhook revalidation no longer invalidates dictionary data for every configured site on ([a321794](https://github.com/sitecore/content-sdk/commit/a321794e545c859e7477c482f96c12809f48661b))
  every call — only an actual Dictionary entry update revalidates its own site's dictionary tag.

  `createSitecoreRevalidateRouteHandler` (Next.js) and `createSitecoreRevalidateMiddleware` (Angular)
  previously appended a `sc:dict:<site>:<locale>` tag for every site in `sites` on every webhook
  call, regardless of what the payload actually changed. Because dictionary data is shared across
  nearly every page, this meant any unrelated content update - or even a call with no dictionary
  changes at all - revalidated every page for that site and locale, defeating the benefit of
  targeted, on-demand revalidation.

- `sc:item` tags no longer carry a version segment (`sc:item:<id>:<locale>`), so cache writes and ([9d6168b](https://github.com/sitecore/content-sdk/commit/9d6168b60ac2b41118803f3caca9b8a7b5ab8f9d))
  webhook revalidation always agree.
  Item cache tags could previously include a specific published version (`sc:item:<id>:<locale>:v<N>`)
  when the layout response reported `itemVersion`, but webhook-driven revalidation always targets
  `sc:item:<id>:<locale>:latest`. The mismatch meant those page cache entries were silently unreachable by `revalidateTag` and only went stale on cache TTL expiry.
- `sc:item` tags now always use hyphenated lowercase GUIDs (`sc:item:<hyphenated-id>:<locale>:latest`), so cache writes and webhook revalidation always agree. ([fae7cb9](https://github.com/sitecore/content-sdk/commit/fae7cb9a962526f2eaad23c9d9a6b2b7202ebaf6))

  Experience Edge publish payloads send unhyphenated item IDs (`xxxxxxxxx`). Cached pages already tag content with hyphenated lowercase GUIDs (`sc:item:xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx:...`). Because Next.js / loader cache tags are compared as exact strings, those invalidation tags missed and published updates could stay stale.

## 2.4.0

### Minor Changes

- Add metadata and Open Graph tags to the NextJs scaffolding templates ([914f94a](https://github.com/sitecore/content-sdk/commit/914f94abd5c6f509caaa2c6e19c9dbbdf6bca65d))
- [experimental] Add a global env switch for experimental features. ([c9c8d1c](https://github.com/sitecore/content-sdk/commit/c9c8d1c0cd9bd014c418f5695be825137a97e6ba))

  Experimental feature status now treats the app-level `CSDK_GLOBAL_EXPERIMENTAL_FEATURES_ENABLED` as a global enable switch. When the global switch is off, feature status falls back to individual feature env vars. The shared experimental helpers expose the global env var constant (`CSDK_GLOBAL_EXPERIMENTAL_FEATURES_FLAG`) and helper, and starter env examples document how to enable experimental features during development.

- [experimental] Add experimental features visibility API shared across frameworks. Types/utils live in `@sitecore-content-sdk/content`; each framework package owns its `experimental.json` catalog. Next.js and Angular expose editing-secret protected endpoints, wired in all Next.js templates and the Angular server. ([b4fad5b](https://github.com/sitecore/content-sdk/commit/b4fad5bfdcf00eb3138cebc08959d248545d0a22))
- Add support of llms txt for all next apps through api routes. ([d2b0a9f](https://github.com/sitecore/content-sdk/commit/d2b0a9ffcd19364330158edd407f2f3e8df68565))
- minor `@sitecore-content-sdk/content` dependency update:

  - Pass the page language to Sitecore Forms to support new multilingual form versions. ([fa0496c](https://github.com/sitecore/content-sdk/commit/fa0496c6ff6f86b0a1256461d585a8535456bf38))
  - Add metadata and Open Graph tags to the NextJs scaffolding templates ([914f94a](https://github.com/sitecore/content-sdk/commit/914f94abd5c6f509caaa2c6e19c9dbbdf6bca65d))
  - [experimental] Add a global env switch for experimental features.

  Experimental feature status now treats the app-level `CSDK_GLOBAL_EXPERIMENTAL_FEATURES_ENABLED` as a global enable switch. When the global switch is off, feature status falls back to individual feature env vars. The shared experimental helpers expose the global env var constant (`CSDK_GLOBAL_EXPERIMENTAL_FEATURES_FLAG`) and helper, and starter env examples document how to enable experimental features during development. ([c9c8d1c](https://github.com/sitecore/content-sdk/commit/c9c8d1c0cd9bd014c418f5695be825137a97e6ba))

  - [experimental] Add experimental features visibility API shared across frameworks. Types/utils live in `@sitecore-content-sdk/content`; each framework package owns its `experimental.json` catalog. Next.js and Angular expose editing-secret protected endpoints, wired in all Next.js templates and the Angular server. ([b4fad5b](https://github.com/sitecore/content-sdk/commit/b4fad5bfdcf00eb3138cebc08959d248545d0a22))
  - Treat Layout Service `isContentResolved` as datasource validity in `withDatasourceCheck()`

  - `ComponentRendering` now includes optional `isContentResolved` from the layout `rendered` JSON
  - When `isContentResolved` is `false`, `withDatasourceCheck()` uses the existing missing-datasource fallback
  - When the property is omitted or `true`, existing behavior is unchanged ([afdfd19](https://github.com/sitecore/content-sdk/commit/afdfd1979b6ab6fba690d64bcf17ea29b4d851bb))
    - Use CSDK_PUBLIC_DEFAULT_SITE_NAME variable instead of CSDK_PUBLIC_SITECORE_DEFAULT_SITE, aligning names across frameworks
    - When upgrading from your pre-release Angular app, please ensure you use `CSDK_PUBLIC_DEFAULT_SITE_NAME` and `CSDK_PUBLIC_DEFAULT_LANGUAGE` across your deployments
    - Check the updated `env.example` in the latest available Angular sample for the up-to-date list of available environnment variables ([ccaa42f](https://github.com/sitecore/content-sdk/commit/ccaa42fb0ef4df028b4e3a0cdf13355c3673c639))
    - Add support of llms txt for all next apps through api routes. ([d2b0a9f](https://github.com/sitecore/content-sdk/commit/d2b0a9ffcd19364330158edd407f2f3e8df68565))

- minor `@sitecore-content-sdk/react` dependency update:

  - Pass the page language to Sitecore Forms to support new multilingual form versions. ([fa0496c](https://github.com/sitecore/content-sdk/commit/fa0496c6ff6f86b0a1256461d585a8535456bf38))
  - Add metadata and Open Graph tags to the NextJs scaffolding templates ([914f94a](https://github.com/sitecore/content-sdk/commit/914f94abd5c6f509caaa2c6e19c9dbbdf6bca65d))
  - Treat Layout Service `isContentResolved` as datasource validity in `withDatasourceCheck()`

  - `ComponentRendering` now includes optional `isContentResolved` from the layout `rendered` JSON
  - When `isContentResolved` is `false`, `withDatasourceCheck()` uses the existing missing-datasource fallback
  - When the property is omitted or `true`, existing behavior is unchanged ([afdfd19](https://github.com/sitecore/content-sdk/commit/afdfd1979b6ab6fba690d64bcf17ea29b4d851bb))

    - Add More Like This (MLT) query support to SearchService and React search hooks

  - New public `SearchQuery` type models the `/v1/search` query payload (`keyphrase`, `seedItemId`, `seedItemUrl`)
  - `SearchParameters` now accepts optional mutually exclusive `seedItemId` and `seedItemUrl` fields for MLT widget queries
  - `SearchService.search()` validates that only one of `keyphrase`, `seedItemId`, or `seedItemUrl` is provided
  - Seed fields are sent only to `/v1/search`; `/v1/search/suggest` continues to accept `keyphrase` only
  - MLT responses map to the existing `results` / `total` / `facets` shape
  - `useSearch` and `useInfiniteSearch` accept `seedItemId` and `seedItemUrl` ([b0823f3](https://github.com/sitecore/content-sdk/commit/b0823f3a364598af8034e451448160c20b885d18))

    - Add `useSuggest` React hook for `/v1/search/suggest` typeahead

  - Accepts `searchIndexId`, `query` (mapped to `keyphrase`), optional `locale`, `enabled`, and `keepPreviousData`
  - Returns `querySuggestions`, `previewResults`, and the same loading/error flags as `useSearch`
  - Does not send a request when `query` is empty or whitespace only ([b0823f3](https://github.com/sitecore/content-sdk/commit/b0823f3a364598af8034e451448160c20b885d18))

- minor `@sitecore-content-sdk/search` dependency update:

  - Add More Like This (MLT) query support to SearchService and React search hooks

  - New public `SearchQuery` type models the `/v1/search` query payload (`keyphrase`, `seedItemId`, `seedItemUrl`)
  - `SearchParameters` now accepts optional mutually exclusive `seedItemId` and `seedItemUrl` fields for MLT widget queries
  - `SearchService.search()` validates that only one of `keyphrase`, `seedItemId`, or `seedItemUrl` is provided
  - Seed fields are sent only to `/v1/search`; `/v1/search/suggest` continues to accept `keyphrase` only
  - MLT responses map to the existing `results` / `total` / `facets` shape
  - `useSearch` and `useInfiniteSearch` accept `seedItemId` and `seedItemUrl` ([b0823f3](https://github.com/sitecore/content-sdk/commit/b0823f3a364598af8034e451448160c20b885d18))

    - Add typeahead suggest support to `SearchService`

  - New `SearchService.suggest()` method calling `POST {edgeUrl}/v1/search/suggest`
  - Accepts `searchIndexId`, required non-empty `keyphrase`, and optional `locale`
  - Returns wire-shaped `querySuggestions` and `previewResults`
  - New public types: `SuggestParameters`, `SuggestResponse`, `QuerySuggestionItem` ([b0823f3](https://github.com/sitecore/content-sdk/commit/b0823f3a364598af8034e451448160c20b885d18))

## 2.3.0

### Minor Changes

- minor `@sitecore-content-sdk/react` dependency update:

  - Add locale and facet support to search package and React hooks

  - `SearchParameters` now accepts an optional `locale` field for multi-locale index configurations
  - `SearchParameters` now accepts an optional `facet` field (`FacetRequest`) to request facet counts and filter by facet values
  - `SearchResponse` now includes an optional `facets` field (`FacetResult[]`) with facet data when requested
  - Six new public types exported from `@sitecore-content-sdk/search`: `FacetRequest`, `FacetField`, `FacetFilter`, `FacetFilterOperator`, `FacetValue`, `FacetResult`
  - `useSearch` and `useInfiniteSearch` hooks in `@sitecore-content-sdk/react` updated to support the new `locale` and `facet` options and expose `facets` in the returned state ([ce89722](https://github.com/sitecore/content-sdk/commit/ce897227369d7cdccf3cbb79b621c67585f7aff6))

- minor `@sitecore-content-sdk/search` dependency update:

  - Add locale and facet support to search package and React hooks

  - `SearchParameters` now accepts an optional `locale` field for multi-locale index configurations
  - `SearchParameters` now accepts an optional `facet` field (`FacetRequest`) to request facet counts and filter by facet values
  - `SearchResponse` now includes an optional `facets` field (`FacetResult[]`) with facet data when requested
  - Six new public types exported from `@sitecore-content-sdk/search`: `FacetRequest`, `FacetField`, `FacetFilter`, `FacetFilterOperator`, `FacetValue`, `FacetResult`
  - `useSearch` and `useInfiniteSearch` hooks in `@sitecore-content-sdk/react` updated to support the new `locale` and `facet` options and expose `facets` in the returned state ([ce89722](https://github.com/sitecore/content-sdk/commit/ce897227369d7cdccf3cbb79b621c67585f7aff6))

### Patch Changes

- [SXA Redirects] Refactor redirects logic to be reusable across frameworks ([6f8e423](https://github.com/sitecore/content-sdk/commit/6f8e423028bdf8a74a2fc4b8cb084961d755b73f))
- [SXA Redirects] Ensure locales are compared case-insensitively ([6f8e423](https://github.com/sitecore/content-sdk/commit/6f8e423028bdf8a74a2fc4b8cb084961d755b73f))
- [App router] Locale always attached on redirect when `isLanguagePreserved` is true, request URL does not have locale prefix and redirect does not change locale. Adds new behavior controlled by `appLocalePrefix` setting values passed into redirect proxy: ([6563736](https://github.com/sitecore/content-sdk/commit/6563736fb3fdcd5885f88fcfe20c15d0800efbd7))
  - `always`: prefix every locale, including the site default.
  - `as-needed`: prefix only non-default locales; the site default stays bare. This holds even for `isLanguagePreserved` rules.
  - `never`: never include locale prefix
  - unset: behave as `as-needed`, EXCEPT that `isLanguagePreserved` from redirect map's checkbox would always ensure locale prefix, when set (Sitecore logic takes precedence).
- Redirect Proxy not matching encoded URLs with unicode characters in Redirect Map ([6563736](https://github.com/sitecore/content-sdk/commit/6563736fb3fdcd5885f88fcfe20c15d0800efbd7))

## 2.2.1

### Patch Changes

- Skip malformed redirect regex rules instead of failing the entire redirect chain. ([6f494d7](https://github.com/sitecore/content-sdk/commit/6f494d7de2451d44441c200576d22126cf4eecc0))
- [Non breaking] Refactor config and some component logic to be framework reusable ([a453633](https://github.com/sitecore/content-sdk/commit/a45363382ef21e6ca947808e5b980aa4f1721e36))
- Fix build failure when `disableCodeGeneration: true` by writing empty import maps during codegen and defaulting `loadImportMap` to `noopLoadImportMap` when the prop is omitted. ([13f41bd](https://github.com/sitecore/content-sdk/commit/13f41bd2e6c114594096dffe00abf9fcf456f19f))
- Export `FieldMetadata` so apps can access component field metadata from the Next.js SDK package. ([081959d](https://github.com/sitecore/content-sdk/commit/081959dae5f50b36abd9af8b5e9d111d2d12fc2d))

## 2.2.0

### Minor Changes

- [nextjs] Add context to nextjs proxies that the developers can use to get information an what was executed inside each proxy ([97ebaca](https://github.com/sitecore/content-sdk/commit/97ebacafeda3114eace6f291c3fbb622e2944a72))
- Support Draft Components ([a1d3798](https://github.com/sitecore/content-sdk/commit/a1d379868299122f98c2bf8e4536466d377703b7))
- [nextjs] Fix sitemap route validation to return undefined for sitemap-index path. ([ecba275](https://github.com/sitecore/content-sdk/commit/ecba2755393ad3977546ad3dd9af18483599661e))
- [nextjs][react] Add renderChildrenWhenEmpty prop to Link component to render empty anchor with children instead of null when the link field value is empty. ([741a10f](https://github.com/sitecore/content-sdk/commit/741a10fca7aacb6f4518425a45f3773d17a013c1))
- Add tag-based revalidation support for the Next.js App Router with Cache Components, including cache tag helpers and revalidation route handlers. ([856cb89](https://github.com/sitecore/content-sdk/commit/856cb89263cff3f1e39e74ebd0ae054e4bd68391))

  Introduce the `nextjs-app-router-cache-components` scaffolding template with a combined revalidation route wired out of the box.

- minor `@sitecore-content-sdk/content` dependency update:
  - Support Draft Components ([a1d3798](https://github.com/sitecore/content-sdk/commit/a1d379868299122f98c2bf8e4536466d377703b7))
- minor `@sitecore-content-sdk/react` dependency update:
  - [nextjs][react] Add renderChildrenWhenEmpty prop to Link component to render empty anchor with children instead of null when the link field value is empty. ([741a10f](https://github.com/sitecore/content-sdk/commit/741a10fca7aacb6f4518425a45f3773d17a013c1))

### Patch Changes

- [nextjs][Fix] Correct redirect-map regex matching and capture replacement for anchored patterns, locale-prefixed paths, and root-path redirects. ([30b0db8](https://github.com/sitecore/content-sdk/commit/30b0db8fe768b83f03fd6b9772b0d3e14711c6b2))
- Stop the proxy chain once an upstream handler returns a redirect so custom plugins chained after RedirectsProxy cannot override Sitecore redirect responses. Short-circuit on 403, `res.redirected`, or 3xx status codes to support Next.js 16 redirect responses. ([bcebed4](https://github.com/sitecore/content-sdk/commit/bcebed4474f8688a76cf336fc140f0418499ac2f))
- 500 Internal Server Error occurs in Pages editor when Server error page is opened ([6b5ddb4](https://github.com/sitecore/content-sdk/commit/6b5ddb46afb5e20b513a1bf5d7977b5cb27bfdc2))
- BYOC and FEAAS are broken when client component map generation is disabled ([d9d50e1](https://github.com/sitecore/content-sdk/commit/d9d50e1e9cf196032766ca4287d4c24576cabbd6))
- Remove unused sync-disk-cache dependency which was unmaintained and had security warnings. The package was declared but never actually imported or used in the codebase. ([585d583](https://github.com/sitecore/content-sdk/commit/585d583b22461a5fc38589fdf351e01bd3e65204))
- [Pages Router] Set auth token in proxy and api route for preview protection ([421d910](https://github.com/sitecore/content-sdk/commit/421d9105c87752d5bb0d388661240bd0d97920b1))
- Fix personalization resolution in Edit Mode and Preview Mode by sending the `sc_variant` header to the Preview GraphQL API so API resolves the active variant server-side, instead of relying on sdk `experiences` filtering. ([858afaf](https://github.com/sitecore/content-sdk/commit/858afaf01a974e0a9c38f2e5c3bd6506458f062b))
- Fallback of clientComponentMap option in defineCliConfig reverted to be true ([553b16a](https://github.com/sitecore/content-sdk/commit/553b16a67e807643f564a3c5208631654e0b2cef))
- Pass sc_previewMode, sc_site when performing authorization in PreviewProxy ([ced58bb](https://github.com/sitecore/content-sdk/commit/ced58bb49648d0be99eb0979ab77edb76e1a6a33))
- Support time-based preview via sc_previewTime query parameter. The editing render endpoint now accepts an optional sc_previewTime query parameter and forwards it as a header to Edge Preview GraphQL, enabling calendar-based content validation at specific future dates. ([7b3b3f3](https://github.com/sitecore/content-sdk/commit/7b3b3f30369cf56f5de19926b02ee549d98a34dc))
- Upgrade glob dependency from deprecated v11 to v13 to resolve security vulnerabilities (CVE-2025-64756) ([debe2bd](https://github.com/sitecore/content-sdk/commit/debe2bd42d32c053245463d40ceb5cb4e1f31690))
- Check sc_site search parameter in PreviewProxy as a fallback when cookie is missing ([2204da3](https://github.com/sitecore/content-sdk/commit/2204da329c1296334b71f674795af93d93d50ee9))
