import { expect, test } from "./test";

test("lists episodes, newest first", async ({ page }) => {
	await page.goto("/");
	await expect(page.getByTestId("episodes").getByRole("link")).toHaveText([
		"Perpetua Prelude 02",
		"Perpetua Prelude 01",
		"PARTIZAN 48: Post Mortem",
		"Bluff City Teaser",
	]);
	await expect(page.getByText("March 13, 2025")).toBeVisible();
	await expect(page.getByText("A CLOCK STRIKES.")).toBeVisible();
});

test("links from the list to an episode's page", async ({ page }) => {
	await page.goto("/");
	await page.getByRole("link", { name: "Perpetua Prelude 01" }).click();
	await expect(page).toHaveURL(/\/episodes\/perpetua-prelude-01\/?$/);
	await expect(
		page.getByRole("heading", { name: "Perpetua Prelude 01" }),
	).toBeVisible();
});

test("groups episodes by season, in order", async ({ page }) => {
	await page.goto("/");
	await expect(page.getByTestId("seasons").getByRole("link")).toHaveText([
		"Season 9",
		"Season 6",
		"Season 4",
	]);
	await page.getByRole("link", { name: "Season 9" }).click();
	await expect(page.getByTestId("episodes").getByRole("link")).toHaveText([
		"Perpetua Prelude 01",
		"Perpetua Prelude 02",
	]);
});

test("filters episodes by type", async ({ page }) => {
	await page.goto("/trailers");
	await expect(page.getByTestId("episodes").getByRole("link")).toHaveText([
		"Bluff City Teaser",
	]);
});
