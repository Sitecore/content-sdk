[**@sitecore-content-sdk/content**](../../README.md)

***

[@sitecore-content-sdk/content](../../README.md) / [cache](../README.md) / resolveConfiguredRevalidateSecret

# Function: resolveConfiguredRevalidateSecret()

> **resolveConfiguredRevalidateSecret**(`secretOption`, `envValue`): `string` \| `undefined`

Defined in: [content/src/cache/revalidate-secret.ts:9](https://github.com/Sitecore/content-sdk/blob/6afcb43ddaeb5f0df25dc81ae97ffb72c7c9ac3b/packages/content/src/cache/revalidate-secret.ts#L9)

**`Internal`**

Returns a non-empty trimmed revalidation secret, or `undefined` when unset or whitespace-only.
An explicit `secretOption` (including an empty string) wins over `envValue`.

## Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `secretOption` | `string` \| `undefined` | Explicit secret from handler options. |
| `envValue` | `string` \| `undefined` | Secret from `process.env` (e.g. `SITECORE_REVALIDATE_SECRET`). |

## Returns

`string` \| `undefined`

The resolved secret.
