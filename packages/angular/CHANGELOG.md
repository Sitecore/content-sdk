# @sitecore-content-sdk/angular

## 1.3.0

### Minor Changes

- Add package capability exports and build-time capability discovery. Generated application metadata ([e2bacaf](https://github.com/sitecore/content-sdk/commit/e2bacaf0f5c83b2db3fd8f4245136fda44d91dad))
  now includes the capabilities supported and used by the application, and editing configuration
  endpoints expose the resolved capability keys.
- `multisite.useQueryResolution` controls whether the `sc_site` query parameter is honored for the current request. It defaults to enabled, so existing `?sc_site=` behavior is unchanged. Set it to `() => false` to ignore the query. Resolution then continues as usual: the `sc_site` cookie when `useCookieResolution` allows it, then the hostname. When `useCookieResolution` returns true, the query is still honored. ([157dbfb](https://github.com/sitecore/content-sdk/commit/157dbfb7bd9ccf89ea1543033306d1847ebcc2ea))
- minor `@sitecore-content-sdk/content` dependency update:
  - Allow Design Studio code extraction on any build platform. `extractFiles()` accepts a new `enabled` option (`boolean | (() => boolean)`) that replaces the built-in deploy context detection, so code extraction can run on self-hosted CI/CD such as Azure DevOps, GitHub Actions or Jenkins, or be turned off explicitly, e.g. `extractFiles({ enabled: process.env.CI === 'true' })`. When `enabled` is not set, behavior is unchanged: extraction runs only on SitecoreAI Deploy, Vercel and Netlify builds. Sitecore config option `disableCodeGeneration` still takes precedence. `customValidateDeployContext` is deprecated in favor of `enabled`. ([f9db5f3](https://github.com/sitecore/content-sdk/commit/f9db5f3451cb95114e777724236aa897fcbb0783))
  - Share cache-tag naming and Experience Edge webhook parsing from `@sitecore-content-sdk/content/cache`, so Next.js and Angular call one implementation instead of keeping separate copies. ([f81eea6](https://github.com/sitecore/content-sdk/commit/f81eea6062d09159d530ff45bf5cf78c4e90999c))
  - `multisite.useQueryResolution` controls whether the `sc_site` query parameter is honored for the current request. It defaults to enabled, so existing `?sc_site=` behavior is unchanged. Set it to `() => false` to ignore the query. Resolution then continues as usual: the `sc_site` cookie when `useCookieResolution` allows it, then the hostname. When `useCookieResolution` returns true, the query is still honored. ([157dbfb](https://github.com/sitecore/content-sdk/commit/157dbfb7bd9ccf89ea1543033306d1847ebcc2ea))
- minor `@sitecore-content-sdk/core` dependency update:
  - Add package capability exports and build-time capability discovery. Generated application metadata
    now includes the capabilities supported and used by the application, and editing configuration
    endpoints expose the resolved capability keys. ([e2bacaf](https://github.com/sitecore/content-sdk/commit/e2bacaf0f5c83b2db3fd8f4245136fda44d91dad))
  - `multisite.useQueryResolution` controls whether the `sc_site` query parameter is honored for the current request. It defaults to enabled, so existing `?sc_site=` behavior is unchanged. Set it to `() => false` to ignore the query. Resolution then continues as usual: the `sc_site` cookie when `useCookieResolution` allows it, then the hostname. When `useCookieResolution` returns true, the query is still honored. ([157dbfb](https://github.com/sitecore/content-sdk/commit/157dbfb7bd9ccf89ea1543033306d1847ebcc2ea))

### Patch Changes

- Allow Design Studio code extraction on any build platform. `extractFiles()` accepts a new `enabled` option (`boolean | (() => boolean)`) that replaces the built-in deploy context detection, so code extraction can run on self-hosted CI/CD such as Azure DevOps, GitHub Actions or Jenkins, or be turned off explicitly, e.g. `extractFiles({ enabled: process.env.CI === 'true' })`. When `enabled` is not set, behavior is unchanged: extraction runs only on SitecoreAI Deploy, Vercel and Netlify builds. Sitecore config option `disableCodeGeneration` still takes precedence. `customValidateDeployContext` is deprecated in favor of `enabled`. ([f9db5f3](https://github.com/sitecore/content-sdk/commit/f9db5f3451cb95114e777724236aa897fcbb0783))
- Share cache-tag naming and Experience Edge webhook parsing from `@sitecore-content-sdk/content/cache`, so Next.js and Angular call one implementation instead of keeping separate copies. ([f81eea6](https://github.com/sitecore/content-sdk/commit/f81eea6062d09159d530ff45bf5cf78c4e90999c))

## 1.2.0

### Minor Changes

- Ensure a separation of client and server (node-related) logic in default export path ([6f5bddd](https://github.com/sitecore/content-sdk/commit/6f5bddd4d4ce0968a6d6b6d53d0aea1d6db9d5d0))

### Patch Changes

- Apply stricter origin verifications for Design Library messages, limiting them to frame parent only. ([64a292f](https://github.com/sitecore/content-sdk/commit/64a292ff6cc33bcaa7a73fc54ec9b97e8ac8872a))
- Harden editing secret handling. An invalid editing secret no longer writes the sent or expected secret to debug logs. The message now points to the `SITECORE_EDITING_SECRET` environment variable on the editing host. The editing secret query parameter is also redacted from the request details logged when an editing render, FEAAS render, config or experimental features request starts. Editing and revalidate secrets are now compared in constant time (`crypto.timingSafeEqual`) to prevent timing attacks. ([ae8b737](https://github.com/sitecore/content-sdk/commit/ae8b73708863333e12f96bcac409715a63f7815b))
- Refresh headers for editing requests ([3f2b144](https://github.com/sitecore/content-sdk/commit/3f2b144eff6378753522f88f5ab3d4995912ab99))
- Remove `javascript:` URLs from `RichText` and from `Text` when `encode` is false, in React and in the Angular `*scRichText` and `*scText` directives. The surrounding HTML and text stay in place, and a removed URL is logged when the field renders. The Angular `*scLink` and `*scRouterLink` directives also omit `javascript:` hrefs, matching the React `Link` component. ([93d1a1b](https://github.com/sitecore/content-sdk/commit/93d1a1bd8edc0e5bc567d2bda99e8fa88b7e8859))

## 1.1.0

### Minor Changes

- [angular] llms.txt Support ([c7801c3](https://github.com/sitecore/content-sdk/commit/c7801c33fe661bb4b9b6f414c72a29794de8b26a))

  Added `createLlmsTxtMiddleware({ client, sites })`, an Express handler serving the llms.txt content managed via SitecoreAI for the site resolved by host name. The Angular template mounts it at `/llms.txt`.

- [angular] Metadata, Open Graph and Schema.org & JSON-LD Support ([c7801c3](https://github.com/sitecore/content-sdk/commit/c7801c33fe661bb4b9b6f414c72a29794de8b26a))

  - `@sitecore-content-sdk/content`: `resolvePageMetadataFields` (with `PageMetadataRouteFields` / `ResolvedPageMetadataFields`) moved from `@sitecore-content-sdk/nextjs` to `@sitecore-content-sdk/content/layout`, so every framework shares the same field-to-tag rules. `@sitecore-content-sdk/nextjs` keeps re-exporting `PageMetadataRouteFields`.
  - `@sitecore-content-sdk/angular`: added `PageMetadataService` + `<sc-page-meta-tags [route]>` (`<title>`, metadata and Open Graph `<meta>` tags via Angular's `Title`/`Meta` services) and `JsonLdSchemaService` + `<sc-json-ld-schema [page]>` (a single `<script type="application/ld+json">` in `<head>`, normal mode only). Re-exported the `PageMetadataFields`, `MetadataFields`, `OpenGraphFields`, `OpenGraphImageField(Value)` and `PageMetadataRouteFields` types.
  - Angular template: `LayoutComponent` renders both components; `RouteFields` extends `PageMetadataFields`.

- Add `sitecore-tools project experimental list` to show the experimental features available in the current Content SDK app. ([e1d0156](https://github.com/sitecore/content-sdk/commit/e1d01567743ba659061230b4c463eb068f9fd3da))
  The command reads the app's framework package (`@sitecore-content-sdk/nextjs` or `@sitecore-content-sdk/angular`) and prints each feature with its enabled status. Framework packages now export `experimentalFeaturesCatalog` from their `/experimental` entry.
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

### Patch Changes

- Expose `buildSitecoreItemCacheTag` since it is common to want cache GraphQL responses from Sitecore for a page. ([aafdea4](https://github.com/sitecore/content-sdk/commit/aafdea48268ff14c60c3419c32fb6aeb10a2b118))
- `<sc-placeholder-metadata>` now renders with `display: contents`, so components inside a placeholder lay out correctly in flex and grid containers in editing mode. ([0356f0f](https://github.com/sitecore/content-sdk/commit/0356f0f053fb300f84eda3078cc81874eba59bc8))

  The wrapper element that emits the Sitecore chrome markers had no styles and therefore rendered as `display: inline`. Inside a flex or grid parent, the wrapper became the flex/grid item instead of the component, so the component's own layout styles (e.g. `display: block`, flex sizing) no longer applied to the parent layout and the page looked different in the Pages editor than in the published site.

## 1.0.1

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

## 1.0.0

### Major Changes

- Use CSDK_PUBLIC_DEFAULT_SITE_NAME variable instead of CSDK_PUBLIC_SITECORE_DEFAULT_SITE, aligning names across frameworks ([ccaa42f](https://github.com/sitecore/content-sdk/commit/ccaa42fb0ef4df028b4e3a0cdf13355c3673c639))
  - When upgrading from your pre-release Angular app, please ensure you use `CSDK_PUBLIC_DEFAULT_SITE_NAME` and `CSDK_PUBLIC_DEFAULT_LANGUAGE` across your deployments
  - Check the updated `env.example` in the latest available Angular sample for the up-to-date list of available environnment variables

### Minor Changes

- Pass the page language to Sitecore Forms to support new multilingual form versions. ([fa0496c](https://github.com/sitecore/content-sdk/commit/fa0496c6ff6f86b0a1256461d585a8535456bf38))
- Design Studio support: ([b43b89c](https://github.com/sitecore/content-sdk/commit/b43b89c4517d088086fb9ff5cb80c35197e4d46f))
  - Adds a `design-library` component
  - Adds `library` and `library-medatada` modes support - preview existing and codegenerated components.
  - Implementation hangs on `import-map` (generated at build time) and a component factory to render components at runtime.
  - `DESIGN_LIBRARY_IMPORT_MAP` injections token provides a Promise to lazy load import map. `DESIGN_LIBRARY_COMPONENT_FACTORY` injection token provides the factory and allows overriding it.
- [experimental] Add experimental features visibility API shared across frameworks. Types/utils live in `@sitecore-content-sdk/content`; each framework package owns its `experimental.json` catalog. Next.js and Angular expose editing-secret protected endpoints, wired in all Next.js templates and the Angular server. ([b4fad5b](https://github.com/sitecore/content-sdk/commit/b4fad5bfdcf00eb3138cebc08959d248545d0a22))
- Code extraction support for Angular CSDK ([23c9158](https://github.com/sitecore/content-sdk/commit/23c9158a9fae985d2aaa32ec807904acdf22d6e7))
- [Design Studio] Import map generation ([1f90cbe](https://github.com/sitecore/content-sdk/commit/1f90cbe6031b31512cfc4f80ee1b4f04284b0ee3))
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

### Patch Changes

- [experimental] Add a global env switch for experimental features. ([c9c8d1c](https://github.com/sitecore/content-sdk/commit/c9c8d1c0cd9bd014c418f5695be825137a97e6ba))

  Experimental feature status now treats the app-level `CSDK_GLOBAL_EXPERIMENTAL_FEATURES_ENABLED` as a global enable switch. When the global switch is off, feature status falls back to individual feature env vars. The shared experimental helpers expose the global env var constant (`CSDK_GLOBAL_EXPERIMENTAL_FEATURES_FLAG`) and helper, and starter env examples document how to enable experimental features during development.

- Apply pascalCase transformation for component map entries at framework level ([8eb01ef](https://github.com/sitecore/content-sdk/commit/8eb01ef1062b410d0a689de49635870a3d3afbde))
- [bug] Fix unicode path routing producing 404 ([fbd07f4](https://github.com/sitecore/content-sdk/commit/fbd07f45d77bcc00772e33d09bde850e688b09b2))

## 0.2.0

### Minor Changes

- Add loader prefetch for `scRouterLink`/`scRichText` links, so route data is already loaded by the time a user navigates. ([84866de](https://github.com/sitecore/content-sdk/commit/84866ded66f6f8f69e7f007b2311494e086b493b))

  Controlled per-link via each directive's `prefetch` input, or globally via `sitecore.config`'s `angular.linkPrefetch`:

  - `'eager'` (default) — prefetch as soon as the link renders.
  - `'hover'` — defer prefetching until the pointer dwells on the link for `angular.linkPrefetch.delayMs` (default 100ms).
  - `'off'` — never prefetch.

- Support optional `sc_previewTime` on the Angular editing render endpoint for time-based Edge preview. ([8b18c6e](https://github.com/sitecore/content-sdk/commit/8b18c6e6c2cc3546028f5408655ca263435d7507))
- Bot tracking support for Angular ([4c907d5](https://github.com/sitecore/content-sdk/commit/4c907d5f6aac9870a7c40fd993f1f70ddce4802f))
  - Expose `createBotTrackingMiddleware` function that creates an Express middleware for identifying bot requests
- SXA Redirects support in Angular ([07c6169](https://github.com/sitecore/content-sdk/commit/07c6169d94098a2bc2f491ef61de4d253b52b098))

### Patch Changes

- [Chore] Cleanup demo code ([758194c](https://github.com/sitecore/content-sdk/commit/758194c5352b02735bc7dfd29f021597ce763889))

## 0.1.0

### Minor Changes

- Inital Angular support for Content SDK and Sitecore AI ([a453633](https://github.com/sitecore/content-sdk/commit/a45363382ef21e6ca947808e5b980aa4f1721e36))
  - Basic rendering and skate-park sample app
  - Internalization
  - Multisite
  - Personalization and analytics page view events support
  - Stale-while-revalidate data caching (find more in documentation)
  - Editing and Preview
  - Sitemap and robots.txt enpoints support
  - Component-level Angular guards

### Patch Changes

- Correct siteName resolution in preview mode ([a453633](https://github.com/sitecore/content-sdk/commit/a45363382ef21e6ca947808e5b980aa4f1721e36))
- Fix preview detection, rely on headers instead of cookies for preview ([a453633](https://github.com/sitecore/content-sdk/commit/a45363382ef21e6ca947808e5b980aa4f1721e36))
