[**@sitecore-content-sdk/nextjs**](../../README.md)

***

[@sitecore-content-sdk/nextjs](../../README.md) / [index](../README.md) / DesignLibraryApp

# Function: DesignLibraryApp()

> **DesignLibraryApp**(`props`): `Promise`\<`null` \| `Element`\>

Defined in: [nextjs/src/components/DesignLibrary/DesignLibraryApp.tsx:18](https://github.com/Sitecore/content-sdk/blob/47c7bd56c2f7d9d5bb8e235658828b6d6a0e3f51/packages/nextjs/src/components/DesignLibrary/DesignLibraryApp.tsx#L18)

Next.js Design Library entry. Passes server actions that authorize the editing
secret header into the React Design Library. The React package keeps empty
default actions and uses these props instead.

## Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `props` | `DesignLibraryServerProps` | Design Library app props from the sample layout. |

## Returns

`Promise`\<`null` \| `Element`\>

The Design Library tree, or null when the page has no route.
