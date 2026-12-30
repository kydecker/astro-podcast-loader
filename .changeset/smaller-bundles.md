---
astro-podcast-loader: patch
---

Mark the package as free of side effects, so bundlers can leave out sanitize-html and Zod when only `parseXml` and `text` are used.
