import { sql } from '$lib/server/db';

/** A member's saved game, or null if there is none. Check it before use. */
export async function getGameSave(userId: string, game: string): Promise<unknown> {
	const [row] = await sql<{ save: unknown }[]>`
		SELECT save FROM game_saves WHERE user_id = ${userId} AND game = ${game}
	`;
	return row?.save ?? null;
}

export async function writeGameSave(userId: string, game: string, save: object): Promise<void> {
	await sql`
		INSERT INTO game_saves (user_id, game, save)
		VALUES (${userId}, ${game}, ${sql.json(save as Parameters<typeof sql.json>[0])})
		ON CONFLICT (user_id, game) DO UPDATE SET save = EXCLUDED.save, updated_at = now()
	`;
}
