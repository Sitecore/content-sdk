[**@sitecore-content-sdk/react**](../README.md)

***

[@sitecore-content-sdk/react](../README.md) / hasBYOCDataSourceRequest

# Function: hasBYOCDataSourceRequest()

> **hasBYOCDataSourceRequest**(`params`): `boolean`

Defined in: [packages/react/src/components/FEaaS/feaas-utils.ts:58](https://github.com/Sitecore/content-sdk/blob/2fcb0713e0f268c232b0411291d844f2e6f06a9e/packages/react/src/components/FEaaS/feaas-utils.ts#L58)

Checks whether BYOC rendering params define a data source that is fetched over the network,
i.e. `ComponentDataOverride` holds data settings with a `url`. Inline (prefetched) data needs no request.

## Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `params` | [`BYOCComponentParams`](../type-aliases/BYOCComponentParams.md) | component params |

## Returns

`boolean`

true when rendering the component triggers a data request
