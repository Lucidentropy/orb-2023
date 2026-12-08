import { sql } from '$lib/server/db';
import type { LinkedAccount, OAuthProvider, AdminUserRow, PublicUser, Role, User, UserCounts, UserSort } from '$lib/types/auth';

export interface UserRow {
	id: string;
	displayName: string;
	avatarUrl: string | null;
	email: string | null;
	emailVerifiedAt: Date | null;
	passwordHash: string | null;
	role: Role;
	anonymous: boolean;
	twoFactor: boolean;
	disabled: boolean;
	userCreatedAt: Date;
}

export const USER_COLUMNS = sql`
	u.display_name AS "displayName", u.avatar_url AS "avatarUrl", u.email,
	u.email_verified_at AS "emailVerifiedAt", u.password_hash AS "passwordHash", u.role,
	u.anonymous, u.totp_enabled_at IS NOT NULL AS "twoFactor",
	u.disabled_at IS NOT NULL AS disabled, u.created_at AS "userCreatedAt"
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
		anonymous: row.anonymous,
		twoFactor: row.twoFactor,
		disabled: row.disabled,
		createdAt: row.userCreatedAt
	};
}

export function toPublicUser(user: User): PublicUser {
	return {
		id: user.id,
		displayName: user.displayName,
		avatarUrl: user.avatarUrl,
		role: user.role,
		anonymous: user.anonymous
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

/**
 * Gives an account an unconfirmed email, or replaces one that was never confirmed.
 * Returns the updated user, 'taken' when another account uses the address, or null when the account already has a confirmed email.
 */
export async function setUnconfirmedEmail(userId: string, email: string): Promise<User | 'taken' | null> {
	try {
		const [row] = await sql<UserRow[]>`
			UPDATE users AS u SET email = ${email}, email_verified_at = NULL, updated_at = now()
			WHERE u.id = ${userId} AND u.email_verified_at IS NULL
			RETURNING u.id, ${USER_COLUMNS}
		`;
		return row ? toUser(row) : null;
	} catch (err) {
		if ((err as { code?: string }).code === '23505') return 'taken';
		throw err;
	}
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
		ON CONFLICT (provider, provider_user_id) DO UPDATE SET username = EXCLUDED.username
		WHERE oauth_accounts.user_id = EXCLUDED.user_id
	`;
}

/** Removes a linked Battle.net account and the WoW characters it brought in, even if it's the only way to sign in. */
export async function dropBattleNetLink(userId: string): Promise<void> {
	await sql.begin(async (tx) => {
		await tx`DELETE FROM oauth_accounts WHERE user_id = ${userId} AND provider = 'battlenet'`;
		await tx`DELETE FROM member_characters WHERE user_id = ${userId}`;
	});
}

/** Removes a linked Discord account so a different one can take its place. */
export async function dropDiscordLink(userId: string): Promise<void> {
	await sql`DELETE FROM oauth_accounts WHERE user_id = ${userId} AND provider = 'discord'`;
}

