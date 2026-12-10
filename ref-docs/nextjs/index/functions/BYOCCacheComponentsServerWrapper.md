[**@sitecore-content-sdk/nextjs**](../../README.md)

***

[@sitecore-content-sdk/nextjs](../../README.md) / [index](../README.md) / BYOCCacheComponentsServerWrapper

# Function: BYOCCacheComponentsServerWrapper()

> **BYOCCacheComponentsServerWrapper**(`props`): `Element`

Defined in: [nextjs/src/components/BYOCCacheComponentsServerWrapper.tsx:23](https://github.com/Sitecore/content-sdk/blob/6dbc8e69894a90d8af290864d7c54b64ecbb4c9d/packages/nextjs/src/components/BYOCCacheComponentsServerWrapper.tsx#L23)

BYOC server component for Cache Components apps. Requires `cacheComponents: true`.
When `ComponentDataOverride` defines a data source with a `url`, the data is fetched at request time
and the component renders behind `<Suspense>`, so the rest of the page can be prerendered.
Otherwise (no data source or inline data) no request is made and the component is prerendered as usual.

## Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `props` | [`BYOCServerWrapperProps`](../type-aliases/BYOCServerWrapperProps.md) | incoming props |

## Returns

`Element`

BYOC component, wrapped in Suspense when it fetches data
