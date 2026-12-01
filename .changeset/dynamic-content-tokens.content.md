---
'@sitecore-content-sdk/content': minor
---

Add Dynamic Content Tokens. When `personalize.dynamicContent` is enabled, `getPage(path, { tokens })` replaces `{{key}}` and `{{key|fallback}}` tokens in the page route with the request's values, or with the fallback when there is no value. A token with no value and no fallback is removed. Values are only inserted where they can't add markup or change where a link points; anywhere else the fallback is used. Preview, Design Library and error pages are never processed. `getPersonalizeTokens(headers)` reads the values that the personalize proxy or middleware forwards.

Once enabled, `{{key}}` text in route content is processed, so check existing content for literal `{{...}}` text.
