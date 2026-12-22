---
name: content-sdk-component-registration
description: Registers components in .sitecore/component-map.ts for Pages Router layout and editing.
---

# Component registration (Pages Router)

**Detail:** [AGENTS-router-specifics.md#component-map-and-layout](../../docs/AGENTS-router-specifics.md#component-map-and-layout)
**Read first:** `.sitecore/component-map.ts`

## When

- Component not found in layout/editor
- Task touches the component map

## Rules

- Every layout component must be in `.sitecore/component-map.ts`
- Prefer auto-generation from `src/components/`; edit manually only when generator cannot handle the case
- Lazy (`next/dynamic`) components require a self-managed component map: remove `sitecore-tools:generate-map` (and `sitecore-tools:generate-map:watch`) from the `build` and `dev` scripts and maintain `.sitecore/component-map.ts` by hand. The generated map does not support lazy components. See "Lazy-loaded variants" in `content-sdk-component-variants`

## Stop

- Stop if renaming map entries would break published layout without Sitecore-side update

Docs: [Content SDK](https://doc.sitecore.com/sai/en/developers/content-sdk/sitecore-content-sdk-for-sitecoreai.html).
