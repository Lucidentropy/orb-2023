import { createCipheriv, createDecipheriv, hkdfSync, randomBytes } from 'node:crypto';
import { env } from '$env/dynamic/private';

function key(secret = env.TOTP_KEY || env.AUTH_SECRET) {
	if (!secret)
		throw new Error('Configure TOTP_KEY or AUTH_SECRET before enrolling an authenticator');
	return Buffer.from(hkdfSync('sha256', secret, '', 'clanorb/totp/v1', 32));
}

export function sealSeed(seed: string, userId: string): string {
	const iv = randomBytes(12);
	const cipher = createCipheriv('aes-256-gcm', key(), iv);
	cipher.setAAD(Buffer.from(userId));
	const data = Buffer.concat([cipher.update(seed, 'utf8'), cipher.final()]);
	return [
		'v1',
		iv.toString('base64url'),
		cipher.getAuthTag().toString('base64url'),
		data.toString('base64url')
	].join('.');
}

/** Decrypts a stored seed. Seeds saved before encryption was added are plain base32 and returned as is. */
export function openSeed(value: string, userId: string, previous?: string): string {
	if (/^[A-Z2-7]{32}$/.test(value)) return value;
	const parts = value.split('.');
	if (parts.length !== 4) throw new Error('Invalid authenticator seed format');
	const [version, iv, tag, data] = parts;
	if (version !== 'v1' || !data) throw new Error('Invalid authenticator seed format');
	const cipher = createDecipheriv('aes-256-gcm', key(previous), Buffer.from(iv, 'base64url'));
	cipher.setAAD(Buffer.from(userId));
	cipher.setAuthTag(Buffer.from(tag, 'base64url'));
	return Buffer.concat([cipher.update(Buffer.from(data, 'base64url')), cipher.final()]).toString(
		'utf8'
	);
}
