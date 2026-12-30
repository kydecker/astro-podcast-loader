import type { APIRoute } from "astro";
import { loadFeed } from "astro-podcast-loader/feed";

/** The latest episode, loaded without a collection. */
export const GET: APIRoute = async () => {
	const { FEEDS_URL } = process.env;
	const { show, episodes } = await loadFeed(
		`${FEEDS_URL}/friends-at-the-table.xml`,
	);
	return Response.json({ show: show.title, title: episodes[0]?.title });
};
