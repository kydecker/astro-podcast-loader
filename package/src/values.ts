import { type RssItem, text } from "./feed.js";
import type { Transcript } from "./parseFeed.js";

/** An element's attribute, or the first if repeated. */
export const attr = (value: unknown, name: string): string | undefined => {
	const [element] = [value].flat();
	return element && typeof element === "object"
		? text((element as RssItem)[`@_${name}`])
		: undefined;
};

export const toNumber = (value?: string): number | undefined => {
	const parsed = Number.parseInt(value ?? "", 10);
	return Number.isNaN(parsed) ? undefined : parsed;
};

/** Reads "1:02:03", "02:03" and "123" alike. */
export const toSeconds = (duration?: string): number | undefined =>
	duration
		? duration
				.split(":")
				.reduce((total, part) => total * 60 + (toNumber(part) ?? 0), 0)
		: undefined;

export const toBoolean = (value?: string): boolean | undefined => {
	if (/^(?:true|yes|explicit)$/i.test(value ?? "")) return true;
	if (/^(?:false|no|clean)$/i.test(value ?? "")) return false;
	return undefined;
};

/** The names of categories and the subcategories nested in them. */
export const categoryNames = (value: unknown): string[] =>
	[value].flat().flatMap((category) => {
		const name = attr(category, "text");
		return name
			? [name, ...categoryNames((category as RssItem)["itunes:category"])]
			: [];
	});

export const toTranscripts = (value: unknown): Transcript[] =>
	[value].flat().flatMap((transcript) => {
		const url = attr(transcript, "url");
		return url
			? {
					url,
					type: attr(transcript, "type"),
					language: attr(transcript, "language"),
					rel: attr(transcript, "rel"),
				}
			: [];
	});
