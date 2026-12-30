import { expect, it, vi } from "vitest";
import { getEpisodes } from "../episodes.js";

const { collections } = vi.hoisted(() => {
	const entry = (collection: string, id: string, date: string) => ({
		id,
		collection,
		data: { pubDate: new Date(date) },
	});
	return {
		collections: {
			friendsAtTheTable: [
				entry("friendsAtTheTable", "bluff-city-teaser", "2017-01-01"),
				entry("friendsAtTheTable", "perpetua-prelude-02", "2025-03-20"),
				entry("friendsAtTheTable", "perpetua-prelude-01", "2025-03-13"),
			],
			sideStory: [
				entry("sideStory", "01-its-all-about-the-bird", "2025-03-15"),
			],
		} as Record<string, ReturnType<typeof entry>[]>,
	};
});

vi.mock("astro:content", () => ({
	getCollection: async (name: string, filter = (_: unknown) => true) =>
		collections[name]?.filter(filter),
}));

const ids = async (...args: Parameters<typeof getEpisodes>) =>
	(await getEpisodes(...args)).map(({ id }) => id);

it("gets the episodes of a collection, newest first", async () => {
	expect(await ids("friendsAtTheTable")).toEqual([
		"perpetua-prelude-02",
		"perpetua-prelude-01",
		"bluff-city-teaser",
	]);
});

it("combines the episodes of several collections", async () => {
	expect(await ids(["friendsAtTheTable", "sideStory"])).toEqual([
		"perpetua-prelude-02",
		"01-its-all-about-the-bird",
		"perpetua-prelude-01",
		"bluff-city-teaser",
	]);
});

it("filters episodes", async () => {
	expect(
		await ids(["friendsAtTheTable", "sideStory"], ({ id }) =>
			id.startsWith("perpetua"),
		),
	).toEqual(["perpetua-prelude-02", "perpetua-prelude-01"]);
});
