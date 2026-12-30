/** The parts of Astro's generated module used here. */
declare module "astro:content" {
	export type CollectionKey = string;
	export interface CollectionEntry<C extends CollectionKey> {
		id: string;
		collection: C;
		data: { pubDate: Date };
		rendered?: { html: string; metadata?: Record<string, unknown> };
	}
	export interface RenderResult {
		Content: import("astro/runtime/server/index.js").AstroComponentFactory;
	}
	export function render(
		entry: CollectionEntry<CollectionKey>,
	): Promise<RenderResult>;
	export function getEntry<C extends CollectionKey>(
		collection: C,
		id: string,
	): Promise<CollectionEntry<C> | undefined>;
	export function getCollection<C extends CollectionKey>(
		collection: C,
		filter?: (entry: CollectionEntry<C>) => unknown,
	): Promise<CollectionEntry<C>[]>;
}
