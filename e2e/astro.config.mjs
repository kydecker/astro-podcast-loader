import { defineConfig } from "astro/config";
import { serveFeeds } from "./feeds/server.mjs";

export default defineConfig({
	cacheDir: "./.cache",
	devToolbar: { enabled: false },
	integrations: [serveFeeds()],
});
