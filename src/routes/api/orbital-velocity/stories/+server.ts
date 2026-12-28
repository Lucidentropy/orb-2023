import { json } from '@sveltejs/kit';
import { freshEdits, stories } from '$lib/server/games/ovEdits';
import { ovRights } from '$lib/server/games/ovRights';

/** What's been written for the pages of the Codex, by `section:entry`. */
export const GET = async (event) => {
	await freshEdits();
	return json(stories(ovRights(event).admin), { headers: { 'cache-control': 'no-store' } });
};
