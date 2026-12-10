import { hash, verify } from '@node-rs/argon2';

// OWASP's minimum Argon2id settings: 19 MiB memory, 2 iterations, 1 lane.
const OPTIONS = { memoryCost: 19456, timeCost: 2, parallelism: 1 };

export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 256;

export function hashPassword(password: string): Promise<string> {
	return hash(password, OPTIONS);
}

export async function verifyPassword(passwordHash: string, password: string): Promise<boolean> {
	try {
		return await verify(passwordHash, password);
	} catch {
		return false;
	}
}

/** Compare even when an account has no password, so failure timing does not disclose the account. */
export async function verifyLoginPassword(hash: string | null, candidate: string, timingHash: () => Promise<string>): Promise<boolean> {
	if (hash) return verifyPassword(hash, candidate);
	await verifyPassword(await timingHash(), candidate);
	return false;
}

/** Returns a reason the password can't be used, or null when it's fine. */
export function passwordProblem(password: unknown): string | null {
	if (typeof password !== 'string' || password.length < PASSWORD_MIN)
		return `Passwords need at least ${PASSWORD_MIN} characters.`;
	if (password.length > PASSWORD_MAX) return `Passwords can be at most ${PASSWORD_MAX} characters.`;
	return null;
}
