import { describe, expect, it } from "vitest";
import { parseXml, text } from "../feed.js";

describe("text", () => {
	it("reads the text of an element, or the first if repeated", () => {
		expect(text(" a ")).toBe("a");
		expect(text({ "#text": "a", "@_isPermaLink": "false" })).toBe("a");
		expect(text(["a", "b"])).toBe("a");
	});

	it("is undefined for an element that's missing or has no text", () => {
		expect(text(undefined)).toBeUndefined();
		expect(text(null)).toBeUndefined();
		expect(text(" ")).toBeUndefined();
		expect(text({ "@_href": "a" })).toBeUndefined();
	});
});

describe("parseXml", () => {
	it("parses a fragment holding a single item as an array", () => {
		const { item } = parseXml("<item><guid>007</guid></item>");
		expect(item).toHaveLength(1);
		expect(text(item[0].guid)).toBe("007");
	});
});

describe("entities", () => {
	it.each([
		["It&#8217;s A &amp; B", "It’s A & B"],
		// Escaped twice.
		["&lt;p&gt;It&amp;#8217;s&lt;/p&gt;", "<p>It&#8217;s</p>"],
		["<![CDATA[It&#8217;s]]>", "It&#8217;s"],
	])("decodes %j once", (xml, expected) => {
		expect(text(parseXml(`<title>${xml}</title>`).title)).toBe(expected);
	});

	it("are decoded in attributes", () => {
		expect(
			parseXml('<enclosure url="a.mp3?x=1&#038;y=2"/>').enclosure["@_url"],
		).toBe("a.mp3?x=1&y=2");
	});
});
