---
astro-podcast-loader: minor
---

**Breaking:** Remove `fetchFeed`, `parseFeed` and `podcastShowSchema`, and the `PodcastFeed` and `PodcastShow` types, from `astro-podcast-loader/feed`. Use `loadFeed`, which fetches and parses a feed and validates its show:

```diff
- import { fetchFeed, parseFeed } from "astro-podcast-loader/feed";
+ import { loadFeed } from "astro-podcast-loader/feed";

- const { show, episodes } = parseFeed(await fetchFeed(url));
+ const { show, episodes } = await loadFeed(url);
```
