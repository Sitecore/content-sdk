[**@sitecore-content-sdk/nextjs**](../../README.md)

***

[@sitecore-content-sdk/nextjs](../../README.md) / [index](../README.md) / fetchBYOCComponentServerProps

# Function: fetchBYOCComponentServerProps()

> **fetchBYOCComponentServerProps**(`params`): `Promise`\<`BYOCServerProps`\>

Defined in: react/types/components/FEaaS/feaas-utils.d.ts:8

Fetches server component props required for server rendering, based on rendering params.
When `ComponentDataOverride` is not valid JSON, an error is logged and no data is fetched.

## Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `params` | [`BYOCComponentParams`](../type-aliases/BYOCComponentParams.md) | component params |

## Returns

`Promise`\<`BYOCServerProps`\>
