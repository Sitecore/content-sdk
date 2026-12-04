---
name: content-sdk-cache-components-and-osr
description: Tag-based caching in src/lib/cache/ and POST /api/revalidate webhook for on-demand invalidation.
---

# Cache Components and OSR (App Router + Cache Components)

**Detail:** [AGENTS-router-specifics.md#on-demand-revalidation-post-apirevalidate](../../docs/AGENTS-router-specifics.md#on-demand-revalidation-post-apirevalidate)
**Read first:** `src/lib/cache/`, `src/app/api/revalidate/route.ts`

## When

- Stale content
- Adding cache helper
- Webhook / revalidation setup

## Rules

- Cache helpers use `'use cache'` + `cacheTag` with `sc:route` / `sc:item` / `sc:dict` tags
- `POST /api/revalidate` accepts `updates[]`
- Optional `SITECORE_REVALIDATE_SECRET` + `x-revalidate-secret` header
- Do not call `revalidateTag` from components

## FEaaS components

- `componentMap.cacheComponents: true` in `sitecore.cli.config.ts` registers `FEaaSCacheComponentsServerWrapper` for `FEaaSWrapper`; keep it in sync with `next.config.ts`
- FEaaS components are not cached: they render at request time behind `<Suspense>` while the page shell stays cached
- Do not override `FEaaSWrapper` in `src/components/` to cache FEaaS

## BYOC components

- `componentMap.cacheComponents: true` registers `BYOCCacheComponentsServerWrapper` for `BYOCWrapper`
- BYOC with no data source or inline (prefetched) `ComponentDataOverride` data is prerendered with the page
- BYOC whose `ComponentDataOverride` has a `url` data source fetches at request time behind `<Suspense>`; the response is not cached
- To cache a known-safe endpoint, override `BYOCWrapper` in `src/components/` and fetch through a `'use cache'` function with `cacheLife`/`cacheTag`; never cache personalized or authenticated endpoints
- The override fully replaces `BYOCCacheComponentsServerWrapper` (same map key, user entry wins); it does not extend it. Any uncached `url` fetch in it must still run behind `<Suspense>` after `await connection()`, or delegate to `BYOCCacheComponentsServerWrapper`
- Import BYOC helpers (`BYOCCacheComponentsServerWrapper`, `hasBYOCDataSourceRequest`, `fetchBYOCComponentServerProps`, `BYOCServerWrapperProps`) from `@sitecore-content-sdk/nextjs`

## Stop

- Stop if re-enabling SDK in-process dictionary cache

Docs: [Content SDK](https://doc.sitecore.com/sai/en/developers/content-sdk/sitecore-content-sdk-for-sitecoreai.html).
