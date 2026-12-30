import { defineCollection } from "astro:content";
import { podcastEpisodeSchema, podcastLoader } from "astro-podcast-loader";

const { FEEDS_URL } = process.env;

const friendsAtTheTable = defineCollection({
	loader: podcastLoader({
		url: `${FEEDS_URL}/friends-at-the-table.xml`,
	}),
	schema: podcastEpisodeSchema.transform((episode) => ({
		...episode,
		minutes: Math.round((episode.durationSeconds ?? 0) / 60),
	})),
});

const sideStory = defineCollection({
	loader: podcastLoader({
		url: `${FEEDS_URL}/side-story.xml`,
		generateSlug: ({ link }) => link?.split("/").filter(Boolean).at(-1),
		sanitize: {
			transformTags: {
				a: (tagName, { href = "", ...attribs }) => ({
					tagName,
					attribs: {
						...attribs,
						href: href.includes(":") ? href : `https://${href}`,
						target: "_blank",
					},
				}),
			},
		},
	}),
});

const intoTheAether = defineCollection({
	loader: podcastLoader({ url: `${FEEDS_URL}/into-the-aether.xml` }),
});

export const collections = { friendsAtTheTable, sideStory, intoTheAether };
