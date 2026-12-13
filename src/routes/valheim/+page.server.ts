import { getGameScreenshots } from '$lib/server/gameScreenshots';
import type { PageServerLoad } from './$types';

const VALHEIM_APP_ID = 892970;

export const load: PageServerLoad = async () => ({
	screenshots: await getGameScreenshots([VALHEIM_APP_ID]),
	layoutType: 'centeredWide'
});
