---
'@sitecore-content-sdk/angular': minor
---

Support Dynamic Content Tokens. When `personalize.dynamicContent` is enabled, the personalize middleware forwards the tokens Personalize returns in the `x-sc-personalize-tokens` request header, and loaders read them with `getPersonalizeTokens(context)`. Requests with tokens skip the loader cache and respond with `Cache-Control: private, no-store`. The middleware removes a client-sent tokens header. Tokens travel in a request header, so if the encoded tokens are larger than about 7 KB they are dropped and fallbacks render.

To enable it in an existing app:
1. Pass `tokens: getPersonalizeTokens(context)` to `getPage` in your page loader.
2. Keep `createPersonalizeMiddleware` registered before the `/_data` and SSR handlers, even when personalization is disabled, so it removes client-sent token headers.
3. Set `personalize.dynamicContent: true` in `sitecore.config`.
