---
'@sitecore-content-sdk/content': patch
---

Append `edit=true` to the site theme stylesheet URL in non-production rendering (Preview, Edit, and Design Library) so the theme delivery endpoint serves the in-progress theme. Normal (live) rendering keeps the URL unchanged.
