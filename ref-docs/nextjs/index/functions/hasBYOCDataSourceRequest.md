[**@sitecore-content-sdk/nextjs**](../../README.md)

***

[@sitecore-content-sdk/nextjs](../../README.md) / [index](../README.md) / hasBYOCDataSourceRequest

# Function: hasBYOCDataSourceRequest()

> **hasBYOCDataSourceRequest**(`params`): `boolean`

Defined in: react/types/components/FEaaS/feaas-utils.d.ts:16

Checks whether BYOC rendering params define a data source that is fetched over the network,
i.e. `ComponentDataOverride` holds data settings with a `url`. Inline (prefetched) data needs no request.

## Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `params` | [`BYOCComponentParams`](../type-aliases/BYOCComponentParams.md) | component params |

## Returns

`boolean`

true when rendering the component triggers a data request
