# astro-podcast-loader

A content loader for [Astro](https://astro.build) that turns a podcast RSS feed into a [content collection](https://docs.astro.build/en/guides/content-collections/).

- Works with any podcast host that publishes an RSS feed.
- Typed, validated episode data, including iTunes fields like season, duration and artwork.
- The show's title, description, cover and more come with every episode.
- Links to transcripts and chapters, if the feed has them.
- Show notes are sanitized and ready to render with `<Content />`.
- Change how show notes are sanitized with the options of [sanitize-html](https://github.com/apostrophecms/sanitize-html).
- Use the parser on its own to build a custom loader.

> [!NOTE]
> This loader reads podcast data from the RSS feed of a third-party hosting platform. It doesn't create, host or manage a podcast. For that, use a platform like [Libsyn](https://libsyn.com), [Transistor](https://transistor.fm), [Buzzsprout](https://www.buzzsprout.com) or [Simplecast](https://www.simplecast.com), then give the loader the URL of your feed.

## Quick start

Requires Astro 7 or later.

```sh
npm install astro-podcast-loader
```

Add a collection with the URL of your feed:

```ts
// src/content.config.ts
import { defineCollection } from "astro:content";
import { podcastLoader } from "astro-podcast-loader";

const episodes = defineCollection({
  loader: podcastLoader({ url: "https://friendsatthetable.libsyn.com/rss" }),
});

export const collections = { episodes };
```

The feed is fetched when the site is built and when the dev server starts. To publish new episodes, rebuild the site, for example on a schedule.

For more than one podcast, see [Load multiple podcasts](#load-multiple-podcasts).

## Collection data

The collection has one entry for each episode in the feed. This is part of what `getEntry("episodes", "perpetua-prelude-01")` returns for [an episode of Friends at the Table](https://friendsatthetable.net/perpetua-prelude-01):

```js
{
  id: "perpetua-prelude-01",
  data: {
    title: "Perpetua Prelude 01",
    pubDate: new Date("2025-03-13T23:17:00.000Z"),
    season: 9,
    episode: 1,
    durationSeconds: 5125,
    audio: { url: "https://traffic.libsyn.com/…", type: "audio/mpeg" },
    summary: "A CLOCK STRIKES. A BELL RINGS. Welcome to Perpetua: Prelude, …",
    show: { title: "Friends at the Table", type: "serial" },
  },
  rendered: { html: "<p><em>A CLOCK STRIKES. A BELL RINGS.</em></p> …" },
}
```

### Episode fields

| Field in `data`   | Type                                | Description                                                                                              |
| ----------------- | ----------------------------------- | -------------------------------------------------------------------------------------------------------- |
| `slug`            | `string`                            | The same as the entry's `id`. See [Episode slugs](#episode-slugs).                                       |
| `guid`            | `string`                            | The episode's unique ID in the feed.                                                                     |
| `title`           | `string`                            | Plain text.                                                                                              |
| `link`            | `string?`                           | The episode's page, according to the feed.                                                               |
| `pubDate`         | `Date`                              | When the episode was published.                                                                          |
| `season`          | `number?`                           | The season number.                                                                                       |
| `episode`         | `number?`                           | The episode number.                                                                                      |
| `episodeType`     | `"full" \| "bonus" \| "trailer"`    | Defaults to `"full"`.                                                                                    |
| `explicit`        | `boolean?`                          | Whether the episode is marked as explicit.                                                               |
| `audio.url`       | `string`                            | The audio file.                                                                                          |
| `audio.type`      | `string?`                           | The audio file's MIME type.                                                                              |
| `audio.length`    | `number?`                           | The audio file's size in bytes, not its duration.                                                        |
| `transcripts`     | `{ url, type?, language?, rel? }[]` | Links to [transcripts](#link-to-transcripts-and-chapters). `rel` is `"captions"` for those with timings. |
| `chapters`        | `{ url, type? }?`                   | A link to a JSON file of [chapters](#link-to-transcripts-and-chapters).                                  |
| `durationSeconds` | `number?`                           | The episode's duration.                                                                                  |
| `image`           | `string?`                           | The URL of the episode's cover, or the show's if it has none.                                            |
| `summary`         | `string`                            | The opening paragraphs as plain text, up to the end of the paragraph that passes 200 characters.         |
| `show`            | `object`                            | The [show](#show-fields) the episode belongs to.                                                         |

Fields marked `?` are `undefined` when the feed leaves them out, or when a URL isn't a valid `http` or `https` address.

The show notes aren't in `data`. Display them with [`<Content />`](#create-episode-pages), or read the HTML from `rendered.html`. Feeds can have two versions, in `description` and `content:encoded`, and the longer one is used.

### Show fields

Every episode includes the same details of its show, so there's no need to read the feed again:

| Field in `data`    | Type                     | Description                                                                  |
| ------------------ | ------------------------ | ---------------------------------------------------------------------------- |
| `show.title`       | `string`                 | Plain text.                                                                  |
| `show.summary`     | `string`                 | The opening paragraphs of the description as plain text.                     |
| `show.description` | `string`                 | The description as sanitized HTML.                                           |
| `show.link`        | `string?`                | The show's website, according to the feed.                                   |
| `show.image`       | `string?`                | The URL of the show's cover.                                                 |
| `show.author`      | `string?`                |                                                                              |
| `show.language`    | `string?`                | A language code, like `en` or `en-us`.                                       |
| `show.copyright`   | `string?`                |                                                                              |
| `show.categories`  | `string[]`               | Categories, each followed by its subcategories.                              |
| `show.type`        | `"episodic" \| "serial"` | Whether to listen in any order, or from the start. Defaults to `"episodic"`. |
| `show.explicit`    | `boolean?`               | Whether the show is marked as explicit.                                      |

## Usage

### List episodes

`getEpisodes` gets a collection's episodes, newest first:

```astro
---
// src/pages/index.astro
import { getEpisodes } from "astro-podcast-loader/episodes";

const episodes = await getEpisodes("episodes");
---

<ul>
  {episodes.map(({ id, data }) => (
    <li>
      <a href={`/episodes/${id}`}>{data.title}</a>
      <time datetime={data.pubDate.toISOString()}>
        {data.pubDate.toLocaleDateString("en", { dateStyle: "long" })}
      </time>
      <p>{data.summary}</p>
    </li>
  ))}
</ul>
```

The latest episode is `episodes[0]`. To list only some episodes, pass a filter:

```ts
const bonus = await getEpisodes(
  "episodes",
  ({ data }) => data.episodeType === "bonus",
);
```

### Create episode pages

Generate a page for each episode, with its show notes in `<Content />`:

```astro
---
// src/pages/episodes/[id].astro
import { getCollection, render } from "astro:content";

export async function getStaticPaths() {
  const episodes = await getCollection("episodes");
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

To feature a single episode elsewhere, get it by its `id`:

```ts
import { getEntry } from "astro:content";

const episode = await getEntry("episodes", "perpetua-prelude-01");
```

### Display podcast details

Read the show from any of its episodes:

```astro
---
// src/pages/about.astro
import { getCollection } from "astro:content";

const [episode] = await getCollection("episodes");
if (!episode) throw new Error("The podcast has no episodes");
const { show } = episode.data;
---

<h1>{show.title}</h1>
{show.author && <p>By {show.author}</p>}
<Fragment set:html={show.description} />
```

### Play audio

`audio.url` works with the browser's own player, or any player that takes a URL:

```astro
---
// src/components/Player.astro
import type { CollectionEntry } from "astro:content";

interface Props {
  episode: CollectionEntry<"episodes">;
}

const { title, audio, durationSeconds } = Astro.props.episode.data;
const minutes = durationSeconds && Math.round(durationSeconds / 60);
---

<audio controls preload="none" src={audio.url} aria-label={title}></audio>
{minutes && <p>{minutes} minutes</p>}
<a href={audio.url}>Download</a>
```

Audio is streamed from your podcast host, not copied to your site. With `preload="none"`, nothing is requested until someone presses play, which keeps pages light and avoids counting page views as downloads.

### Link to transcripts and chapters

Some podcast hosts add transcripts and chapters to the feed, as links to files. `transcripts` often has the same transcript in several formats, so pick one by its `type`. `chapters` links to a [JSON file](https://github.com/Podcastindex-org/podcast-namespace/blob/main/docs/examples/chapters/jsonChapters.md), which can be fetched when the site is built:

```astro
---
// src/components/Extras.astro
import type { CollectionEntry } from "astro:content";

interface Props {
  episode: CollectionEntry<"episodes">;
}

interface Chapter {
  startTime: number;
  title?: string;
}

const { transcripts, chapters } = Astro.props.episode.data;
const transcript = transcripts.find(({ type }) => type === "text/html");

let list: Chapter[] = [];
if (chapters) {
  const response = await fetch(chapters.url);
  if (response.ok) list = (await response.json()).chapters;
}
---

{transcript && <a href={transcript.url}>Transcript</a>}
<ol>
  {list.map(({ startTime, title }) => (
    <li>
      {Math.floor(startTime / 60)}:
      {String(Math.floor(startTime % 60)).padStart(2, "0")} {title}
    </li>
  ))}
</ol>
```

The files aren't sanitized. If you show an HTML transcript on your own page, sanitize it first.

### Display images

Images are URLs on your podcast host, and aren't downloaded by the loader. An episode's cover is in `image`, and the show's is in `show.image`. Covers are often 3000 pixels wide, so use Astro's `<Image />` to resize them:

```astro
---
// src/components/Cover.astro
import type { CollectionEntry } from "astro:content";
import { Image } from "astro:assets";

interface Props {
  episode: CollectionEntry<"episodes">;
}

const { image } = Astro.props.episode.data;
---

{image && <Image src={image} alt="" width={600} height={600} />}
```

Astro only resizes remote images you allow. Without this, `<Image />` links to the original:

```js
// astro.config.mjs
import { defineConfig } from "astro/config";

export default defineConfig({
  image: { remotePatterns: [{ protocol: "https" }] },
});
```

If your site renders pages on demand, list your podcast host in [`image.domains`](https://docs.astro.build/en/reference/configuration-reference/#imagedomains) instead. Otherwise anyone can use your site to resize any image.

Images inside the show notes appear at their original size and URL. [Change how they're sanitized](#customize-the-allowed-html) to rewrite their URLs, and CSS to fit them to the page.

### Load multiple podcasts

Give each show its own collection, and any [options](#options) it needs:

```ts
// src/content.config.ts
import { defineCollection } from "astro:content";
import { podcastLoader } from "astro-podcast-loader";

const friendsAtTheTable = defineCollection({
  loader: podcastLoader({ url: "https://friendsatthetable.libsyn.com/rss" }),
});

const sideStory = defineCollection({
  loader: podcastLoader({ url: "https://feeds.libsyn.com/574115/rss" }),
});

export const collections = { friendsAtTheTable, sideStory };
```

Use each collection on its own, or pass several to `getEpisodes` to combine them, newest first:

```ts
const episodes = await getEpisodes(["friendsAtTheTable", "sideStory"]);
```

An episode's `collection` says which show it's from, and `data.show` has the show's details. Two shows can have episodes with the same `id`, so include the collection in their URLs:

```astro
---
// src/pages/[show]/[id].astro
import { render } from "astro:content";
import { getEpisodes } from "astro-podcast-loader/episodes";

export async function getStaticPaths() {
  const episodes = await getEpisodes(["friendsAtTheTable", "sideStory"]);
  return episodes.map((episode) => ({
    params: { show: episode.collection, id: episode.id },
    props: { episode },
  }));
}

const { episode } = Astro.props;
const { Content } = await render(episode);
---

<p>{episode.data.show.title}</p>
<h1>{episode.data.title}</h1>
<Content />
```

## Show notes sanitization

A feed is third-party content, and show notes are HTML written in a podcast host's editor. They're sanitized with [sanitize-html](https://github.com/apostrophecms/sanitize-html), so they can't run scripts on your site and take on its styles. So is the show's description.

By default, this uses sanitize-html's own [default options](https://github.com/apostrophecms/sanitize-html#default-options), and also allows images:

- Text, headings, lists, links, tables and images are kept.
- Scripts, styles, embeds like `<iframe>`, and attributes like `class`, `style` and `onclick` are removed.
- Links and images with unsafe URLs, like `javascript:`, lose them.

Only `rendered.html` and `show.description` are sanitized HTML. Titles and summaries are plain text and can contain characters like `<`, so output them with `{data.title}`, which Astro escapes, and never with `set:html`.

### Customize the allowed HTML

Set `sanitize` to any [options for sanitize-html](https://github.com/apostrophecms/sanitize-html#readme). Each one replaces its default, and the rest still apply. The defaults are exported as `sanitizeDefaults`, to add to or filter.

This removes tables, turns `<h1>` into `<h2>` so the page title is the only `<h1>`, opens links in a new tab, and requests smaller images from an image host:

```ts
import { podcastLoader, sanitizeDefaults } from "astro-podcast-loader";

podcastLoader({
  url: "https://friendsatthetable.libsyn.com/rss",
  sanitize: {
    allowedTags: sanitizeDefaults.allowedTags.filter((tag) => tag !== "table"),
    transformTags: {
      h1: "h2",
      a: (tagName, attribs) => ({
        tagName,
        attribs: { ...attribs, target: "_blank" },
      }),
      img: (tagName, attribs) => ({
        tagName,
        attribs: { ...attribs, src: `${attribs.src}?width=1200` },
      }),
    },
  },
});
```

Allowing more elements or attributes can let a feed run scripts on your site, so only add ones you know are safe.

For anything else, set `sanitize` to a function that takes HTML and returns HTML. What it returns is used as is, so make sure it sanitizes.

## Options

| Option         | Type                                             | Description                                                                                                             |
| -------------- | ------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------- |
| `url`          | `string`                                         | The URL of the podcast's RSS feed. Required.                                                                            |
| `generateSlug` | `({ link, guid, title }) => string \| undefined` | Generates each episode's slug. See [Episode slugs](#episode-slugs).                                                     |
| `sanitize`     | `object \| ((html) => string)`                   | Options for sanitize-html, or a function to use instead of it. See [Show notes sanitization](#show-notes-sanitization). |

### Episode slugs

An episode's slug is used as its entry's `id`. By default it's made from the title, so "Perpetua Prelude 01" becomes `perpetua-prelude-01`. If a title repeats, later episodes are numbered: `rerun`, then `rerun-1`.

If your feed links each episode to its own page, you can use the last segment of that link instead:

```ts
import { podcastLoader } from "astro-podcast-loader";

podcastLoader({
  url: "https://friendsatthetable.libsyn.com/rss",
  generateSlug: ({ link }) => link?.split("/").filter(Boolean).at(-1),
});
```

Slugs must be unique within the feed.

Slugs made from titles change when a title is edited. If your feed drops old episodes, numbered slugs can change too. Use the link if you need permanent URLs.

## Customize the episode schema

Pass a `schema` to change or add to an episode's data. For example, optional values that are missing or invalid are left out, but you can require one, such as if your pages are grouped by season:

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

## Build errors

The build fails, with a message saying why, if:

- the feed can't be fetched, isn't RSS or has no title
- an episode is missing a guid, title or valid date, or its audio URL is invalid
- `generateSlug` returns the same slug twice, or no slug

Episodes without an audio file are skipped with a warning.

## Advanced: parse a feed directly

To build a custom loader, use `fetchFeed` and `parseFeed`, which takes the same options as `podcastLoader`, apart from `url`:

```ts
import { fetchFeed, parseFeed } from "astro-podcast-loader";

const xml = await fetchFeed("https://friendsatthetable.libsyn.com/rss");
const { show, episodes } = parseFeed(xml);
```

Each episode's show notes are in `html`. Data isn't validated until you pass it to `podcastEpisodeSchema.parse({ ...episode, show })`.

To read a feed without Astro or the sanitizer, such as in a serverless function, use the smaller `/feed` entry point:

```ts
import { parseXml, text } from "astro-podcast-loader/feed";

const [latest] = parseXml(xml).rss.channel.item;
console.log(text(latest.guid), text(latest.title));
```

## License

[MIT](LICENSE)
