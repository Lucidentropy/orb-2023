import type { Flag } from '$lib/types/auth';
import { UUID } from '$lib/server/inputs';
import { readSignedData, signData } from '$lib/server/auth/signing';

const TOKEN_TTL_MS = 5 * 60 * 1000;
export const GAME_SLUG = /^[a-z0-9-]{1,32}$/;

export interface GameTokenClaims {
	/** The user's id. */
	sub: string;
	game: string;
	name: string;
	guest: boolean;
	/** What the game lets them do beyond playing, such as 'test'. */
	rights: string[];
	/** The labels on their Pilot page, such as 'OV_ALPHA'. */
	labels?: Flag[];
	/** Expiry, in ms since the epoch. */
	exp: number;
}

/** Mints a short-lived token a game connection (such as a WebSocket) can present instead of the session cookie. */
export function mintGameToken(claims: Omit<GameTokenClaims, 'exp'>): { token: string; expiresAt: number } {
	const exp = Date.now() + TOKEN_TTL_MS;
	return { token: signData({ ...claims, aud: 'game', exp }), expiresAt: exp };
}

/** Returns the token's claims, or null when it's malformed, tampered with, expired or for another game. */
export function verifyGameToken(token: string, game: string): GameTokenClaims | null {
	const claims = readSignedData<GameTokenClaims & { aud: string }>(token);
	return claims?.aud === 'game' && typeof claims.sub === 'string' && UUID.test(claims.sub) && typeof claims.name === 'string' && typeof claims.guest === 'boolean' && Array.isArray(claims.rights) && claims.rights.every((right) => typeof right === 'string') && Number.isSafeInteger(claims.exp) && GAME_SLUG.test(game) && claims.game === game && claims.exp > Date.now() ? claims : null;
}
