import { getGameScreenshots } from '$lib/server/gameScreenshots';
import type { PageServerLoad } from './$types';

const GTA_V_APP_IDS = [271590, 3240220];

export const load: PageServerLoad = async () => ({
	screenshots: await getGameScreenshots(GTA_V_APP_IDS, 2000)
});
