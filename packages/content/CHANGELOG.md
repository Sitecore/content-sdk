# @sitecore-content-sdk/content

## 2.5.0

### Minor Changes

- Allow Design Studio code extraction on any build platform. `extractFiles()` accepts a new `enabled` option (`boolean | (() => boolean)`) that replaces the built-in deploy context detection, so code extraction can run on self-hosted CI/CD such as Azure DevOps, GitHub Actions or Jenkins, or be turned off explicitly, e.g. `extractFiles({ enabled: process.env.CI === 'true' })`. When `enabled` is not set, behavior is unchanged: extraction runs only on SitecoreAI Deploy, Vercel and Netlify builds. Sitecore config option `disableCodeGeneration` still takes precedence. `customValidateDeployContext` is deprecated in favor of `enabled`. ([f9db5f3](https://github.com/sitecore/content-sdk/commit/f9db5f3451cb95114e777724236aa897fcbb0783))
- Share cache-tag naming and Experience Edge webhook parsing from `@sitecore-content-sdk/content/cache`, so Next.js and Angular call one implementation instead of keeping separate copies. ([f81eea6](https://github.com/sitecore/content-sdk/commit/f81eea6062d09159d530ff45bf5cf78c4e90999c))
- `multisite.useQueryResolution` controls whether the `sc_site` query parameter is honored for the current request. It defaults to enabled, so existing `?sc_site=` behavior is unchanged. Set it to `() => false` to ignore the query. Resolution then continues as usual: the `sc_site` cookie when `useCookieResolution` allows it, then the hostname. When `useCookieResolution` returns true, the query is still honored. ([157dbfb](https://github.com/sitecore/content-sdk/commit/157dbfb7bd9ccf89ea1543033306d1847ebcc2ea))
- minor `@sitecore-content-sdk/core` dependency update:
  - Add package capability exports and build-time capability discovery. Generated application metadata
    now includes the capabilities supported and used by the application, and editing configuration
    endpoints expose the resolved capability keys. ([e2bacaf](https://github.com/sitecore/content-sdk/commit/e2bacaf0f5c83b2db3fd8f4245136fda44d91dad))
  - `multisite.useQueryResolution` controls whether the `sc_site` query parameter is honored for the current request. It defaults to enabled, so existing `?sc_site=` behavior is unchanged. Set it to `() => false` to ignore the query. Resolution then continues as usual: the `sc_site` cookie when `useCookieResolution` allows it, then the hostname. When `useCookieResolution` returns true, the query is still honored. ([157dbfb](https://github.com/sitecore/content-sdk/commit/157dbfb7bd9ccf89ea1543033306d1847ebcc2ea))

### Patch Changes

- Fix for content-styles retrieval returning wrong results on subsequent calls ([fbfb7a2](https://github.com/sitecore/content-sdk/commit/fbfb7a2b89a7c2bd2f7bcc806881cf5cf5ac6098))

## 2.4.1

### Patch Changes

- Apply stricter origin verifications for Design Library messages, limiting them to frame parent only. ([64a292f](https://github.com/sitecore/content-sdk/commit/64a292ff6cc33bcaa7a73fc54ec9b97e8ac8872a))
- Harden editing secret handling. An invalid editing secret no longer writes the sent or expected secret to debug logs. The message now points to the `SITECORE_EDITING_SECRET` environment variable on the editing host. The editing secret query parameter is also redacted from the request details logged when an editing render, FEAAS render, config or experimental features request starts. Editing and revalidate secrets are now compared in constant time (`crypto.timingSafeEqual`) to prevent timing attacks. ([ae8b737](https://github.com/sitecore/content-sdk/commit/ae8b73708863333e12f96bcac409715a63f7815b))
- `LayoutService` now passes `site`, `routePath` and `language` to the layout query as GraphQL variables, so a route path from the request URL can no longer change the query. URLs with characters such as `"`, `\` or line breaks now resolve to a not-found page instead of an HTTP 500. A custom `layout.formatLayoutQuery` now gets its values escaped for use inside a double-quoted GraphQL string. ([00bd8ba](https://github.com/sitecore/content-sdk/commit/00bd8ba9ea8ecd0ce980d235e0b6e0f7f1da8028))
- URL-encode the form ID in `getEdgeProxyFormsUrl` so a `FormId` containing `/`, `?` or `#` can no longer change the Edge Forms request path or query. Empty or dot-only form IDs (`.`, `..`) are rejected. ([0089797](https://github.com/sitecore/content-sdk/commit/0089797776b3993256423287e3b789d0c933f12d))

## 2.4.0

### Minor Changes

- [angular] Metadata, Open Graph and Schema.org & JSON-LD Support ([c7801c3](https://github.com/sitecore/content-sdk/commit/c7801c33fe661bb4b9b6f414c72a29794de8b26a))

  - `@sitecore-content-sdk/content`: `resolvePageMetadataFields` (with `PageMetadataRouteFields` / `ResolvedPageMetadataFields`) moved from `@sitecore-content-sdk/nextjs` to `@sitecore-content-sdk/content/layout`, so every framework shares the same field-to-tag rules. `@sitecore-content-sdk/nextjs` keeps re-exporting `PageMetadataRouteFields`.
  - `@sitecore-content-sdk/angular`: added `PageMetadataService` + `<sc-page-meta-tags [route]>` (`<title>`, metadata and Open Graph `<meta>` tags via Angular's `Title`/`Meta` services) and `JsonLdSchemaService` + `<sc-json-ld-schema [page]>` (a single `<script type="application/ld+json">` in `<head>`, normal mode only). Re-exported the `PageMetadataFields`, `MetadataFields`, `OpenGraphFields`, `OpenGraphImageField(Value)` and `PageMetadataRouteFields` types.
  - Angular template: `LayoutComponent` renders both components; `RouteFields` extends `PageMetadataFields`.

- Avoid throwing errors in scClient calls when context ID in browser is missing. ([5184ea7](https://github.com/sitecore/content-sdk/commit/5184ea7a4b946180169da0d19c7f8f7d61b0c8ec))
  - Replaces the GraphQL client used by scClient with no-op fallback in browser context, when public content ID is missing, preventing `getPage()`, `getDictionary()` and other GraphQL-bound method from throwing.
  - Adds a guard into `getHeadLinks()` call to return empty results when client context ID is missing, instead of throwing an error.
  - Client Context ID becomes required for rendering head links.
- Apply `rewriteMediaUrls` to `SitecoreClient.getData` results so custom Experience Edge hostnames are rewritten in component GraphQL data. ([5509bcd](https://github.com/sitecore/content-sdk/commit/5509bcddfb4134f289ce04760ee3a119d66b3d04))
- Schema.org & JSON-LD Support ([b858df1](https://github.com/sitecore/content-sdk/commit/b858df1f6f27c4f7a00a2d33c81c5e5233790233))

### Patch Changes

- Send the Sitecore Context ID for Forms in the `x-sitecore-contextid` header instead of the query string, and use the public/client context ID for stylesheet `<link>` URLs so the server context ID is not rendered in page markup. ([a8a17de](https://github.com/sitecore/content-sdk/commit/a8a17de670f6378fa21e08a9c76841c041afb7fd))
- Silence import-map codegen warnings for non-JS asset imports such as SCSS modules, SVGs, and images. Unresolved JavaScript and TypeScript modules still warn. ([08d0014](https://github.com/sitecore/content-sdk/commit/08d0014b541d19ec57e8f671e786634f43eef2e8))

## 2.3.1

### Patch Changes

- Fixed `next dev --webpack` / `next build --webpack` failing with `UnhandledSchemeError` for ([153a804](https://github.com/sitecore/content-sdk/commit/153a804dcbabe3b52165f62332fb6d61d99b1ffe))
  `node:events` when the generated `.sitecore/import-map.ts` imported `combineImportEntries`.

  `content/tools` stays the browser-safe entry for that helper. Pure component-map helpers now live
  apart from `glob`, and the Node-only `prepareComponentsForMap` / `buildComponentMapContent`
  helpers (which depend on `path`) are exported from `content/node-tools`.

## 2.3.0

### Minor Changes

- Pass the page language to Sitecore Forms to support new multilingual form versions. ([fa0496c](https://github.com/sitecore/content-sdk/commit/fa0496c6ff6f86b0a1256461d585a8535456bf38))
- Add metadata and Open Graph tags to the NextJs scaffolding templates ([914f94a](https://github.com/sitecore/content-sdk/commit/914f94abd5c6f509caaa2c6e19c9dbbdf6bca65d))
- [experimental] Add a global env switch for experimental features. ([c9c8d1c](https://github.com/sitecore/content-sdk/commit/c9c8d1c0cd9bd014c418f5695be825137a97e6ba))

  Experimental feature status now treats the app-level `CSDK_GLOBAL_EXPERIMENTAL_FEATURES_ENABLED` as a global enable switch. When the global switch is off, feature status falls back to individual feature env vars. The shared experimental helpers expose the global env var constant (`CSDK_GLOBAL_EXPERIMENTAL_FEATURES_FLAG`) and helper, and starter env examples document how to enable experimental features during development.

- [experimental] Add experimental features visibility API shared across frameworks. Types/utils live in `@sitecore-content-sdk/content`; each framework package owns its `experimental.json` catalog. Next.js and Angular expose editing-secret protected endpoints, wired in all Next.js templates and the Angular server. ([b4fad5b](https://github.com/sitecore/content-sdk/commit/b4fad5bfdcf00eb3138cebc08959d248545d0a22))
- Treat Layout Service `isContentResolved` as datasource validity in `withDatasourceCheck()` ([afdfd19](https://github.com/sitecore/content-sdk/commit/afdfd1979b6ab6fba690d64bcf17ea29b4d851bb))

  - `ComponentRendering` now includes optional `isContentResolved` from the layout `rendered` JSON
  - When `isContentResolved` is `false`, `withDatasourceCheck()` uses the existing missing-datasource fallback
  - When the property is omitted or `true`, existing behavior is unchanged

- Use CSDK_PUBLIC_DEFAULT_SITE_NAME variable instead of CSDK_PUBLIC_SITECORE_DEFAULT_SITE, aligning names across frameworks ([ccaa42f](https://github.com/sitecore/content-sdk/commit/ccaa42fb0ef4df028b4e3a0cdf13355c3673c639))
  - When upgrading from your pre-release Angular app, please ensure you use `CSDK_PUBLIC_DEFAULT_SITE_NAME` and `CSDK_PUBLIC_DEFAULT_LANGUAGE` across your deployments
  - Check the updated `env.example` in the latest available Angular sample for the up-to-date list of available environnment variables
- Add support of llms txt for all next apps through api routes. ([d2b0a9f](https://github.com/sitecore/content-sdk/commit/d2b0a9ffcd19364330158edd407f2f3e8df68565))

### Patch Changes

- [Design Library] Compatibility refactor for Angular ([b43b89c](https://github.com/sitecore/content-sdk/commit/b43b89c4517d088086fb9ff5cb80c35197e4d46f))
- Resolve FEaaS/BYOC stylesheet links against the configured Edge URL (framework-wide). App Router only: drop `precedence="high"` so styles apply instead of preload. ([16e405f](https://github.com/sitecore/content-sdk/commit/16e405f3667f5f05e5fd97b8174bd2b99de45db6))
- Ensure more strict variant filtering in getComponentList calls ([1f90cbe](https://github.com/sitecore/content-sdk/commit/1f90cbe6031b31512cfc4f80ee1b4f04284b0ee3))
- Code extraction support for Angular CSDK ([23c9158](https://github.com/sitecore/content-sdk/commit/23c9158a9fae985d2aaa32ec807904acdf22d6e7))
- Revert to using the unmodified file name as componentName in getComponentList ([8eb01ef](https://github.com/sitecore/content-sdk/commit/8eb01ef1062b410d0a689de49635870a3d3afbde))
- Ensure import map processes node modules with `exports` defined ([99809ba](https://github.com/sitecore/content-sdk/commit/99809bafe75cd59525023226061287a2ced48886))

## 2.2.2

### Patch Changes

- [SXA Redirects] Refactor redirects logic to be reusable across frameworks ([6f8e423](https://github.com/sitecore/content-sdk/commit/6f8e423028bdf8a74a2fc4b8cb084961d755b73f))
- Redirect Proxy not matching encoded URLs with unicode characters in Redirect Map ([6563736](https://github.com/sitecore/content-sdk/commit/6563736fb3fdcd5885f88fcfe20c15d0800efbd7))

## 2.2.1

### Patch Changes

- [Non breaking] Refactor config and some component logic to be framework reusable ([a453633](https://github.com/sitecore/content-sdk/commit/a45363382ef21e6ca947808e5b980aa4f1721e36))
- Fix build failure when `disableCodeGeneration: true` by writing empty import maps during codegen and defaulting `loadImportMap` to `noopLoadImportMap` when the prop is omitted. ([13f41bd](https://github.com/sitecore/content-sdk/commit/13f41bd2e6c114594096dffe00abf9fcf456f19f))
- [Chore] Change the exports order of `types` in package.json to prevent Angular compiler warnings ([a453633](https://github.com/sitecore/content-sdk/commit/a45363382ef21e6ca947808e5b980aa4f1721e36))

## 2.2.0

### Minor Changes

- Support Draft Components ([a1d3798](https://github.com/sitecore/content-sdk/commit/a1d379868299122f98c2bf8e4536466d377703b7))

### Patch Changes

- Personalize hide component does not work properly in edit in case of nested personalization ([77825b9](https://github.com/sitecore/content-sdk/commit/77825b9deac7ebde4022f21ad02170354dd2da15))
- Return empty app-router static params when `generateStaticPaths` is false (standard app-router template). Only prepend the configured default site to `sites.json` when `defaultSite` is explicitly set. Cache-components OSR template uses a build-validation site placeholder (`_DEFAULT_`) in `generateStaticParams` when path generation is off so `next build` succeeds without Edge or CMS content. ([2bff473](https://github.com/sitecore/content-sdk/commit/2bff473046a060366910aa0397f8f2e70caf088d))
- Fix imageParams breaking preview context images. Preview authentication parameters (ttc, tt, hash) were being stripped when imageParams were applied, causing images to fail loading. These parameters are now preserved in the required params list. ([3dc5fa6](https://github.com/sitecore/content-sdk/commit/3dc5fa6a9ffea34ed539648d3e2e8ac2ce4bf5a4))
- [content] Fix fallback URL in Sitemapindex ([9d576f7](https://github.com/sitecore/content-sdk/commit/9d576f78e5d0026edc36b285187360ab244a5a41))
- [core][content] Replace `url-parse` with the WHATWG `URL` API in the GraphQL client and media URL helpers to avoid Node `DEP0169` / legacy URL parsing warnings. ([c50ffd7](https://github.com/sitecore/content-sdk/commit/c50ffd7c4f7e7995d1145f8a5659acb6ed683eab))
- [content] Fix build crash and normalize DetailedRenderingParams object values for `Styles`, `CSSStyles`, `LibraryId`, and `GridParameters` rendering params ([562866b](https://github.com/sitecore/content-sdk/commit/562866b0bbceb24a31bcd9726c6f74285b50c01d))
- Fix personalization resolution in Edit Mode and Preview Mode by sending the `sc_variant` header to the Preview GraphQL API so API resolves the active variant server-side, instead of relying on sdk `experiences` filtering. ([858afaf](https://github.com/sitecore/content-sdk/commit/858afaf01a974e0a9c38f2e5c3bd6506458f062b))
- Support time-based preview via sc_previewTime query parameter. The editing render endpoint now accepts an optional sc_previewTime query parameter and forwards it as a header to Edge Preview GraphQL, enabling calendar-based content validation at specific future dates. ([7b3b3f3](https://github.com/sitecore/content-sdk/commit/7b3b3f30369cf56f5de19926b02ee549d98a34dc))
- Upgrade glob dependency from deprecated v11 to v13 to resolve security vulnerabilities (CVE-2025-64756) ([debe2bd](https://github.com/sitecore/content-sdk/commit/debe2bd42d32c053245463d40ceb5cb4e1f31690))
