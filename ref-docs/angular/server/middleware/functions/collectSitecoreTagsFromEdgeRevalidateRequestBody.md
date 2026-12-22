[**@sitecore-content-sdk/angular**](../../../README.md)

***

[@sitecore-content-sdk/angular](../../../README.md) / [server/middleware](../README.md) / collectSitecoreTagsFromEdgeRevalidateRequestBody

# Function: collectSitecoreTagsFromEdgeRevalidateRequestBody()

> **collectSitecoreTagsFromEdgeRevalidateRequestBody**(`body`, `options`): `string`[]

Defined in: packages/content/types/cache/edge-revalidation.d.ts:79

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
