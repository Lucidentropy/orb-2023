import { createHash } from 'node:crypto';
import { sql } from '$lib/server/db';
import type { PogotronClip } from '$lib/types/admin';

export const POGOTRON_DOMAINS = ['reddit', 'imgur'] as const;

/** Different visitors who must see a clip fail within FAILURE_WINDOW before it leaves the rotation. */
const FAILURE_REPORTERS = 3;
const FAILURE_WINDOW = '14 days';

/** Every Pogotron clip with its status, oldest first. */
export async function listClips(): Promise<PogotronClip[]> {
	return sql<PogotronClip[]>`
		SELECT c.id, c.game, c.domain, c.token, c.created_at AS "createdAt",
			c.disabled_date AS "disabledDate", c.disabled_reason AS "disabledReason",
			count(f.reporter)::int AS failures
		FROM pogotron_clips c
		LEFT JOIN pogotron_clip_failures f ON f.clip_id = c.id AND f.reported_at > now() - ${FAILURE_WINDOW}::interval
		GROUP BY c.id
		ORDER BY c.id
	`;
}

/** The clips in rotation, for the player. */
export async function activeClips(): Promise<{ game: string; domain: string; token: string }[]> {
	return sql`SELECT game, domain, token FROM pogotron_clips WHERE disabled_date IS NULL ORDER BY id`;
}

/** Records that a visitor's player got a 403 or 404 for a clip, and disables it once enough visitors have. */
export async function reportFailure(domain: string, token: string, status: number, ip: string): Promise<void> {
	const reporter = createHash('sha256').update(`pogotron:${ip}`).digest('hex');
	await sql`DELETE FROM pogotron_clip_failures WHERE reported_at < now() - ${FAILURE_WINDOW}::interval`;
	await sql.begin(async (tx) => {
		const [clip] = await tx<{ id: number }[]>`
			SELECT id FROM pogotron_clips WHERE domain = ${domain} AND token = ${token} AND disabled_date IS NULL FOR UPDATE
		`;
		if (!clip) return;
		await tx`
			INSERT INTO pogotron_clip_failures (clip_id, reporter, status) VALUES (${clip.id}, ${reporter}, ${status})
			ON CONFLICT (clip_id, reporter) DO UPDATE SET status = EXCLUDED.status, reported_at = now()
		`;
		await tx`
			UPDATE pogotron_clips SET disabled_date = now(), disabled_reason = 'auto'
			WHERE id = ${clip.id} AND (
				SELECT count(*) FROM pogotron_clip_failures
				WHERE clip_id = ${clip.id} AND reported_at > now() - ${FAILURE_WINDOW}::interval
			) >= ${FAILURE_REPORTERS}
		`;
	});
}

/** Takes a clip out of rotation, or puts it back and forgets its failure reports. */
export async function setClipDisabled(id: number, disabled: boolean): Promise<PogotronClip | null> {
	const rows = disabled
		? await sql<PogotronClip[]>`
				UPDATE pogotron_clips SET disabled_date = now(), disabled_reason = 'admin'
				WHERE id = ${id} AND disabled_date IS NULL RETURNING id, game, domain, token
			`
		: await sql<PogotronClip[]>`
				UPDATE pogotron_clips SET disabled_date = NULL, disabled_reason = NULL
				WHERE id = ${id} RETURNING id, game, domain, token
			`;
	if (!disabled && rows.length) await sql`DELETE FROM pogotron_clip_failures WHERE clip_id = ${id}`;
	return rows[0] ?? null;
}

/** Reads the source and video ID from a v.redd.it or Imgur link. */
export function parseClipUrl(input: string): { domain: (typeof POGOTRON_DOMAINS)[number]; token: string } | null {
	let url: URL;
	try {
		url = new URL(/^https?:\/\//i.test(input.trim()) ? input.trim() : `https://${input.trim()}`);
	} catch {
		return null;
	}
	const host = url.hostname.toLowerCase().replace(/^www\./, '');
	const token = url.pathname.split('/').filter(Boolean)[0]?.replace(/\.\w+$/, '') ?? '';
	if (!/^[A-Za-z0-9]{3,40}$/.test(token)) return null;
	if (host === 'v.redd.it') return { domain: 'reddit', token };
	if (host === 'imgur.com' || host === 'i.imgur.com') return { domain: 'imgur', token };
	return null;
}

/** Checks and adds a clip; returns an error message, or null when it was added. */
export async function addClip(game: string, domain: string, token: string): Promise<string | null> {
	game = game.trim().replace(/\s+/g, ' ');
	if (!game || game.length > 100) return 'Enter a game name.';
	const rows = await sql`
		INSERT INTO pogotron_clips (game, domain, token) VALUES (${game}, ${domain}, ${token})
		ON CONFLICT (domain, token) DO NOTHING RETURNING id
	`;
	return rows.length ? null : 'That clip is already in the list.';
}

/** Removes a clip by id; returns the removed clip, if there was one. */
export async function removeClip(id: number): Promise<PogotronClip | null> {
	const rows = await sql<PogotronClip[]>`DELETE FROM pogotron_clips WHERE id = ${id} RETURNING id, game, domain, token`;
	return rows[0] ?? null;
}
