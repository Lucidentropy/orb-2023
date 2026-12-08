import { sql } from '$lib/server/db';
import type { LinkedAccount, OAuthProvider, PublicUser, Role, User } from '$lib/types/auth';

export interface UserRow {
	id: string;
	displayName: string;
	avatarUrl: string | null;
	email: string | null;
	emailVerifiedAt: Date | null;
	passwordHash: string | null;
	role: Role;
	userCreatedAt: Date;
}

export const USER_COLUMNS = sql`
	u.display_name AS "displayName", u.avatar_url AS "avatarUrl", u.email,
	u.email_verified_at AS "emailVerifiedAt", u.password_hash AS "passwordHash", u.role,
	u.created_at AS "userCreatedAt"
`;

export const DISPLAY_NAME_RULES = '3 to 24 letters, numbers, spaces, dashes, dots or underscores';
const DISPLAY_NAME = /^[\p{L}\p{N}_.\- ]{3,24}$/u;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function toUser(row: UserRow): User {
	return {
		id: row.id,
		displayName: row.displayName,
		avatarUrl: row.avatarUrl,
		email: row.email,
		emailVerified: row.emailVerifiedAt !== null,
		hasPassword: row.passwordHash !== null,
		role: row.role,
		createdAt: row.userCreatedAt
	};
}

export function toPublicUser(user: User): PublicUser {
	return {
		id: user.id,
		displayName: user.displayName,
		avatarUrl: user.avatarUrl,
		role: user.role
	};
}

export function normalizeEmail(value: unknown): string | null {
	if (typeof value !== 'string') return null;
	const email = value.trim().toLowerCase();
	return email.length <= 254 && EMAIL.test(email) ? email : null;
}

export function validDisplayName(value: unknown): string | null {
	if (typeof value !== 'string') return null;
	const name = value.trim().replace(/\s+/g, ' ');
	return DISPLAY_NAME.test(name) ? name : null;
}

export async function getUserById(id: string): Promise<(User & { passwordHash: string | null }) | null> {
	const [row] = await sql<UserRow[]>`SELECT u.id, ${USER_COLUMNS} FROM users u WHERE u.id = ${id}`;
	return row ? { ...toUser(row), passwordHash: row.passwordHash } : null;
}

export async function getUserByEmail(
	email: string
): Promise<(User & { passwordHash: string | null }) | null> {
	const [row] = await sql<UserRow[]>`
		SELECT u.id, ${USER_COLUMNS} FROM users u WHERE lower(u.email) = ${email.toLowerCase()}
	`;
	return row ? { ...toUser(row), passwordHash: row.passwordHash } : null;
}

export async function isDisplayNameTaken(name: string, exceptUserId?: string): Promise<boolean> {
	const rows = await sql`
		SELECT 1 FROM users WHERE lower(display_name) = ${name.toLowerCase()}
		AND id <> ${exceptUserId ?? '00000000-0000-0000-0000-000000000000'}
	`;
	return rows.length > 0;
}

/** Picks a free display name based on `base`, adding a number when it's taken. */
export async function availableDisplayName(base: string): Promise<string> {
	let name = (validDisplayName(base) ?? 'Orbling').slice(0, 20);
	if (name.length < 3) name = `${name}orb`;
	for (let i = 0; i < 50; i++) {
		const candidate = i === 0 ? name : `${name}${Math.floor(Math.random() * 9000) + 1000}`;
		if (!(await isDisplayNameTaken(candidate))) return candidate;
	}
	return `${name}${Date.now().toString(36)}`;
}

export async function createUser(input: {
	displayName: string;
	email: string | null;
	emailVerified?: boolean;
	passwordHash?: string | null;
	avatarUrl?: string | null;
}): Promise<User> {
	const [row] = await sql<UserRow[]>`
		INSERT INTO users AS u (display_name, email, email_verified_at, password_hash, avatar_url)
		VALUES (
			${input.displayName}, ${input.email}, ${input.emailVerified ? new Date() : null},
			${input.passwordHash ?? null}, ${input.avatarUrl ?? null}
		)
		RETURNING u.id, ${USER_COLUMNS}
	`;
	return toUser(row);
}

export async function setPasswordHash(userId: string, passwordHash: string): Promise<void> {
	await sql`UPDATE users SET password_hash = ${passwordHash}, updated_at = now() WHERE id = ${userId}`;
}

export async function markEmailVerified(userId: string, email: string): Promise<boolean> {
	const rows = await sql`
		UPDATE users SET email_verified_at = now(), updated_at = now()
		WHERE id = ${userId} AND lower(email) = ${email.toLowerCase()}
		RETURNING id
	`;
	return rows.length > 0;
}

export async function updateDisplayName(userId: string, displayName: string): Promise<void> {
	await sql`UPDATE users SET display_name = ${displayName}, updated_at = now() WHERE id = ${userId}`;
}

export async function getLinkedAccounts(userId: string): Promise<LinkedAccount[]> {
	return sql<LinkedAccount[]>`
		SELECT provider, username, created_at AS "createdAt"
		FROM oauth_accounts WHERE user_id = ${userId} ORDER BY created_at
	`;
}

export async function findUserIdByProvider(
	provider: OAuthProvider,
	providerUserId: string
): Promise<string | null> {
	const [row] = await sql<{ userId: string }[]>`
		SELECT user_id AS "userId" FROM oauth_accounts
		WHERE provider = ${provider} AND provider_user_id = ${providerUserId}
	`;
	return row?.userId ?? null;
}

export async function linkProvider(
	userId: string,
	provider: OAuthProvider,
	providerUserId: string,
	username: string | null
): Promise<void> {
	await sql`
		INSERT INTO oauth_accounts (provider, provider_user_id, user_id, username)
		VALUES (${provider}, ${providerUserId}, ${userId}, ${username})
	`;
}

/** Removes a linked provider unless it's the user's only way to sign in. Returns false if refused. */
export async function unlinkProvider(userId: string, provider: OAuthProvider): Promise<boolean> {
	return sql.begin(async (tx) => {
		const [user] = await tx<{ hasPassword: boolean; providers: number }[]>`
			SELECT u.password_hash IS NOT NULL AS "hasPassword",
				(SELECT count(*)::int FROM oauth_accounts o WHERE o.user_id = u.id) AS providers
			FROM users u WHERE u.id = ${userId} FOR UPDATE
		`;
		if (!user || (!user.hasPassword && user.providers <= 1)) return false;
		await tx`DELETE FROM oauth_accounts WHERE user_id = ${userId} AND provider = ${provider}`;
		return true;
	});
}
