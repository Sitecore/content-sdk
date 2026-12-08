[**@sitecore-content-sdk/content**](../../../README.md)

***

[@sitecore-content-sdk/content](../../../README.md) / [tools/index-node](../README.md) / ExtractFilesConfig

# Type Alias: ExtractFilesConfig

> **ExtractFilesConfig** = `object`

Defined in: [content/src/tools/codegen/extract-files.ts:23](https://github.com/Sitecore/content-sdk/blob/f9db5f3451cb95114e777724236aa897fcbb0783/packages/content/src/tools/codegen/extract-files.ts#L23)

Configuration for the [extractFiles](../variables/extractFiles.md) build command.

## Properties

### clientComponentMapPath?

> `optional` **clientComponentMapPath?**: `string`

Defined in: [content/src/tools/codegen/extract-files.ts:25](https://github.com/Sitecore/content-sdk/blob/f9db5f3451cb95114e777724236aa897fcbb0783/packages/content/src/tools/codegen/extract-files.ts#L25)

***

### componentMapPath?

> `optional` **componentMapPath?**: `string`

Defined in: [content/src/tools/codegen/extract-files.ts:24](https://github.com/Sitecore/content-sdk/blob/f9db5f3451cb95114e777724236aa897fcbb0783/packages/content/src/tools/codegen/extract-files.ts#L24)

***

### ~~customValidateDeployContext?~~

> `optional` **customValidateDeployContext?**: () => `boolean`

Defined in: [content/src/tools/codegen/extract-files.ts:48](https://github.com/Sitecore/content-sdk/blob/f9db5f3451cb95114e777724236aa897fcbb0783/packages/content/src/tools/codegen/extract-files.ts#L48)

Additional check that can only further restrict the built-in deploy context detection.
Ignored when `enabled` is set.

#### Returns

`boolean`

#### Deprecated

Use `enabled` instead.

***

### enabled?

> `optional` **enabled?**: `boolean` \| (() => `boolean`)

Defined in: [content/src/tools/codegen/extract-files.ts:42](https://github.com/Sitecore/content-sdk/blob/f9db5f3451cb95114e777724236aa897fcbb0783/packages/content/src/tools/codegen/extract-files.ts#L42)

Controls whether code extraction runs in the current build.

- When omitted (default), extraction runs only when the build is detected as a
SitecoreAI Deploy, Vercel or Netlify deployment.
- When provided, it replaces that detection, so extraction can run on any CI/CD
platform (e.g. Azure DevOps, GitHub Actions, Jenkins) or be turned off explicitly.

Prefer deriving the value from a CI environment variable rather than hard-coding `true`,
otherwise local builds with client credentials configured will extract code as well.
`disableCodeGeneration` in the Sitecore config still takes precedence.

#### Examples

```ts
extractFiles({ enabled: process.env.CI === 'true' })
```

```ts
extractFiles({ enabled: () => !!process.env.TF_BUILD })
```

***

### gatherCompanionFiles?

> `optional` **gatherCompanionFiles?**: (`componentFilePath`, `componentKey`) => [`ExtractedFile`](ExtractedFile.md)[]

Defined in: [content/src/tools/codegen/extract-files.ts:54](https://github.com/Sitecore/content-sdk/blob/f9db5f3451cb95114e777724236aa897fcbb0783/packages/content/src/tools/codegen/extract-files.ts#L54)

Optional hook to gather additional source files a resolved component references
externally (e.g. Angular `templateUrl` / `styleUrls`). Called once per resolved
component file; each returned file is dispatched to the mesh endpoint alongside it.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `componentFilePath` | `string` |
| `componentKey` | `string` |

#### Returns

[`ExtractedFile`](ExtractedFile.md)[]
