# @sitecore-content-sdk/react

## 2.6.0

### Minor Changes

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

- minor `@sitecore-content-sdk/content` dependency update:
  - Allow Design Studio code extraction on any build platform. `extractFiles()` accepts a new `enabled` option (`boolean | (() => boolean)`) that replaces the built-in deploy context detection, so code extraction can run on self-hosted CI/CD such as Azure DevOps, GitHub Actions or Jenkins, or be turned off explicitly, e.g. `extractFiles({ enabled: process.env.CI === 'true' })`. When `enabled` is not set, behavior is unchanged: extraction runs only on SitecoreAI Deploy, Vercel and Netlify builds. Sitecore config option `disableCodeGeneration` still takes precedence. `customValidateDeployContext` is deprecated in favor of `enabled`. ([f9db5f3](https://github.com/sitecore/content-sdk/commit/f9db5f3451cb95114e777724236aa897fcbb0783))
  - Share cache-tag naming and Experience Edge webhook parsing from `@sitecore-content-sdk/content/cache`, so Next.js and Angular call one implementation instead of keeping separate copies. ([f81eea6](https://github.com/sitecore/content-sdk/commit/f81eea6062d09159d530ff45bf5cf78c4e90999c))
  - `multisite.useQueryResolution` controls whether the `sc_site` query parameter is honored for the current request. It defaults to enabled, so existing `?sc_site=` behavior is unchanged. Set it to `() => false` to ignore the query. Resolution then continues as usual: the `sc_site` cookie when `useCookieResolution` allows it, then the hostname. When `useCookieResolution` returns true, the query is still honored. ([157dbfb](https://github.com/sitecore/content-sdk/commit/157dbfb7bd9ccf89ea1543033306d1847ebcc2ea))
- minor `@sitecore-content-sdk/core` dependency update:
  - Add package capability exports and build-time capability discovery. Generated application metadata
    now includes the capabilities supported and used by the application, and editing configuration
    endpoints expose the resolved capability keys. ([e2bacaf](https://github.com/sitecore/content-sdk/commit/e2bacaf0f5c83b2db3fd8f4245136fda44d91dad))
  - `multisite.useQueryResolution` controls whether the `sc_site` query parameter is honored for the current request. It defaults to enabled, so existing `?sc_site=` behavior is unchanged. Set it to `() => false` to ignore the query. Resolution then continues as usual: the `sc_site` cookie when `useCookieResolution` allows it, then the hostname. When `useCookieResolution` returns true, the query is still honored. ([157dbfb](https://github.com/sitecore/content-sdk/commit/157dbfb7bd9ccf89ea1543033306d1847ebcc2ea))
- minor `@sitecore-content-sdk/search` dependency update:
  - Add the optional `max` property to `FacetField` to limit the number of values returned for a facet. Valid values are integers from 1 through 100; when omitted, the Search Runtime default of 10 is used. The value is sent as `facet.fields[].max` in the `SearchService.search()` request. ([6bf9292](https://github.com/sitecore/content-sdk/commit/6bf9292fdd107f1fb78908370ca4f0fc56a384ff))

### Patch Changes

- Support BYOC components with a `url` data source when Next.js Cache Components is enabled. With `componentMap.cacheComponents: true` in `sitecore.cli.config.ts`, `generate-map` now registers `BYOCCacheComponentsServerWrapper` for `BYOCWrapper`. When `ComponentDataOverride` defines a data source with a `url`, the component fetches its data at request time behind `<Suspense>` while the rest of the page stays prerendered. BYOC components with no data source or inline data are still prerendered. Existing Cache Components apps get the fix on the next `generate-map` run. `hasBYOCDataSourceRequest`, `fetchBYOCComponentServerProps` and `BYOCServerWrapperProps` are now exported from `@sitecore-content-sdk/nextjs`. An invalid `ComponentDataOverride` JSON no longer throws in `fetchBYOCComponentServerProps`: an error is logged and the BYOC component renders without fetched data. ([46d052b](https://github.com/sitecore/content-sdk/commit/46d052bea460fd3da278abf86453005b33e15ed7))
- Fix `DateField` hydration errors in Page Builder. In editing mode, `DateField` now always renders an element (default `span`), so a missing `tag` no longer causes a structural hydration mismatch. ([85bfea1](https://github.com/sitecore/content-sdk/commit/85bfea16a8a93e2d5b0410a454a1d882cebba54b))
- Read page mode from `props.page` in `withDatasourceCheck()` so it can run in an App Router Server Component. When `page` is not passed, the page mode is still read from `SitecoreProvider` context on the client, so existing usages keep their current behavior. Wrap the component in its own module, and pass `page` when rendering it in a Server Component outside a `Placeholder`. ([10c92fa](https://github.com/sitecore/content-sdk/commit/10c92fa4a2d5b496313949dc30b1527d5cd4c787))
- Fix `SitecoreProvider` rendering components with the previous page after client-side navigation. The page context now updates before children render, so `useSitecore()` returns the new page on the first render. A page set via `setPage` is no longer reset straight away, and stays until a different `page` prop is received. ([afa309a](https://github.com/sitecore/content-sdk/commit/afa309a4067257a10e4ee809dc60571c757e0c43))
- Support FEaaS components when Next.js Cache Components is enabled. Set `componentMap.cacheComponents: true` in `sitecore.cli.config.ts` and `generate-map` registers `FEaaSCacheComponentsServerWrapper`, which renders FEaaS at request time behind Suspense while the rest of the page stays cached. The Cache Components template sets this flag. Existing Cache Components apps should add it on upgrade. The built-in `FEaaSServerWrapper` is unchanged. ([d7a3c5a](https://github.com/sitecore/content-sdk/commit/d7a3c5aad0610817ec39a8d7adbdbdc09d785aad))

## 2.5.1

### Patch Changes

- Apply stricter origin verifications for Design Library messages, limiting them to frame parent only. ([64a292f](https://github.com/sitecore/content-sdk/commit/64a292ff6cc33bcaa7a73fc54ec9b97e8ac8872a))
- Omit `javascript:` hrefs from `Link`. The link text still renders, a blocked URL is logged when that link is shown, and Pages editing chromes stay in place. React 19 blocks these URLs, so the component no longer passes them through to the anchor. ([bb96e63](https://github.com/sitecore/content-sdk/commit/bb96e6381dd66ae7c97bc8583c0e82af641e7b09))
- Remove `javascript:` URLs from `RichText` and from `Text` when `encode` is false, in React and in the Angular `*scRichText` and `*scText` directives. The surrounding HTML and text stay in place, and a removed URL is logged when the field renders. The Angular `*scLink` and `*scRouterLink` directives also omit `javascript:` hrefs, matching the React `Link` component. ([93d1a1b](https://github.com/sitecore/content-sdk/commit/93d1a1bd8edc0e5bc567d2bda99e8fa88b7e8859))
- `BYOCComponent` now drops props whose names start with `on` from the `ComponentProps` rendering parameter, so they are no longer server-rendered as event handler attributes. `ComponentProps` can no longer override props that `BYOCComponent` sets, such as `componentName`, `datasources` and `clientFallback`. `ComponentProps` that are not a JSON object are ignored. A warning lists any dropped props. ([e59b78c](https://github.com/sitecore/content-sdk/commit/e59b78ca289b10f1adb968f4d7555ce4e2058be2))

## 2.5.0

### Minor Changes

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

### Patch Changes

- Merge the `style` passed to `Image` and `NextImage` over the default empty image placeholder's inline styles, so the 48px minimum size can be overridden. ([f70de24](https://github.com/sitecore/content-sdk/commit/f70de24ceab6ebe2b6e95278899cac24b1268e03))
- Honor custom `modifyComponentProps` callbacks in the Next.js `Placeholder` after injecting component data. Use rendering UIDs for placeholder component and error boundary keys, falling back to the layout component name and index when no UID is available. ([643022e](https://github.com/sitecore/content-sdk/commit/643022e77d388c53e6d5088b238bfa3bdfc49fc1))
- `AppPlaceholder` no longer serializes every rendering's full layout data into the RSC payload. ([8e4055e](https://github.com/sitecore/content-sdk/commit/8e4055e2a3f5606035c179d1f57c421ea4be2e41))

  Each rendering is wrapped in `ErrorBoundary`, a client component, and was handed the complete
  `ComponentRendering` object. Anything passed to a client component is serialized into the flight
  payload of every page, so each component's resolved datasource, fields and nested placeholders were
  shipped to the browser even when the component itself was a server component that rendered them to
  HTML. `ErrorBoundary` only ever displays `componentName` and `uid`, so the rendering is now narrowed
  to those two fields before being passed.

  On a Sitecore-driven homepage with a shared header and footer, this removed 67 KB per prerendered
  page (13% of the stored HTML + `.rsc` artifacts) with byte-identical rendered output.

## 2.4.0

### Minor Changes

- Pass the page language to Sitecore Forms to support new multilingual form versions. ([fa0496c](https://github.com/sitecore/content-sdk/commit/fa0496c6ff6f86b0a1256461d585a8535456bf38))
- Add metadata and Open Graph tags to the NextJs scaffolding templates ([914f94a](https://github.com/sitecore/content-sdk/commit/914f94abd5c6f509caaa2c6e19c9dbbdf6bca65d))
- Treat Layout Service `isContentResolved` as datasource validity in `withDatasourceCheck()` ([afdfd19](https://github.com/sitecore/content-sdk/commit/afdfd1979b6ab6fba690d64bcf17ea29b4d851bb))

  - `ComponentRendering` now includes optional `isContentResolved` from the layout `rendered` JSON
  - When `isContentResolved` is `false`, `withDatasourceCheck()` uses the existing missing-datasource fallback
  - When the property is omitted or `true`, existing behavior is unchanged

- Add More Like This (MLT) query support to SearchService and React search hooks ([b0823f3](https://github.com/sitecore/content-sdk/commit/b0823f3a364598af8034e451448160c20b885d18))

  - New public `SearchQuery` type models the `/v1/search` query payload (`keyphrase`, `seedItemId`, `seedItemUrl`)
  - `SearchParameters` now accepts optional mutually exclusive `seedItemId` and `seedItemUrl` fields for MLT widget queries
  - `SearchService.search()` validates that only one of `keyphrase`, `seedItemId`, or `seedItemUrl` is provided
  - Seed fields are sent only to `/v1/search`; `/v1/search/suggest` continues to accept `keyphrase` only
  - MLT responses map to the existing `results` / `total` / `facets` shape
  - `useSearch` and `useInfiniteSearch` accept `seedItemId` and `seedItemUrl`

- Add `useSuggest` React hook for `/v1/search/suggest` typeahead ([b0823f3](https://github.com/sitecore/content-sdk/commit/b0823f3a364598af8034e451448160c20b885d18))

  - Accepts `searchIndexId`, `query` (mapped to `keyphrase`), optional `locale`, `enabled`, and `keepPreviousData`
  - Returns `querySuggestions`, `previewResults`, and the same loading/error flags as `useSearch`
  - Does not send a request when `query` is empty or whitespace only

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

- Add locale and facet support to search package and React hooks ([ce89722](https://github.com/sitecore/content-sdk/commit/ce897227369d7cdccf3cbb79b621c67585f7aff6))

  - `SearchParameters` now accepts an optional `locale` field for multi-locale index configurations
  - `SearchParameters` now accepts an optional `facet` field (`FacetRequest`) to request facet counts and filter by facet values
  - `SearchResponse` now includes an optional `facets` field (`FacetResult[]`) with facet data when requested
  - Six new public types exported from `@sitecore-content-sdk/search`: `FacetRequest`, `FacetField`, `FacetFilter`, `FacetFilterOperator`, `FacetValue`, `FacetResult`
  - `useSearch` and `useInfiniteSearch` hooks in `@sitecore-content-sdk/react` updated to support the new `locale` and `facet` options and expose `facets` in the returned state

- minor `@sitecore-content-sdk/search` dependency update:

  - Add locale and facet support to search package and React hooks

  - `SearchParameters` now accepts an optional `locale` field for multi-locale index configurations
  - `SearchParameters` now accepts an optional `facet` field (`FacetRequest`) to request facet counts and filter by facet values
  - `SearchResponse` now includes an optional `facets` field (`FacetResult[]`) with facet data when requested
  - Six new public types exported from `@sitecore-content-sdk/search`: `FacetRequest`, `FacetField`, `FacetFilter`, `FacetFilterOperator`, `FacetValue`, `FacetResult`
  - `useSearch` and `useInfiniteSearch` hooks in `@sitecore-content-sdk/react` updated to support the new `locale` and `facet` options and expose `facets` in the returned state ([ce89722](https://github.com/sitecore/content-sdk/commit/ce897227369d7cdccf3cbb79b621c67585f7aff6))

### Patch Changes

- Fix `RichText` recreating nested DOM on parent re-renders by memoizing `dangerouslySetInnerHTML`, preserving event listeners on unchanged HTML. ([938ddb6](https://github.com/sitecore/content-sdk/commit/938ddb61579c0679f428b539202c0046ffa084a9))
- Fix hydration mismatch warnings in Pages Editor for empty placeholders and placeholder/rendering chrome markers, most visibly with `AppPlaceholder` in Next.js App Router. Sitecore Pages attaches chrome attributes (e.g. `cursor: pointer` styling) to these SDK-owned elements directly in the DOM, which can happen before React hydration completes and previously surfaced as a "server rendered HTML didn't match the client" warning. `suppressHydrationWarning` is now set on these editing-only elements, since their DOM is expected to be mutated externally. ([3b9edfe](https://github.com/sitecore/content-sdk/commit/3b9edfe853f8f321e9bd2dff8cfbdda2c3d66627))

  Also fixes a separate "Each child in a list should have a unique key prop" warning from the same code path: `AppPlaceholder`'s outer `PlaceholderMetadata` key now falls back to a placeholder-name-based key (`placeholder-metadata-${name}`) when the route rendering has no `uid`.

## 2.2.1

### Patch Changes

- Fix `Text` with `encode={false}` rendering `[object Object]` at newlines before HTML in Multi-Line Text fields. ([0741bb4](https://github.com/sitecore/content-sdk/commit/0741bb452b2ea3f885223f053dfeee4bf32d3e9e))
- [Non breaking] Refactor config and some component logic to be framework reusable ([a453633](https://github.com/sitecore/content-sdk/commit/a45363382ef21e6ca947808e5b980aa4f1721e36))
- Fix build failure when `disableCodeGeneration: true` by writing empty import maps during codegen and defaulting `loadImportMap` to `noopLoadImportMap` when the prop is omitted. ([13f41bd](https://github.com/sitecore/content-sdk/commit/13f41bd2e6c114594096dffe00abf9fcf456f19f))

## 2.2.0

### Minor Changes

- [nextjs][react] Add renderChildrenWhenEmpty prop to Link component to render empty anchor with children instead of null when the link field value is empty. ([741a10f](https://github.com/sitecore/content-sdk/commit/741a10fca7aacb6f4518425a45f3773d17a013c1))
- minor `@sitecore-content-sdk/content` dependency update:
  - Support Draft Components ([a1d3798](https://github.com/sitecore/content-sdk/commit/a1d379868299122f98c2bf8e4536466d377703b7))
