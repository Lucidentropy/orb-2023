import { sql } from '$lib/server/db';
import type { PlanetLikes, PlanetSort } from '$lib/types/planetLikes';

export async function likePlanet(seed: number): Promise<void> {
	await sql`
		INSERT INTO planet_likes (seed) VALUES (${seed})
		ON CONFLICT (seed) DO UPDATE SET likes = planet_likes.likes + 1, last_liked_at = now()
	`;
}

export async function likeCreation(seed: string): Promise<void> {
	await sql`
		INSERT INTO creation_likes (seed) VALUES (${seed})
		ON CONFLICT (seed) DO UPDATE SET likes = creation_likes.likes + 1, last_liked_at = now()
	`;
}

const everyLike = () => sql`(
	SELECT seed::text AS seed, likes, first_liked_at, last_liked_at FROM planet_likes
	UNION ALL
	SELECT seed, likes, first_liked_at, last_liked_at FROM creation_likes
) AS liked`;

export async function likedPlanets(
	sort: PlanetSort,
	page: number,
	pageSize: number
): Promise<PlanetLikes[]> {
	return sql<PlanetLikes[]>`
		SELECT seed, likes, first_liked_at AS "firstLikedAt", last_liked_at AS "lastLikedAt"
		FROM ${everyLike()}
		ORDER BY ${sort === 'likes' ? sql`likes DESC,` : sql``} last_liked_at DESC, seed
		LIMIT ${pageSize} OFFSET ${(page - 1) * pageSize}
	`;
}

export async function planetLikeTotals(): Promise<{ planets: number; likes: number }> {
	const [totals] = await sql<{ planets: number; likes: number }[]>`
		SELECT count(*)::int AS planets, coalesce(sum(likes), 0)::int AS likes FROM ${everyLike()}
	`;
	return totals;
}
