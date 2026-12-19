// Free game feeds published by LootScraper (https://github.com/eikowagenknecht/lootscraper), cached for 30 minutes.
import { cacheFetch } from '$lib/server/cacheHandler';
import type { StoreGame } from '$lib/types/freegames';
import type { JsonValue } from '$lib/types/generic';
import { TTL, TIMEOUT, USER_AGENT } from '$lib/apiConfig';

const FEED_URL = 'https://feed.eikowagenknecht.com/lootscraper_';
const CACHE_TTL_MS = TTL.lootScraper;

/** Feed names, as in lootscraper_<name>.xml. */
export type LootFeed = 'amazon_game' | 'amazon_loot' | 'epic_game' | 'gog_game' | 'steam_game' | 'steam_loot' | 'itch_game';

/** The feed's offers that are running right now. */
export async function getLootFeed(feed: LootFeed, platforms: string[]): Promise<StoreGame[]> {
	const games = (await cacheFetch('lootscraper', [feed], CACHE_TTL_MS, () =>
		fetchFeed(feed, platforms).then((list) => list as unknown as JsonValue)
	)) as unknown as StoreGame[];
	const now = Date.now();
	return games.filter((g) => !g.endDate || Date.parse(g.endDate) > now);
}

async function fetchFeed(feed: LootFeed, platforms: string[]): Promise<StoreGame[]> {
	const res = await fetch(`${FEED_URL}${feed}.xml`, {
		headers: { 'User-Agent': USER_AGENT },
		signal: AbortSignal.timeout(TIMEOUT.lootScraper)
	});
	if (!res.ok) throw new Error(`LootScraper ${feed} failed: ${res.status}`);
	const xml = await res.text();
	const now = Date.now();
	return xml
		.split('<entry')
		.slice(1)
		.flatMap((entry) => {
			const get = (pattern: RegExp) => entry.match(pattern)?.[1];
			const id = get(/<id>[^<]*\/(\d+)<\/id>/);
			// Titles look like "Amazon Prime (Game, PC) - WarBreeds".
			const title = get(/<title>[^<]*?\) - ([^<]*)<\/title>/);
			const url = get(/<link href="([^"]*)"/);
			if (!id || !title || !url) return [];
			const start = feedDate(get(/valid from:<\/b> ([^<]*)/));
			if (start && Date.parse(start) > now) return [];
			const price = get(/Recommended price[^:]*:<\/b> ([\d.]+) EUR/);
			return [
				{
					id: `ls-${id}`,
					title: decodeEntities(title.trim()),
					image: decodeEntities(get(/<img src="([^"]*)"/) ?? ''),
					url: cleanUrl(decodeEntities(url)),
					// The feed only lists euro prices; the dollar sign makes this a rough guide, not the US price.
					worth: price ? `$${price}` : null,
					endDate: feedDate(get(/valid to:<\/b> ([^<]*)/)),
					dlc: get(/term="type:([A-Z]+)"/) === 'LOOT',
					platforms: claimStore(url) ? ['PC', claimStore(url)!] : platforms,
					users: null
				}
			];
		});
}

// Amazon claim links end their slug with where the game is redeemed, as in /claims/warbreeds-gog/.
const CLAIM_STORES: Record<string, string> = { gog: 'GOG', epic: 'Epic Games Store', aga: 'Amazon Luna' };

const claimStore = (url: string) => CLAIM_STORES[url.match(/\/claims\/[^/]*-([a-z]+)\//)?.[1] ?? ''];

/** Amazon claim links carry tracking parameters the page doesn't need. */
const cleanUrl = (url: string) => (url.startsWith('https://luna.amazon.') ? url.split('?')[0] : url);

/** Feed dates are "2026-12-16 00:00" in UTC. */
const feedDate = (value: string | undefined) =>
	value ? new Date(value.trim().replace(' ', 'T') + ':00Z').toISOString() : null;

const decodeEntities = (value: string) =>
	value.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>');
