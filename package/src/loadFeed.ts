import { z } from "astro/zod";
import {
	type ParseFeedOptions,
	type PodcastFeed,
	type PodcastShow,
	parseFeed,
} from "./parseFeed.js";
import { podcastShowSchema } from "./schema.js";

/** Fetches a feed's XML, throwing if the response isn't successful. */
const fetchFeed = async (url: string): Promise<string> => {
	const response = await fetch(url);
	if (!response.ok) {
		throw new Error(`HTTP ${response.status} ${response.statusText}`.trim());
	}
	return response.text();
};

/** A feed with a validated show. */
export interface LoadedFeed extends PodcastFeed {
	show: z.infer<typeof podcastShowSchema> & Pick<PodcastShow, "html">;
}

/**
 * Fetches and parses a feed and validates its show, naming its URL in any error.
 * @example
 * ```ts
 * const { show, episodes } = await loadFeed(
 * 	"https://friendsatthetable.libsyn.com/rss",
 * );
 * ```
 */
export const loadFeed = async (
	url: string,
	options?: ParseFeedOptions,
): Promise<LoadedFeed> => {
	try {
		const { show, episodes } = parseFeed(await fetchFeed(url), options);
		return {
			show: { ...podcastShowSchema.parse(show), html: show.html },
			episodes,
		};
	} catch (cause) {
		const message =
			cause instanceof z.ZodError
				? z.prettifyError(cause)
				: (cause as Error).message;
		throw new Error(`Couldn't load ${url}: ${message}`, { cause });
	}
};
