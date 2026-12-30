import type { Loader } from "astro/loaders";
import { fetchFeed, type ParseFeedOptions, parseFeed } from "./parseFeed.js";
import { type Sanitize, sanitizeDefaults } from "./sanitize.js";
import { podcastEpisodeSchema } from "./schema.js";

export type {
	GenerateSlugOptions,
	ParseFeedOptions,
	PodcastEpisode,
	PodcastFeed,
	PodcastShow,
	Transcript,
} from "./parseFeed.js";
export type { Sanitize };
export { fetchFeed, parseFeed, podcastEpisodeSchema, sanitizeDefaults };

export interface PodcastLoaderOptions extends ParseFeedOptions {
	/**
	 * The URL of the podcast's RSS feed.
	 * @example
	 * ```ts
	 * url: "https://friendsatthetable.libsyn.com/rss"
	 * ```
	 */
	url: string;
}

/** Fetches and parses a feed, naming its URL in any error. */
const loadFeed = async (url: string, options: ParseFeedOptions) => {
	try {
		return parseFeed(await fetchFeed(url), options);
	} catch (cause) {
		const { message } = cause as Error;
		throw new Error(`Couldn't load ${url}: ${message}`, { cause });
	}
};

/**
 * Loads a podcast's RSS feed as a content collection of episodes.
 * @example
 * ```ts
 * // src/content.config.ts
 * import { defineCollection } from "astro:content";
 * import { podcastLoader } from "astro-podcast-loader";
 *
 * const episodes = defineCollection({
 * 	loader: podcastLoader({ url: "https://friendsatthetable.libsyn.com/rss" }),
 * });
 *
 * export const collections = { episodes };
 * ```
 * @example
 * ```ts
 * // With every option
 * podcastLoader({
 * 	url: "https://friendsatthetable.libsyn.com/rss",
 * 	generateSlug: ({ link }) => link?.split("/").filter(Boolean).at(-1),
 * 	sanitize: { allowedTags: ["p", "a", "em", "strong"] },
 * });
 * ```
 */
export function podcastLoader({
	url,
	...options
}: PodcastLoaderOptions): Loader & { schema: typeof podcastEpisodeSchema } {
	return {
		name: "podcast-loader",
		schema: podcastEpisodeSchema,
		async load({ store, logger, parseData, generateDigest }) {
			const { show, episodes } = await loadFeed(url, options);
			const playable = episodes.filter(({ title, audio }) => {
				if (!audio.url) logger.warn(`Skipped "${title}": no audio file`);
				return audio.url;
			});

			const entries = await Promise.all(
				playable.map(async ({ html, ...episode }) => {
					const id = episode.slug;
					const data = { ...episode, show };
					return {
						id,
						data: await parseData({ id, data }),
						rendered: { html },
						digest: generateDigest({ ...data, html }),
					};
				}),
			);

			store.clear();
			for (const entry of entries) store.set(entry);
			logger.info(`Loaded ${entries.length} episodes from ${url}`);
		},
	};
}
