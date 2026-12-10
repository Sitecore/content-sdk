# @sitecore-content-sdk/react

## 1.6.2

### Patch Changes

- Apply stricter origin verifications for Design Library messages, limiting them to frame parent only. ([ff8f2eb](https://github.com/sitecore/content-sdk/commit/ff8f2eb4bb9ba4ff1c49df9c0dcf493ac720ab2e))
- Omit `javascript:` hrefs from `Link`. The link text still renders, a blocked URL is logged when that link is shown, and Pages editing chromes stay in place. React 19 blocks these URLs, so the component no longer passes them through to the anchor. ([c36834e](https://github.com/sitecore/content-sdk/commit/c36834e6e7f35a834fa602786301323e514f4fe9))
- Remove `javascript:` URLs from `RichText` and from `Text` when `encode` is false, in React and in the Angular `*scRichText` and `*scText` directives. The surrounding HTML and text stay in place, and a removed URL is logged when the field renders. The Angular `*scLink` and `*scRouterLink` directives also omit `javascript:` hrefs, matching the React `Link` component. ([c36834e](https://github.com/sitecore/content-sdk/commit/c36834e6e7f35a834fa602786301323e514f4fe9))
- `BYOCComponent` now drops props whose names start with `on` from the `ComponentProps` rendering parameter, so they are no longer server-rendered as event handler attributes. `ComponentProps` can no longer override props that `BYOCComponent` sets, such as `componentName`, `datasources` and `clientFallback`. `ComponentProps` that are not a JSON object are ignored. A warning lists any dropped props. ([06c260d](https://github.com/sitecore/content-sdk/commit/06c260da476e2b40072fcdb12e5cc9c067b9cb36))
