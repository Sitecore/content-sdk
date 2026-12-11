---
'@sitecore-content-sdk/nextjs': patch
'@sitecore-content-sdk/angular': patch
---

Multisite resolution ignores the `sc_site` query parameter unless `multisite.useCookieResolution` allows it. Production requests keep the site resolved from the hostname. Development and Vercel preview still honor `?sc_site=` by default, same as the `sc_site` cookie.
