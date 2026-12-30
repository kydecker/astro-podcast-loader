import type { Loader } from "astro/loaders";
import type { StoredShow } from "./episodes.js";
import { loadFeed } from "./loadFeed.js";
import type { ParseFeedOptions } from "./parseFeed.js";
import { type Sanitize, sanitizeDefaults } from "./sanitize.js";
import { podcastEpisodeSchema } from "./schema.js";

export type { PodcastCollection, Show } from "./episodes.js";
export { getEpisodes, getShow } from "./episodes.js";
export type { GenerateSlugOptions } from "./parseFeed.js";
export type { Sanitize };
export { podcastEpisodeSchema, sanitizeDefaults };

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

/**
 * Loads a podcast's RSS feed as a content collection of episodes.
 * @example
 * ```ts
 * // src/content.config.ts
 * import { defineCollection } from "astro:content";
 * import { podcastLoader } from "astro-podcast-loader";
 *
 * const friendsAtTheTable = defineCollection({
 * 	loader: podcastLoader({ url: "https://friendsatthetable.libsyn.com/rss" }),
 * });
 *
 * export const collections = { friendsAtTheTable };
 * ```
 * @example
 * ```ts
 * // With every option
 * podcastLoader({
 * 	url: "https://friendsatthetable.libsyn.com/rss",
 * 	generateSlug: ({ link }) => link?.split("/").filter(Boolean).at(-1),
 * 	sanitize: { allowedTags: ["p", "a", "em", "strong"] },
 * 	summaryLength: 500,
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
			const { show: loadedShow, episodes } = await loadFeed(url, options);
			const { html: showHtml, ...showData } = loadedShow;
			const show: StoredShow = { data: showData, html: showHtml };
			const playable = episodes.filter(({ title, audio }) => {
				if (!audio.url) logger.warn(`Skipped "${title}": no audio file`);
				return audio.url;
			});

			const entries = await Promise.all(
				playable.map(async ({ html, ...data }, i) => {
					const id = data.slug;
					// A loader can't store data for a whole collection, so the first
					// episode carries the show for getShow to find.
					const rendered = i === 0 ? { html, metadata: { show } } : { html };
					return {
						id,
						data: await parseData({ id, data }),
						rendered,
						digest: generateDigest({ ...data, rendered }),
					};
				}),
			);

			store.clear();
			for (const entry of entries) store.set(entry);
			logger.info(`Loaded ${entries.length} episodes from ${url}`);
		},
	};
}
