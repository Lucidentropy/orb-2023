import { json } from '@sveltejs/kit';
import { playersOnline } from '$lib/server/games/hub';
import { ovRights } from '$lib/server/games/ovRights';
import { notFound } from '$lib/server/notFound';

/** How many are playing right now, for the title screen, which isn't connected to the game yet. */
export const GET = (event) => {
	if (!ovRights(event).play) return notFound(event);
	return json(
		{ players: playersOnline('orbital-velocity') },
		{ headers: { 'cache-control': 'no-store' } }
	);
};
