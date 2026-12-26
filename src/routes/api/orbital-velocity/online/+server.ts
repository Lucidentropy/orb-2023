import { json } from '@sveltejs/kit';
import { pilotsOnline } from '$lib/server/games/orbitalVelocity';
import { ovRights } from '$lib/server/games/ovRights';

/** How many are playing right now, for the title screen, and who they are for those who can play. */
export const GET = (event) => {
	const pilots = pilotsOnline();
	return json(
		{ count: pilots.length, pilots: ovRights(event).play ? pilots : null },
		{ headers: { 'cache-control': 'no-store' } }
	);
};
