import { test as base } from "@playwright/test";

/** Blocks requests to other sites, such as for covers. */
export const test = base.extend({
	page: async ({ page, baseURL }, use) => {
		await page.route(
			(url) => url.origin !== baseURL,
			(route) => route.abort(),
		);
		await use(page);
	},
});

export { expect } from "@playwright/test";
