// The characters the site links to. Lookups for anyone else are refused before they reach
// Blizzard, so made-up names can't use up the API quota or fill the cache.
import { json } from '@sveltejs/kit';
import { WOW_EDITIONS } from '$lib/data/wow/editions';
import { wowNeighborhoodPlots } from '$lib/data/wow/neighborhood';
import { characterSlug } from '$lib/wow/characters';
import { getStoredActivity } from './activity';
import { getLatestRoster } from './roster';
import type { WowActivityItem } from '$lib/types/wow';

const REFRESH_MS = 10 * 60 * 1000;

let known: { at: number; keys: Promise<Set<string>> } | null = null;

const keyOf = (realm: string, name: string) => `${realm.toLowerCase()}/${characterSlug(name)}`;

function activityCharacter(item: WowActivityItem) {
	return (
		item.character_achievement?.character ??
		item.character_level_up?.character ??
		item.item_looted?.character
	);
}

/** Both guild rosters, everyone in the stored guild news, and the neighborhood's house owners. */
async function collectKeys(): Promise<Set<string>> {
	const [retail, forever, activity] = await Promise.all([
		getLatestRoster('retail'),
		getLatestRoster('forever'),
		getStoredActivity()
	]);
	const keys = new Set<string>();

	for (const { character } of [...retail.roster.members, ...forever.roster.members]) {
		const realm = character?.realm?.slug;
		const name = character?.slug ?? character?.name;
		if (realm && name) keys.add(keyOf(realm, name));
	}
	for (const item of activity) {
		const character = activityCharacter(item);
		if (character?.realm?.slug && character.name) {
			keys.add(keyOf(character.realm.slug, character.name));
		}
	}
	for (const plot of wowNeighborhoodPlots) {
		if (plot.owner?.name) keys.add(keyOf(WOW_EDITIONS.retail.realmSlug, plot.owner.name));
	}
	return keys;
}

/** The response for a character the site doesn't show, or null when the lookup can go ahead. */
export async function refuseUnknownCharacter(realm: string, name: string): Promise<Response | null> {
	try {
		if (await isKnownCharacter(realm, name)) return null;
		return json({ error: true, notFound: true, message: 'Character not found' }, { status: 404 });
	} catch (err) {
		console.error('[wow] character list unavailable:', err);
		return json({ error: true, message: 'Character list unavailable' }, { status: 503 });
	}
}

export async function isKnownCharacter(realm: string, name: string): Promise<boolean> {
	if (!known || Date.now() - known.at > REFRESH_MS) {
		const keys = collectKeys();
		known = { at: Date.now(), keys };
		// A failed load is retried on the next request rather than kept for ten minutes.
		keys.catch(() => {
			if (known?.keys === keys) known = null;
		});
	}
	return (await known.keys).has(keyOf(realm, name));
}
