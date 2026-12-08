---
'create-content-sdk-app': patch
---

[nextjs-app-router][nextjs-app-router-cache-components] Set `<html lang>` from the route locale instead of hardcoding `en`.

The root and site layouts stay in place. The root layout passes children through, and `src/app/[site]/[locale]/layout.tsx` renders `<html lang={locale}>`. Root `not-found.tsx` and `global-error.tsx` render their own `<html>` and `<body>` because those routes are not wrapped by the locale layout.
