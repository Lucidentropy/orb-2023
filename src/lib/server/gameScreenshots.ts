import { sql } from '$lib/server/db';
import type { GameScreenshot } from '$lib/types/screenshots';

/** Members' synced Steam screenshots for the given app IDs, newest first. */
export async function getGameScreenshots(appIds: number[], limit = 200): Promise<GameScreenshot[]> {
	const rows = await sql<
		(Omit<GameScreenshot, 'file_created_at'> & { file_created_at: Date | null })[]
	>`
		SELECT steam_file_id, preview_url, image_url, title, steam_name, file_created_at
		FROM steam_screenshots
		WHERE app_id IN ${sql(appIds)} AND preview_url IS NOT NULL
		ORDER BY file_created_at DESC NULLS LAST
		LIMIT ${limit}
	`.catch((err) => {
		console.error(`[gameScreenshots] ${appIds.join(',')} unavailable:`, err);
		return [];
	});
	return rows.map((r) => ({
		...r,
		steam_file_id: String(r.steam_file_id),
		file_created_at: r.file_created_at ? new Date(r.file_created_at).toISOString() : null
	}));
}
