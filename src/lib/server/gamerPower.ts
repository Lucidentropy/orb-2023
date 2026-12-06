// Live giveaways from the GamerPower API (https://www.gamerpower.com/api-read), cached for 30 minutes.
import { cacheFetch } from '$lib/server/cacheHandler';
import type { Giveaway, StoreGame } from '$lib/types/freegames';
import type { JsonValue } from '$lib/types/generic';

const API_URL = 'https://www.gamerpower.com/api/giveaways';
const CACHE_TTL_MS = 30 * 60 * 1000;

/** Every active giveaway; falls back to the last copy if GamerPower fails. */
export async function getGiveaways(): Promise<Giveaway[]> {
	const data = await cacheFetch('gamerpower', ['giveaways'], CACHE_TTL_MS, () =>
		fetchGiveaways().then((list) => list as unknown as JsonValue)
	);
	return data as unknown as Giveaway[];
}

async function fetchGiveaways(): Promise<Giveaway[]> {
	const res = await fetch(API_URL, { headers: { 'User-Agent': 'clanorb.com' }, signal: AbortSignal.timeout(8000) });
	if (!res.ok) throw new Error(`GamerPower request failed: ${res.status}`);
	const data = await res.json();
	if (!Array.isArray(data)) throw new Error('GamerPower returned no giveaway list');
	return data;
}

/** A GamerPower giveaway as a store card, without GamerPower's store tags and "Giveaway" suffix. */
export function giveawayToStoreGame(giveaway: Giveaway): StoreGame {
	return {
		id: `gp-${giveaway.id}`,
		title: giveaway.title
			.replace(/\s*\((Steam|Epic Games|GOG|itch.io)\)/gi, '')
			.replace(/\s*(Steam\s*)?(Key\s*)?Giveaway$/i, '')
			.trim(),
		image: giveaway.thumbnail,
		url: giveaway.open_giveaway_url,
		worth: giveaway.worth === 'N/A' ? null : giveaway.worth,
		endDate: giveaway.end_date === 'N/A' ? null : new Date(giveaway.end_date.replace(' ', 'T') + 'Z').toISOString(),
		dlc: giveaway.type === 'DLC',
		platforms: giveaway.platforms.split(',').map((p) => p.trim()).filter(Boolean),
		users: giveaway.users
	};
}
