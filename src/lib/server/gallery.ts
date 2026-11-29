// Games that appear in the screenshot gallery.
import { sql } from '$lib/server/db';
import { gameSlug } from '$lib/gallerySlug';
import type { GalleryGame } from '$lib/types/steam';

type GameRow = {
	app_id: number;
	name: string;
	names: string[];
	count: number;
	members: number;
	latest: Date | null;
};

export type GalleryGameMatch = GalleryGame & { aliases: string[] };

/** Every game with screenshots, most screenshots first, named after its newest screenshot. */
export async function listGalleryGames(): Promise<GalleryGameMatch[]> {
	const rows = await sql<GameRow[]>`
		SELECT
			app_id,
			(array_agg(app_name ORDER BY file_created_at DESC NULLS LAST))[1] AS name,
			array_agg(DISTINCT app_name) AS names,
			count(*)::int AS count,
			count(DISTINCT steam_id)::int AS members,
			max(file_created_at) AS latest
		FROM steam_screenshots
		WHERE preview_url IS NOT NULL AND app_id > 0 AND app_name IS NOT NULL
		GROUP BY app_id
		ORDER BY count DESC
	`;

	return rows.map((r) => ({
		app_id: r.app_id,
		name: r.name,
		slug: gameSlug(r.name) || String(r.app_id),
		count: r.count,
		members: r.members,
		latest: r.latest ? new Date(r.latest).toISOString() : null,
		// Steam renames games now and then, so links made from an older name still resolve.
		aliases: [...new Set(r.names.map(gameSlug).concat(String(r.app_id)))]
	}));
}

export function findGame(games: GalleryGameMatch[], slugOrId: string): GalleryGameMatch | null {
	return (
		games.find((g) => g.slug === slugOrId) ??
		games.find((g) => g.aliases.includes(slugOrId)) ??
		null
	);
}
