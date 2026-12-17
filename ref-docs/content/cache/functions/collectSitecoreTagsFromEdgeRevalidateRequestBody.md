[**@sitecore-content-sdk/content**](../../README.md)

***

[@sitecore-content-sdk/content](../../README.md) / [cache](../README.md) / collectSitecoreTagsFromEdgeRevalidateRequestBody

# Function: collectSitecoreTagsFromEdgeRevalidateRequestBody()

> **collectSitecoreTagsFromEdgeRevalidateRequestBody**(`body`, `options`): `string`[]

Defined in: [content/src/cache/edge-revalidation.ts:147](https://github.com/Sitecore/content-sdk/blob/f81eea6062d09159d530ff45bf5cf78c4e90999c/packages/content/src/cache/edge-revalidation.ts#L147)

Maps an Experience Edge webhook JSON body to Content SDK cache tag strings.

**`updates`** rows resolve to **`sc:item:…`** (locale from `entity_culture` or `defaultLocale`), except
rows where `entity_definition` is `"DictionaryEntry"`, which resolve to **`sc:dict:…`** scoped to the
site whose configured name prefixes the identifier and the same locale. Route/variant tags are
not inferred. Unmatched Dictionary entry updates are skipped
and logged on the `revalidate` debug namespace.

## Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `body` | [`SitecoreEdgeRevalidateRequestBody`](../type-aliases/SitecoreEdgeRevalidateRequestBody.md) \| `null` \| `undefined` | Webhook JSON body (updates). |
| `options` | [`CollectSitecoreTagsFromEdgeBodyOptions`](../type-aliases/CollectSitecoreTagsFromEdgeBodyOptions.md) | Default locale and site names for Dictionary entry updates. |

## Returns

`string`[]

Deduplicated cache tags. Empty strings are removed.
