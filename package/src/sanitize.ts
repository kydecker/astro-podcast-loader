import sanitizeHtml, { type IOptions } from "sanitize-html";

/** Options for sanitize-html, or a function whose output is used as is. */
export type Sanitize = IOptions | ((html: string) => string);

/**
 * The defaults of sanitize-html, plus images.
 * @example
 * ```ts
 * // Allow everything but tables
 * podcastLoader({
 * 	url: "https://friendsatthetable.libsyn.com/rss",
 * 	sanitize: {
 * 		allowedTags: sanitizeDefaults.allowedTags.filter((tag) => tag !== "table"),
 * 	},
 * });
 * ```
 */
export const sanitizeDefaults = {
	...sanitizeHtml.defaults,
	allowedTags: [...sanitizeHtml.defaults.allowedTags, "img"],
};

export const sanitizeNotes = (html: string, sanitize: Sanitize = {}): string =>
	typeof sanitize === "function"
		? sanitize(html)
		: sanitizeHtml(html, { ...sanitizeDefaults, ...sanitize });

const HEADINGS = ["h1", "h2", "h3", "h4", "h5", "h6"];

/** Tags that don't separate words. */
const INLINE_TAGS = "a b code em font i s small span strong sub sup u".split(
	" ",
);

/** Undoes the escaping of text by sanitize-html. */
const unescapeText = (text: string): string =>
	text.replaceAll("&lt;", "<").replaceAll("&gt;", ">").replaceAll("&amp;", "&");

const SUMMARY_LENGTH = 200;

/** Thrown to stop sanitize-html once a summary is long enough. */
const SUMMARY_DONE = Symbol("summary done");

/** The opening paragraphs of some HTML as plain text, without headings. */
export const toSummary = (html: string): string => {
	let summary = "";
	let content = "";
	const endParagraph = () => {
		const paragraph = content.replace(/\s+/g, " ").trim();
		content = "";
		if (!paragraph) return;
		summary = summary ? `${summary} ${paragraph}` : paragraph;
		if (summary.length >= SUMMARY_LENGTH) throw SUMMARY_DONE;
	};
	const separate = (tag: string) => {
		if (tag === "p" || HEADINGS.includes(tag)) endParagraph();
		else if (!INLINE_TAGS.includes(tag)) content += " ";
	};
	try {
		sanitizeHtml(html, {
			allowedTags: [],
			nonTextTags: ["script", "style", ...HEADINGS],
			onOpenTag: separate,
			onCloseTag: separate,
			textFilter: (text) => {
				content += unescapeText(text);
				return "";
			},
		});
		endParagraph();
	} catch (error) {
		if (error !== SUMMARY_DONE) throw error;
	}
	return summary;
};
