import { expect, test } from "./test";

test.beforeEach(async ({ page }) => {
	await page.goto("/episodes/perpetua-prelude-01");
});

test("shows an episode's cover and details", async ({ page }) => {
	await expect(page.getByTestId("cover")).toHaveAttribute(
		"src",
		"https://static.libsyn.com/p/assets/8/e/7/0/8e70698e0881351ad959afa2a1bf1c87/PerpetuaCover.jpg",
	);
	await expect(page.getByTestId("details")).toHaveText(
		"Season 9, episode 1, 85 minutes",
	);
});

test("plays an episode's audio", async ({ page }) => {
	const url =
		"https://traffic.libsyn.com/secure/friendsatthetable/Perpetua_Prelude_01.mp3?dest-id=550849";
	await expect(page.getByLabel("Perpetua Prelude 01")).toHaveAttribute(
		"src",
		url,
	);
	await expect(page.getByRole("link", { name: "Download" })).toHaveAttribute(
		"href",
		url,
	);
});

test("renders show notes, with their images", async ({ page }) => {
	const notes = page.getByTestId("show-notes");
	await expect(notes.locator("em").first()).toHaveText(
		"A CLOCK STRIKES. A BELL RINGS.",
	);
	await expect(notes.locator("img")).toHaveAttribute(
		"src",
		"//assets.libsyn.com/show/103371/cartographer_party-20250313-92ibjl9nkl.png",
	);
});

test("removes inline styles from show notes", async ({ page }) => {
	await page.goto("/episodes/bluff-city-teaser");
	const notes = page.getByTestId("show-notes");
	await expect(notes).toContainText("A teaser for the first episode");
	await expect(notes.locator("[style]")).toHaveCount(0);
});
