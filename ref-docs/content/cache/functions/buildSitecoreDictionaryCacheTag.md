[**@sitecore-content-sdk/content**](../../README.md)

***

[@sitecore-content-sdk/content](../../README.md) / [cache](../README.md) / buildSitecoreDictionaryCacheTag

# Function: buildSitecoreDictionaryCacheTag()

> **buildSitecoreDictionaryCacheTag**(`params`): `string`

Defined in: [content/src/cache/cache-tags.ts:85](https://github.com/Sitecore/content-sdk/blob/cd1fa313a04675802efe4a7a8935d6d698cda7d6/packages/content/src/cache/cache-tags.ts#L85)

Tag for dictionary data scoped to site + locale.

## Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `params` | [`BuildSitecoreDictionaryCacheTagParams`](../type-aliases/BuildSitecoreDictionaryCacheTagParams.md) | Site and locale for the dictionary fetch. |

## Returns

`string`

`sc:dict:<site>:<locale>`.
