---
astro-podcast-loader: minor
---

**Breaking:** Import `getEpisodes` from `astro-podcast-loader`, and `fetchFeed` and `parseFeed` from `astro-podcast-loader/feed`. The `/episodes` entry point is removed.

```diff
- import { getEpisodes } from "astro-podcast-loader/episodes";
- import { fetchFeed, parseFeed } from "astro-podcast-loader";
+ import { getEpisodes } from "astro-podcast-loader";
+ import { fetchFeed, parseFeed } from "astro-podcast-loader/feed";
```

The `ParseFeedOptions`, `PodcastFeed`, `PodcastShow`, `PodcastEpisode` and `Transcript` types also move to `/feed`.
