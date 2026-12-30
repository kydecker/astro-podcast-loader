import { XMLParser } from "fast-xml-parser";

/** A parsed `<item>` element, keyed by tag name. */
export type RssItem = Record<string, unknown>;

/**
 * The text of a parsed element, or the first if repeated.
 * @example
 * ```ts
 * text(item.title); // "Perpetua Prelude 01"
 * ```
 */
export const text = (value: unknown): string | undefined => {
	if (value === undefined || value === null) return undefined;
	if (Array.isArray(value)) return text(value[0]);
	if (typeof value === "object") return text((value as RssItem)["#text"]);
	return String(value).trim() || undefined;
};

/**
 * Parses a feed, or a fragment of one.
 * @example
 * ```ts
 * const [latest] = parseXml(xml).rss.channel.item;
 * ```
 */
export const parseXml = (xml: string) =>
	new XMLParser({
		ignoreAttributes: false,
		parseTagValue: false,
		// Includes numeric entities, like "&#8217;".
		htmlEntities: true,
		isArray: (name) => name === "item",
	}).parse(xml);
