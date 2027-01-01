import { discordEnabled, battleNetEnabled, steamEnabled } from './providers';
import { error } from '@sveltejs/kit';
import { sql, type Query } from '$lib/server/db';
import { readFlags, type Flag, type LinkedAccount, type OAuthProvider, type AdminUserRow, type PublicUser, type Role, type User, type UserCounts, type UserSort } from '$lib/types/auth';

export interface UserRow {
	handle: string;
	authVersion: number;
	hasPassword: boolean;
	id: string;
	displayName: string;
	avatarUrl: string | null;
	email: string | null;
	emailVerifiedAt: Date | null;
	passwordHash: string | null;
	role: Role;
	flags: unknown;
	anonymous: boolean;
	twoFactor: boolean;
	disabled: boolean;
	userCreatedAt: Date;
}

export const USER_COLUMNS = sql`
	u.display_name AS "displayName", u.avatar_url AS "avatarUrl", u.email,
	u.email_verified_at AS "emailVerifiedAt", u.password_hash IS NOT NULL AS "hasPassword", u.handle, u.auth_version AS "authVersion", u.role, u.flags,
	u.anonymous, u.totp_enabled_at IS NOT NULL AS "twoFactor",
	u.disabled_at IS NOT NULL AS disabled, u.created_at AS "userCreatedAt"
`;

