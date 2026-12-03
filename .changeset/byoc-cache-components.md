---
'@sitecore-content-sdk/nextjs': minor
'@sitecore-content-sdk/react': patch
'create-content-sdk-app': patch
---

Support BYOC components with a `url` data source when Next.js Cache Components is enabled. With `componentMap.cacheComponents: true` in `sitecore.cli.config.ts`, `generate-map` now registers `BYOCCacheComponentsServerWrapper` for `BYOCWrapper`. When `ComponentDataOverride` defines a data source with a `url`, the component fetches its data at request time behind `<Suspense>` while the rest of the page stays prerendered. BYOC components with no data source or inline data are still prerendered. Existing Cache Components apps get the fix on the next `generate-map` run.
