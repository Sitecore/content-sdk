---
name: content-sdk-route-configuration
description: App Router catch-all at src/app/[site]/[locale]/[[...path]]/page.tsx; setRequestLocale required.
---

# Route configuration (App Router + Cache Components)

**Detail:** [AGENTS-router-specifics.md#routing-site--locale--path](../../docs/AGENTS-router-specifics.md#routing-site--locale--path)
**Read first:** `src/app/[site]/[locale]/[[...path]]/page.tsx`

## When

- Routing, layouts, placeholders
- setRequestLocale or catch-all changes

## Rules

- Single Sitecore page entry: `[site]/[locale]/[[...path]]/page.tsx`; `[site]/[locale]/%5Fssr/[[...path]]/page.tsx` is its per-request twin for dynamic content tokens (both render through `src/SitecorePage.tsx`)
- Call `setRequestLocale(`${site}_${locale}`)` at top of page
- Await `params` (Promise in Next.js 15+)

## Stop

- Stop if adding another catch-all for Sitecore pages (other than the existing `%5Fssr` route)

Docs: [Content SDK](https://doc.sitecore.com/sai/en/developers/content-sdk/sitecore-content-sdk-for-sitecoreai.html).
