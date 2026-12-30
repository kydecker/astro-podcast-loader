/** The parts of Astro's generated module used here. */
declare module "astro:content" {
	export type CollectionKey = string;
	export interface CollectionEntry<C extends CollectionKey> {
		id: string;
		collection: C;
		data: { pubDate: Date };
	}
	export function getCollection<C extends CollectionKey>(
		collection: C,
		filter?: (entry: CollectionEntry<C>) => unknown,
	): Promise<CollectionEntry<C>[]>;
}