/** Unlinks Battle.net and its characters unless it's the user's only way to sign in. Returns false if refused. */
export async function unlinkBattleNet(userId: string): Promise<boolean> {
	if (!(await unlinkProvider(userId, 'battlenet'))) return false;
	await sql`DELETE FROM member_characters WHERE user_id = ${userId}`;
	return true;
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

// Whitelisted ORDER BY expressions for the admin user list, keyed by the sort name in the URL.
const USER_SORT_SQL: Record<UserSort, ReturnType<typeof sql>> = {
	name: sql`lower(u.display_name)`,
	email: sql`lower(u.email)`,
	role: sql`array_position(ARRAY['guest', 'member', 'officer', 'admin', 'owner'], u.role)`,
	joined: sql`u.created_at`,
	seen: sql`"lastSeenAt"`
};

/** One page of the admin user list, filtered by name or email and sorted in the database. */
export async function listUsers(options: {
	search: string;
	sort: UserSort;
	dir: 'asc' | 'desc';
	page: number;
	pageSize: number;
}): Promise<{ users: AdminUserRow[]; total: number }> {
	const { search, sort, dir, page, pageSize } = options;
	const pattern = `%${search.replace(/[\\%_]/g, '\\$&')}%`;
	const where = sql`WHERE ${search} = '' OR u.display_name ILIKE ${pattern} OR u.email ILIKE ${pattern}`;
	const order = dir === 'asc' ? sql`ASC NULLS LAST` : sql`DESC NULLS LAST`;
	const [users, [count]] = await Promise.all([
		sql<AdminUserRow[]>`
			SELECT u.id, u.display_name AS "displayName", u.avatar_url AS "avatarUrl", u.anonymous, u.email,
				u.email_verified_at IS NOT NULL AS "emailVerified", u.role,
				u.password_hash IS NOT NULL AS "hasPassword", u.totp_enabled_at IS NOT NULL AS "twoFactor",
				u.disabled_at IS NOT NULL AS disabled, u.created_at AS "createdAt",
				coalesce((SELECT array_agg(o.provider ORDER BY o.created_at) FROM oauth_accounts o WHERE o.user_id = u.id), '{}') AS providers,
				(SELECT max(s.last_seen_at) FROM sessions s WHERE s.user_id = u.id) AS "lastSeenAt"
			FROM users u
			${where}
			ORDER BY ${USER_SORT_SQL[sort]} ${order}, u.id
			LIMIT ${pageSize} OFFSET ${(page - 1) * pageSize}
		`,
		sql<{ total: number }[]>`SELECT count(*)::int AS total FROM users u ${where}`
	]);
	return { users, total: count.total };
}

/** Headline counts for the admin user list. */
export async function userCounts(): Promise<UserCounts> {
	const [row] = await sql<UserCounts[]>`
		SELECT
			(SELECT count(*)::int FROM users WHERE NOT anonymous) AS total,
			(SELECT count(*)::int FROM users WHERE NOT anonymous AND created_at >= date_trunc('day', now())) AS "newToday",
			(SELECT count(*)::int FROM users WHERE NOT anonymous AND created_at > now() - interval '7 days') AS "newThisWeek",
			(SELECT count(DISTINCT user_id)::int FROM sessions WHERE last_seen_at > now() - interval '7 days') AS "activeThisWeek",
			(SELECT count(*)::int FROM users WHERE anonymous) AS guests
	`;
	return row;
}

export async function setUserRole(userId: string, role: Role): Promise<boolean> {
	if (role === 'owner') return false;
	const rows = await sql`
		UPDATE users SET role = ${role}, updated_at = now()
		WHERE id = ${userId} AND role <> 'owner'
		RETURNING id
	`;
	return rows.length > 0;
}

/** Deletes the account; sessions, linked sign-ins and email tokens go with it. */
export async function deleteUser(userId: string): Promise<void> {
	await sql`DELETE FROM users WHERE id = ${userId}`;
}

/** Makes a guest account: no email, password or provider until it's upgraded. */
export async function createGuestUser(): Promise<User> {
	const [row] = await sql<UserRow[]>`
		INSERT INTO users AS u (display_name, anonymous)
		VALUES (${await availableDisplayName(`Guest${Math.floor(Math.random() * 9000) + 1000}`)}, true)
		RETURNING u.id, ${USER_COLUMNS}
	`;
	return toUser(row);
}

/** Turns a guest account into a full one in place, so anything it saved stays with it. */
export async function upgradeGuestUser(
	userId: string,
	input: { displayName?: string; email?: string | null; emailVerified?: boolean; passwordHash?: string | null; avatarUrl?: string | null }
): Promise<User> {
	const [row] = await sql<UserRow[]>`
		UPDATE users AS u SET
			anonymous = false,
			display_name = coalesce(${input.displayName ?? null}, u.display_name),
			email = coalesce(${input.email ?? null}, u.email),
			email_verified_at = CASE WHEN ${!!input.emailVerified} THEN now() ELSE u.email_verified_at END,
			password_hash = coalesce(${input.passwordHash ?? null}, u.password_hash),
			avatar_url = coalesce(${input.avatarUrl ?? null}, u.avatar_url),
			updated_at = now()
		WHERE u.id = ${userId} AND u.anonymous
		RETURNING u.id, ${USER_COLUMNS}
	`;
	if (!row) throw new Error('Not a guest account');
	return toUser(row);
}

/** Removes guest accounts that haven't had a live session for 30 days. */
export async function deleteAbandonedGuests(): Promise<number> {
	const rows = await sql`
		DELETE FROM users u
		WHERE u.anonymous AND u.created_at < now() - interval '30 days'
		AND NOT EXISTS (SELECT 1 FROM sessions s WHERE s.user_id = u.id AND s.expires_at > now())
	`;
	return rows.count;
}
