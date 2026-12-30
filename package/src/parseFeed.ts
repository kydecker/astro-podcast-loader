import { type Sanitize, sanitizeNotes, toSummary } from "./sanitize.js";
import {
	attr,
	categoryNames,
	toBoolean,
	toNumber,
	toSeconds,
	toTranscripts,
} from "./values.js";
import { parseXml, type RssItem, text } from "./xml.js";

export interface GenerateSlugOptions {
	link?: string;
	guid?: string;
	title?: string;
}

export interface ParseFeedOptions {
	/**
	 * Generates an episode's slug. Must be unique within the feed.
	 * @default The slugified title, like "perpetua-prelude-01".
	 * @example
	 * ```ts
	 * // The last segment of the episode's link
	 * generateSlug: ({ link }) => link?.split("/").filter(Boolean).at(-1)
	 * ```
	 */
	generateSlug?: (item: GenerateSlugOptions) => string | undefined;
	/**
	 * Options for sanitize-html, or a function to replace it.
	 * Each option replaces its default. Output of a function is used as is.
	 * @default sanitizeDefaults
	 * @example
	 * ```ts
	 * // Turn <h1> into <h2>
	 * sanitize: { transformTags: { h1: "h2" } }
	 * ```
	 * @example
	 * ```ts
	 * // Remove empty paragraphs
	 * sanitize: (html) =>
	 * 	sanitizeHtml(html, sanitizeDefaults).replace(/<p>\s*<\/p>/g, "")
	 * ```
	 */
	sanitize?: Sanitize;
	/**
	 * The length at which a summary stops, in characters.
	 * The paragraph that reaches it is kept whole.
	 * @default 200
	 * @example
	 * ```ts
	 * // Only the first paragraph
	 * summaryLength: 0
	 * ```
	 */
	summaryLength?: number;
}

/** A show, before validation. */
export interface PodcastShow {
	title?: string;
	/** The opening paragraphs as plain text. */
	summary: string;
	/** The description as sanitized HTML. */
	html: string;
	link?: string;
	cover?: string;
	author?: string;
	language?: string;
	copyright?: string;
	/** Categories and subcategories, in feed order. */
	categories: string[];
	type?: string;
	explicit?: boolean;
}

export interface PodcastFeed {
	show: PodcastShow;
	/** In feed order. */
	episodes: PodcastEpisode[];
}

export interface Transcript {
	url: string;
	/** The MIME type, like "text/vtt". */
	type?: string;
	language?: string;
	/** "captions" if the transcript has timings. */
	rel?: string;
}

/** An episode, before validation. */
export interface PodcastEpisode {
	slug: string;
	guid: string;
	title?: string;
	link?: string;
	/** The date as written in the feed. */
	pubDate?: string;
	season?: number;
	episode?: number;
	episodeType?: string;
	explicit?: boolean;
	audio: {
		url?: string;
		type?: string;
		/** The file's size in bytes. */
		length?: number;
		/** In seconds. */
		duration?: number;
	};
	/** The same transcript in each format the feed has. */
	transcripts: Transcript[];
	/** A JSON file of chapters. */
	chapters?: { url: string; type?: string };
	/** The episode's cover, or the show's if it has none. */
	cover?: string;
	/** The opening paragraphs as plain text. */
	summary: string;
	/** Sanitized show notes, from the longer of `description` and `content:encoded`. */
	html: string;
}

/**
 * Fetches a feed's XML, throwing if the response isn't successful.
 * @example
 * ```ts
 * const xml = await fetchFeed("https://friendsatthetable.libsyn.com/rss");
 * ```
 */
export const fetchFeed = async (url: string): Promise<string> => {
	const response = await fetch(url);
	if (!response.ok) {
		throw new Error(`HTTP ${response.status} ${response.statusText}`.trim());
	}
	return response.text();
};

/** Text in lowercase, with hyphens for spaces and no punctuation. */
const slugify = (value = ""): string =>
	value
		.toLowerCase()
		.replace(/[^\p{L}\p{M}\p{Nd}_\s-]/gu, "")
		.split(/[\s-]+/)
		.filter(Boolean)
		.join("-");

