import { sql } from '$lib/server/db';
import { getGameArt } from '$lib/server/steamGames';
import { getSteamGroupLive } from '$lib/server/steamGroup';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async () => {
	const [group, shotRows] = await Promise.all([
		getSteamGroupLive().catch((err) => {
			console.error('[steam] group unavailable:', err);
			return null;
		}),
		sql<{ steam_id: string; shots: number }[]>`
			SELECT steam_id, count(*)::int AS shots
			FROM steam_screenshots
			WHERE preview_url IS NOT NULL
			GROUP BY steam_id
		`.catch(() => [])
	]);

	// Non-Steam shortcuts report a 64-bit gameid that the store doesn't know.
	const appIds = [
		...new Set(
			(group?.members ?? [])
				.map((m) => Number(m.gameid))
				.filter((id) => Number.isInteger(id) && id > 0 && id < 2 ** 32)
		)
	];
	const art = appIds.length ? await getGameArt(appIds) : {};

	return {
		group,
		art,
		shots: Object.fromEntries(shotRows.map((r) => [String(r.steam_id), r.shots])) as Record<
			string,
			number
		>
	};
};
