[**@sitecore-content-sdk/react**](../README.md)

***

[@sitecore-content-sdk/react](../README.md) / withVariants

# Function: withVariants()

> **withVariants**(`variantsModule`): `ComponentType`\<[`WithVariantsProps`](../type-aliases/WithVariantsProps.md)\>

Defined in: [packages/react/src/components/with-variants.tsx:43](https://github.com/Sitecore/content-sdk/blob/fbfb7a2b89a7c2bd2f7bcc806881cf5cf5ac6098/packages/react/src/components/with-variants.tsx#L43)

Creates a component that renders the SXA rendering variant (module export)
requested by `rendering.params.FieldNames`. When no variant is requested (`FieldNames` is empty or `Default`),
the `default` / `Default` export is rendered. A missing variant renders `MissingComponent`.

Use it with Next.js `dynamic()` in the component map, so that all the variants of a lazy component
are available without registering each of them:

## Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `variantsModule` | [`VariantsModule`](../type-aliases/VariantsModule.md) | component module containing the variants as named exports |

## Returns

`ComponentType`\<[`WithVariantsProps`](../type-aliases/WithVariantsProps.md)\>

component resolving the variant at render time

## Example

```ts
const Promo = dynamic(() => import('src/components/Promo').then(withVariants));

export const componentMap = new Map([['Promo', Promo]]);

The helper is stateless: Next.js `dynamic()` runs the loader (and so `withVariants`) once per
`dynamic()` instance and reuses the result, and the variant is resolved from props on each render.
```
