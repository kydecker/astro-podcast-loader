# astro-podcast-loader

`astro-podcast-loader` turns a podcast's RSS feed into an [Astro](https://astro.build) [content collection](https://docs.astro.build/en/guides/content-collections/).

- Loads episodes from any podcast host with an RSS feed, with typed and validated data.
- Gets the podcast's own details, such as its title, description and cover, with `getShow`.
- Sanitizes show notes, ready to display with `<Content />`.
- Links to transcripts and chapters, if the feed has them.
- Gets episodes from one or more podcasts, newest first, with `getEpisodes`.

> **Note:** This loader reads podcast data from the RSS feed of a third-party hosting platform. To create, host and manage a podcast, use a platform like [Libsyn](https://libsyn.com), [Transistor](https://transistor.fm), [Buzzsprout](https://www.buzzsprout.com) or [Simplecast](https://www.simplecast.com), then give the loader the URL of your feed.

To get started, install the package:

```sh
npm install astro-podcast-loader
```

Then add a collection named after your podcast, with the URL of its feed:

```ts
// src/content.config.ts
import { defineCollection } from "astro:content";
import { podcastLoader } from "astro-podcast-loader";

const friendsAtTheTable = defineCollection({
  loader: podcastLoader({ url: "https://friendsatthetable.libsyn.com/rss" }),
});

export const collections = { friendsAtTheTable };
```

[Read the docs](package/README.md) for more info.

## In this repo

| Directory | For |
| ----- | ------- |
| package | Contents of the published `astro-podcast-loader` package |
| e2e | Example site and end-to-end Playwright tests |

## Development

```sh
pnpm install
pnpm build
pnpm test
pnpm test:coverage
pnpm test:e2e
pnpm --filter e2e dev
pnpm check:fix
```

Changes to the package need a changeset, added with `pnpm changeset`. Merging to `main` opens a pull request with the version bump, and merging that publishes to npm.
