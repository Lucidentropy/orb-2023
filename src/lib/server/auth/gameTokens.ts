import { readSignedData, signData } from '$lib/server/auth/signing';

const TOKEN_TTL_MS = 5 * 60 * 1000;
export const GAME_SLUG = /^[a-z0-9-]{1,32}$/;

export interface GameTokenClaims {
	/** The user's id. */
	sub: string;
	game: string;
	name: string;
	guest: boolean;
	/** Expiry, in ms since the epoch. */
	exp: number;
}

/** Mints a short-lived token a game connection (such as a WebSocket) can present instead of the session cookie. */
export function mintGameToken(claims: Omit<GameTokenClaims, 'exp'>): { token: string; expiresAt: number } {
	const exp = Date.now() + TOKEN_TTL_MS;
	return { token: signData({ ...claims, exp }), expiresAt: exp };
}

/** Returns the token's claims, or null when it's malformed, tampered with, expired or for another game. */
export function verifyGameToken(token: string, game: string): GameTokenClaims | null {
	const claims = readSignedData<GameTokenClaims>(token);
	return claims && claims.game === game && claims.exp > Date.now() ? claims : null;
}
