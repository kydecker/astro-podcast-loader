---
astro-podcast-loader: minor
---

**Breaking:** Add `getShow` to get a show's details, which are no longer in each episode's `data.show`. Show descriptions are now rendered using `<Content />`.

```astro
---
import { getShow } from "astro-podcast-loader";

const { title, Content } = await getShow("friendsAtTheTable");
---

<h1>{title}</h1>
<Content />
```

`parseFeed` now returns the show's description as `show.html` instead of `show.description`, and `podcastEpisodeSchema` no longer includes `show`. Use the new `podcastShowSchema` from `astro-podcast-loader/feed` to validate a show.
