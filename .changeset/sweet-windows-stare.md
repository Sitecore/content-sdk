---
'create-content-sdk-app': patch
---

[nextjs-app-router][nextjs-app-router-cache-components] Set `<html lang>` from the route locale instead of hardcoding `en`.

The root layout now lives at `src/app/[site]/[locale]/layout.tsx` (merged with the old `[site]` layout) so `lang` comes from route params. The root `not-found.tsx` is replaced by `global-not-found.tsx` (`experimental.globalNotFound`), and `global-error.tsx` renders its own `<html>` and `<body>`.