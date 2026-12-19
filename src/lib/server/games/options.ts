import { sql } from '$lib/server/db';

/** A member's saved settings for a game, or null if there are none. Check them before use. */
export async function getGameOptions(userId: string, game: string): Promise<unknown> {
	const [row] = await sql<{ options: unknown }[]>`
		SELECT options FROM game_options WHERE user_id = ${userId} AND game = ${game}
	`;
	return row?.options ?? null;
}

export async function saveGameOptions(
	userId: string,
	game: string,
	options: object
): Promise<void> {
	await sql`
		INSERT INTO game_options (user_id, game, options)
		VALUES (${userId}, ${game}, ${sql.json(options as Parameters<typeof sql.json>[0])})
		ON CONFLICT (user_id, game) DO UPDATE SET options = EXCLUDED.options, updated_at = now()
	`;
}
