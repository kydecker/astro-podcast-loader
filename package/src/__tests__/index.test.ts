import type { DataStore, LoaderContext } from "astro/loaders";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { type PodcastLoaderOptions, podcastLoader } from "../index.js";
import {
	CHANNEL_IMAGE,
	FEED_URL,
	feedXml,
	type Item,
	PRELUDE_01,
	PRELUDE_02,
	stubFetch,
} from "./fixtures.js";

/** Minimal in-memory stand-in for Astro's content-layer DataStore. */
function createFakeStore() {
	const data = new Map<string, Parameters<DataStore["set"]>[0]>();
	return {
		get: (key: string) => data.get(key),
		set: (entry: Parameters<DataStore["set"]>[0]) => {
			data.set(entry.id, entry);
			return true;
		},
		clear: () => data.clear(),
		keys: () => [...data.keys()],
	};
}

let store: ReturnType<typeof createFakeStore>;
const logger = { info: vi.fn(), warn: vi.fn() };

const respondWith = (items: Item[], channel?: string) =>
	stubFetch(feedXml(items, channel));

const load = (options?: Partial<PodcastLoaderOptions>) => {
	const loader = podcastLoader({ url: FEED_URL, ...options });
	return loader.load({
		store,
		logger,
		parseData: async ({ data }: { data: unknown }) => loader.schema.parse(data),
		generateDigest: (input: unknown) => JSON.stringify(input),
	} as unknown as LoaderContext);
};

beforeEach(() => {
	store = createFakeStore();
});

afterEach(() => {
	vi.clearAllMocks();
});

describe("podcastLoader", () => {
	it("stores an entry for each episode, in feed order", async () => {
		respondWith([PRELUDE_02, PRELUDE_01]);
		await load();
		expect(fetch).toHaveBeenCalledExactlyOnceWith(FEED_URL);
		expect(store.keys()).toEqual([
			"perpetua-prelude-02",
			"perpetua-prelude-01",
		]);
		expect(logger.info).toHaveBeenCalledWith(
			`Loaded 2 episodes from ${FEED_URL}`,
		);
	});

	it("stores show notes as rendered HTML", async () => {
		respondWith([{ ...PRELUDE_01, description: "<p>Notes.</p>" }]);
		await load();
		const entry = store.get("perpetua-prelude-01");
		expect(entry?.rendered?.html).toBe("<p>Notes.</p>");
		expect(entry?.data).not.toHaveProperty("html");
	});

	it("validates data", async () => {
		respondWith([{ ...PRELUDE_01, type: "" }]);
		await load();
		const entry = store.get("perpetua-prelude-01");
		expect(entry?.data).toMatchObject({
			slug: "perpetua-prelude-01",
			pubDate: new Date("2025-03-13T23:17:00Z"),
			episodeType: "full",
		});
	});

	it("stores the show once, outside of episode data", async () => {
		respondWith(
			[PRELUDE_02, PRELUDE_01],
			`<itunes:image href="${CHANNEL_IMAGE}"/><description><![CDATA[<p>About <b>it</b>.</p>]]></description>`,
		);
		await load();
		const [first, second] = [
			store.get("perpetua-prelude-02"),
			store.get("perpetua-prelude-01"),
		];
		expect(first?.rendered?.metadata).toEqual({
			show: {
				data: {
					title: "Friends at the Table",
					summary: "About it.",
					cover: CHANNEL_IMAGE,
					categories: [],
					type: "episodic",
				},
				html: "<p>About <b>it</b>.</p>",
			},
		});
		expect(second?.rendered).not.toHaveProperty("metadata");
		expect(first?.data).not.toHaveProperty("show");
	});

	it("stores the show with the first episode that has audio", async () => {
		respondWith([{ ...PRELUDE_02, audio: "" }, PRELUDE_01]);
		await load();
		expect(store.get("perpetua-prelude-01")?.rendered?.metadata).toHaveProperty(
			"show",
		);
	});

	it("rejects a feed without a title", async () => {
		stubFetch("<rss><channel><language>en</language></channel></rss>");
		await expect(load()).rejects.toThrow(/Couldn't load .*at title/s);
	});

	it("changes an entry's digest when its show notes or show change", async () => {
		const description = "<p>Hi.</p>";
		const digests = new Set();
		for (const [content, channel] of [
			["<p>Before.</p>", ""],
			["<p>After.</p>", ""],
			["<p>After.</p>", "<language>en</language>"],
		]) {
			respondWith([{ ...PRELUDE_01, description, content }], channel);
			await load();
			digests.add(store.get("perpetua-prelude-01")?.digest);
		}
		expect(digests.size).toBe(3);
	});

	it("passes options on to parseFeed", async () => {
		respondWith([{ ...PRELUDE_01, description: "<h1>A</h1>" }]);
		await load({
			generateSlug: ({ guid }) => guid,
			sanitize: { transformTags: { h1: "h2" } },
		});
		expect(store.keys()).toEqual([PRELUDE_01.guid]);
		expect(store.get(PRELUDE_01.guid)?.rendered?.html).toBe("<h2>A</h2>");
	});

	it("drops episodes that have left the feed", async () => {
		respondWith([PRELUDE_02, PRELUDE_01]);
		await load();
		respondWith([PRELUDE_02]);
		await load();
		expect(store.keys()).toEqual(["perpetua-prelude-02"]);
	});

	it("keeps stored entries when the feed can't be fetched", async () => {
		respondWith([PRELUDE_01]);
		await load();
		stubFetch("", { status: 503 });
		await expect(load()).rejects.toThrow(`Couldn't load ${FEED_URL}: HTTP 503`);
		expect(store.keys()).toEqual(["perpetua-prelude-01"]);
	});

	it("names the feed when it can't be reached or parsed", async () => {
		stubFetch("<html></html>");
		await expect(load()).rejects.toThrow(
			`Couldn't load ${FEED_URL}: Not an RSS feed`,
		);
		vi.mocked(fetch).mockRejectedValue(new TypeError("fetch failed"));
		await expect(load()).rejects.toThrow(
			`Couldn't load ${FEED_URL}: fetch failed`,
		);
	});

	it("skips episodes without audio", async () => {
		respondWith([PRELUDE_02, { ...PRELUDE_01, audio: "" }]);
		await load();
		expect(store.keys()).toEqual(["perpetua-prelude-02"]);
		expect(logger.warn).toHaveBeenCalledExactlyOnceWith(
			'Skipped "Perpetua Prelude 01": no audio file',
		);
	});

	it("loads episodes that share a guid", async () => {
		respondWith([{ ...PRELUDE_02, guid: PRELUDE_01.guid }, PRELUDE_01]);
		await load();
		expect(store.keys()).toHaveLength(2);
	});

	it("keeps stored entries when an episode is invalid", async () => {
		respondWith([PRELUDE_01]);
		await load();
		respondWith([PRELUDE_02, { ...PRELUDE_01, pubDate: "Not a date" }]);
		await expect(load()).rejects.toThrow();
		expect(store.keys()).toEqual(["perpetua-prelude-01"]);
	});
});
