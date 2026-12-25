import { createHmac, hkdfSync, randomBytes, timingSafeEqual } from 'node:crypto';
import { dev } from '$app/environment';
import { env } from '$env/dynamic/private';
import { DATABASE_URL } from '$env/static/private';

// Without AUTH_SECRET, development signs with a key that lasts until the server restarts.
const devKey = randomBytes(32);

/** AUTH_SECRET, or in production without one, a key derived from the database URL so sign-in still works. */
function secret(): Buffer | string {
	if (env.AUTH_SECRET) return env.AUTH_SECRET;
	if (dev) return devKey;
	if (!DATABASE_URL) throw new Error('Set AUTH_SECRET or DATABASE_URL to sign data');
	return Buffer.from(hkdfSync('sha256', DATABASE_URL, '', 'clanorb/signing/v1', 32));
}

function sign(payload: string): string {
	return createHmac('sha256', secret()).update(payload).digest('base64url');
}

/** Serializes `data` into a tamper-proof `payload.signature` string. */
export function signData(data: object): string {
	const payload = Buffer.from(JSON.stringify(data)).toString('base64url');
	return `${payload}.${sign(payload)}`;
}

/** Returns the data from `signData`, or null when the string is malformed or was altered. */
export function readSignedData<T>(token: string): T | null {
	const parts = token.split('.');
	if (parts.length !== 2) return null;
	const [payload, signature] = parts;
	if (!payload || !signature) return null;
	const expected = Buffer.from(sign(payload));
	const given = Buffer.from(signature);
	if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
	try {
		return JSON.parse(Buffer.from(payload, 'base64url').toString()) as T;
	} catch {
		return null;
	}
}
