---
'@sitecore-content-sdk/nextjs': minor
---

Support Dynamic Content Tokens in `PersonalizeProxy`. When `personalize.dynamicContent` is enabled and Personalize returns tokens, the proxy rewrites the request to the app's per-request `_ssr` route, with the tokens in the `x-sc-personalize-tokens` request header and `Cache-Control: private, no-store`. Every other request keeps its statically generated or cached page. The proxy removes a client-sent tokens header, keeps the request headers that earlier proxies set or removed, and returns 404 for direct requests to the `_ssr` route. Tokens travel in a request header, so if the encoded tokens are larger than about 7 KB they are dropped and fallbacks render.

To enable it in an existing app, keep `PersonalizeProxy` in the proxy chain, then:

**Pages Router**
1. Copy `src/pages/_ssr/[[...path]].tsx`, `src/SitecorePage.tsx` and `src/lib/sitecore-page-props.ts` from the starter.
2. Add `'/_ssr/:path*'` to the `proxy.ts` matcher.
3. Set `personalize.dynamicContent: true` in `sitecore.config`.

**App Router**
1. Copy `src/app/[site]/[locale]/%5Fssr/` and `src/SitecorePage.tsx` from the starter.
2. Add `'/:site/:locale/_ssr/:path*'` to the `proxy.ts` matcher.
3. Set `personalize.dynamicContent: true` in `sitecore.config`.

**App Router with Cache Components:** the App Router steps, plus the starter's `[site]/layout.tsx`, which reads `params` inside `<Suspense>` so the `_ssr` route can render at request time.

Apps built with `output: 'export'` can't use the feature, because proxies don't run in static exports.
