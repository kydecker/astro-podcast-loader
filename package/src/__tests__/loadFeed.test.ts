import { describe, expect, it } from "vitest";
import { loadFeed } from "../loadFeed.js";
import { FEED_URL, feedXml, PRELUDE_01, stubFetch } from "./fixtures.js";

describe("loadFeed", () => {
	it("returns a validated show and its episodes", async () => {
		stubFetch(
			feedXml(
				[PRELUDE_01],
				"<link>not a URL</link><description><![CDATA[<p>About.</p>]]></description>",
			),
		);
		const { show, episodes } = await loadFeed(FEED_URL);
		expect(fetch).toHaveBeenCalledExactlyOnceWith(FEED_URL);
		expect(show).toMatchObject({
			title: "Friends at the Table",
			type: "episodic",
			html: "<p>About.</p>",
		});
		expect(show.link).toBeUndefined();
		expect(episodes.map(({ guid }) => guid)).toEqual([PRELUDE_01.guid]);
	});

	it("passes options on to parseFeed", async () => {
		stubFetch(feedXml([PRELUDE_01]));
		const { episodes } = await loadFeed(FEED_URL, {
			generateSlug: () => "custom",
		});
		expect(episodes[0]?.slug).toBe("custom");
	});

	it("names the feed in errors and keeps their cause", async () => {
		stubFetch("", { status: 503 });
		await expect(loadFeed(FEED_URL)).rejects.toMatchObject({
			message: `Couldn't load ${FEED_URL}: HTTP 503`,
			cause: expect.any(Error),
		});
	});

	it("rejects an invalid show", async () => {
		stubFetch("<rss><channel><link>https://example.com</link></channel></rss>");
		await expect(loadFeed(FEED_URL)).rejects.toThrow(
			/Couldn't load .*at title/s,
		);
	});
});
