[**@sitecore-content-sdk/content**](../../README.md)

***

[@sitecore-content-sdk/content](../../README.md) / [cache](../README.md) / buildSitecoreItemCacheTagFromRouteData

# Function: buildSitecoreItemCacheTagFromRouteData()

> **buildSitecoreItemCacheTagFromRouteData**(`route`, `fallbackLocale`): `string` \| `null`

Defined in: [content/src/cache/cache-tags.ts:101](https://github.com/Sitecore/content-sdk/blob/f81eea6062d09159d530ff45bf5cf78c4e90999c/packages/content/src/cache/cache-tags.ts#L101)

**`Internal`**

Builds an item cache tag from Sitecore layout route data when `itemId` is present.
Prefers `itemLanguage` from Sitecore when set; otherwise uses `fallbackLocale`.

## Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `route` | [`RouteData`](../../layout/interfaces/RouteData.md)\<`Record`\<`string`, [`Field`](../../layout/interfaces/Field.md)\<[`GenericFieldValue`](../../layout/type-aliases/GenericFieldValue.md)\> \| [`Item`](../../layout/interfaces/Item.md) \| [`Item`](../../layout/interfaces/Item.md)[]\>\> \| `null` \| `undefined` | Route node from layout (item id and language). |
| `fallbackLocale` | `string` | Locale used when `route.itemLanguage` is not set. |

## Returns

`string` \| `null`

Item cache tag, or `null` when `route` is missing or `route.itemId` is not set.
