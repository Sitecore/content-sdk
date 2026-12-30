# create-content-sdk-app

## 2.4.4

### Patch Changes

- Support BYOC components with a `url` data source when Next.js Cache Components is enabled. With `componentMap.cacheComponents: true` in `sitecore.cli.config.ts`, `generate-map` now registers `BYOCCacheComponentsServerWrapper` for `BYOCWrapper`. When `ComponentDataOverride` defines a data source with a `url`, the component fetches its data at request time behind `<Suspense>` while the rest of the page stays prerendered. BYOC components with no data source or inline data are still prerendered. Existing Cache Components apps get the fix on the next `generate-map` run. `hasBYOCDataSourceRequest`, `fetchBYOCComponentServerProps` and `BYOCServerWrapperProps` are now exported from `@sitecore-content-sdk/nextjs`. An invalid `ComponentDataOverride` JSON no longer throws in `fetchBYOCComponentServerProps`: an error is logged and the BYOC component renders without fetched data. ([46d052b](https://github.com/sitecore/content-sdk/commit/46d052bea460fd3da278abf86453005b33e15ed7))
- Set `partialPrefetching: false` in the Cache Components template, so Next.js no longer warns that the option is missing. Prefetching behavior does not change. ([cd1fa31](https://github.com/sitecore/content-sdk/commit/cd1fa313a04675802efe4a7a8935d6d698cda7d6))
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

- [App Router] Use the editing language as the route locale in editing and preview ([6afcb43](https://github.com/sitecore/content-sdk/commit/6afcb43ddaeb5f0df25dc81ae97ffb72c7c9ac3b))

  `LocaleProxy` now uses the editing language (`sc_lang`) when the path has no locale, matched case-insensitively to the configured locales, and only on preview requests. The editing language must be listed in `routing.locales`. In the `nextjs-app-router` and `nextjs-app-router-cache-components` templates, `Page` and `generateMetadata` share one cached page-data helper, so the title matches the rendered preview page and preview is requested once.

- [nextjs][nextjs-app-router][nextjs-app-router-cache-components][angular] Remove deprecated `baseUrl` from the starter tsconfigs. Next.js starters use relative `paths`, `moduleResolution: "bundler"`, `jsx: "react-jsx"`, and `target: "ES2017"`. ([b267d51](https://github.com/sitecore/content-sdk/commit/b267d512075d5685634e3a174205255769ca3d1c))
- [nextjs-app-router][nextjs-app-router-cache-components] Set `<html lang>` from the route locale instead of hardcoding `en`. ([6dbc8e6](https://github.com/sitecore/content-sdk/commit/6dbc8e69894a90d8af290864d7c54b64ecbb4c9d))

  The root and site layouts stay in place. The root layout passes children through, and `src/app/[site]/[locale]/layout.tsx` renders `<html lang={locale}>`. Root `not-found.tsx` and `global-error.tsx` render their own `<html>` and `<body>` because those routes are not wrapped by the locale layout.

- Fix Cache Components template 404 rendering and require Next.js 16.5.3 or newer. ([7b5b37c](https://github.com/sitecore/content-sdk/commit/7b5b37c12986e022365e2439ef7a2824d8f7a357))
- Support FEaaS components when Next.js Cache Components is enabled. Set `componentMap.cacheComponents: true` in `sitecore.cli.config.ts` and `generate-map` registers `FEaaSCacheComponentsServerWrapper`, which renders FEaaS at request time behind Suspense while the rest of the page stays cached. The Cache Components template sets this flag. Existing Cache Components apps should add it on upgrade. The built-in `FEaaSServerWrapper` is unchanged. ([d7a3c5a](https://github.com/sitecore/content-sdk/commit/d7a3c5aad0610817ec39a8d7adbdbdc09d785aad))
- minor `@sitecore-content-sdk/angular` dependency update:
  - Add package capability exports and build-time capability discovery. Generated application metadata
    now includes the capabilities supported and used by the application, and editing configuration
    endpoints expose the resolved capability keys. ([e2bacaf](https://github.com/sitecore/content-sdk/commit/e2bacaf0f5c83b2db3fd8f4245136fda44d91dad))
  - `multisite.useQueryResolution` controls whether the `sc_site` query parameter is honored for the current request. It defaults to enabled, so existing `?sc_site=` behavior is unchanged. Set it to `() => false` to ignore the query. Resolution then continues as usual: the `sc_site` cookie when `useCookieResolution` allows it, then the hostname. When `useCookieResolution` returns true, the query is still honored. ([157dbfb](https://github.com/sitecore/content-sdk/commit/157dbfb7bd9ccf89ea1543033306d1847ebcc2ea))
- minor `@sitecore-content-sdk/cli` dependency update:
  - Add package capability exports and build-time capability discovery. Generated application metadata
    now includes the capabilities supported and used by the application, and editing configuration
    endpoints expose the resolved capability keys. ([e2bacaf](https://github.com/sitecore/content-sdk/commit/e2bacaf0f5c83b2db3fd8f4245136fda44d91dad))
- minor `@sitecore-content-sdk/content` dependency update:
  - Allow Design Studio code extraction on any build platform. `extractFiles()` accepts a new `enabled` option (`boolean | (() => boolean)`) that replaces the built-in deploy context detection, so code extraction can run on self-hosted CI/CD such as Azure DevOps, GitHub Actions or Jenkins, or be turned off explicitly, e.g. `extractFiles({ enabled: process.env.CI === 'true' })`. When `enabled` is not set, behavior is unchanged: extraction runs only on SitecoreAI Deploy, Vercel and Netlify builds. Sitecore config option `disableCodeGeneration` still takes precedence. `customValidateDeployContext` is deprecated in favor of `enabled`. ([f9db5f3](https://github.com/sitecore/content-sdk/commit/f9db5f3451cb95114e777724236aa897fcbb0783))
  - Share cache-tag naming and Experience Edge webhook parsing from `@sitecore-content-sdk/content/cache`, so Next.js and Angular call one implementation instead of keeping separate copies. ([f81eea6](https://github.com/sitecore/content-sdk/commit/f81eea6062d09159d530ff45bf5cf78c4e90999c))
  - `multisite.useQueryResolution` controls whether the `sc_site` query parameter is honored for the current request. It defaults to enabled, so existing `?sc_site=` behavior is unchanged. Set it to `() => false` to ignore the query. Resolution then continues as usual: the `sc_site` cookie when `useCookieResolution` allows it, then the hostname. When `useCookieResolution` returns true, the query is still honored. ([157dbfb](https://github.com/sitecore/content-sdk/commit/157dbfb7bd9ccf89ea1543033306d1847ebcc2ea))
- minor `@sitecore-content-sdk/core` dependency update:
  - Add package capability exports and build-time capability discovery. Generated application metadata
    now includes the capabilities supported and used by the application, and editing configuration
    endpoints expose the resolved capability keys. ([e2bacaf](https://github.com/sitecore/content-sdk/commit/e2bacaf0f5c83b2db3fd8f4245136fda44d91dad))
  - `multisite.useQueryResolution` controls whether the `sc_site` query parameter is honored for the current request. It defaults to enabled, so existing `?sc_site=` behavior is unchanged. Set it to `() => false` to ignore the query. Resolution then continues as usual: the `sc_site` cookie when `useCookieResolution` allows it, then the hostname. When `useCookieResolution` returns true, the query is still honored. ([157dbfb](https://github.com/sitecore/content-sdk/commit/157dbfb7bd9ccf89ea1543033306d1847ebcc2ea))
- minor `@sitecore-content-sdk/nextjs` dependency update:

  - Support BYOC components with a `url` data source when Next.js Cache Components is enabled. With `componentMap.cacheComponents: true` in `sitecore.cli.config.ts`, `generate-map` now registers `BYOCCacheComponentsServerWrapper` for `BYOCWrapper`. When `ComponentDataOverride` defines a data source with a `url`, the component fetches its data at request time behind `<Suspense>` while the rest of the page stays prerendered. BYOC components with no data source or inline data are still prerendered. Existing Cache Components apps get the fix on the next `generate-map` run. `hasBYOCDataSourceRequest`, `fetchBYOCComponentServerProps` and `BYOCServerWrapperProps` are now exported from `@sitecore-content-sdk/nextjs`. An invalid `ComponentDataOverride` JSON no longer throws in `fetchBYOCComponentServerProps`: an error is logged and the BYOC component renders without fetched data. ([46d052b](https://github.com/sitecore/content-sdk/commit/46d052bea460fd3da278abf86453005b33e15ed7))
  - Add package capability exports and build-time capability discovery. Generated application metadata
    now includes the capabilities supported and used by the application, and editing configuration
    endpoints expose the resolved capability keys. ([e2bacaf](https://github.com/sitecore/content-sdk/commit/e2bacaf0f5c83b2db3fd8f4245136fda44d91dad))
  - `multisite.useQueryResolution` controls whether the `sc_site` query parameter is honored for the current request. It defaults to enabled, so existing `?sc_site=` behavior is unchanged. Set it to `() => false` to ignore the query. Resolution then continues as usual: the `sc_site` cookie when `useCookieResolution` allows it, then the hostname. When `useCookieResolution` returns true, the query is still honored. ([157dbfb](https://github.com/sitecore/content-sdk/commit/157dbfb7bd9ccf89ea1543033306d1847ebcc2ea))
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

  - Support FEaaS components when Next.js Cache Components is enabled. Set `componentMap.cacheComponents: true` in `sitecore.cli.config.ts` and `generate-map` registers `FEaaSCacheComponentsServerWrapper`, which renders FEaaS at request time behind Suspense while the rest of the page stays cached. The Cache Components template sets this flag. Existing Cache Components apps should add it on upgrade. The built-in `FEaaSServerWrapper` is unchanged. ([d7a3c5a](https://github.com/sitecore/content-sdk/commit/d7a3c5aad0610817ec39a8d7adbdbdc09d785aad))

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

## 2.4.3

### Patch Changes

- [nextjs-app-router][nextjs-app-router-cache-components] Fix `global-error.tsx` pulling the server component map into the client bundle. ([ec284dd](https://github.com/sitecore/content-sdk/commit/ec284dd233687a6959ac400bb87646c132ccf4cb))

  `global-error.tsx` is a Client Component, but it imported `src/Layout`, which uses `.sitecore/component-map`. As a result, all server components (including `'use cache'` and `server-only` code) were compiled for the client. It now renders the 500 page with `src/Layout.client.tsx`, which uses `.sitecore/component-map.client`. Header, main, and footer markup is shared through `src/LayoutPlaceholders.tsx`. Only client components are rendered on the 500 page.

  Existing apps can apply the same change to `src/Layout.tsx`, `src/LayoutPlaceholders.tsx`, `src/Layout.client.tsx`, and `src/app/global-error.tsx`.

- minor `@sitecore-content-sdk/angular` dependency update:
  - Ensure a separation of client and server (node-related) logic in default export path ([6f5bddd](https://github.com/sitecore/content-sdk/commit/6f5bddd4d4ce0968a6d6b6d53d0aea1d6db9d5d0))

## 2.4.2

### Patch Changes

- [angular] llms.txt Support ([c7801c3](https://github.com/sitecore/content-sdk/commit/c7801c33fe661bb4b9b6f414c72a29794de8b26a))

  Added `createLlmsTxtMiddleware({ client, sites })`, an Express handler serving the llms.txt content managed via SitecoreAI for the site resolved by host name. The Angular template mounts it at `/llms.txt`.

- [angular] Metadata, Open Graph and Schema.org & JSON-LD Support ([c7801c3](https://github.com/sitecore/content-sdk/commit/c7801c33fe661bb4b9b6f414c72a29794de8b26a))

  - `@sitecore-content-sdk/content`: `resolvePageMetadataFields` (with `PageMetadataRouteFields` / `ResolvedPageMetadataFields`) moved from `@sitecore-content-sdk/nextjs` to `@sitecore-content-sdk/content/layout`, so every framework shares the same field-to-tag rules. `@sitecore-content-sdk/nextjs` keeps re-exporting `PageMetadataRouteFields`.
  - `@sitecore-content-sdk/angular`: added `PageMetadataService` + `<sc-page-meta-tags [route]>` (`<title>`, metadata and Open Graph `<meta>` tags via Angular's `Title`/`Meta` services) and `JsonLdSchemaService` + `<sc-json-ld-schema [page]>` (a single `<script type="application/ld+json">` in `<head>`, normal mode only). Re-exported the `PageMetadataFields`, `MetadataFields`, `OpenGraphFields`, `OpenGraphImageField(Value)` and `PageMetadataRouteFields` types.
  - Angular template: `LayoutComponent` renders both components; `RouteFields` extends `PageMetadataFields`.

- Schema.org & JSON-LD Support ([b858df1](https://github.com/sitecore/content-sdk/commit/b858df1f6f27c4f7a00a2d33c81c5e5233790233))
- Enable Turbopack support for the component props loader in the Next.js Pages Router template, so `getComponentServerProps` is stripped from client bundles. Also fix the loader's package export path and make the webpack rule work on all platforms. ([f0d8e2f](https://github.com/sitecore/content-sdk/commit/f0d8e2f2a4d2702c275ba74dc0030e61bf69fd01))
- [nextjs] Cache Components template: the `getSitecorePage`, `getSitecoreErrorPage` and `getSitecoreDictionary` cache helpers now call `cacheLife('default')` explicitly, as Next.js recommends for every `use cache` scope. Behavior is unchanged (`default` is the implicit profile), but the cache lifetime is now visible at the call site. Change the profile there to tune how long Sitecore content stays cached. ([ee7d15f](https://github.com/sitecore/content-sdk/commit/ee7d15fb7ff51ecf52f6c48a5dd927ab6855f385))
- Fix `403 Forbidden` for `public` folder static files (e.g. `.svg`, `.woff2`) in Pages Builder editing mode. `PreviewProxy` now skips known static asset extensions, and the template `proxy.ts` matcher excludes them. ([39e7906](https://github.com/sitecore/content-sdk/commit/39e7906136a3f4d536b6cf742452481a0c9b6957))
- Add `@sitecore-content-sdk/personalize` to the Next.js Pages Router template dependencies. Yarn does not install missing peers, so a Pages Router app built with Yarn could not resolve the package and omitted it from `.sitecore/metadata.json`. ([16c65a2](https://github.com/sitecore/content-sdk/commit/16c65a296cb6c3751cf2bd6cd678c6ae93f8c499))
- minor `@sitecore-content-sdk/angular` dependency update:

  - [angular] llms.txt Support

  Added `createLlmsTxtMiddleware({ client, sites })`, an Express handler serving the llms.txt content managed via SitecoreAI for the site resolved by host name. The Angular template mounts it at `/llms.txt`. ([c7801c3](https://github.com/sitecore/content-sdk/commit/c7801c33fe661bb4b9b6f414c72a29794de8b26a))

  - [angular] Metadata, Open Graph and Schema.org & JSON-LD Support

  - `@sitecore-content-sdk/content`: `resolvePageMetadataFields` (with `PageMetadataRouteFields` / `ResolvedPageMetadataFields`) moved from `@sitecore-content-sdk/nextjs` to `@sitecore-content-sdk/content/layout`, so every framework shares the same field-to-tag rules. `@sitecore-content-sdk/nextjs` keeps re-exporting `PageMetadataRouteFields`.
  - `@sitecore-content-sdk/angular`: added `PageMetadataService` + `<sc-page-meta-tags [route]>` (`<title>`, metadata and Open Graph `<meta>` tags via Angular's `Title`/`Meta` services) and `JsonLdSchemaService` + `<sc-json-ld-schema [page]>` (a single `<script type="application/ld+json">` in `<head>`, normal mode only). Re-exported the `PageMetadataFields`, `MetadataFields`, `OpenGraphFields`, `OpenGraphImageField(Value)` and `PageMetadataRouteFields` types.
  - Angular template: `LayoutComponent` renders both components; `RouteFields` extends `PageMetadataFields`. ([c7801c3](https://github.com/sitecore/content-sdk/commit/c7801c33fe661bb4b9b6f414c72a29794de8b26a))
    - Add `sitecore-tools project experimental list` to show the experimental features available in the current Content SDK app.
      The command reads the app's framework package (`@sitecore-content-sdk/nextjs` or `@sitecore-content-sdk/angular`) and prints each feature with its enabled status. Framework packages now export `experimentalFeaturesCatalog` from their `/experimental` entry. ([e1d0156](https://github.com/sitecore/content-sdk/commit/e1d01567743ba659061230b4c463eb068f9fd3da))

- minor `@sitecore-content-sdk/cli` dependency update:
  - Add `sitecore-tools project experimental list` to show the experimental features available in the current Content SDK app.
    The command reads the app's framework package (`@sitecore-content-sdk/nextjs` or `@sitecore-content-sdk/angular`) and prints each feature with its enabled status. Framework packages now export `experimentalFeaturesCatalog` from their `/experimental` entry. ([e1d0156](https://github.com/sitecore/content-sdk/commit/e1d01567743ba659061230b4c463eb068f9fd3da))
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

- minor `@sitecore-content-sdk/nextjs` dependency update:
  - Add `sitecore-tools project experimental list` to show the experimental features available in the current Content SDK app.
    The command reads the app's framework package (`@sitecore-content-sdk/nextjs` or `@sitecore-content-sdk/angular`) and prints each feature with its enabled status. Framework packages now export `experimentalFeaturesCatalog` from their `/experimental` entry. ([e1d0156](https://github.com/sitecore/content-sdk/commit/e1d01567743ba659061230b4c463eb068f9fd3da))
  - Schema.org & JSON-LD Support ([b858df1](https://github.com/sitecore/content-sdk/commit/b858df1f6f27c4f7a00a2d33c81c5e5233790233))
- minor `@sitecore-content-sdk/react` dependency update:
  - Schema.org & JSON-LD Support ([b858df1](https://github.com/sitecore/content-sdk/commit/b858df1f6f27c4f7a00a2d33c81c5e5233790233))

## 2.4.1

### Patch Changes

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

## 2.4.0

### Minor Changes

- [Angular] Transform sample to minimal template and add LLM helper files ([0c4a8c7](https://github.com/sitecore/content-sdk/commit/0c4a8c787ed4dbcd40afe865a25275812940c555))

### Patch Changes

- Resolve FEaaS/BYOC stylesheet links against the configured Edge URL (framework-wide). App Router only: drop `precedence="high"` so styles apply instead of preload. ([16e405f](https://github.com/sitecore/content-sdk/commit/16e405f3667f5f05e5fd97b8174bd2b99de45db6))
- Add metadata and Open Graph tags to the NextJs scaffolding templates ([914f94a](https://github.com/sitecore/content-sdk/commit/914f94abd5c6f509caaa2c6e19c9dbbdf6bca65d))
- [experimental] Add a global env switch for experimental features. ([c9c8d1c](https://github.com/sitecore/content-sdk/commit/c9c8d1c0cd9bd014c418f5695be825137a97e6ba))

  Experimental feature status now treats the app-level `CSDK_GLOBAL_EXPERIMENTAL_FEATURES_ENABLED` as a global enable switch. When the global switch is off, feature status falls back to individual feature env vars. The shared experimental helpers expose the global env var constant (`CSDK_GLOBAL_EXPERIMENTAL_FEATURES_FLAG`) and helper, and starter env examples document how to enable experimental features during development.

- [experimental] Add experimental features visibility API shared across frameworks. Types/utils live in `@sitecore-content-sdk/content`; each framework package owns its `experimental.json` catalog. Next.js and Angular expose editing-secret protected endpoints, wired in all Next.js templates and the Angular server. ([b4fad5b](https://github.com/sitecore/content-sdk/commit/b4fad5bfdcf00eb3138cebc08959d248545d0a22))
- Add support of llms txt for all next apps through api routes. ([d2b0a9f](https://github.com/sitecore/content-sdk/commit/d2b0a9ffcd19364330158edd407f2f3e8df68565))
- [Angular] Use import-map generation ([1f90cbe](https://github.com/sitecore/content-sdk/commit/1f90cbe6031b31512cfc4f80ee1b4f04284b0ee3))
- [Angular] Add healthz endpoint to default sample ([ccaa42f](https://github.com/sitecore/content-sdk/commit/ccaa42fb0ef4df028b4e3a0cdf13355c3673c639))
- major `@sitecore-content-sdk/angular` dependency update:
  - Use CSDK_PUBLIC_DEFAULT_SITE_NAME variable instead of CSDK_PUBLIC_SITECORE_DEFAULT_SITE, aligning names across frameworks
  - When upgrading from your pre-release Angular app, please ensure you use `CSDK_PUBLIC_DEFAULT_SITE_NAME` and `CSDK_PUBLIC_DEFAULT_LANGUAGE` across your deployments
  - Check the updated `env.example` in the latest available Angular sample for the up-to-date list of available environnment variables ([ccaa42f](https://github.com/sitecore/content-sdk/commit/ccaa42fb0ef4df028b4e3a0cdf13355c3673c639))
- minor `@sitecore-content-sdk/angular` dependency update:
  - Pass the page language to Sitecore Forms to support new multilingual form versions. ([fa0496c](https://github.com/sitecore/content-sdk/commit/fa0496c6ff6f86b0a1256461d585a8535456bf38))
  - Design Studio support:
  - Adds a `design-library` component
  - Adds `library` and `library-medatada` modes support - preview existing and codegenerated components.
  - Implementation hangs on `import-map` (generated at build time) and a component factory to render components at runtime.
  - `DESIGN_LIBRARY_IMPORT_MAP` injections token provides a Promise to lazy load import map. `DESIGN_LIBRARY_COMPONENT_FACTORY` injection token provides the factory and allows overriding it. ([b43b89c](https://github.com/sitecore/content-sdk/commit/b43b89c4517d088086fb9ff5cb80c35197e4d46f))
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

- minor `@sitecore-content-sdk/nextjs` dependency update:

  - Add metadata and Open Graph tags to the NextJs scaffolding templates ([914f94a](https://github.com/sitecore/content-sdk/commit/914f94abd5c6f509caaa2c6e19c9dbbdf6bca65d))
  - [experimental] Add a global env switch for experimental features.

  Experimental feature status now treats the app-level `CSDK_GLOBAL_EXPERIMENTAL_FEATURES_ENABLED` as a global enable switch. When the global switch is off, feature status falls back to individual feature env vars. The shared experimental helpers expose the global env var constant (`CSDK_GLOBAL_EXPERIMENTAL_FEATURES_FLAG`) and helper, and starter env examples document how to enable experimental features during development. ([c9c8d1c](https://github.com/sitecore/content-sdk/commit/c9c8d1c0cd9bd014c418f5695be825137a97e6ba))

  - [experimental] Add experimental features visibility API shared across frameworks. Types/utils live in `@sitecore-content-sdk/content`; each framework package owns its `experimental.json` catalog. Next.js and Angular expose editing-secret protected endpoints, wired in all Next.js templates and the Angular server. ([b4fad5b](https://github.com/sitecore/content-sdk/commit/b4fad5bfdcf00eb3138cebc08959d248545d0a22))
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

## 2.3.2

### Patch Changes

- Ensure correct cli package version for angular sample ([2dc64e6](https://github.com/sitecore/content-sdk/commit/2dc64e62333bc02156fe37ffdcae6ab8a71ff4cc))

## 2.3.1

### Patch Changes

- Resolve draft/preview before cached page lookup so Pages Editor works for non-default locales ([3a21c12](https://github.com/sitecore/content-sdk/commit/3a21c1285ac924b2e5a0de164e3e0443e587c7f7))
- Leverage `appLocalePrefix` config setting in AppRouter ensuring redirect locale handling works when LocaleProxy is removed (`x-sc-locale` is optional). ([e2bac91](https://github.com/sitecore/content-sdk/commit/e2bac910e40a6a22e8fa9fcb73f79f143a5fcf46))
- [Chore] Cleanup demo code ([758194c](https://github.com/sitecore/content-sdk/commit/758194c5352b02735bc7dfd29f021597ce763889))
- Bot tracking support for Angular ([4c907d5](https://github.com/sitecore/content-sdk/commit/4c907d5f6aac9870a7c40fd993f1f70ddce4802f))
  - Expose `createBotTrackingMiddleware` function that creates an Express middleware for identifying bot requests
- SXA Redirects support in Angular ([07c6169](https://github.com/sitecore/content-sdk/commit/07c6169d94098a2bc2f491ef61de4d253b52b098))
- minor `@sitecore-content-sdk/angular` dependency update:

  - Add loader prefetch for `scRouterLink`/`scRichText` links, so route data is already loaded by the time a user navigates.

  Controlled per-link via each directive's `prefetch` input, or globally via `sitecore.config`'s `angular.linkPrefetch`:

  - `'eager'` (default) — prefetch as soon as the link renders.
  - `'hover'` — defer prefetching until the pointer dwells on the link for `angular.linkPrefetch.delayMs` (default 100ms).
  - `'off'` — never prefetch. ([84866de](https://github.com/sitecore/content-sdk/commit/84866ded66f6f8f69e7f007b2311494e086b493b))
    - Support optional `sc_previewTime` on the Angular editing render endpoint for time-based Edge preview. ([8b18c6e](https://github.com/sitecore/content-sdk/commit/8b18c6e6c2cc3546028f5408655ca263435d7507))
    - Bot tracking support for Angular
    - Expose `createBotTrackingMiddleware` function that creates an Express middleware for identifying bot requests ([4c907d5](https://github.com/sitecore/content-sdk/commit/4c907d5f6aac9870a7c40fd993f1f70ddce4802f))
    - SXA Redirects support in Angular ([07c6169](https://github.com/sitecore/content-sdk/commit/07c6169d94098a2bc2f491ef61de4d253b52b098))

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

## 2.3.0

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

- [create-content-sdk-app] Update template agent docs to describe auto-generated component maps ([8c0ae95](https://github.com/sitecore/content-sdk/commit/8c0ae95ab5ce5e9d182532dcc6bf504478c506a0))
- [create-content-sdk-app] Layer and slim AI guidance in scaffolded templates to reduce session-start LLM context ([407173b](https://github.com/sitecore/content-sdk/commit/407173b8dd1ade15e570175d8b08fef690e7cef9))
- Pass `defaultLanguage` from sitecore config to `LocaleProxy` in App Router templates so locale resolution uses the project default instead of hardcoded `en` ([28226c2](https://github.com/sitecore/content-sdk/commit/28226c21fb726217be012fb49a35e263d3bf850b))
- minor `@sitecore-content-sdk/angular` dependency update:
  - Inital Angular support for Content SDK and Sitecore AI
  - Basic rendering and skate-park sample app
  - Internalization
  - Multisite
  - Personalization and analytics page view events support
  - Stale-while-revalidate data caching (find more in documentation)
  - Editing and Preview
  - Sitemap and robots.txt enpoints support
  - Component-level Angular guards ([a453633](https://github.com/sitecore/content-sdk/commit/a45363382ef21e6ca947808e5b980aa4f1721e36))

## 2.2.0

### Minor Changes

- Add tag-based revalidation support for the Next.js App Router with Cache Components, including cache tag helpers and revalidation route handlers. ([856cb89](https://github.com/sitecore/content-sdk/commit/856cb89263cff3f1e39e74ebd0ae054e4bd68391))

  Introduce the `nextjs-app-router-cache-components` scaffolding template with a combined revalidation route wired out of the box.

- [cli][create-content-sdk-app] Update build and component map generation to recreate the .sitecore directory when it is missing. ([0325d61](https://github.com/sitecore/content-sdk/commit/0325d614f670aabc44a25c7deff996ace6a1fe8c))

### Patch Changes

- Remove unused config section from nextjs template package.json to eliminate npm warnings about unknown CLI config settings. ([f81ac30](https://github.com/sitecore/content-sdk/commit/f81ac302196d17f88b825b61a78d1f683cc0cb7b))
- [create-content-sdk-app] Add help flag output ([386c7f8](https://github.com/sitecore/content-sdk/commit/386c7f8bd3745fb4187e490efe4dd14be4a48189))
- Return empty app-router static params when `generateStaticPaths` is false (standard app-router template). Only prepend the configured default site to `sites.json` when `defaultSite` is explicitly set. Cache-components OSR template uses a build-validation site placeholder (`_DEFAULT_`) in `generateStaticParams` when path generation is off so `next build` succeeds without Edge or CMS content. ([2bff473](https://github.com/sitecore/content-sdk/commit/2bff473046a060366910aa0397f8f2e70caf088d))
- [create-content-sdk-app] Fix custom 404 handling in cache-components template ([7d29ee8](https://github.com/sitecore/content-sdk/commit/7d29ee8df75a9fcce488bbf9baac1d82ba219e99))
- Remove dev-mode `tsconfig` path mapping for `react` in the Pages Router template so monorepo `yarn watch` samples resolve `@types/react` and `npm run build` no longer fails with missing React declaration files. ([0c9c855](https://github.com/sitecore/content-sdk/commit/0c9c85549b17bf9449ad041cf3a48f33666a0472))
- Scope Tailwind v4 source scanning to app `src` in App Router templates so monorepo `yarn watch` samples do not hang or fail on `globals.css` when symlinked SDK packages are scanned. ([f28b4a1](https://github.com/sitecore/content-sdk/commit/f28b4a16c174b08cc6903fe1f81d5bfea7fc028e))
- [create-content-sdk-app] Add PartialDesignDynamicPlaceholder to App Router and Pages Router templates for Sitecore AI partial designs ([85b14a9](https://github.com/sitecore/content-sdk/commit/85b14a924e1541b929221c290dd9186542d52050))
- [create-content-sdk][Chore] The template version management has been adjusted for multi-version use ([3f9282b](https://github.com/sitecore/content-sdk/commit/3f9282b10be88272be44a3998ccbb34d4428d66a))
- [create-content-sdk-app] Remove redundant --template from help options ([3631584](https://github.com/sitecore/content-sdk/commit/363158477ed913ddfbe904264deebf83015ebcdb))
- Upgrade glob dependency from deprecated v11 to v13 to resolve security vulnerabilities (CVE-2025-64756) ([debe2bd](https://github.com/sitecore/content-sdk/commit/debe2bd42d32c053245463d40ceb5cb4e1f31690))
- minor `@sitecore-content-sdk/cli` dependency update:
  - [cli][create-content-sdk-app] Update build and component map generation to recreate the .sitecore directory when it is missing. ([0325d61](https://github.com/sitecore/content-sdk/commit/0325d614f670aabc44a25c7deff996ace6a1fe8c))
- minor `@sitecore-content-sdk/content` dependency update:
  - Support Draft Components ([a1d3798](https://github.com/sitecore/content-sdk/commit/a1d379868299122f98c2bf8e4536466d377703b7))
- minor `@sitecore-content-sdk/nextjs` dependency update:

  - [nextjs] Add context to nextjs proxies that the developers can use to get information an what was executed inside each proxy ([97ebaca](https://github.com/sitecore/content-sdk/commit/97ebacafeda3114eace6f291c3fbb622e2944a72))
  - Support Draft Components ([a1d3798](https://github.com/sitecore/content-sdk/commit/a1d379868299122f98c2bf8e4536466d377703b7))
  - [nextjs] Fix sitemap route validation to return undefined for sitemap-index path. ([ecba275](https://github.com/sitecore/content-sdk/commit/ecba2755393ad3977546ad3dd9af18483599661e))
  - [nextjs][react] Add renderChildrenWhenEmpty prop to Link component to render empty anchor with children instead of null when the link field value is empty. ([741a10f](https://github.com/sitecore/content-sdk/commit/741a10fca7aacb6f4518425a45f3773d17a013c1))
  - Add tag-based revalidation support for the Next.js App Router with Cache Components, including cache tag helpers and revalidation route handlers.

  Introduce the `nextjs-app-router-cache-components` scaffolding template with a combined revalidation route wired out of the box. ([856cb89](https://github.com/sitecore/content-sdk/commit/856cb89263cff3f1e39e74ebd0ae054e4bd68391))

- minor `@sitecore-content-sdk/react` dependency update:
  - [nextjs][react] Add renderChildrenWhenEmpty prop to Link component to render empty anchor with children instead of null when the link field value is empty. ([741a10f](https://github.com/sitecore/content-sdk/commit/741a10fca7aacb6f4518425a45f3773d17a013c1))
