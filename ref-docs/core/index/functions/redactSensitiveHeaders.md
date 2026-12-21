[**@sitecore-content-sdk/core**](../../README.md)

***

[@sitecore-content-sdk/core](../../README.md) / [index](../README.md) / redactSensitiveHeaders

# Function: redactSensitiveHeaders()

> **redactSensitiveHeaders**(`headers`): `Record`\<`string`, `string` \| `string`[]\>

Defined in: [packages/core/src/redact-headers.ts:16](https://github.com/Sitecore/content-sdk/blob/80d5e787e238e40a00c28e5e63404c2074733902/packages/core/src/redact-headers.ts#L16)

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
