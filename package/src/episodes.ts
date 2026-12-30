import {
	type CollectionEntry,
	type CollectionKey,
	getCollection,
} from "astro:content";

/** The names of collections whose entries have a `pubDate`. */
export type PodcastCollection = {
	[C in CollectionKey]: CollectionEntry<C>["data"] extends { pubDate: Date }
		? C
		: never;
}[CollectionKey];

/**
 * Gets the episodes of one or more collections, newest first.
 * @example
 * ```ts
 * const episodes = await getEpisodes("episodes");
 * const [latest] = episodes;
 * ```
 * @example
 * ```ts
 * // Combine several podcasts
 * const episodes = await getEpisodes(["friendsAtTheTable", "sideStory"]);
 * ```
 * @example
 * ```ts
 * // Only some episodes
 * const bonus = await getEpisodes(
 * 	"episodes",
 * 	({ data }) => data.episodeType === "bonus",
 * );
 * ```
 */
export const getEpisodes = async <C extends PodcastCollection>(
	collections: C | C[],
	filter?: (episode: CollectionEntry<C>) => unknown,
): Promise<CollectionEntry<C>[]> => {
	const episodes = await Promise.all(
		[collections].flat().map((name) => getCollection(name as C, filter)),
	);
	return episodes
		.flat()
		.sort((a, b) => b.data.pubDate.valueOf() - a.data.pubDate.valueOf());
};
