---
'@sitecore-content-sdk/nextjs': patch
---

`EditingRenderMiddleware` no longer sets a 3-second expiry on the Next.js preview data, so pages whose edit-mode layout is slow to fetch (large pages, or a cold CM behind `PreviewProxy`) no longer render as published content and leave Pages stuck loading. The Next.js preview cookies are only used for the internal page request and are now removed from the response before that request runs, so they also stay out of the browser when it fails.
