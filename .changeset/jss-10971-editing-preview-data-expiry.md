---
'@sitecore-content-sdk/nextjs': patch
---

`EditingRenderMiddleware` now keeps the Next.js preview data valid for 60 seconds instead of 3, so pages whose edit-mode layout is slow to fetch (large pages, or a cold CM behind `PreviewProxy`) no longer render as published content and leave Pages stuck loading. The Next.js preview cookies are now also removed from the response when the internal page request fails.
