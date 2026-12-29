import { COMMENTS } from '$lib/data/orbitalVelocity/comments';
import { readHelmet } from '$lib/data/orbitalVelocity/helmets';
import { sql } from '$lib/server/db';
import { isOpenPage, isPage, onEdits } from '$lib/server/games/ovEdits';
import { runMigrations } from '$lib/server/migrate';
import type { CodexComment, CodexCommentList } from '$lib/types/ovComments';

type Row = Omit<CodexComment, 'helmet'> & { helmet: unknown };

/** Pages already looked up, until the game's data changes. */
const known = new Map<string, boolean>();
const MOST_KNOWN = 5000;
onEdits(() => known.clear());

/** Whether there's such a page, and whoever asks may see it. Players aren't told of secret ones. */
export function maySeePage(page: string, admin: boolean): boolean {
	const key = `${admin}:${page}`;
	let may = known.get(key);
	if (may === undefined) {
		may = admin ? isPage(page) : isOpenPage(page);
		if (known.size >= MOST_KNOWN) known.clear();
		known.set(key, may);
	}
	return may;
}

const asComment = ({ helmet, ...row }: Row): CodexComment => ({
	...row,
	helmet: readHelmet(helmet)
});

/** The comments under a page, newest first, from before the one with the ID `before`. */
export async function pageComments(
	page: string,
	user: string | null,
	before: string | null
): Promise<CodexCommentList> {
	await runMigrations();
	const rows = await sql<Row[]>`
		SELECT c.id::text, c.page, u.display_name AS name, s.save->'helmet' AS helmet,
			c.message AS text, c.spoiler, c.created_at AS at,
			coalesce(c.user_id = ${user}::uuid, false) AS mine
		FROM ov_comments c
		LEFT JOIN users u ON u.id = c.user_id
		LEFT JOIN game_saves s ON s.user_id = c.user_id AND s.game = 'orbital-velocity'
		WHERE c.page = ${page} AND c.removed_at IS NULL
			AND (${before}::bigint IS NULL OR c.id < ${before}::bigint)
		ORDER BY c.id DESC LIMIT ${COMMENTS.shown + 1}
	`;
	return {
		comments: rows.slice(0, COMMENTS.shown).map(asComment),
		more: rows.length > COMMENTS.shown
	};
}

/** The latest comments under any page. Players only get those under pages they could come to see. */
export async function latestComments(user: string | null, admin: boolean): Promise<CodexComment[]> {
	await runMigrations();
	const rows = await sql<Row[]>`
		SELECT c.id::text, c.page, u.display_name AS name, s.save->'helmet' AS helmet,
			c.message AS text, c.spoiler, c.created_at AS at,
			coalesce(c.user_id = ${user}::uuid, false) AS mine
		FROM ov_comments c
		LEFT JOIN users u ON u.id = c.user_id
		LEFT JOIN game_saves s ON s.user_id = c.user_id AND s.game = 'orbital-velocity'
		WHERE c.removed_at IS NULL
		ORDER BY c.id DESC LIMIT ${COMMENTS.latest}
	`;
	const seen = admin
		? rows
		: rows.filter(({ page }) => maySeePage(page, false)).slice(0, COMMENTS.recent);
	return seen.map(asComment);
}

export async function addComment(
	page: string,
	user: string,
	text: string,
	spoiler: boolean
): Promise<void> {
	await runMigrations();
	await sql`
		INSERT INTO ov_comments (page, user_id, message, spoiler)
		VALUES (${page}, ${user}, ${text}, ${spoiler})
	`;
}

/**
 * Removes a comment, brings it back or marks it as a spoiler. Pilots can only remove their own, and
 * admins only bring back what they removed themselves. Returns whether it was allowed.
 */
export async function changeComment(
	id: string,
	change: { removed: boolean } | { spoiler: boolean },
	user: string | null,
	admin: boolean
): Promise<boolean> {
	await runMigrations();
	const [comment] = await sql<
		{ author: string | null; removed: boolean; removedBy: string | null }[]
	>`
		SELECT user_id AS author, removed_at IS NOT NULL AS removed, removed_by AS "removedBy"
		FROM ov_comments WHERE id = ${id}
	`;
	if (!comment) return false;
	if ('spoiler' in change) {
		if (!admin || comment.removed) return false;
		await sql`UPDATE ov_comments SET spoiler = ${change.spoiler} WHERE id = ${id}`;
		return true;
	}
	if (change.removed === comment.removed) return false;
	if (change.removed) {
		if (!admin && (!user || comment.author !== user)) return false;
		await sql`
			UPDATE ov_comments SET removed_at = now(), removed_by = ${user}
			WHERE id = ${id} AND removed_at IS NULL
		`;
		return true;
	}
	if (!admin || comment.removedBy !== user) return false;
	await sql`UPDATE ov_comments SET removed_at = NULL, removed_by = NULL WHERE id = ${id}`;
	return true;
}
