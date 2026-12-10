[**@sitecore-content-sdk/core**](../../README.md)

***

[@sitecore-content-sdk/core](../../README.md) / [tools](../README.md) / redactSensitiveHeaders

# Function: redactSensitiveHeaders()

> **redactSensitiveHeaders**(`headers`): `Record`\<`string`, `string` \| `string`[]\>

Defined in: [packages/core/src/tools/redact-headers.ts:16](https://github.com/Sitecore/content-sdk/blob/892e6b219b25d086b900f2c60290904509cfb24f/packages/core/src/tools/redact-headers.ts#L16)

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
