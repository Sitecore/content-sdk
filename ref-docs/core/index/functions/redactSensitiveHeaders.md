[**@sitecore-content-sdk/core**](../../README.md)

***

[@sitecore-content-sdk/core](../../README.md) / [index](../README.md) / redactSensitiveHeaders

# Function: redactSensitiveHeaders()

> **redactSensitiveHeaders**(`headers`): `Record`\<`string`, `string` \| `string`[]\>

Defined in: [packages/core/src/redact-headers.ts:16](https://github.com/Sitecore/content-sdk/blob/06eb373aacbe7b1fabdd8e5d2b21a38e5d6d5192/packages/core/src/redact-headers.ts#L16)

**`Internal`**

Returns a copy of headers with sensitive values replaced for safe debug logging.
Header names are matched case-insensitively. The input object is not modified.

## Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `headers` | `Record`\<`string`, `string` \| `string`[]\> | Headers as key/value pairs. |

## Returns

`Record`\<`string`, `string` \| `string`[]\>

Copy of headers safe for logging.
