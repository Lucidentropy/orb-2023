import { sql } from '$lib/server/db';
import { findGame, listGalleryGames } from '$lib/server/gallery';
import { getPlayerCount } from '$lib/server/steamGames';
import type { ValheimScreenshot } from '$lib/types/valheim';
import type { PageServerLoad } from './$types';

const VALHEIM_APP_ID = 892970;
const SHOTS = 12;

export const load: PageServerLoad = async () => {
	const [rows, games] = await Promise.all([
		sql<(Omit<ValheimScreenshot, 'file_created_at'> & { file_created_at: Date | null })[]>`
			SELECT steam_file_id, preview_url, image_url, title, steam_name, file_created_at
			FROM steam_screenshots
			WHERE app_id = ${VALHEIM_APP_ID} AND preview_url IS NOT NULL
			ORDER BY file_created_at DESC NULLS LAST
			LIMIT ${SHOTS}
		`.catch((err) => {
			console.error('[valheim] screenshots unavailable:', err);
			return [];
		}),
		listGalleryGames().catch(() => [])
	]);

	const game = findGame(games, String(VALHEIM_APP_ID));
	const screenshots: ValheimScreenshot[] = rows.map((r) => ({
		...r,
		steam_file_id: String(r.steam_file_id),
		file_created_at: r.file_created_at ? new Date(r.file_created_at).toISOString() : null
	}));

	return {
		appId: VALHEIM_APP_ID,
		screenshots,
		shotCount: game?.count ?? screenshots.length,
		gallerySlug: game?.slug ?? null,
		players: getPlayerCount(VALHEIM_APP_ID),
		layoutType: 'centeredWide'
	};
};
