---
'@sitecore-content-sdk/nextjs': patch
---

Next.js editing render now returns 400 for routes that resolve to a different host, so the render request stays on the editing host.
