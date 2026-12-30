import { describe, expect, it, vi } from "vitest";
import { type ParseFeedOptions, parseFeed } from "../parseFeed.js";
import {
	CHANNEL_IMAGE,
	FEED,
	feedXml,
	type Item,
	PRELUDE_01,
	PRELUDE_02,
} from "./fixtures.js";

const parseEpisodes = (xml: string, options?: ParseFeedOptions) =>
	parseFeed(xml, options).episodes;

const parseOne = (item: Item, options?: ParseFeedOptions) => {
	const [episode] = parseEpisodes(
		feedXml([{ ...PRELUDE_01, ...item }]),
		options,
	);
	if (!episode) throw new Error("No episode parsed");
	return episode;
};

describe("parseFeed", () => {
	it("maps feed fields to episode data", () => {
		const [episode] = parseEpisodes(FEED);
		expect(episode).toEqual({
			slug: "perpetua-prelude-01",
			guid: "977a3d35-0bc6-46be-8656-f545d1de817f",
			title: "Perpetua Prelude 01",
			link: "https://friendsatthetable.net/perpetua-prelude-01",
			pubDate: "Thu, 13 Mar 2025 23:17:00 +0000",
			season: 9,
			episode: 1,
			episodeType: "full",
			explicit: true,
			audio: {
				url: "https://traffic.libsyn.com/secure/friendsatthetable/Perpetua_Prelude_01.mp3?dest-id=550849",
				type: "audio/mpeg",
				length: 90875096,
				duration: 5125,
			},
			transcripts: [],
			cover:
				"https://static.libsyn.com/p/assets/8/e/7/0/8e70698e0881351ad959afa2a1bf1c87/PerpetuaCover.jpg",
			summary:
				"A CLOCK STRIKES. A BELL RINGS. Welcome to Perpetua: Prelude, a short, six episode prologue to Perpetua, our next full season of Friends at the Table. For Perpetua proper, we'll be playing Fabula Ultima, following two groups of unlikely heroes as they investigate ancient mysteries, confront rivals and villains, and grow together as friends and allies.",
			html: expect.stringMatching(
				/^<p><em>A CLOCK STRIKES\. A BELL RINGS\.<\/em><\/p>.*<img src="\/\/assets\.libsyn\.com\/[^>]+><\/p>$/s,
			),
		});
	});

	it("reads the episode type in any case", () => {
		expect(parseOne({ type: "Bonus" }).episodeType).toBe("bonus");
	});

	it("uses the first of a repeated element", () => {
		const { show, episodes } = parseFeed(
			'<rss><channel><title>Show</title><link>https://example.com</link><link>https://example.org</link><item><guid>a</guid><title>A</title><enclosure url="https://example.com/1.mp3"/><enclosure url="https://example.com/2.mp3"/></item></channel></rss>',
		);
		expect(show.link).toBe("https://example.com");
		expect(episodes[0]?.audio.url).toBe("https://example.com/1.mp3");
	});

	it("falls back to the iTunes title", () => {
		const [episode] = parseEpisodes(
			"<rss><channel><item><guid>a</guid><itunes:title>A</itunes:title></item></channel></rss>",
		);
		expect(episode?.title).toBe("A");
	});

	it("reads transcripts and chapters", () => {
		const parse = (elements: string) =>
			parseEpisodes(
				`<rss><channel><item><guid>a</guid><title>A</title>${elements}</item></channel></rss>`,
			)[0];
		const url = "https://example.com/episodes/1";
		const vtt = `<podcast:transcript url="${url}/transcription.vtt" type="text/vtt" rel="captions" language="en"/>`;
		const captions = {
			url: `${url}/transcription.vtt`,
			type: "text/vtt",
			rel: "captions",
			language: "en",
		};
		expect(
			parse(
				`${vtt}<podcast:transcript url="${url}/transcription" type="text/html"/><podcast:transcript type="text/plain"/><podcast:chapters url="${url}/chapters.json" type="application/json+chapters"/>`,
			),
		).toMatchObject({
			transcripts: [
				captions,
				{ url: `${url}/transcription`, type: "text/html" },
			],
			chapters: {
				url: `${url}/chapters.json`,
				type: "application/json+chapters",
			},
		});
		expect(parse(vtt)?.transcripts).toEqual([captions]);
		expect(parse("")?.chapters).toBeUndefined();
	});

	it("is empty for a feed without episodes", () => {
		expect(parseEpisodes(feedXml([]))).toEqual([]);
	});

	it.each([
		["01:25:25", 5125],
		["49:40", 2980],
		["3600", 3600],
		["1::05", 3605],
		["", undefined],
	])("reads a duration of %j as %j seconds", (duration, seconds) => {
		expect(parseOne({ duration }).audio.duration).toBe(seconds);
	});

	it.each([
		["true", true],
		["yes", true],
		["explicit", true],
		["false", false],
		["no", false],
		["clean", false],
		[undefined, undefined],
	])("reads an explicit value of %j as %j", (explicit, expected) => {
		expect(parseOne({ explicit }).explicit).toBe(expected);
	});

	it("leaves out optional fields the feed doesn't have", () => {
		const episode = parseOne({ type: "" });
		expect(episode.season).toBeUndefined();
		expect(episode.episode).toBeUndefined();
		expect(episode.episodeType).toBeUndefined();
	});

	it("falls back to the show's cover without an episode image", () => {
		expect(parseOne({}).cover).toBe(CHANNEL_IMAGE);
		const [episode] = parseEpisodes(
			feedXml([PRELUDE_01], `<image><url>${CHANNEL_IMAGE}</url></image>`),
		);
		expect(episode?.cover).toBe(CHANNEL_IMAGE);
	});

	describe("summary", () => {
		it("is the opening paragraphs as plain text", () => {
			expect(
				parseOne({
					description:
						"<p> </p><p>On a <strong>small</strong> isle &amp; its &quot;sea&quot;&#8230;&nbsp;&rsquo;</p><p>More.</p>",
				}).summary,
			).toBe('On a small isle & its "sea"… ’ More.');
		});

		it("includes text outside paragraphs", () => {
			expect(
				parseOne({ description: "Intro.<p>Second.</p>Third.<p></p>" }).summary,
			).toBe("Intro. Second. Third.");
		});

		it("leaves out headings", () => {
			expect(
				parseOne({ description: "Intro.<h3>Part <b>1</b></h3><p>Text.</p>" })
					.summary,
			).toBe("Intro. Text.");
		});

		it("leaves out scripts, styles and comments", () => {
			expect(
				parseOne({
					description:
						"Hi <style>p{color:red}</style><script>a('<p>')</script><!-- <p>a</p> -->there",
				}).summary,
			).toBe("Hi there");
		});

		it("separates words only where the page would", () => {
			expect(
				parseOne({
					description:
						'<p>On <a href="/a">a <em>small</em></a>, <b>is</b>le.<br>Then<img src="a.png">more.</p>',
				}).summary,
			).toBe("On a small, isle. Then more.");
		});

		it("keeps text that only looks like a tag", () => {
			expect(
				parseOne({
					description:
						'<p>Worth it. <3 <br />See <a title="a > b">this</a>.</p>',
				}).summary,
			).toBe("Worth it. <3 See this.");
		});

		it("stops once there's enough text for an excerpt", () => {
			const long = "A long paragraph. ".repeat(12).trim();
			expect(
				parseOne({
					description: `<p>Short opening.</p><p>${long}</p><p>Never reached.</p>`,
				}).summary,
			).toBe(`Short opening. ${long}`);
		});

		it.each([
			[0, "One."],
			[4, "One."],
			[5, "One. Two."],
			[Number.POSITIVE_INFINITY, "One. Two. Three."],
		])("stops at a summaryLength of %d", (summaryLength, expected) => {
			const html = "<p>One.</p><p>Two.</p><p>Three.</p>";
			const { show, episodes } = parseFeed(
				feedXml(
					[{ ...PRELUDE_01, description: html }],
					`<description><![CDATA[${html}]]></description>`,
				),
				{ summaryLength },
			);
			expect(episodes[0]?.summary).toBe(expected);
			expect(show.summary).toBe(expected);
		});

		it("comes from the description, falling back to the encoded content", () => {
			const content = "<p>Full notes.</p>";
			expect(parseOne({ description: "Short.", content }).summary).toBe(
				"Short.",
			);
			expect(parseOne({ description: "", content }).summary).toBe(
				"Full notes.",
			);
		});
	});

	describe("show notes", () => {
		const short = "<p>Short.</p>";
		const long = '<p>Longer.</p><img src="https://example.com/a.png">';

		it("come from the longer of the description and content", () => {
			const fromContent = parseOne({ description: short, content: long });
			const fromDescription = parseOne({ description: long, content: short });
			expect(fromContent.html).toContain("<p>Longer.</p>");
			expect(fromDescription.html).toContain("<p>Longer.</p>");
			expect(fromContent.summary).toBe("Short.");
		});

		it("fall back to the iTunes summary", () => {
			const parse = (elements: string) =>
				parseEpisodes(
					`<rss><channel><item><guid>a</guid><title>A</title>${elements}</item></channel></rss>`,
				)[0];
			expect(
				parse("<itunes:summary>Only here.</itunes:summary>"),
			).toMatchObject({ summary: "Only here.", html: "Only here." });
			expect(parse("")).toMatchObject({ summary: "", html: "" });
		});
	});

	describe("slugs", () => {
		const slugs = (items: Item[], options?: ParseFeedOptions) =>
			parseEpisodes(feedXml(items), options).map(({ slug }) => slug);

		it("are made from titles", () => {
			expect(parseOne({ title: "It's 5/6: “The End”?" }).slug).toBe(
				"its-56-the-end",
			);
		});

		it("number repeated titles from the oldest, listed last", () => {
			const older = [
				{ guid: "2", title: "Rerun" },
				{ guid: "1", title: "Rerun" },
			];
			expect(slugs(older)).toEqual(["rerun-1", "rerun"]);
			expect(slugs([{ guid: "3", title: "Rerun" }, ...older])).toEqual([
				"rerun-2",
				"rerun-1",
				"rerun",
			]);
		});

		it("fall back to the guid for titles without letters or numbers", () => {
			expect(slugs([{ guid: "a-guid", title: "?!" }])).toEqual(["a-guid"]);
		});

		it.each([
			[
				"PARTIZAN 17: BITTER AIR - THREECARD",
				"partizan-17-bitter-air-threecard",
			],
			["- Bonus -", "bonus"],
			["Taylor\u00a0Swift", "taylor-swift"],
		])("of %j have no extra hyphens", (title, slug) => {
			expect(parseOne({ title }).slug).toBe(slug);
		});

		it("can be replaced with generateSlug", () => {
			const generateSlug = vi.fn(() => "custom");
			expect(parseOne({ title: "Title" }, { generateSlug }).slug).toBe(
				"custom",
			);
			expect(generateSlug).toHaveBeenCalledWith({
				link: PRELUDE_01.link,
				guid: PRELUDE_01.guid,
				title: "Title",
			});
		});

		it("must not be empty or repeated by generateSlug", () => {
			expect(() =>
				parseOne(
					{ link: "https://friendsatthetable.net/" },
					{ generateSlug: () => undefined },
				),
			).toThrow(
				'generateSlug returned no slug for episode "Perpetua Prelude 01" with link "https://friendsatthetable.net/"',
			);
			expect(() => parseOne({ title: "" }, { generateSlug: () => "" })).toThrow(
				`no slug for episode "${PRELUDE_01.guid}"`,
			);
			expect(() =>
				slugs([{ guid: "a" }, { guid: "b" }], { generateSlug: () => "same" }),
			).toThrow('generateSlug returned the slug "same" twice');
		});
	});

	it("rejects a missing guid", () => {
		expect(() => parseOne({ guid: undefined })).toThrow(
			'Episode "Perpetua Prelude 01" has no guid',
		);
	});

	it("rejects a repeated guid", () => {
		const xml = feedXml([{ ...PRELUDE_02, guid: PRELUDE_01.guid }, PRELUDE_01]);
		expect(() => parseFeed(xml)).toThrow(
			`Two episodes have the guid "${PRELUDE_01.guid}"`,
		);
	});

	describe("show", () => {
		const parseShow = (channel: string, options?: ParseFeedOptions) =>
			parseFeed(`<rss><channel>${channel}</channel></rss>`, options).show;

		it("maps feed fields to show data", () => {
			const about =
				"Friends at the Table is an actual play podcast about critical worldbuilding, smart characterization, and fun interaction between good friends. Find us (and a listener guide) @Friends_Table on Twitter.";
			expect(parseFeed(FEED).show).toEqual({
				title: "Friends at the Table",
				summary: about,
				html: about,
				link: "https://friendsatthetable.net",
				cover: CHANNEL_IMAGE,
				author: "Friends at the Table",
				language: "en",
				copyright: "Friends at the Table Copyright 2015. All rights reserved.",
				categories: ["Fiction", "Leisure", "Games"],
				type: "serial",
				explicit: true,
			});
		});

		it("has a plain text summary", () => {
			expect(
				parseShow(
					"<description><![CDATA[<p>A <b>fine</b> show &amp; more.</p><p>Really.</p>]]></description>",
				).summary,
			).toBe("A fine show & more. Really.");
			expect(parseShow("<itunes:summary>Fallback.</itunes:summary>").html).toBe(
				"Fallback.",
			);
		});

		it("leaves out what the feed doesn't have", () => {
			expect(parseShow("<title>The Show</title>")).toEqual({
				title: "The Show",
				summary: "",
				html: "",
				categories: [],
			});
			expect(parseShow("<link>https://example.com</link>").title).toBe(
				undefined,
			);
		});

		it("reads the show type in any case", () => {
			expect(parseShow("<itunes:type>Serial</itunes:type>").type).toBe(
				"serial",
			);
		});

		it("sanitizes its description with the same options", () => {
			expect(
				parseShow(
					'<description><![CDATA[<a href="https://example.com">A</a>]]></description>',
					{ sanitize: { transformTags: { a: "em" }, allowedAttributes: {} } },
				).html,
			).toBe("<em>A</em>");
		});
	});

	it.each([
		"<html><body>Not found</body></html>",
		'<feed xmlns="http://www.w3.org/2005/Atom"></feed>',
	])("rejects a document that isn't an RSS feed: %j", (xml) => {
		expect(() => parseFeed(xml)).toThrow("Not an RSS feed");
	});
});
