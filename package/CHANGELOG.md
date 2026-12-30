# astro-podcast-loader

## 0.3.0

### Minor Changes

- cdecd91: Export `loadFeed` from `astro-podcast-loader/feed`, to fetch and parse a feed in one step in a custom loader.
- cdecd91: **Breaking:** Remove `fetchFeed`, `parseFeed` and `podcastShowSchema`, and the `PodcastFeed` and `PodcastShow` types, from `astro-podcast-loader/feed`. Use `loadFeed`, which fetches and parses a feed and validates its show:
  
  ```diff
  - import { fetchFeed, parseFeed } from "astro-podcast-loader/feed";
  + import { loadFeed } from "astro-podcast-loader/feed";
  
  - const { show, episodes } = parseFeed(await fetchFeed(url));
  + const { show, episodes } = await loadFeed(url);
  ```
- cdecd91: Add the `summaryLength` option, to set how long summaries are.
- cdecd91: **Breaking:** Throw an error if two episodes in a feed have the same guid.

### Patch Changes

- cdecd91: Load feeds faster by reading only the start of the show notes for each summary.
- cdecd91: Mark the package as free of side effects, so bundlers can leave out sanitize-html and Zod when only `parseXml` and `text` are used.

## 0.2.0

### Minor Changes

- fbcc9a0: **Breaking:** Move `durationSeconds` to `audio.duration`, still in seconds. Replace `episode.data.durationSeconds` with `episode.data.audio.duration`.
- fbcc9a0: **Breaking:** Rename `image` to `cover` on episodes and shows. Replace `episode.data.image` with `episode.data.cover`.
- fbcc9a0: **Breaking:** Add `getShow` to get a show's details, which are no longer in each episode's `data.show`. Show descriptions are now rendered using `<Content />`.
  
  ```astro
  ---
  import { getShow } from "astro-podcast-loader";
  
  const { title, Content } = await getShow("friendsAtTheTable");
  ---
  
  <h1>{title}</h1>
  <Content />
  ```
  
  `parseFeed` now returns the show's description as `show.html` instead of `show.description`, and `podcastEpisodeSchema` no longer includes `show`. Use the new `podcastShowSchema` from `astro-podcast-loader/feed` to validate a show.
- fbcc9a0: **Breaking:** Import `getEpisodes` from `astro-podcast-loader`, and `fetchFeed` and `parseFeed` from `astro-podcast-loader/feed`. The `/episodes` entry point is removed.
  
  ```diff
  - import { getEpisodes } from "astro-podcast-loader/episodes";
  - import { fetchFeed, parseFeed } from "astro-podcast-loader";
  + import { getEpisodes } from "astro-podcast-loader";
  + import { fetchFeed, parseFeed } from "astro-podcast-loader/feed";
  ```
  
  The `ParseFeedOptions`, `PodcastFeed`, `PodcastShow`, `PodcastEpisode` and `Transcript` types also move to `/feed`.

## 0.1.1

### Patch Changes

- 8cb002a: Reduce the number of dependencies shipped with astro-podcast-loader.

## 0.1.0

### Minor Changes

- 0167d6a: Initial release! `astro-podcast-loader` turns a podcast's RSS feed into an Astro content collection.
  
  - Loads episodes from any podcast host with an RSS feed, with typed and validated data.
  - Includes the podcast's own details, such as its title, description and cover, with every episode.
  - Sanitizes show notes, ready to display with `<Content />`.
  - Links to transcripts and chapters, if the feed has them.
  - Gets episodes from one or more podcasts, newest first, with `getEpisodes`.
  
  To get started, install the package:
  
  ```sh
  npm install astro-podcast-loader
  ```
  
  Then add your podcast's feed to a collection:
  
  ```ts
  // src/content.config.ts
  import { defineCollection } from "astro:content";
  import { podcastLoader } from "astro-podcast-loader";
  
  const episodes = defineCollection({
  	loader: podcastLoader({ url: "https://friendsatthetable.libsyn.com/rss" }),
  });
  
  export const collections = { episodes };
  ```
