[**@sitecore-content-sdk/content**](../../README.md)

***

[@sitecore-content-sdk/content](../../README.md) / [client](../README.md) / getEdgeProxyFormsUrl

# Function: getEdgeProxyFormsUrl()

> **getEdgeProxyFormsUrl**(`formId`, `sitecoreEdgeUrl?`, `language?`): `string`

Defined in: [content/src/client/edge-proxy.ts:33](https://github.com/Sitecore/content-sdk/blob/157dbfb7bd9ccf89ea1543033306d1847ebcc2ea/packages/content/src/client/edge-proxy.ts#L33)

**`Internal`**

Generates a URL for accessing Sitecore Edge Platform Forms using the provided form ID.
The context id is sent in the `x-sitecore-contextid` request header by the caller.

## Parameters

| Parameter | Type | Default value | Description |
| ------ | ------ | ------ | ------ |
| `formId` | `string` | `undefined` | The unique form id. |
| `sitecoreEdgeUrl?` | `string` | `constants.SITECORE_EDGE_PLATFORM_URL_DEFAULT` | The base endpoint URL for the Edge Platform (resolved at config level). Defaults to platform URL. |
| `language?` | `string` | `undefined` | Page language used to load the matching multilingual form version. |

## Returns

`string`

The complete URL for accessing forms through the Edge Platform.

## Throws

If `formId` is empty or consists only of dots (`.`, `..`), which URL parsers treat as path segments.
