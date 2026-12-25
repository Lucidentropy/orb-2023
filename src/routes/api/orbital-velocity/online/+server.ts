import { json } from '@sveltejs/kit';
import { pilotsOnline } from '$lib/server/games/orbitalVelocity';
import { ovRights } from '$lib/server/games/ovRights';
import { notFound } from '$lib/server/notFound';

/** Everyone playing right now, for the title screen, which isn't connected to the game yet. */
export const GET = (event) => {
	if (!ovRights(event).play) return notFound(event);
	return json({ pilots: pilotsOnline() }, { headers: { 'cache-control': 'no-store' } });
};
