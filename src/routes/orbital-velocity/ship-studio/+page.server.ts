import { HEADER_COOKIE, HIDDEN_HEADER } from '$lib/data/orbitalVelocity/viewSize';
import { freshEdits, gameEdits, openShips } from '$lib/server/games/ovEdits';
import { ovRights } from '$lib/server/games/ovRights';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async (event) => {
	const { cookies, depends, setHeaders } = event;
	depends('orbital-velocity:view');
	setHeaders({ 'cache-control': 'private, no-store' });
	await freshEdits();
	const { admin, text } = ovRights(event);
	return {
		fillPage: true,
		hideHeader: cookies.get(HEADER_COOKIE) === HIDDEN_HEADER,
		edits: gameEdits(),
		admin,
		text,
		/** The ships a tuner may work on, or null for all of them. */
		ships: admin ? null : openShips()
	};
};
