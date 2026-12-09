import { getGameLogo } from '$lib/server/steamGames';

const GTA_V_APP_ID = 271590;

export const load = async () => ({ gtaVLogo: await getGameLogo(GTA_V_APP_ID) });
