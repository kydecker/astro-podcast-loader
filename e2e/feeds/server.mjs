import { once } from "node:events";
import { readFile } from "node:fs/promises";
import { createServer } from "node:http";

/** Serves the feeds in this folder at `FEEDS_URL` while Astro loads content. */
export const serveFeeds = () => ({
	name: "serve-feeds",
	hooks: {
		"astro:config:setup": async ({ command }) => {
			if (command === "preview") return;
			const server = createServer(async (request, response) => {
				try {
					const feed = new URL(`.${request.url}`, import.meta.url);
					response.end(await readFile(feed));
				} catch {
					response.writeHead(404).end();
				}
			});
			server.listen(0, "localhost").unref();
			await once(server, "listening");
			process.env.FEEDS_URL = `http://localhost:${server.address().port}`;
		},
	},
});
