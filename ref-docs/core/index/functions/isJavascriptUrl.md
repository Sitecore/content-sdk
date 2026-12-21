[**@sitecore-content-sdk/core**](../../README.md)

***

[@sitecore-content-sdk/core](../../README.md) / [index](../README.md) / isJavascriptUrl

# Function: isJavascriptUrl()

> **isJavascriptUrl**(`url`): `boolean`

Defined in: [packages/core/src/utils/utils.ts:255](https://github.com/Sitecore/content-sdk/blob/06eb373aacbe7b1fabdd8e5d2b21a38e5d6d5192/packages/core/src/utils/utils.ts#L255)

**`Internal`**

Whether an href is a javascript: URL that React blocks.
Case-insensitive. Allows leading spaces and control characters, and tab or
newline characters between the letters of the scheme.

## Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `url` | `string` | candidate href |

## Returns

`boolean`

true when the URL uses the javascript protocol

## See

https://github.com/facebook/react/blob/main/packages/react-dom-bindings/src/shared/sanitizeURL.js
