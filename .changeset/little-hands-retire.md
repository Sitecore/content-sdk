---
'create-content-sdk-app': patch
'@sitecore-content-sdk/nextjs': patch
---

[App Router] Use the editing language as the route locale in editing and preview

`LocaleProxy` now uses the editing language (`sc_lang`) when the path has no locale, matched case-insensitively to the configured locales, and only on preview requests. The editing language must be listed in `routing.locales`. In the `nextjs-app-router` and `nextjs-app-router-cache-components` templates, `Page` and `generateMetadata` share one cached page-data helper, so the title matches the rendered preview page and preview is requested once.
