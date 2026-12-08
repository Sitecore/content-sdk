---
'@sitecore-content-sdk/react': patch
---

Use the selected rendering variant (`params.FieldNames`) when choosing which pipe-separated `ComponentRef` path to render. Non-default atom variants were ignored because the placeholder read `params.fieldNames`.
