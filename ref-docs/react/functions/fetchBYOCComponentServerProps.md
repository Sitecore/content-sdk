[**@sitecore-content-sdk/react**](../README.md)

***

[@sitecore-content-sdk/react](../README.md) / fetchBYOCComponentServerProps

# Function: fetchBYOCComponentServerProps()

> **fetchBYOCComponentServerProps**(`params`): `Promise`\<`BYOCServerProps`\>

Defined in: [packages/react/src/components/FEaaS/feaas-utils.ts:32](https://github.com/Sitecore/content-sdk/blob/fbfb7a2b89a7c2bd2f7bcc806881cf5cf5ac6098/packages/react/src/components/FEaaS/feaas-utils.ts#L32)

Fetches server component props required for server rendering, based on rendering params.
When `ComponentDataOverride` is not valid JSON, an error is logged and no data is fetched.

## Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `params` | [`BYOCComponentParams`](../type-aliases/BYOCComponentParams.md) | component params |

## Returns

`Promise`\<`BYOCServerProps`\>
