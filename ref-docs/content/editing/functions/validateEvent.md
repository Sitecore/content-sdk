[**@sitecore-content-sdk/content**](../../README.md)

***

[@sitecore-content-sdk/content](../../README.md) / [editing](../README.md) / validateEvent

# Function: validateEvent()

> **validateEvent**(`e`, `eventName`): `boolean`

Defined in: [content/src/editing/design-library.ts:151](https://github.com/Sitecore/content-sdk/blob/7b5b37c12986e022365e2439ef7a2824d8f7a357/packages/content/src/editing/design-library.ts#L151)

**`Internal`**

Validates that a MessageEvent has the expected event name, required data and a valid origin.

## Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `e` | `MessageEvent` | The message event to validate. |
| `eventName` | `string` | The expected event name to match against e.data.name. |

## Returns

`boolean`

True if the event should be processed; otherwise false.
