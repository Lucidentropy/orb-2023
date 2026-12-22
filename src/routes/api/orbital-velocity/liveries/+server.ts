import { json } from '@sveltejs/kit';
import { FACTION_LIVERIES, FACTIONS } from '$lib/data/orbitalVelocity/factions';
import { readLiveries } from '$lib/data/orbitalVelocity/palettes';
import { isLocalhostRequest } from '$lib/server/adminAccess';
import { jsonObject } from '$lib/server/inputs';
import { notFound } from '$lib/server/notFound';
import { writeTuning } from '$lib/server/tuningFile';
import type { FactionId } from '$lib/types/orbitalVelocity';

/** Saves a faction's liveries into their source file. Only works on the dev machine. */
export const PUT = async (event) => {
	if (!isLocalhostRequest(event)) return notFound(event);
	const { faction: id, liveries: given } = await jsonObject(event.request);
	const faction = typeof id === 'string' && Object.hasOwn(FACTIONS, id) ? (id as FactionId) : null;
	const liveries = faction && readLiveries(given);
	if (!faction || !liveries)
		return json({ message: 'Those liveries are not allowed.' }, { status: 400 });

	FACTIONS[faction].liveries = liveries;
	FACTION_LIVERIES[faction] = liveries;
	await writeTuning('src/lib/data/orbitalVelocity/factionLiveries.json', FACTION_LIVERIES);
	return json(liveries);
};
