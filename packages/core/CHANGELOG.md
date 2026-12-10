# @sitecore-content-sdk/core

## 1.6.2

### Patch Changes

- Omit `javascript:` hrefs from `Link`. The link text still renders, a blocked URL is logged when that link is shown, and Pages editing chromes stay in place. React 19 blocks these URLs, so the component no longer passes them through to the anchor. ([c36834e](https://github.com/sitecore/content-sdk/commit/c36834e6e7f35a834fa602786301323e514f4fe9))
- Remove `javascript:` URLs from `RichText` and from `Text` when `encode` is false, in React and in the Angular `*scRichText` and `*scText` directives. The surrounding HTML and text stay in place, and a removed URL is logged when the field renders. The Angular `*scLink` and `*scRouterLink` directives also omit `javascript:` hrefs, matching the React `Link` component. ([c36834e](https://github.com/sitecore/content-sdk/commit/c36834e6e7f35a834fa602786301323e514f4fe9))
- `LayoutService` now passes `site`, `routePath` and `language` to the layout query as GraphQL variables, so a route path from the request URL can no longer change the query. URLs with characters such as `"`, `\` or line breaks now resolve to a not-found page instead of an HTTP 500. A custom `layout.formatLayoutQuery` now gets its values escaped for use inside a double-quoted GraphQL string. ([c36834e](https://github.com/sitecore/content-sdk/commit/c36834e6e7f35a834fa602786301323e514f4fe9))
- Redact the editing secret header from debug logs. ([c3d050d](https://github.com/sitecore/content-sdk/commit/c3d050d9422a06231eaf485c3ac04733bb3fc13c))
- Validate and URL-encode Edge Forms form IDs. ([7e4622c](https://github.com/sitecore/content-sdk/commit/7e4622c4afb1c8a85e8364ed65edf10551f6a33f))

## 1.6.1

### Patch Changes

- [content] Fix fallback URL in Sitemapindex ([281de4e](https://github.com/sitecore/content-sdk/commit/281de4e3a6d02a40839a722dfb9751fdae3998eb))
