import { sql, type Query } from '$lib/server/db';
import type { GameSaveCopy } from '$lib/types/games';

/** How many of the newest copies of a saved game are kept, besides the last one of each day. */
const RECENT_COPIES = 6;
const COPY_DAYS = 14;

/** A member's saved game, or null if there is none. Check it before use. */
export async function getGameSave(userId: string, game: string): Promise<unknown> {
	const [row] = await sql<{ save: unknown }[]>`
		SELECT save FROM game_saves WHERE user_id = ${userId} AND game = ${game}
	`;
	return row?.save ?? null;
}

/** Reads a member's saved game and claims it, so whoever had it open before can't write to it anymore. */
export async function claimGameSave(userId: string, game: string, claim: string): Promise<unknown> {
	const [row] = await sql<{ save: unknown }[]>`
		UPDATE game_saves
		SET save = save || jsonb_build_object('claim', ${claim}::text), updated_at = now()
		WHERE user_id = ${userId} AND game = ${game}
		RETURNING save
	`;
	return row?.save ?? null;
}

/** Writes to a saved game without changing it. False if the claim is gone, and throws if it can't be saved right now. */
export async function touchGameSave(userId: string, game: string, claim: string): Promise<boolean> {
	const [{ held }] = await sql<{ held: boolean }[]>`
		WITH touched AS (
			UPDATE game_saves SET updated_at = now()
			WHERE user_id = ${userId} AND game = ${game} AND save->>'claim' = ${claim}
			RETURNING 1
		)
		SELECT EXISTS (SELECT 1 FROM touched)
			OR NOT EXISTS (SELECT 1 FROM game_saves WHERE user_id = ${userId} AND game = ${game}) AS held
	`;
	return held;
}

/** Saves a game, unless it has been claimed by someone else since. False if so. */
export async function writeGameSave(
	userId: string,
	game: string,
	save: object,
	claim: string
): Promise<boolean> {
	const rows = await sql`
		INSERT INTO game_saves (user_id, game, save)
		VALUES (${userId}, ${game}, ${sql.json({ ...save, claim } as Parameters<typeof sql.json>[0])})
		ON CONFLICT (user_id, game) DO UPDATE SET save = EXCLUDED.save, updated_at = now()
		WHERE game_saves.save->>'claim' = ${claim}
		RETURNING 1
	`;
	return rows.length > 0;
}

/** Keeps a copy of a saved game as it is now, if the last one is over an hour old and something has changed. */
export async function copyGameSave(userId: string, game: string): Promise<void> {
	const added = await sql`
		INSERT INTO game_save_copies (user_id, game, save)
		SELECT s.user_id, s.game, s.save - 'claim' FROM game_saves s
		WHERE s.user_id = ${userId} AND s.game = ${game} AND NOT EXISTS (
			SELECT 1 FROM game_save_copies c
			WHERE c.user_id = s.user_id AND c.game = s.game AND c.sent_at IS NULL
				AND (c.created_at > now() - interval '1 hour' OR c.save = s.save - 'claim')
		)
		RETURNING 1
	`;
	if (added.length) await pruneCopies(sql, userId, game);
}

/** Leaves the newest copies, one the player sent in, and for two weeks the last of each day and any that a restore replaced. */
async function pruneCopies(db: Query, userId: string, game: string): Promise<void> {
	await db`
		DELETE FROM game_save_copies WHERE id IN (
			SELECT id FROM (
				SELECT id, replaced, created_at,
					row_number() OVER (ORDER BY created_at DESC, id DESC) AS place,
					row_number() OVER (
						PARTITION BY (created_at AT TIME ZONE 'UTC')::date ORDER BY created_at DESC, id DESC
					) AS place_that_day
				FROM game_save_copies
				WHERE user_id = ${userId} AND game = ${game} AND sent_at IS NULL
			) ranked
			WHERE place > ${RECENT_COPIES} AND (
				created_at < now() - make_interval(days => ${COPY_DAYS})
				OR (place_that_day > 1 AND NOT replaced)
			)
		)
	`;
}

/** Keeps a copy the player sent in, made at `madeAt`, in place of the last one they did. */
export async function addSentCopy(
	userId: string,
	game: string,
	save: object,
	madeAt: Date,
	from: string | null
): Promise<void> {
	await sql.begin(async (tx) => {
		await tx`
			DELETE FROM game_save_copies
			WHERE user_id = ${userId} AND game = ${game} AND sent_at IS NOT NULL
		`;
		await tx`
			INSERT INTO game_save_copies (user_id, game, save, created_at, sent_at, sent_from)
			VALUES (${userId}, ${game}, ${sql.json(save as Parameters<typeof sql.json>[0])}, ${madeAt}, now(), ${from})
		`;
	});
}

export async function listGameCopies(userId: string, game: string): Promise<GameSaveCopy[]> {
	return sql<GameSaveCopy[]>`
		SELECT id::text, created_at AS "createdAt", replaced, sent_at AS "sentAt",
			sent_from AS "sentFrom", save
		FROM game_save_copies
		WHERE user_id = ${userId} AND game = ${game}
		ORDER BY sent_at IS NULL, created_at DESC, id DESC
	`;
}

/**
 * Puts an earlier copy back, and keeps the save it replaces as a copy. It comes back without a claim,
 * so a server that has the game open can't save over it. Returns when the copy was made, or null if it's gone.
 */
export async function restoreGameCopy(
	userId: string,
	game: string,
	copyId: string
): Promise<Date | null> {
	return sql.begin(async (tx) => {
		await tx`SELECT 1 FROM game_saves WHERE user_id = ${userId} AND game = ${game} FOR UPDATE`;
		const [copy] = await tx<{ createdAt: Date }[]>`
			SELECT created_at AS "createdAt" FROM game_save_copies
			WHERE id = ${copyId} AND user_id = ${userId} AND game = ${game}
			FOR UPDATE
		`;
		if (!copy) return null;
		await tx`
			INSERT INTO game_save_copies (user_id, game, save, replaced)
			SELECT user_id, game, save - 'claim', true FROM game_saves
			WHERE user_id = ${userId} AND game = ${game}
		`;
		await tx`
			INSERT INTO game_saves (user_id, game, save)
			SELECT user_id, game, save FROM game_save_copies WHERE id = ${copyId}
			ON CONFLICT (user_id, game) DO UPDATE SET save = EXCLUDED.save, updated_at = now()
		`;
		await pruneCopies(tx, userId, game);
		return copy.createdAt;
	});
}
