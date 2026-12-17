---
'@sitecore-content-sdk/react': patch
---

Match Atoms rendering variants in `ComponentRef` to `params.FieldNames` case-insensitively so casing differences do not incorrectly select the default variant. Preserve the original component path casing when fetching the document.
