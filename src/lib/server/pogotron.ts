import { sql } from '$lib/server/db';
import { discoverClipSources, isClipSource, isVideoResponse } from '$lib/data/pogotron/sources';
import type { PogotronClip } from '$lib/types/admin';

export const POGOTRON_DOMAINS = ['reddit', 'imgur'] as const;

/** Every Pogotron clip with its status, oldest first. */
export async function listClips(): Promise<PogotronClip[]> {
	return sql<PogotronClip[]>`
		SELECT c.id, c.game, c.domain, c.token, c.created_at AS "createdAt",
			c.disabled_date AS "disabledDate", c.disabled_reason AS "disabledReason", c.confirmed_url AS "confirmedUrl"
		FROM pogotron_clips c
		ORDER BY c.id
	`;
}

/** The clips in rotation, for the player. */
export async function activeClips(): Promise<{ game: string; domain: string; token: string; confirmedUrl: string | null }[]> {
	return sql`
		SELECT game, domain, token, confirmed_url AS "confirmedUrl" FROM pogotron_clips WHERE disabled_date IS NULL ORDER BY id
	`;
}

/** Remembers the address a clip played from; only the clip's own candidate addresses are accepted. */
export async function confirmSource(domain: string, token: string, url: string): Promise<boolean> {
	if (!isClipSource(domain, token, url)) return false;
	await sql`
		UPDATE pogotron_clips SET confirmed_url = ${url}
		WHERE domain = ${domain} AND token = ${token} AND confirmed_url IS DISTINCT FROM ${url}
	`;
	return true;
}

/** Checks the advertised and fallback addresses. A failed lookup leaves the clip's status unknown. */
async function checkSources(domain: string, token: string): Promise<{ working: string | null; dead: boolean }> {
	const { sources, advertisedCount, manifestChecked } = await discoverClipSources(domain, token);
	const signal = AbortSignal.timeout(5000);
	let missing = 0;
	for (let index = 0; index < sources.length && !signal.aborted;) {
		const groupEnd = index < advertisedCount ? advertisedCount : sources.length;
		const batch = sources.slice(index, Math.min(groupEnd, index + (index === 0 ? 1 : 4)));
		index += batch.length;
		const responses = await Promise.all(batch.map((url) =>
			fetch(url, {
				method: 'HEAD',
				headers: { 'user-agent': 'ClanOrb/1.0 (+https://www.clanorb.com)' },
				redirect: domain === 'reddit' ? 'error' : 'follow',
				signal
			}).catch(() => null)
		));
		const working = responses.findIndex((response) => response && isVideoResponse(domain, response));
		if (working >= 0) return { working: batch[working], dead: false };
		missing += responses.filter((response) => response?.status === 403 || response?.status === 404).length;
	}
	return { working: null, dead: manifestChecked && sources.length > 0 && missing === sources.length };
}

/** Checks a clip that failed in an admin preview: saves a working address, or disables it when every address is gone. */
export async function checkClip(id: number): Promise<'working' | 'disabled' | 'unknown' | null> {
	const [clip] = await sql<{ domain: string; token: string }[]>`SELECT domain, token FROM pogotron_clips WHERE id = ${id}`;
	if (!clip) return null;
	const check = await checkSources(clip.domain, clip.token);
	if (check.working) {
		await confirmSource(clip.domain, clip.token, check.working);
		return 'working';
	}
	if (!check.dead) return 'unknown';
	await sql`
		UPDATE pogotron_clips SET disabled_date = now(), disabled_reason = 'auto'
		WHERE id = ${id} AND disabled_date IS NULL
	`;
	return 'disabled';
}

/** True when a clip was taken out of rotation automatically rather than by hand. */
export async function autoDisabled(id: number): Promise<boolean> {
	const [row] = await sql`SELECT 1 FROM pogotron_clips WHERE id = ${id} AND disabled_reason = 'auto' AND disabled_date IS NOT NULL`;
	return !!row;
}

/** Takes a clip out of rotation, or puts it back. */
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

function cleanGameName(game: string): string | null {
	const name = game.trim().replace(/\s+/g, ' ');
	return name && name.length <= 100 && !name.includes('\0') ? name : null;
}

/** Renames all clips in the game, including disabled clips. */
export async function renameGame(game: string, newGame: string): Promise<{ error: string; status: 400 | 404 } | { game: string; count: number }> {
	const name = cleanGameName(newGame);
	if (!name) return { error: 'Enter a game name between 1 and 100 characters.', status: 400 };
	if (!game || game.includes('\0')) return { error: 'Pick a game to rename.', status: 400 };
	if (name === game) return { error: 'Enter a different game name.', status: 400 };
	const { count } = await sql`UPDATE pogotron_clips SET game = ${name} WHERE game = ${game}`;
	if (!count) return { error: 'That game has no clips to rename.', status: 404 };
	return { game: name, count };
}

/** Checks a clip, finds the address it plays from and adds it; returns an error message or the confirmed address. */
export async function addClip(
	game: string,
	domain: string,
	token: string
): Promise<{ error: string } | { confirmedUrl: string | null }> {
	const name = cleanGameName(game);
	if (!name) return { error: 'Enter a game name.' };
	const [existing] = await sql`SELECT 1 FROM pogotron_clips WHERE domain = ${domain} AND token = ${token}`;
	if (existing) return { error: 'That clip is already in the list.' };
	const check = await checkSources(domain, token);
	if (check.dead) return { error: "That video didn't load from any of its addresses. Check the link." };
	const rows = await sql`
		INSERT INTO pogotron_clips (game, domain, token, confirmed_url) VALUES (${name}, ${domain}, ${token}, ${check.working})
		ON CONFLICT (domain, token) DO NOTHING RETURNING id
	`;
	return rows.length ? { confirmedUrl: check.working } : { error: 'That clip is already in the list.' };
}

/** Removes a clip by id; returns the removed clip, if there was one. */
export async function removeClip(id: number): Promise<PogotronClip | null> {
	const rows = await sql<PogotronClip[]>`DELETE FROM pogotron_clips WHERE id = ${id} RETURNING id, game, domain, token`;
	return rows[0] ?? null;
}
