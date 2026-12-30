import type {
	CollectionEntry,
	CollectionKey,
	RenderResult,
} from "astro:content";
import type { z } from "astro/zod";
import type { podcastShowSchema } from "./schema.js";

/** Imported on demand, so the rest of the package also works outside Astro. */
const astroContent = () => import("astro:content");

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
 * const episodes = await getEpisodes("friendsAtTheTable");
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
 * 	"friendsAtTheTable",
 * 	({ data }) => data.episodeType === "bonus",
 * );
 * ```
 */
export const getEpisodes = async <C extends PodcastCollection>(
	collections: C | C[],
	filter?: (episode: CollectionEntry<C>) => unknown,
): Promise<CollectionEntry<C>[]> => {
	const { getCollection } = await astroContent();
	const episodes = await Promise.all(
		[collections].flat().map((name) => getCollection(name as C, filter)),
	);
	return episodes
		.flat()
		.sort((a, b) => b.data.pubDate.valueOf() - a.data.pubDate.valueOf());
};

/** A show as `podcastLoader` stores it and `getShow` reads it. */
export interface StoredShow {
	data: z.infer<typeof podcastShowSchema>;
	/** The description as sanitized HTML. */
	html: string;
}

/** A show's details, with its description as a component. */
export type Show = StoredShow["data"] & Pick<RenderResult, "Content">;

const storedShow = (
	episode?: CollectionEntry<PodcastCollection>,
): StoredShow | undefined =>
	episode?.rendered?.metadata?.show as StoredShow | undefined;

/** The ID of the episode that carries each collection's show. */
const showEpisodeIds = new Map<PodcastCollection, string>();

/**
 * Finds the episode that carries a collection's show. Reading a collection is
 * slow, and pages call this once per episode, so later calls read one entry.
 */
const findShowEpisode = async (collection: PodcastCollection) => {
	const { getCollection, getEntry } = await astroContent();
	const id = showEpisodeIds.get(collection);
	const known = id ? await getEntry(collection, id) : undefined;
	// The dev server can reload the feed, which may move the show
	if (storedShow(known)) return known;

	const episode = (await getCollection(collection)).find(storedShow);
	if (episode) showEpisodeIds.set(collection, episode.id);
	return episode;
};

/**
 * Gets the details of a collection's show, with its description in `Content`.
 * Throws if the collection has no episodes.
 * @example
 * ```astro
 * ---
 * const { title, Content } = await getShow("friendsAtTheTable");
 * ---
 *
 * <h1>{title}</h1>
 * <Content />
 * ```
 */
export const getShow = async (collection: PodcastCollection): Promise<Show> => {
	const episode = await findShowEpisode(collection);
	const show = storedShow(episode);
	if (!episode || !show) {
		throw new Error(
			`No show found in "${collection}". Check that it uses podcastLoader and its feed has episodes.`,
		);
	}
	const { render } = await astroContent();
	const { Content } = await render({
		...episode,
		rendered: { html: show.html },
	});
	return { ...show.data, Content };
};
