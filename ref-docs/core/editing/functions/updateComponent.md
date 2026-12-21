[**@sitecore-content-sdk/core**](../../README.md)

***

[@sitecore-content-sdk/core](../../README.md) / [editing](../README.md) / updateComponent

# Function: updateComponent()

> **updateComponent**(`component`, `fields`, `params`): `void`

Defined in: [packages/core/src/editing/design-library.ts:219](https://github.com/Sitecore/content-sdk/blob/e9401016ea0e9f96f4e09027b6c92c46d60260c9/packages/core/src/editing/design-library.ts#L219)

**`Internal`**

Updates a component's fields and params with the provided values.

## Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `component` | [`ComponentRendering`](../../layout/interfaces/ComponentRendering.md)\<[`ComponentFields`](../../layout/interfaces/ComponentFields.md)\> | The component to update. |
| `fields` | `undefined` \| [`ComponentFields`](../../layout/interfaces/ComponentFields.md) | The fields to merge into the component. |
| `params` | `undefined` \| [`ComponentParams`](../../layout/interfaces/ComponentParams.md) | The params to merge into the component. |

## Returns

`void`
