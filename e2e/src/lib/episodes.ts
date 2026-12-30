import type { CollectionEntry } from "astro:content";
import { getEpisodes } from "astro-podcast-loader";

export type Episode = CollectionEntry<
	"friendsAtTheTable" | "sideStory" | "intoTheAether"
>;

export const getAllEpisodes = () =>
	getEpisodes(["friendsAtTheTable", "sideStory", "intoTheAether"]);