export const DISPLAY_NAME_RULES = '3 to 24 letters, numbers, spaces, dashes, dots or underscores';
const DISPLAY_NAME = /^[\p{L}\p{N}_.\- ]{3,24}$/u;
const EMAIL = /^[^\s@,;:<>()"\\[\]]+@[^\s@,;:<>()"\\[\]]+\.[^\s@,;:<>()"\\[\]]+$/u;

export function toUser(row: UserRow): User {
	return {
		id: row.id,
		displayName: row.displayName,
		avatarUrl: row.avatarUrl,
		email: row.email,
		emailVerified: row.emailVerifiedAt !== null,
		handle: row.handle,
		authVersion: row.authVersion,
		hasPassword: row.hasPassword,
		role: row.role,
		flags: readFlags(row.flags),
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
		flags: user.flags,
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
	const [row] = await sql<UserRow[]>`SELECT u.password_hash AS "passwordHash", u.id, ${USER_COLUMNS} FROM users u WHERE u.id = ${id}`;
	return row ? { ...toUser(row), passwordHash: row.passwordHash } : null;
}

export async function getUserByEmail(
	email: string
): Promise<(User & { passwordHash: string | null }) | null> {
	const [row] = await sql<UserRow[]>`
		SELECT u.password_hash AS "passwordHash", u.id, ${USER_COLUMNS} FROM users u WHERE lower(u.email) = ${email.toLowerCase()}
	`;
	return row ? { ...toUser(row), passwordHash: row.passwordHash } : null;
}

export async function isDisplayNameTaken(name: string, exceptUserId?: string, db: Query = sql): Promise<boolean> {
	const rows = await db`
		SELECT 1 FROM users WHERE lower(display_name) = ${name.toLowerCase()}
		AND id <> ${exceptUserId ?? '00000000-0000-0000-0000-000000000000'}
	`;
	return rows.length > 0;
}

/** Picks a free display name based on `base`, adding a number when it's taken. */
export async function availableDisplayName(base: string, db: Query = sql): Promise<string> {
	const name = validDisplayName(base) ?? 'Orbling';
	const short = [...name].slice(0, 20).join('');
	for (let i = 0; i < 50; i++) {
		const candidate = i === 0 ? name : `${short}${Math.floor(Math.random() * 9000) + 1000}`;
		if (!(await isDisplayNameTaken(candidate, undefined, db))) return candidate;
	}
	return `${short}${Date.now().toString(36)}`;
}

export async function createUser(input: {
	displayName: string;
	email: string | null;
	emailVerified?: boolean;
	passwordHash?: string | null;
	avatarUrl?: string | null;
}, db: Query = sql): Promise<User> {
	const [row] = await db<UserRow[]>`
		INSERT INTO users AS u (display_name, email, email_verified_at, password_hash, avatar_url)
		VALUES (
			${input.displayName}, ${input.email}, ${input.emailVerified ? new Date() : null},
			${input.passwordHash ?? null}, ${input.avatarUrl ?? null}
		)
		RETURNING u.id, ${USER_COLUMNS}
	`;
	return toUser(row);
}

export async function changePassword(userId: string, previous: string, passwordHash: string, keep: string): Promise<boolean> {
	return sql.begin(async (tx) => {
		const rows = await tx`UPDATE users SET password_hash = ${passwordHash}, updated_at = now()
			WHERE id = ${userId} AND password_hash = ${previous} AND disabled_at IS NULL RETURNING id`;
		if (!rows.length) return false;
		await tx`DELETE FROM sessions WHERE user_id = ${userId} AND id <> ${keep}`;
		return true;
	});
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

export async function updateDisplayName(userId: string, displayName: string) {
	const [updated] = await sql<{ displayName: string; handle: string }[]>`UPDATE users SET display_name = ${displayName}, updated_at = now() WHERE id = ${userId} RETURNING display_name AS "displayName", handle`;
	return updated;
}

export async function getLinkedAccounts(userId: string): Promise<LinkedAccount[]> {
	return sql<LinkedAccount[]>`
		SELECT provider, username, created_at AS "createdAt"
		FROM oauth_accounts WHERE user_id = ${userId} ORDER BY created_at
	`;
}

/** Unlinks Battle.net and its characters unless it's the user's only way to sign in. Returns false if refused. */
export async function unlinkBattleNet(userId: string): Promise<boolean> {
	return unlinkProvider(userId, 'battlenet');
}

/** Removes a linked provider unless it's the user's only way to sign in. Returns false if refused. */
export async function unlinkProvider(userId: string, provider: OAuthProvider): Promise<boolean> {
	return sql.begin(async (tx) => {
		const [user] = await tx<{ hasPassword: boolean }[]>`SELECT (password_hash IS NOT NULL AND email IS NOT NULL) AS "hasPassword"
			FROM users WHERE id = ${userId} FOR UPDATE`;
		if (!user) return false;
		if (!user.hasPassword) {
			const alternatives = [discordEnabled() && 'discord', steamEnabled() && 'steam', battleNetEnabled() && 'battlenet']
				.filter((p): p is OAuthProvider => !!p && p !== provider);
			const usable = await tx`SELECT 1 FROM oauth_accounts WHERE user_id = ${userId} AND provider = ANY(${alternatives}::text[]) LIMIT 1`;
			if (!usable.length) return false;
		}
		await tx`DELETE FROM oauth_accounts WHERE user_id = ${userId} AND provider = ${provider}`;
		if (provider === 'battlenet') await tx`DELETE FROM member_characters WHERE user_id = ${userId}`;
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
	/** Also match the search against emails. */
	searchEmail?: boolean;
}): Promise<{ users: AdminUserRow[]; total: number }> {
	const { search, sort, dir, page, pageSize, searchEmail = true } = options;
	const pattern = `%${search.replace(/[\\%_]/g, '\\$&')}%`;
	const emailMatch = searchEmail ? sql`OR u.email ILIKE ${pattern}` : sql``;
	const where = sql`WHERE ${search} = '' OR u.display_name ILIKE ${pattern} ${emailMatch}`;
	const order = dir === 'asc' ? sql`ASC NULLS LAST` : sql`DESC NULLS LAST`;
	const [rows, [count]] = await Promise.all([
		sql<AdminUserRow[]>`
			SELECT u.id, u.display_name AS "displayName", u.avatar_url AS "avatarUrl", u.anonymous, u.email,
				u.email_verified_at IS NOT NULL AS "emailVerified", u.role, u.flags,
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
	return { users: rows.map((row) => ({ ...row, flags: readFlags(row.flags) })), total: count.total };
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

const USERS_SEEN_KEY = 'ov_users_seen';

/** How many people signed up since `markUsersSeen`, or ever if it was never called. Guests don't count. */
export async function newUserCount(): Promise<number> {
	const [row] = await sql<{ count: number }[]>`
		SELECT count(*)::int AS count FROM users
		WHERE NOT anonymous AND created_at > coalesce(
			(SELECT updated_at FROM site_settings WHERE key = ${USERS_SEEN_KEY}), '-infinity'
		)
	`;
	return row.count;
}

export async function markUsersSeen(): Promise<void> {
	await sql`
		INSERT INTO site_settings (key, value) VALUES (${USERS_SEEN_KEY}, 'true')
		ON CONFLICT (key) DO UPDATE SET updated_at = now()
	`;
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

/** Sets one of an account's flags, or clears it with null. The owner's flags stay as they are. */
export async function setUserFlag(userId: string, flag: Flag, value: boolean | null): Promise<boolean> {
	const rows = await sql`
		UPDATE users SET updated_at = now(),
			flags = CASE WHEN ${value}::boolean IS NULL THEN flags - ${flag}::text
				ELSE flags || jsonb_build_object(${flag}::text, ${value}::boolean) END
		WHERE id = ${userId} AND role <> 'owner'
		RETURNING id
	`;
	return rows.length > 0;
}

/** Marks an account as having started Orbital Velocity, unless it already has or was banned. */
export async function markOvPlayer(userId: string): Promise<void> {
	await sql`
		UPDATE users SET flags = flags || '{"OV_PLAYER": true}'
		WHERE id = ${userId} AND NOT flags ? 'OV_PLAYER'
	`;
}

/** Labels an account as an alpha tester, unless an admin has taken that away. */
export async function markAlphaTester(userId: string): Promise<void> {
	await sql`
		UPDATE users SET flags = flags || '{"OV_ALPHA": true}'
		WHERE id = ${userId} AND NOT flags ? 'OV_ALPHA'
	`;
}

/** Deletes the account; sessions, linked sign-ins and email tokens go with it. */
export async function deleteUser(userId: string): Promise<void> {
	await sql`DELETE FROM users WHERE id = ${userId} AND role <> 'owner'`;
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
	input: { displayName?: string; email?: string | null; emailVerified?: boolean; passwordHash?: string | null; avatarUrl?: string | null },
	db: Query = sql
): Promise<User> {
	const [row] = await db<UserRow[]>`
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
	if (!row) error(409, 'Guest account already upgraded');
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
