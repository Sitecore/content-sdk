---
'@sitecore-content-sdk/core': patch
'@sitecore-content-sdk/content': patch
'@sitecore-content-sdk/nextjs': patch
---

Read environment variables by name on the `SitecoreClient` import path, so bundlers can tell which variables the SDK depends on. With Next.js 16 and Turbopack, a `'use cache'` function's cache key can stay the same across deployments only when every `process.env` read in its imports can be named; reading `process.env` as a whole made functions that import the SDK fall back to a key that changes with each deployment. `defineConfig` and `getFallbackConfig` now read the variables they use one by one, `resolveEdgeUrl` reads `SITECORE_EDGE_PLATFORM_HOSTNAME` directly, and the `DEBUG_MULTILINE` check no longer goes through optional chaining on `process.env`. `ComponentPropsService` no longer imports `chalk` for its error log: the Next.js package lists `chalk` only in `devDependencies`, and chalk loads `supports-color`, which reads `process.env` as a whole. No configuration changes are required.
