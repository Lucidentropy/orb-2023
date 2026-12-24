import { sql } from '$lib/server/db';
import type { PlanetLikes, PlanetSort } from '$lib/types/planetLikes';

export async function likePlanet(seed: number): Promise<void> {
	await sql`
		INSERT INTO planet_likes (seed) VALUES (${seed})
		ON CONFLICT (seed) DO UPDATE SET likes = planet_likes.likes + 1, last_liked_at = now()
	`;
}

export async function likedPlanets(
	sort: PlanetSort,
	page: number,
	pageSize: number
): Promise<PlanetLikes[]> {
	return sql<PlanetLikes[]>`
		SELECT seed, likes, first_liked_at AS "firstLikedAt", last_liked_at AS "lastLikedAt"
		FROM planet_likes
		ORDER BY ${sort === 'likes' ? sql`likes DESC,` : sql``} last_liked_at DESC, seed
		LIMIT ${pageSize} OFFSET ${(page - 1) * pageSize}
	`;
}

export async function planetLikeTotals(): Promise<{ planets: number; likes: number }> {
	const [totals] = await sql<{ planets: number; likes: number }[]>`
		SELECT count(*)::int AS planets, coalesce(sum(likes), 0)::int AS likes FROM planet_likes
	`;
	return totals;
}
