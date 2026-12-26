# @sitecore-content-sdk/analytics-core

## 2.2.0

### Minor Changes

- minor `@sitecore-content-sdk/core` dependency update:
  - Add package capability exports and build-time capability discovery. Generated application metadata
    now includes the capabilities supported and used by the application, and editing configuration
    endpoints expose the resolved capability keys. ([e2bacaf](https://github.com/sitecore/content-sdk/commit/e2bacaf0f5c83b2db3fd8f4245136fda44d91dad))
  - `multisite.useQueryResolution` controls whether the `sc_site` query parameter is honored for the current request. It defaults to enabled, so existing `?sc_site=` behavior is unchanged. Set it to `() => false` to ignore the query. Resolution then continues as usual: the `sc_site` cookie when `useCookieResolution` allows it, then the hostname. When `useCookieResolution` returns true, the query is still honored. ([157dbfb](https://github.com/sitecore/content-sdk/commit/157dbfb7bd9ccf89ea1543033306d1847ebcc2ea))

## 2.1.2

### Patch Changes

- Fix misalignment of the date of birth `dob` field in the identity event payload between backend and sdk ([9329e6e](https://github.com/sitecore/content-sdk/commit/9329e6e2d33c2b5d7d6c8bef29aa6663d4bb5a71))

## 2.1.1

### Patch Changes

- [Chore] Change the exports order of `types` in package.json to prevent Angular compiler warnings ([a453633](https://github.com/sitecore/content-sdk/commit/a45363382ef21e6ca947808e5b980aa4f1721e36))
