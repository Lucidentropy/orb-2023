import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { dev } from '$app/environment';
import { env } from '$env/dynamic/private';

// Without AUTH_SECRET, development signs with a key that lasts until the server restarts.
const devKey = randomBytes(32);

function secret(): Buffer | string {
	if (env.AUTH_SECRET) return env.AUTH_SECRET;
	if (dev) return devKey;
	throw new Error('AUTH_SECRET is not set');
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
