import { z } from "astro/zod";

/** An `http` or `https` URL. */
const webUrl = z.url({ protocol: /^https?$/ });
const optionalWebUrl = webUrl.optional().catch(undefined);

const transcript = z.object({
	url: webUrl,
	type: z.string().optional(),
	language: z.string().optional(),
	rel: z.string().optional(),
});

/** The schema of a show's details. */
export const podcastShowSchema = z.object({
	title: z.string(),
	summary: z.string(),
	link: optionalWebUrl,
	cover: optionalWebUrl,
	author: z.string().optional(),
	language: z.string().optional(),
	copyright: z.string().optional(),
	categories: z.array(z.string()),
	type: z.enum(["episodic", "serial"]).default("episodic").catch("episodic"),
	explicit: z.boolean().optional(),
});

/**
 * The schema of an episode's `data`.
 * @example
 * ```ts
 * // Require a season
 * defineCollection({
 * 	loader: podcastLoader({ url: "https://feeds.libsyn.com/484704/rss" }),
 * 	schema: podcastEpisodeSchema.extend({ season: z.number() }),
 * });
 * ```
 */
export const podcastEpisodeSchema = z.object({
	slug: z.string(),
	guid: z.string(),
	title: z.string(),
	link: optionalWebUrl,
	pubDate: z.coerce.date(),
	season: z.number().optional(),
	episode: z.number().optional(),
	episodeType: z
		.enum(["full", "bonus", "trailer"])
		.default("full")
		.catch("full"),
	explicit: z.boolean().optional(),
	audio: z.object({
		url: webUrl,
		type: z.string().optional(),
		/** The file's size in bytes. */
		length: z.number().optional(),
		/** In seconds. */
		duration: z.number().optional(),
	}),
	transcripts: z
		.array(transcript.optional().catch(undefined))
		.transform((transcripts) => transcripts.filter((item) => !!item)),
	chapters: z
		.object({ url: webUrl, type: z.string().optional() })
		.optional()
		.catch(undefined),
	cover: optionalWebUrl,
	summary: z.string(),
});
