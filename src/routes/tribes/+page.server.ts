// routes/tribes/+page.server.ts
import type { PageServerLoad } from './$types';
import { TRIBES_LINKS } from '$lib/server/tribes';
import { tribesMaps } from '$lib/data/tribes/maps';

export const load: PageServerLoad = () => {
	const ids = Object.keys(tribesMaps);
	return {
		links: TRIBES_LINKS,
		randomMap: ids[Math.floor(Math.random() * ids.length)],
		replayPick: Math.random()
	};
};
