---
'@sitecore-content-sdk/core': minor
'@sitecore-content-sdk/angular': patch
'@sitecore-content-sdk/nextjs': patch
---

Fix concurrent server requests mixing up visitor identities in personalization. `PersonalizeProxy`, `BotTrackingProxy` and the Angular personalize and bot tracking middlewares now run Content SDK initialization in a request-scoped context. Added `runWithContentSdkScope()` to `@sitecore-content-sdk/core` to isolate `initContentSdk()`/`getCoreContext()` per request on the server.
