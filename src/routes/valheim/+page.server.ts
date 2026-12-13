import { sql } from '$lib/server/db';
import type { ValheimScreenshot } from '$lib/types/valheim';
import type { PageServerLoad } from './$types';

const VALHEIM_APP_ID = 892970;
const SHOTS = 200;

export const load: PageServerLoad = async () => {
	const rows = await sql<
		(Omit<ValheimScreenshot, 'file_created_at'> & { file_created_at: Date | null })[]
	>`
			SELECT steam_file_id, preview_url, image_url, title, steam_name, file_created_at
			FROM steam_screenshots
			WHERE app_id = ${VALHEIM_APP_ID} AND preview_url IS NOT NULL
			ORDER BY file_created_at DESC NULLS LAST
			LIMIT ${SHOTS}
		`.catch((err) => {
		console.error('[valheim] screenshots unavailable:', err);
		return [];
	});
	const screenshots: ValheimScreenshot[] = rows.map((r) => ({
		...r,
		steam_file_id: String(r.steam_file_id),
		file_created_at: r.file_created_at ? new Date(r.file_created_at).toISOString() : null
	}));

	return {
		screenshots,
		layoutType: 'centeredWide'
	};
};
