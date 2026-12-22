---
'@sitecore-content-sdk/react': minor
'@sitecore-content-sdk/nextjs': minor
'create-content-sdk-app': patch
---

Support SXA rendering variants for lazy (`next/dynamic`) components in a self-managed component map, without registering each variant. Pass the loaded module to the new `withVariants` helper and all of its named exports become available as variants:

```ts
import dynamic from 'next/dynamic';
import { withVariants } from '@sitecore-content-sdk/nextjs';

const Promo = dynamic(() => import('src/components/Promo').then(withVariants));

export const componentMap = new Map([['Promo', Promo]]);
```

`withVariants` renders the export named in `rendering.params.FieldNames`, or the `default` / `Default` export when no variant is requested. An unknown variant renders `MissingComponent`; it never falls back to the default export. It is stateless: the variant is resolved from props on each render.

Placeholders now pass SXA variant requests on to the component when the component map entry is a single component (function, class, `forwardRef` or `memo`, such as a `dynamic()` result) instead of a module object. This works on Pages Router and App Router, including `dynamic(..., { ssr: false })`. Module objects (`import * as X`, `{ ...X }`, `{ Default, One }`) are resolved as before: the variant export is used, or `MissingComponent` is rendered for an unknown variant. As a result, a variant request for a single component entry that does not use `withVariants` renders that component instead of `MissingComponent`.

Lazy (`next/dynamic`) components require a self-managed component map; the generated map does not support them. The component registration and variants skills in the Next.js templates describe the self-managed setup. On App Router, a Client Component imported by the server map is bundled with the page, so to load its code on demand, register a small `'use client'` wrapper in both maps that exports each variant name as `dynamic(() => import('./PromoVariants').then(withVariants))`. Use `ssr: false` in that wrapper, not in the component maps: the maps are also imported on the server, where Next.js rejects `ssr: false`.