/** Slugs made from titles, numbering repeats from the oldest. */
const titleSlugs = (items: GenerateSlugOptions[]): string[] => {
	const slugs = new Set<string>();
	for (const { title, guid } of [...items].reverse()) {
		const base = slugify(title) || slugify(guid);
		let slug = base;
		for (let n = 1; slugs.has(slug); n++) slug = `${base}-${n}`;
		slugs.add(slug);
	}
	return [...slugs].reverse();
};

/**
 * Parses a podcast feed's XML into its show and episodes, without validating them.
 * @example
 * ```ts
 * const xml = await fetchFeed("https://friendsatthetable.libsyn.com/rss");
 * const { show, episodes } = parseFeed(xml);
 * ```
 */
export const parseFeed = (
	xml: string,
	{ generateSlug, sanitize, summaryLength }: ParseFeedOptions = {},
): PodcastFeed => {
	const channel = parseXml(xml).rss?.channel;
	if (!channel) throw new Error("Not an RSS feed: no <channel> found");
	const items: RssItem[] = channel.item ?? [];
	const showCover =
		attr(channel["itunes:image"], "href") ?? text(channel.image?.url);

	const drafts = items.map((item) => ({
		item,
		link: text(item.link),
		guid: text(item.guid),
		title: text(item.title) ?? text(item["itunes:title"]),
	}));
	const generatedSlugs = generateSlug
		? drafts.map(({ link, guid, title }) => generateSlug({ link, guid, title }))
		: titleSlugs(drafts);

	const guids = new Set<string>();
	const slugs = new Set<string>();

	const showDescription =
		text(channel.description) ?? text(channel["itunes:summary"]) ?? "";
	const show: PodcastShow = {
		title: text(channel.title),
		summary: toSummary(showDescription, summaryLength),
		html: sanitizeNotes(showDescription, sanitize),
		link: text(channel.link),
		cover: showCover,
		author: text(channel["itunes:author"]),
		language: text(channel.language),
		copyright: text(channel.copyright),
		categories: [...new Set(categoryNames(channel["itunes:category"]))],
		type: text(channel["itunes:type"])?.toLowerCase(),
		explicit: toBoolean(text(channel["itunes:explicit"])),
	};

	const episodes = drafts.map(({ item, link, guid, title }, i) => {
		if (!guid) throw new Error(`Episode "${title}" has no guid`);
		if (guids.has(guid))
			throw new Error(`Two episodes have the guid "${guid}"`);
		guids.add(guid);

		const slug = generatedSlugs[i];
		if (!slug) {
			throw new Error(
				`generateSlug returned no slug for episode "${title ?? guid}" with link "${link}"`,
			);
		}
		if (slugs.has(slug)) {
			throw new Error(`generateSlug returned the slug "${slug}" twice`);
		}
		slugs.add(slug);

		const description =
			text(item.description) ?? text(item["itunes:summary"]) ?? "";
		const content = text(item["content:encoded"]) ?? "";
		const notes = content.length > description.length ? content : description;
		const chaptersUrl = attr(item["podcast:chapters"], "url");

		return {
			slug,
			guid,
			title,
			link,
			pubDate: text(item.pubDate),
			season: toNumber(text(item["itunes:season"])),
			episode: toNumber(text(item["itunes:episode"])),
			episodeType: text(item["itunes:episodeType"])?.toLowerCase(),
			explicit: toBoolean(text(item["itunes:explicit"])),
			audio: {
				url: attr(item.enclosure, "url"),
				type: attr(item.enclosure, "type"),
				length: toNumber(attr(item.enclosure, "length")),
				duration: toSeconds(text(item["itunes:duration"])),
			},
			transcripts: toTranscripts(item["podcast:transcript"]),
			chapters: chaptersUrl
				? { url: chaptersUrl, type: attr(item["podcast:chapters"], "type") }
				: undefined,
			cover: attr(item["itunes:image"], "href") ?? showCover,
			summary: toSummary(description || content, summaryLength),
			html: sanitizeNotes(notes, sanitize),
		};
	});

	return { show, episodes };
};
