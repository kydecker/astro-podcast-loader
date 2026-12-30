# astro-podcast-loader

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
