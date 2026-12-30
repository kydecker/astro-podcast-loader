import { getCollection } from "astro:content";
import { expect, it, vi } from "vitest";
import { getEpisodes, getShow } from "../episodes.js";

const { collections } = vi.hoisted(() => {
	const entry = (
		collection: string,
		id: string,
		date: string,
		rendered?: object,
	) => ({
		id,
		collection,
		data: { pubDate: new Date(date) },
		rendered,
	});
	const show = { data: { title: "Friends at the Table" }, html: "<p>Hi.</p>" };
	return {
		collections: {
			friendsAtTheTable: [
				entry("friendsAtTheTable", "bluff-city-teaser", "2017-01-01"),
				entry("friendsAtTheTable", "perpetua-prelude-02", "2025-03-20", {
					html: "<p>Notes.</p>",
					metadata: { show },
				}),
				entry("friendsAtTheTable", "perpetua-prelude-01", "2025-03-13"),
			],
			sideStory: [
				entry("sideStory", "01-its-all-about-the-bird", "2025-03-15"),
			],
		} as Record<string, ReturnType<typeof entry>[]>,
	};
});

vi.mock("astro:content", () => ({
	getCollection: vi.fn(async (name: string, filter = (_: unknown) => true) =>
		collections[name]?.filter(filter),
	),
	getEntry: async (name: string, id: string) =>
		collections[name]?.find((entry) => entry.id === id),
	render: async ({ rendered }: { rendered: { html: string } }) => ({
		Content: rendered.html,
	}),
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

it("gets a show's details, whichever episode carries them", async () => {
	expect(await getShow("friendsAtTheTable")).toEqual({
		title: "Friends at the Table",
		Content: "<p>Hi.</p>",
	});
});

it("reads the collection once for repeated calls", async () => {
	await getShow("friendsAtTheTable");
	vi.mocked(getCollection).mockClear();
	expect((await getShow("friendsAtTheTable")).title).toBe(
		"Friends at the Table",
	);
	expect(getCollection).not.toHaveBeenCalled();
});

it("finds the show again after a reload moves it to another episode", async () => {
	await getShow("friendsAtTheTable");
	const [first, second] = collections.friendsAtTheTable ?? [];
	if (!first || !second) throw new Error("Missing fixtures");
	first.rendered = second.rendered;
	second.rendered = undefined;
	expect((await getShow("friendsAtTheTable")).title).toBe(
		"Friends at the Table",
	);
});

it("throws if a collection has no show", async () => {
	await expect(getShow("sideStory")).rejects.toThrow(
		'No show found in "sideStory"',
	);
});
