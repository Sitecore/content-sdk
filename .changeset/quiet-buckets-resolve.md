---
'@sitecore-content-sdk/nextjs': minor
'@sitecore-content-sdk/angular': minor
---

Add a `resolveItemPath` option to `PersonalizeProxy` (Next.js) and `createPersonalizeMiddleware` (Angular), so page variants and A/B/n tests work for items served at a URL other than their route. In Next.js, also pass the variants to `getPage` using `getPersonalizedRewriteData`.

Fix `PersonalizeProxy` skipping personalization on URLs with a locale prefix, such as `/zh-CN/about`.
