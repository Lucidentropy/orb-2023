import { createCipheriv, createDecipheriv, hkdfSync, randomBytes } from 'node:crypto';
import { deflateRawSync, inflateRawSync } from 'node:zlib';
import { env } from '$env/dynamic/private';
import { readPilotSave } from '$lib/data/orbitalVelocity/pilotSave';
import { sql } from '$lib/server/db';
import { addSentCopy } from '$lib/server/games/saves';
import type { PilotSave } from '$lib/types/orbitalVelocity';

const GAME = 'orbital-velocity';
const VERSION = 'ov1';
const CIPHER = 'aes-256-gcm';
const IV_BYTES = 12;
const TAG_BYTES = 16;
const SHORTEST_SECRET = 32;
const LARGEST_SAVE = 1024 * 1024;

/** The longest copy anyone can send in, in characters. */
export const LONGEST_COPY = 64 * 1024;

interface SealedPilot {
	game: string;
	/** Whose pilot it is, and what they were called. */
	account: string;
	name: string;
	/** When it was made, in ms since 1970. */
	at: number;
	save: PilotSave;
}

/** Null without OV_COPY_KEY, and then no copies are given out or taken. */
function sealingKey(): Buffer | null {
	const secret = env.OV_COPY_KEY ?? '';
	if (secret.length < SHORTEST_SECRET) return null;
	return Buffer.from(hkdfSync('sha256', secret, '', 'clanorb/ov-copy/v1', 32));
}

export const givesCopies = (): boolean => sealingKey() !== null;

/** A copy of a pilot for their browser to keep, which only this site can read or make. Null without a key. */
export function sealPilot(
	account: string,
	name: string,
	save: PilotSave,
	at: number
): string | null {
	const key = sealingKey();
	if (!key) return null;
	const iv = randomBytes(IV_BYTES);
	const cipher = createCipheriv(CIPHER, key, iv).setAAD(Buffer.from(VERSION));
	const pilot: SealedPilot = { game: GAME, account, name, at, save };
	const text = Buffer.concat([
		cipher.update(deflateRawSync(JSON.stringify(pilot))),
		cipher.final()
	]);
	return `${VERSION}.${Buffer.concat([iv, cipher.getAuthTag(), text]).toString('base64url')}`;
}

/** Reads a copy from `sealPilot`, or null if it's damaged, was changed or came from somewhere else. */
export function openPilot(copy: string): SealedPilot | null {
	const key = sealingKey();
	const [version, body, ...rest] = copy.split('.');
	if (!key || version !== VERSION || !body || rest.length) return null;
	const bytes = Buffer.from(body, 'base64url');
	if (bytes.length <= IV_BYTES + TAG_BYTES) return null;
	try {
		const decipher = createDecipheriv(CIPHER, key, bytes.subarray(0, IV_BYTES), {
			authTagLength: TAG_BYTES
		})
			.setAAD(Buffer.from(VERSION))
			.setAuthTag(bytes.subarray(IV_BYTES, IV_BYTES + TAG_BYTES));
		const text = Buffer.concat([
			decipher.update(bytes.subarray(IV_BYTES + TAG_BYTES)),
			decipher.final()
		]);
		const pilot = JSON.parse(
			inflateRawSync(text, { maxOutputLength: LARGEST_SAVE }).toString()
		) as SealedPilot;
		return pilot.game === GAME ? { ...pilot, save: readPilotSave(pilot.save) } : null;
	} catch {
		return null;
	}
}

/**
 * Puts a copy a player sent in with their earlier copies, for an admin to look at. False if it isn't
 * theirs. One from an account that no longer exists is taken, with its name, since everyone gets new
 * accounts if the database is ever lost.
 */
export async function takeCopy(userId: string, copy: string): Promise<boolean> {
	const pilot = openPilot(copy);
	if (!pilot) return false;
	const own = pilot.account === userId;
	if (!own && (await sql`SELECT 1 FROM users WHERE id = ${pilot.account}`).length) return false;
	await addSentCopy(userId, GAME, pilot.save, new Date(pilot.at), own ? null : pilot.name);
	return true;
}
