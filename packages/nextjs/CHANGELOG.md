# @sitecore-content-sdk/nextjs

## 1.6.3

### Patch Changes

- Apply stricter origin verifications for Design Library messages, limiting them to frame parent only. ([ff8f2eb](https://github.com/sitecore/content-sdk/commit/ff8f2eb4bb9ba4ff1c49df9c0dcf493ac720ab2e))
- Design Library variant generation: server actions no longer accept generated component code or the Sitecore Edge URL from the client. The code is always fetched on the server from Sitecore Edge. ([3849384](https://github.com/sitecore/content-sdk/commit/3849384dbe49f8462b01e6ec7cdf824f76de69ce))
- Compare editing secrets in constant time and redact them from debug logs. ([6438dd5](https://github.com/sitecore/content-sdk/commit/6438dd562be3adfdf8204a09cd5a27920295541f))
- Omit `javascript:` hrefs from `Link`. The link text still renders, a blocked URL is logged when that link is shown, and Pages editing chromes stay in place. React 19 blocks these URLs, so the component no longer passes them through to the anchor. ([c36834e](https://github.com/sitecore/content-sdk/commit/c36834e6e7f35a834fa602786301323e514f4fe9))
- Redact the editing secret header from debug logs. ([c3d050d](https://github.com/sitecore/content-sdk/commit/c3d050d9422a06231eaf485c3ac04733bb3fc13c))

## 1.6.2

### Patch Changes

- Prevent and gate remote execution for Design Library server actions while in normal mode ([f66ee30](https://github.com/sitecore/content-sdk/commit/f66ee3072229f1bfcc7159dae827dec3f5a04397))

## 1.6.1

### Patch Changes

- [nextjs] Remove unused sync-disk-cache dependency ([74f753f](https://github.com/sitecore/content-sdk/commit/74f753fcc8df43b8a640d63ab690a924e2ab84c5))
