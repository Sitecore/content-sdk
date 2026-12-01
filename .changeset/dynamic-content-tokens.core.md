---
'@sitecore-content-sdk/core': minor
---

Add the `personalize.dynamicContent` option for Dynamic Content Tokens. Authors place `{{key}}` or `{{key|fallback}}` tokens in page content, and personalized renders replace them with the values returned by Personalize. The option is off by default, so upgrading changes nothing until you enable it.
