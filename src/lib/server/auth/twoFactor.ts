import { createHash, createHmac, randomBytes } from 'node:crypto';
import QRCode from 'qrcode';
import { sql } from '$lib/server/db';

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

async function replaceRecoveryCodes(userId: string): Promise<string[]> {
	const codes = Array.from({ length: RECOVERY_CODE_COUNT }, () =>
		base32Encode(randomBytes(7)).slice(0, 10).toLowerCase()
	);
	await sql.begin(async (tx) => {
		await tx`DELETE FROM recovery_codes WHERE user_id = ${userId}`;
		for (const code of codes)
			await tx`INSERT INTO recovery_codes (user_id, code_hash) VALUES (${userId}, ${hashRecoveryCode(code)})`;
	});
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
		UPDATE users SET totp_secret = ${secret}, totp_last_step = NULL, updated_at = now()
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
export async function confirmTwoFactorSetup(userId: string, code: unknown): Promise<string[] | null> {
	const [row] = await sql<{ secret: string | null }[]>`
		SELECT totp_secret AS secret FROM users WHERE id = ${userId} AND totp_enabled_at IS NULL
	`;
	const step = row?.secret ? matchingStep(row.secret, cleanCode(code)) : null;
	if (step === null) return null;
	await sql`
		UPDATE users SET totp_enabled_at = now(), totp_last_step = ${step}, updated_at = now() WHERE id = ${userId}
	`;
	return replaceRecoveryCodes(userId);
}

/**
 * Checks a code from the authenticator app or an unused recovery code. Each app code and each
 * recovery code works only once.
 */
export async function verifySecondFactor(userId: string, value: unknown): Promise<'totp' | 'recovery' | null> {
	const code = cleanCode(value);
	if (/^\d{6}$/.test(code)) {
		const [row] = await sql<{ secret: string | null }[]>`
			SELECT totp_secret AS secret FROM users WHERE id = ${userId} AND totp_enabled_at IS NOT NULL
		`;
		const step = row?.secret ? matchingStep(row.secret, code) : null;
		if (step === null) return null;
		const used = await sql`
			UPDATE users SET totp_last_step = ${step}
			WHERE id = ${userId} AND (totp_last_step IS NULL OR totp_last_step < ${step})
			RETURNING id
		`;
		return used.length > 0 ? 'totp' : null;
	}
	if (code.length === 10) {
		const used = await sql`
			UPDATE recovery_codes SET used_at = now()
			WHERE user_id = ${userId} AND code_hash = ${hashRecoveryCode(code)} AND used_at IS NULL
			RETURNING user_id
		`;
		return used.length > 0 ? 'recovery' : null;
	}
	return null;
}

export async function regenerateRecoveryCodes(userId: string): Promise<string[]> {
	return replaceRecoveryCodes(userId);
}

export async function disableTwoFactor(userId: string): Promise<void> {
	await sql.begin(async (tx) => {
		await tx`
			UPDATE users SET totp_secret = NULL, totp_enabled_at = NULL, totp_last_step = NULL, updated_at = now()
			WHERE id = ${userId}
		`;
		await tx`DELETE FROM recovery_codes WHERE user_id = ${userId}`;
	});
}
