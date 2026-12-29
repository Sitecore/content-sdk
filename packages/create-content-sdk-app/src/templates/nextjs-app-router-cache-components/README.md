# Sitecore Content SDK — Next.js App Router + Cache Components

This starter matches the default **nextjs-app-router** template, with **Next.js Cache Components** (`cacheComponents`), **`getSitecorePage`**, **`getSitecoreDictionary`**, and **`getSitecoreErrorPage`** (Not found / Server Error) helpers that apply Sitecore cache tags for tag-based on-demand revalidation, plus a single **`POST /api/revalidate`** route that accepts explicit cache tags or Sitecore webhook-style payloads.

Use the **`nextjs-app-router`** template if you do not need Cache Components or tag revalidation wiring.

This starter requires Next.js 16.5.3 or newer to render Sitecore-authored 404 pages in the initial HTML while returning an HTTP 404. Existing Cache Components apps should update their Next.js dependency and lockfile to 16.5.3 or newer, then apply the updated catch-all page, segment `not-found.tsx`, and `src/NotFoundContent.tsx` pattern.

[SitecoreAI Content SDK Documentation](https://doc.sitecore.com/sai/en/developers/content-sdk/sitecore-content-sdk-for-sitecoreai.html)
