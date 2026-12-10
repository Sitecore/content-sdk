[**@sitecore-content-sdk/react**](../README.md)

***

[@sitecore-content-sdk/react](../README.md) / renderEmptyPlaceholder

# Function: renderEmptyPlaceholder()

> **renderEmptyPlaceholder**(`node`): `Element`

Defined in: [packages/react/src/components/Placeholder/placeholder-utils.tsx:117](https://github.com/Sitecore/content-sdk/blob/6dbc8e69894a90d8af290864d7c54b64ecbb4c9d/packages/react/src/components/Placeholder/placeholder-utils.tsx#L117)

Renders the placeholder when it is empty. The required CSS styles are applied to the placeholder in edit mode.

`suppressHydrationWarning` is set because Pages Editor attaches chrome (e.g. `cursor: pointer`
styling, click handlers) directly to this element outside of React, which can happen before
client-side hydration completes. That DOM mutation is expected in edit mode and isn't something
app code can control, so it shouldn't surface as a hydration mismatch.

## Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `node` | `ReactNode` \| `ReactElement`\<`unknown`, string \| JSXElementConstructor\<any\>\>[] | react node |

## Returns

`Element`

react node
