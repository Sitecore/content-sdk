---
'create-content-sdk-app': patch
'@sitecore-content-sdk/nextjs': patch
---

[App Router] Fix editing and preview rendering with the default language as the route locale

Editing and preview render the Sitecore item path, which has no `[locale]` segment, so `<html lang>`, the dictionary and the page metadata used the default language. `LocaleProxy` now uses the editing language (`sc_lang`) when the path has no locale, matched case-insensitively to the configured locales. The `nextjs-app-router` template's `generateMetadata` now uses the preview page in draft mode.
