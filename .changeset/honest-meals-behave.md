---
'@sitecore-content-sdk/nextjs': patch
---

Next.js editing render now rejects absolute and protocol-relative routes with 400, so the render request stays on the editing host.
