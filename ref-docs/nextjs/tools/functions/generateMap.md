[**@sitecore-content-sdk/nextjs**](../../README.md)

***

[@sitecore-content-sdk/nextjs](../../README.md) / [tools](../README.md) / generateMap

# Function: generateMap()

> **generateMap**(`params`): `void`

Defined in: [nextjs/src/tools/generate-map.ts:193](https://github.com/Sitecore/content-sdk/blob/f9db5f3451cb95114e777724236aa897fcbb0783/packages/nextjs/src/tools/generate-map.ts#L193)

Generate and write componentMap.ts files based on provided params.

Pages Router:
- component-map.ts          : Single component map with Pages Router wrappers

App Router (clientComponentMap=true or undefined):
- component-map.ts          : Full component map with all components (server, client, universal)
- component-map.client.ts   : Client-safe map with client + universal components

App Router (clientComponentMap=false):
- component-map.ts          : Full component map with all components (server, client, universal)
- component-map.client.ts   : Client-safe map with built-in components only (no user components)

When cacheComponents is true (App Router only):
- component-map.ts registers `FEaaSCacheComponentsServerWrapper` as the built-in `FEaaSWrapper`
- component-map.ts registers `BYOCCacheComponentsServerWrapper` as the built-in `BYOCWrapper`

When includeVariants is true:
- Includes component **variants** in the generated map(s) alongside base components
- Preserves the same client/server filtering rules (variants obey clientComponentMap filtering)
- Variant entries are emitted using the same naming/keys convention as their base components

Template Customization:
- mapTemplate: Custom template for main component map (works for both single and dual map modes)
- clientMapTemplate: Custom template for client component map (App Router only)

## Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `params` | [`NextjsGenerateMapArgs`](../type-aliases/NextjsGenerateMapArgs.md) | The parameters for the generateMap function. |

## Returns

`void`
