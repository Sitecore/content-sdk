---
'create-content-sdk-app': patch
'@sitecore-content-sdk/nextjs': patch
---

[App Router] Use the editing language as the route locale in editing and preview

`LocaleProxy` now uses the editing language (`sc_lang`) when the path has no locale, matched case-insensitively to the configured locales. The `nextjs-app-router` template's `generateMetadata` now also uses the preview page in draft mode.
