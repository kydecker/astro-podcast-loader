import { readFileSync } from "node:fs";
import { vi } from "vitest";

export const FEED_URL = "https://friendsatthetable.libsyn.com/rss";

/** The Friends at the Table feed, shortened to one episode. */
export const FEED = readFileSync(
	new URL("./friends-at-the-table.xml", import.meta.url),
	"utf8",
);

export const CHANNEL_IMAGE =
	"https://static.libsyn.com/p/assets/7/d/8/1/7d815f6a3dd6d5f6d959afa2a1bf1c87/PerpetuaCover-20250314-66jtvbngjf.jpg";

export const PRELUDE_01 = {
	guid: "977a3d35-0bc6-46be-8656-f545d1de817f",
	title: "Perpetua Prelude 01",
	link: "https://friendsatthetable.net/perpetua-prelude-01",
};

export const PRELUDE_02 = {
	guid: "ad147106-6788-4c63-b9bc-efd3d2d64a88",
	title: "Perpetua Prelude 02",
	link: "https://friendsatthetable.net/perpetua-prelude-02",
};

export interface Item {
	guid?: string;
	title?: string;
	link?: string;
	pubDate?: string;
	type?: string;
	explicit?: string;
	duration?: string;
	description?: string;
	content?: string;
	/** The `<enclosure>` element. */
	audio?: string;
}

const element = (tag: string, value?: string) =>
	value === undefined ? "" : `<${tag}><![CDATA[${value}]]></${tag}>`;

const AUDIO =
	'<enclosure url="https://traffic.libsyn.com/secure/friendsatthetable/Perpetua_Prelude_01.mp3?dest-id=550849" length="90875096" type="audio/mpeg"/>';

const itemXml = ({
	guid,
	title = PRELUDE_01.title,
	link,
	pubDate = "Thu, 13 Mar 2025 23:17:00 +0000",
	type,
	explicit,
	duration,
	description = "<p>Description.</p>",
	content,
	audio = AUDIO,
}: Item) => `
	<item>
		${guid === undefined ? "" : `<guid isPermaLink="false"><![CDATA[${guid}]]></guid>`}
		${element("title", title)}
		${element("link", link)}
		${element("pubDate", pubDate)}
		${element("description", description)}
		${element("content:encoded", content)}
		${audio}
		${element("itunes:duration", duration)}
		${element("itunes:episodeType", type)}
		${element("itunes:explicit", explicit)}
	</item>`;

/** A podcast feed holding the given items. */
export const feedXml = (
	items: Item[],
	channelImage = `<itunes:image href="${CHANNEL_IMAGE}"/>`,
) => `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"
	xmlns:itunes="http://www.itunes.com/dtds/podcast-1.0.dtd"
	xmlns:content="http://purl.org/rss/1.0/modules/content/">
	<channel>
		<title>Friends at the Table</title>
		${channelImage}
		${items.map(itemXml).join("")}
	</channel>
</rss>`;

/** Makes `fetch` respond with the given body. */
export const stubFetch = (body: string, init?: ResponseInit) =>
	vi.stubGlobal(
		"fetch",
		vi.fn(async () => new Response(body, init)),
	);
