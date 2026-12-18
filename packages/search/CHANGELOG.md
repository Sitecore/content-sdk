# @sitecore-content-sdk/search

## 0.6.0

### Minor Changes

- Add the optional `max` property to `FacetField` to limit the number of values returned for a facet. Valid values are integers from 1 through 100; when omitted, the Search Runtime default of 10 is used. The value is sent as `facet.fields[].max` in the `SearchService.search()` request. ([6bf9292](https://github.com/sitecore/content-sdk/commit/6bf9292fdd107f1fb78908370ca4f0fc56a384ff))
- minor `@sitecore-content-sdk/core` dependency update:
  - Add package capability exports and build-time capability discovery. Generated application metadata
    now includes the capabilities supported and used by the application, and editing configuration
    endpoints expose the resolved capability keys. ([e2bacaf](https://github.com/sitecore/content-sdk/commit/e2bacaf0f5c83b2db3fd8f4245136fda44d91dad))
  - `multisite.useQueryResolution` controls whether the `sc_site` query parameter is honored for the current request. It defaults to enabled, so existing `?sc_site=` behavior is unchanged. Set it to `() => false` to ignore the query. Resolution then continues as usual: the `sc_site` cookie when `useCookieResolution` allows it, then the hostname. When `useCookieResolution` returns true, the query is still honored. ([157dbfb](https://github.com/sitecore/content-sdk/commit/157dbfb7bd9ccf89ea1543033306d1847ebcc2ea))

## 0.5.0

### Minor Changes

- Add More Like This (MLT) query support to SearchService and React search hooks ([b0823f3](https://github.com/sitecore/content-sdk/commit/b0823f3a364598af8034e451448160c20b885d18))

  - New public `SearchQuery` type models the `/v1/search` query payload (`keyphrase`, `seedItemId`, `seedItemUrl`)
  - `SearchParameters` now accepts optional mutually exclusive `seedItemId` and `seedItemUrl` fields for MLT widget queries
  - `SearchService.search()` validates that only one of `keyphrase`, `seedItemId`, or `seedItemUrl` is provided
  - Seed fields are sent only to `/v1/search`; `/v1/search/suggest` continues to accept `keyphrase` only
  - MLT responses map to the existing `results` / `total` / `facets` shape
  - `useSearch` and `useInfiniteSearch` accept `seedItemId` and `seedItemUrl`

- Add typeahead suggest support to `SearchService` ([b0823f3](https://github.com/sitecore/content-sdk/commit/b0823f3a364598af8034e451448160c20b885d18))

  - New `SearchService.suggest()` method calling `POST {edgeUrl}/v1/search/suggest`
  - Accepts `searchIndexId`, required non-empty `keyphrase`, and optional `locale`
  - Returns wire-shaped `querySuggestions` and `previewResults`
  - New public types: `SuggestParameters`, `SuggestResponse`, `QuerySuggestionItem`

## 0.4.0

### Minor Changes

- Add locale and facet support to search package and React hooks ([ce89722](https://github.com/sitecore/content-sdk/commit/ce897227369d7cdccf3cbb79b621c67585f7aff6))

  - `SearchParameters` now accepts an optional `locale` field for multi-locale index configurations
  - `SearchParameters` now accepts an optional `facet` field (`FacetRequest`) to request facet counts and filter by facet values
  - `SearchResponse` now includes an optional `facets` field (`FacetResult[]`) with facet data when requested
  - Six new public types exported from `@sitecore-content-sdk/search`: `FacetRequest`, `FacetField`, `FacetFilter`, `FacetFilterOperator`, `FacetValue`, `FacetResult`
  - `useSearch` and `useInfiniteSearch` hooks in `@sitecore-content-sdk/react` updated to support the new `locale` and `facet` options and expose `facets` in the returned state
