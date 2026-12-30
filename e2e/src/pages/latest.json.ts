import type { APIRoute } from "astro";
import { fetchFeed, parseFeed } from "astro-podcast-loader/feed";

/** The latest episode, read with the parser instead of a collection. */
export const GET: APIRoute = async () => {
	const { FEEDS_URL } = process.env;
	const xml = await fetchFeed(`${FEEDS_URL}/friends-at-the-table.xml`);
	const { show, episodes } = parseFeed(xml);
	return Response.json({ show: show.title, title: episodes[0]?.title });
};
