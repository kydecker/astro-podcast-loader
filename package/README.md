# astro-podcast-loader

Turn a podcast RSS feed into an [Astro](https://astro.build) [content collection](https://docs.astro.build/en/guides/content-collections/).

- Works with any podcast host that publishes an RSS feed
- Typed, validated episode data, including iTunes fields like season, duration and artwork
- Show notes are sanitized with [sanitize-html](https://github.com/apostrophecms/apostrophe/blob/main/packages/sanitize-html/README.md) and ready to render with `<Content />`
- Use the parser on its own to build a custom loader

> **Note:** This loader reads podcast data from the RSS feed of a third-party hosting platform. To create, host and manage a podcast, use a platform like [Libsyn](https://libsyn.com), [Transistor](https://transistor.fm), [Buzzsprout](https://www.buzzsprout.com) or [Simplecast](https://www.simplecast.com), then give the loader the URL of your feed.

## Quick start

Requires Astro 7 or later.

```sh
npm install astro-podcast-loader
```

Then use `podcastLoader` to load data from an RSS feed:

```ts
// src/content.config.ts
import { defineCollection } from "astro:content";
import { podcastLoader } from "astro-podcast-loader";

const friendsAtTheTable = defineCollection({
  loader: podcastLoader({ url: "https://friendsatthetable.libsyn.com/rss" }),
});

export const collections = { friendsAtTheTable };
```

The feed is fetched when the site is built and when the dev server starts. To publish new episodes, rebuild the site, for example on a schedule.

For more than one podcast, add a collection for each. See the [API Reference](#api-reference) for all options and functions.

## API Reference

Import these from `astro-podcast-loader`:

| Export                                          | Description                                                 |
| ----------------------------------------------- | ----------------------------------------------------------- |
| [`podcastLoader`](#podcastloader)               | Loads a podcast's episodes into a content collection.       |
| [`getEpisodes`](#getepisodes)                   | Gets the episodes of one or more collections, newest first. |
| [`getShow`](#getshow)                           | Gets the details of a collection's show.                    |
| [`podcastEpisodeSchema`](#podcastepisodeschema) | The schema of an episode's `data`.                          |
| [`sanitizeDefaults`](#sanitizedefaults)         | The default options for sanitizing show notes.              |

### `podcastLoader`

`podcastLoader(options)` returns a loader for `defineCollection`. Each episode becomes one entry in the collection.

| Option          | Type                                             | Description                                                                                                         |
| --------------- | ------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------- |
| `url`           | `string`                                         | The URL of the podcast's RSS feed. Required.                                                                        |
| `generateSlug`  | `({ link, guid, title }) => string \| undefined` | Generates each episode's slug. See [`generateSlug`](#generateslug).                                                 |
| `sanitize`      | `object \| ((html) => string)`                   | Options for sanitize-html, or a function to use instead of it. See [`sanitize`](#sanitize).                         |
| `summaryLength` | `number`                                         | The length at which a summary stops, in characters. The paragraph that reaches it is kept whole. Defaults to `200`. |

The build fails, with a message saying why, if:

- the feed can't be fetched, isn't RSS or has no title
- an episode is missing a guid, title or valid date, or its audio URL is invalid
- two episodes have the same guid
- `generateSlug` returns the same slug twice, or no slug

Episodes without an audio file are skipped with a warning.

#### Entries

This is part of what `getEntry("friendsAtTheTable", "perpetua-prelude-01")` returns for [an episode of Friends at the Table](https://friendsatthetable.net/perpetua-prelude-01):

```js
{
  id: "perpetua-prelude-01",
  data: {
    title: "Perpetua Prelude 01",
    pubDate: new Date("2025-03-13T23:17:00.000Z"),
    season: 9,
    episode: 1,
    audio: {
      url: "https://traffic.libsyn.com/…",
      type: "audio/mpeg",
      duration: 5125,
    },
    summary: "A CLOCK STRIKES. A BELL RINGS. Welcome to Perpetua: Prelude, …",
  },
  rendered: { html: "<p><em>A CLOCK STRIKES. A BELL RINGS.</em></p> …" },
}
```

| Field in `data`   | Type                                | Description                                                                                                |
| ----------------- | ----------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `slug`            | `string`                            | The same as the entry's `id`. See [`generateSlug`](#generateslug).                                         |
| `guid`            | `string`                            | The episode's unique ID in the feed.                                                                       |
| `title`           | `string`                            | Plain text.                                                                                                |
| `link`            | `string?`                           | The episode's page, according to the feed.                                                                 |
| `pubDate`         | `Date`                              | When the episode was published.                                                                            |
| `season`          | `number?`                           | The season number.                                                                                         |
| `episode`         | `number?`                           | The episode number.                                                                                        |
| `episodeType`     | `"full" \| "bonus" \| "trailer"`    | Defaults to `"full"`.                                                                                      |
| `explicit`        | `boolean?`                          | Whether the episode is marked as explicit.                                                                 |
| `audio.url`       | `string`                            | The audio file.                                                                                            |
| `audio.type`      | `string?`                           | The audio file's MIME type.                                                                                |
| `audio.length`    | `number?`                           | The audio file's size in bytes.                                                                            |
| `audio.duration`  | `number?`                           | The audio file's duration in seconds.                                                                      |
| `transcripts`     | `{ url, type?, language?, rel? }[]` | Links to transcripts, often the same one in several formats. `rel` is `"captions"` for those with timings. |
| `chapters`        | `{ url, type? }?`                   | A link to a JSON file of chapters.                                                                         |
| `cover`           | `string?`                           | The URL of the episode's cover, or the show's if it has none.                                              |
| `summary`         | `string`                            | The opening paragraphs as plain text. Set how long it is with [`summaryLength`](#podcastloader).           |

Fields marked `?` are `undefined` when the feed leaves them out, or when a URL isn't a valid `http` or `https` address. Audio, covers, transcripts and chapters are links to files on your podcast host.

Display an episode's show notes with Astro's `render`:

```astro
---
// src/pages/episodes/[id].astro
import { getCollection, render } from "astro:content";

export async function getStaticPaths() {
  const episodes = await getCollection("friendsAtTheTable");
  return episodes.map((episode) => ({
    params: { id: episode.id },
    props: { episode },
  }));
}

const { episode } = Astro.props;
const { Content } = await render(episode);
---

<h1>{episode.data.title}</h1>
<Content />
```

`<Content />` and `rendered.html` are sanitized HTML. Titles and summaries are plain text that can contain characters like `<`, so output them with `{data.title}`, which Astro escapes. Transcript and chapter files come straight from your podcast host, so sanitize them before displaying them as HTML.

#### `generateSlug`

An episode's slug is used as its entry's `id`. By default it's made from the title, so "Perpetua Prelude 01" becomes `perpetua-prelude-01`. If a title repeats, later episodes are numbered.

These slugs change when a title is edited, and numbered ones can change if your feed drops old episodes. For permanent URLs, use the last segment of each episode's link, if your feed has them:

```ts
podcastLoader({
  url: "https://friendsatthetable.libsyn.com/rss",
  generateSlug: ({ link }) => link?.split("/").filter(Boolean).at(-1),
});
```

Slugs must be unique within the feed.

#### `sanitize`

Show notes and the show's description are third-party HTML, so they're sanitized with [sanitize-html](https://github.com/apostrophecms/apostrophe/blob/main/packages/sanitize-html/README.md).

By default, it strips all scripts, styles, embeds like `<iframe>`, attributes like `class`, `style` and `onclick`, and unsafe URLs.

You can customize `sanitize` using [options for sanitize-html](https://github.com/apostrophecms/apostrophe/blob/main/packages/sanitize-html/README.md) to have more control over how the RSS feed is sanitized and transformed.

```ts
podcastLoader({
  url: "https://friendsatthetable.libsyn.com/rss",
  sanitize: {
    // Disallow `<table>` elements
    allowedTags: sanitizeDefaults.allowedTags.filter((tag) => tag !== "table"),
    transformTags: {
      // Make all `<h1>` tags render as `<h2>` instead
      h1: "h2",
      // Pass a custom `?width` param to the image host
      img: (tagName, attribs) => ({
        tagName,
        attribs: { ...attribs, src: `${attribs.src}?width=1200` },
      }),
    },
  },
});
```

### `getEpisodes`

`getEpisodes(collections, filter?)` gets the episodes of one collection:

```ts
const episodes = await getEpisodes("friendsAtTheTable");
```

Multiple shows can be fetched at once, sorted newest first:

```ts
const all = await getEpisodes(["friendsAtTheTable", "sideStory"]);
```

Pass a function to filter episodes:

```ts
const bonus = await getEpisodes(
  "friendsAtTheTable",
  ({ data }) => data.episodeType === "bonus",
);
```

Two shows can have episodes with the same `id`. When combining them, include each episode's `collection` in its URL.

### `getShow`

`getShow(collection)` gets the details of a collection's show, with its description as a component:

```astro
---
// src/pages/about.astro
import { getShow } from "astro-podcast-loader";

const { title, author, Content } = await getShow("friendsAtTheTable");
---

<h1>{title}</h1>
{author && <p>By {author}</p>}
<Content />
```

On an episode's page, use `getShow(episode.collection)`. It throws an error if the collection has no episodes.

| Field        | Type                     | Description                                                                  |
| ------------ | ------------------------ | ---------------------------------------------------------------------------- |
| `title`      | `string`                 | Plain text.                                                                  |
| `summary`    | `string`                 | The opening paragraphs of the description as plain text.                     |
| `Content`    | `Component`              | The description, sanitized. Display it with `<Content />`.                   |
| `link`       | `string?`                | The show's website, according to the feed.                                   |
| `cover`      | `string?`                | The URL of the show's cover.                                                 |
| `author`     | `string?`                | The show's author.                                                           |
| `language`   | `string?`                | A language code, like `en` or `en-us`.                                       |
| `copyright`  | `string?`                | The show's copyright.                                                        |
| `categories` | `string[]`               | Categories, each followed by its subcategories.                              |
| `type`       | `"episodic" \| "serial"` | Whether to listen in any order, or from the start. Defaults to `"episodic"`. |
| `explicit`   | `boolean?`               | Whether the show is marked as explicit.                                      |

### `podcastEpisodeSchema`

The [Zod](https://zod.dev) schema of an episode's `data`, used by default. Extend it to change or add to the data, such as to require a season:

```ts
import { defineCollection } from "astro:content";
import { z } from "astro/zod";
import { podcastEpisodeSchema, podcastLoader } from "astro-podcast-loader";

const mediaClubPlus = defineCollection({
  loader: podcastLoader({ url: "https://feeds.libsyn.com/484704/rss" }),
  schema: podcastEpisodeSchema.extend({ season: z.number() }),
});
```

The build then fails if an episode has no season.

### `sanitizeDefaults`

The default options for [`sanitize`](#sanitize), to add to or filter. They're sanitize-html's own [default options](https://github.com/apostrophecms/apostrophe/blob/main/packages/sanitize-html/README.md#default-options), plus images.

### Types

`PodcastLoaderOptions`, `GenerateSlugOptions`, `Sanitize`, `PodcastCollection` and `Show`.

## Advanced: work with feeds directly

To build a custom loader or read a feed yourself, import these from `astro-podcast-loader/feed`:

| Export                    | Description                                          |
| ------------------------- | ---------------------------------------------------- |
| [`loadFeed`](#loadfeed)   | Fetches and parses a feed, and validates its show.   |
| [`parseFeed`](#parsefeed) | Parses a feed's XML into a show and its episodes.    |
| [`parseXml`](#parsexml)   | Parses a feed's XML, keeping its original structure. |
| [`text`](#text)           | Gets the text of an element from `parseXml`.         |

### `loadFeed`

`loadFeed(url, options?)` fetches and parses a feed, and validates its show. It takes the same options as [`podcastLoader`](#podcastloader), apart from `url`. Errors include the feed's URL.

Use it to combine episodes with other data in a custom loader:

```ts
import { loadFeed } from "astro-podcast-loader/feed";

const { show, episodes } = await loadFeed(
  "https://friendsatthetable.libsyn.com/rss",
);
const withImages = episodes.map((episode) => ({
  ...episode,
  hasImages: episode.html.includes("<img"),
}));
```

Episodes aren't validated, so that you can change them first. Validate them with [`podcastEpisodeSchema`](#podcastepisodeschema), or a schema that extends it.

### `parseFeed`

`parseFeed(xml, options?)` parses XML you already have, like a saved or private feed. It takes the same options as [`podcastLoader`](#podcastloader), apart from `url`.

```ts
import { parseFeed } from "astro-podcast-loader/feed";

const { show, episodes } = parseFeed(xml);
```

`episodes` are in feed order. Each episode's show notes, and the show's description, are in `html`. The data isn't validated. Validate episodes with [`podcastEpisodeSchema`](#podcastepisodeschema).

### `parseXml`

`parseXml(xml)` parses a feed's XML into an object with its original element names, to read any field in the feed. Attributes start with `@_`, and `item` is always an array.

```ts
const [latest] = parseXml(xml).rss.channel.item;
```

### `text`

`text(element)` gets the text of an element from `parseXml`, or of the first if it's repeated. It returns `undefined` if there's no text.

```ts
text(latest.title); // "Perpetua Prelude 01"
```

### Feed types

`ParseFeedOptions`, `LoadedFeed`, `PodcastFeed`, `PodcastShow`, `PodcastEpisode`, `Transcript` and `RssItem`.

## License

[MIT](LICENSE)
