[**@sitecore-content-sdk/content**](../../README.md)

***

[@sitecore-content-sdk/content](../../README.md) / [cache](../README.md) / buildSitecoreDictionaryCacheTag

# Function: buildSitecoreDictionaryCacheTag()

> **buildSitecoreDictionaryCacheTag**(`params`): `string`

Defined in: [content/src/cache/cache-tags.ts:85](https://github.com/Sitecore/content-sdk/blob/f81eea6062d09159d530ff45bf5cf78c4e90999c/packages/content/src/cache/cache-tags.ts#L85)

Tag for dictionary data scoped to site + locale.

## Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `params` | [`BuildSitecoreDictionaryCacheTagParams`](../type-aliases/BuildSitecoreDictionaryCacheTagParams.md) | Site and locale for the dictionary fetch. |

## Returns

`string`

`sc:dict:<site>:<locale>`.
