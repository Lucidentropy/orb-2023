import { createHash, createHmac, randomBytes } from 'node:crypto';
import { sealSeed, openSeed } from './totpSeed';
import QRCode from 'qrcode';
import { sql, type Query } from '$lib/server/db';

const ISSUER = 'Clan Orb';
const STEP_SECONDS = 30;
const DIGITS = 6;
const RECOVERY_CODE_COUNT = 10;
const BASE32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

function base32Encode(bytes: Buffer): string {
	let bits = 0;
	let value = 0;
	let out = '';
	for (const byte of bytes) {
		value = (value << 8) | byte;
		bits += 8;
		while (bits >= 5) {
			out += BASE32[(value >>> (bits - 5)) & 31];
			bits -= 5;
		}
	}
	if (bits > 0) out += BASE32[(value << (5 - bits)) & 31];
	return out;
}

function base32Decode(text: string): Buffer {
	let bits = 0;
	let value = 0;
	const out: number[] = [];
	for (const char of text.toUpperCase()) {
		const index = BASE32.indexOf(char);
		if (index === -1) continue;
		value = (value << 5) | index;
		bits += 5;
		if (bits >= 8) {
			out.push((value >>> (bits - 8)) & 255);
			bits -= 8;
		}
	}
	return Buffer.from(out);
}

/** The RFC 6238 code for one 30-second step. */
function totpCode(secret: string, step: number): string {
	const counter = Buffer.alloc(8);
	counter.writeBigUInt64BE(BigInt(step));
	const hmac = createHmac('sha1', base32Decode(secret)).update(counter).digest();
	const offset = hmac[hmac.length - 1] & 15;
	const number = (hmac.readUInt32BE(offset) & 0x7fffffff) % 10 ** DIGITS;
	return number.toString().padStart(DIGITS, '0');
}

/** The step a code matches, allowing one step of clock drift either way, or null. */
function matchingStep(secret: string, code: string): number | null {
	const now = Math.floor(Date.now() / 1000 / STEP_SECONDS);
	for (const step of [now, now - 1, now + 1]) if (totpCode(secret, step) === code) return step;
	return null;
}

function cleanCode(value: unknown): string {
	return typeof value === 'string' ? value.replace(/[\s-]/g, '').toLowerCase() : '';
}

function hashRecoveryCode(code: string): string {
	return createHash('sha256').update(code).digest('hex');
}

async function replaceRecoveryCodes(userId: string, tx: Query): Promise<string[]> {
	const codes = Array.from({ length: RECOVERY_CODE_COUNT }, () =>
		base32Encode(randomBytes(7)).slice(0, 10).toLowerCase()
	);
	await tx`DELETE FROM recovery_codes WHERE user_id = ${userId}`;
	await tx`INSERT INTO recovery_codes ${tx(codes.map(code => ({ user_id: userId, code_hash: hashRecoveryCode(code) })))}`;
	return codes.map((code) => `${code.slice(0, 5)}-${code.slice(5)}`);
}

export async function recoveryCodesLeft(userId: string): Promise<number> {
	const [row] = await sql<{ left: number }[]>`
		SELECT count(*)::int AS left FROM recovery_codes WHERE user_id = ${userId} AND used_at IS NULL
	`;
	return row.left;
}

/** Saves a new, unconfirmed secret and returns what the authenticator app needs to add it. */
export async function startTwoFactorSetup(
	userId: string,
	accountName: string
): Promise<{ secret: string; qr: string } | null> {
	const secret = base32Encode(randomBytes(20));
	const rows = await sql`
		UPDATE users SET totp_secret = ${sealSeed(secret, userId)}, totp_last_step = NULL, updated_at = now()
		WHERE id = ${userId} AND totp_enabled_at IS NULL
		RETURNING id
	`;
	if (rows.length === 0) return null;

	const label = encodeURIComponent(`${ISSUER}:${accountName}`);
	const uri = `otpauth://totp/${label}?secret=${secret}&issuer=${encodeURIComponent(ISSUER)}&digits=${DIGITS}&period=${STEP_SECONDS}`;
	const svg = await QRCode.toString(uri, {
		type: 'svg',
		margin: 2,
		errorCorrectionLevel: 'M',
		color: { dark: '#06182cff', light: '#d6efffff' }
	});
	return { secret, qr: `data:image/svg+xml;utf8,${encodeURIComponent(svg)}` };
}

/** Turns two-step authentication on once the first code checks out, returning fresh recovery codes. */
export async function confirmTwoFactorSetup(userId: string, code: unknown, keepSession = ''): Promise<string[] | null> {
	return sql.begin(async (tx) => {
		const [row] = await tx<{ secret: string }[]>`SELECT totp_secret AS secret FROM users
			WHERE id = ${userId} AND disabled_at IS NULL AND totp_enabled_at IS NULL FOR UPDATE`;
		const step = row?.secret ? matchingStep(openSeed(row.secret, userId), cleanCode(code)) : null;
		if (step === null) return null;
		await tx`UPDATE users SET totp_enabled_at = now(), totp_last_step = ${step}, updated_at = now() WHERE id = ${userId}`;
		await tx`DELETE FROM sessions WHERE user_id = ${userId} AND id <> ${keepSession}`;
		return replaceRecoveryCodes(userId, tx);
	});
}

/**
 * Checks a code from the authenticator app or an unused recovery code. Each app code and each
 * recovery code works only once.
 */
export async function verifySecondFactor(userId: string, value: unknown, db: Query = sql): Promise<'totp' | 'recovery' | null> {
	const code = cleanCode(value);
	if (/^\d{6}$/.test(code)) {
		const [row] = await db<{ secret: string | null }[]>`
			SELECT totp_secret AS secret FROM users WHERE id = ${userId} AND totp_enabled_at IS NOT NULL
		`;
		const step = row?.secret ? matchingStep(openSeed(row.secret, userId), code) : null;
		if (step === null) return null;
		const used = await db`
			UPDATE users SET totp_last_step = ${step}
			WHERE id = ${userId} AND totp_secret = ${row.secret} AND totp_enabled_at IS NOT NULL AND (totp_last_step IS NULL OR totp_last_step < ${step})
			RETURNING id
		`;
		return used.length > 0 ? 'totp' : null;
	}
	if (code.length === 10) {
		const used = await db`
			UPDATE recovery_codes SET used_at = now()
			WHERE user_id = ${userId} AND code_hash = ${hashRecoveryCode(code)} AND used_at IS NULL
			RETURNING user_id
		`;
		return used.length > 0 ? 'recovery' : null;
	}
	return null;
}

export async function changeSecondFactor(userId: string, proof: unknown, action: 'disable' | 'regenerate') {
	return sql.begin(async (tx) => {
		const [user] = await tx`SELECT id FROM users WHERE id = ${userId} AND totp_enabled_at IS NOT NULL AND disabled_at IS NULL FOR UPDATE`;
		if (!user || !(await verifySecondFactor(userId, proof, tx))) return null;
		if (action === 'regenerate') return replaceRecoveryCodes(userId, tx);
		await clearSecondFactor(userId, tx);
		return [];
	});
}

async function clearSecondFactor(userId: string, tx: Query) {
	await tx`UPDATE users SET totp_secret = NULL, totp_enabled_at = NULL, totp_last_step = NULL, updated_at = now() WHERE id = ${userId}`;
	await tx`DELETE FROM recovery_codes WHERE user_id = ${userId}`;
}

export async function disableTwoFactor(userId: string): Promise<void> {
	await sql.begin((tx) => clearSecondFactor(userId, tx));
}
