---
'@sitecore-content-sdk/core': patch
'@sitecore-content-sdk/content': patch
'@sitecore-content-sdk/nextjs': patch
'@sitecore-content-sdk/angular': patch
---

`multisite.useQueryResolution` controls whether the `sc_site` query parameter can select the site for the current request. It defaults to enabled, so existing `?sc_site=` behavior is unchanged. Set it to `() => false` to ignore the query and resolve the site from the hostname. `useCookieResolution` still controls only whether the `sc_site` cookie is read back; when it returns true, the query is also accepted, because that query is what selects the site the cookie keeps.
