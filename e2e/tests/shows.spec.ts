import { expect, test } from "./test";

test("shows the details of a show", async ({ page }) => {
	await page.goto("/about");
	await expect(
		page.getByRole("heading", { name: "Friends at the Table" }),
	).toBeVisible();
	await expect(page.getByTestId("description")).toContainText(
		"an actual play podcast about critical worldbuilding",
	);
	await expect(page.getByTestId("author")).toHaveText("Friends at the Table");
	await expect(page.getByTestId("categories")).toHaveText(
		"Fiction, Leisure, Games",
	);
});

test("combines the episodes of multiple shows", async ({ page }) => {
	await page.goto("/shows");
	await expect(page.getByTestId("episodes").getByRole("link")).toHaveText([
		"02: Tim Rabbit, The British Bugs Bunny",
		"01: It's All About the Bird",
		"Perpetua Prelude 02",
		"Perpetua Prelude 01",
		"Tingle Kiwami (feat. Sea of Stars, Metroid Prime Remastered, Octopath Traveler II)",
		"PARTIZAN 48: Post Mortem",
		"Bluff City Teaser",
	]);
	await page.getByRole("link", { name: "01: It's All About" }).click();
	await expect(page).toHaveURL(
		/\/shows\/sideStory\/01-its-all-about-the-bird\/?$/,
	);
	await expect(page.getByTestId("show")).toHaveText("Side Story");
});

test("applies a show's own sanitize options", async ({ page }) => {
	await page.goto("/shows/sideStory/01-its-all-about-the-bird");
	const link = page.getByRole("link", { name: "Patrons" });
	await expect(link).toHaveAttribute("href", "https://friendsatthetable.cash");
	await expect(link).toHaveAttribute("target", "_blank");
});

test("links to transcripts and chapters", async ({ page }) => {
	await page.goto(
		"/shows/intoTheAether/tingle-kiwami-feat-sea-of-stars-metroid-prime-remastered-octopath-traveler-ii",
	);
	await expect(page.getByTestId("show")).toHaveText(
		"Into the Aether - A Low Key Video Game Podcast",
	);
	await expect(page.getByRole("link", { name: "Transcript" })).toHaveAttribute(
		"href",
		"https://share.transistor.fm/s/8c4ca7a4/transcript.srt",
	);
	await expect(page.getByRole("link", { name: "Chapters" })).toHaveAttribute(
		"href",
		"https://share.transistor.fm/s/8c4ca7a4/chapters.json",
	);
});

test("leaves out links the feed doesn't have", async ({ page }) => {
	await page.goto("/shows/sideStory/01-its-all-about-the-bird");
	await expect(page.getByTestId("show")).toHaveText("Side Story");
	await expect(page.getByRole("link", { name: "Transcript" })).toHaveCount(0);
	await expect(page.getByRole("link", { name: "Chapters" })).toHaveCount(0);
});

test("reads the latest episode with the parser", async ({ request }) => {
	const response = await request.get("/latest.json");
	expect(await response.json()).toEqual({
		show: "Friends at the Table",
		title: "Perpetua Prelude 02",
	});
});
