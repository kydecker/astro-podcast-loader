import { describe, expect, it } from "vitest";
import { podcastEpisodeSchema } from "../schema.js";
import { PRELUDE_01 } from "./fixtures.js";

const show = {
	title: "Friends at the Table",
	description: "",
	categories: [],
	summary: "",
};
const episode = {
	...PRELUDE_01,
	slug: "perpetua-prelude-01",
	pubDate: "Thu, 13 Mar 2025 23:17:00 +0000",
	audio: {
		url: "https://traffic.libsyn.com/secure/friendsatthetable/Perpetua_Prelude_01.mp3?dest-id=550849",
	},
	summary: "",
	transcripts: [],
	show,
};

describe("podcastEpisodeSchema", () => {
	it.each(["javascript:alert(1)", "ftp://example.com/a.mp3"])(
		"rejects the audio URL %j",
		(url) => {
			expect(
				podcastEpisodeSchema.safeParse({ ...episode, audio: { url } }).success,
			).toBe(false);
		},
	);

	it("leaves out optional URLs that are invalid or unsafe", () => {
		const invalid = { link: "javascript:alert(1)", image: "/a.jpg" };
		const data = podcastEpisodeSchema.parse({
			...episode,
			...invalid,
			show: { ...show, ...invalid },
		});
		expect(data.link).toBeUndefined();
		expect(data.image).toBeUndefined();
		expect(data.show.link).toBeUndefined();
		expect(data.show.image).toBeUndefined();
	});

	it("leaves out transcripts and chapters with unsafe URLs", () => {
		const safe = { url: "https://example.com/a.vtt", type: "text/vtt" };
		const unsafe = { url: "javascript:alert(1)" };
		const data = podcastEpisodeSchema.parse({
			...episode,
			transcripts: [unsafe, safe],
			chapters: unsafe,
		});
		expect(data.transcripts).toEqual([safe]);
		expect(data.chapters).toBeUndefined();
	});

	it("uses the default for types it doesn't know", () => {
		const data = podcastEpisodeSchema.parse({
			...episode,
			episodeType: "interview",
			show: { ...show, type: "weekly" },
		});
		expect(data.episodeType).toBe("full");
		expect(data.show.type).toBe("episodic");
	});
});
