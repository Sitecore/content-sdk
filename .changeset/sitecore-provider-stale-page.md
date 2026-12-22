---
'@sitecore-content-sdk/react': patch
---

Fix `SitecoreProvider` rendering components with the previous page after client-side navigation. The page context now updates before children render, so `useSitecore()` returns the new page on the first render. A page set via `setPage` is no longer reset straight away, and stays until a different `page` prop is received.
