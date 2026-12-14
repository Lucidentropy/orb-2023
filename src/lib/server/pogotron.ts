import { sql } from '$lib/server/db';
import type { PogotronClip } from '$lib/types/admin';

export const POGOTRON_DOMAINS = ['reddit', 'imgur'] as const;

/** Every Pogotron clip, oldest first. */
export async function listClips(): Promise<PogotronClip[]> {
	return sql<PogotronClip[]>`SELECT id, game, domain, token FROM pogotron_clips ORDER BY id`;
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
