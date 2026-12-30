import sanitizeHtml from "sanitize-html";
import { describe, expect, it, vi } from "vitest";
import { sanitizeDefaults, sanitizeNotes, toSummary } from "../sanitize.js";

vi.mock("sanitize-html", { spy: true });

describe("sanitizeNotes", () => {
	it("removes scripts, styles and unsafe URLs by default", () => {
		expect(
			sanitizeNotes(
				[
					"<script>alert(1)</script><style>p { color: red; }</style>",
					'<iframe src="https://example.com/embed"></iframe>',
					'<p class="a" style="color: red" onclick="alert(1)">Notes ',
					'<a href="javascript:alert(1)">link</a></p>',
					'<img src="data:image/png;base64,AAAA" onerror="alert(1)" />',
				].join(""),
			),
		).toBe("<p>Notes <a>link</a></p><img />");
	});

	it("keeps formatting, links and images by default", () => {
		const html =
			'<h2>Notes</h2><p><strong>A</strong> <a href="https://example.com">link</a></p><img src="https://example.com/a.png" alt="A" />';
		expect(sanitizeNotes(html)).toBe(html);
	});

	it("takes options for sanitize-html, keeping the other defaults", () => {
		expect(
			sanitizeNotes(
				'<h1>A</h1><img src="https://example.com/a.png"><script>a</script>',
				{ transformTags: { h1: "h2" } },
			),
		).toBe('<h2>A</h2><img src="https://example.com/a.png" />');
		expect(
			sanitizeNotes("<p>A <em>b</em></p>", {
				allowedTags: sanitizeDefaults.allowedTags.filter((tag) => tag !== "em"),
			}),
		).toBe("<p>A b</p>");
	});

	it("can be replaced with a function", () => {
		const sanitize = vi.fn(() => "custom");
		expect(sanitizeNotes("<p>A</p>", sanitize)).toBe("custom");
		expect(sanitize).toHaveBeenCalledExactlyOnceWith("<p>A</p>");
	});
});

describe("toSummary", () => {
	it("passes on errors from sanitize-html", () => {
		vi.mocked(sanitizeHtml).mockImplementationOnce(() => {
			throw new Error("Failed to parse");
		});
		expect(() => toSummary("<p>A</p>")).toThrow("Failed to parse");
	});
});
