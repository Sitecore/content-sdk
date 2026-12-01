---
'create-content-sdk-app': minor
---

Starters enable `personalize.dynamicContent` for Dynamic Content Tokens.

- Next.js starters add a per-request `_ssr` route (`src/pages/_ssr/[[...path]].tsx` or `src/app/[site]/[locale]/%5Fssr/[[...path]]/`) and its `proxy.ts` matcher entry. The catch-all page and the `_ssr` route render through a shared `src/SitecorePage.tsx`; in the Pages Router they also share `src/lib/sitecore-page-props.ts`.
- The Cache Components starter's `[site]/layout.tsx` reads `params` inside `<Suspense>`.
- The Angular page loader passes `tokens` to `getPage`.
