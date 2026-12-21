import { sql } from '$lib/server/db';
import { listUserSessions } from '$lib/server/auth/session';
import { recoveryCodesLeft } from '$lib/server/auth/twoFactor';
import {
	getLinkedAccounts,
	USER_COLUMNS, type UserRow, toUser,
	normalizeEmail,
	validDisplayName,
	DISPLAY_NAME_RULES
} from '$lib/server/auth/users';
import { getProfileSettings } from '$lib/server/members/profiles';
import type { AdminUserDetail } from '$lib/types/admin';

/** Everything the admin user page shows about one account, or null when there's no such account. */
export async function getAdminUserDetail(id: string): Promise<AdminUserDetail | null> {
	const [row] = await sql<(UserRow & { disabledAt: Date | null; disabledReason: string | null; updatedAt: Date })[]>`
		SELECT u.id, ${USER_COLUMNS}, u.disabled_at AS "disabledAt", u.disabled_reason AS "disabledReason", u.updated_at AS "updatedAt"
		FROM users u WHERE u.id = ${id}`;
	if (!row) return null;
	const user = toUser(row);
	const [linked, sessions, profile, characters, codesLeft] = await Promise.all([
		getLinkedAccounts(id),
		listUserSessions(id),
		getProfileSettings(id),
		sql<{ name: string; realmName: string; level: number }[]>`
			SELECT name, realm_name AS "realmName", level FROM member_characters
			WHERE user_id = ${id} ORDER BY level DESC, name
		`,
		user.twoFactor ? recoveryCodesLeft(id) : Promise.resolve(0)
	]);

	return {
		id: user.id,
		displayName: user.displayName,
		handle: user.handle,
		email: user.email,
		emailVerified: user.emailVerified,
		hasPassword: user.hasPassword,
		role: user.role,
		flags: user.flags,
		anonymous: user.anonymous,
		twoFactor: user.twoFactor,
		recoveryCodesLeft: codesLeft,
		createdAt: user.createdAt.toISOString(),
		updatedAt: row.updatedAt.toISOString(),
		disabledAt: row.disabledAt?.toISOString() ?? null,
		disabledReason: row.disabledReason,
		linked: linked.map((a) => ({ provider: a.provider, username: a.username, linkedAt: a.createdAt.toISOString() })),
		sessions: sessions.map((s) => ({
			id: s.id,
			createdAt: s.createdAt.toISOString(),
			lastSeenAt: s.lastSeenAt.toISOString(),
			ip: s.ip,
			userAgent: s.userAgent
		})),
		profile,
		characters
	};
}

/** Changes a display name and email for an admin. A changed email has to be confirmed again. Returns the before and after values for the audit log. */
export async function adminUpdateAccount(id: string, actorId: string | undefined, input: { displayName: unknown; email: unknown }) {
	const displayName = validDisplayName(input.displayName);
	if (!displayName) return { problem: `Display names are ${DISPLAY_NAME_RULES}.` };
	const rawEmail = typeof input.email === 'string' ? input.email.trim() : '';
	const email = rawEmail ? normalizeEmail(rawEmail) : null;
	if (rawEmail && !email) return { problem: 'Invalid email address.' };
	try {
		return await sql.begin(async (tx) => {
			const [before] = await tx<{ displayName: string; email: string | null; hasPassword: boolean }[]>`
				SELECT display_name AS "displayName", email, password_hash IS NOT NULL AS "hasPassword"
				FROM users WHERE id = ${id} AND (role <> 'owner' OR id = ${actorId ?? null}) FOR UPDATE`;
			if (!before) return { problem: 'Account unavailable.' };
			if (!email && before.hasPassword) return { problem: 'Password accounts need an email.' };
			const [after] = await tx<{ id: string; displayName: string; email: string | null }[]>`
				UPDATE users SET display_name = ${displayName}, email = ${email},
				email_verified_at = CASE WHEN email IS DISTINCT FROM ${email} THEN NULL ELSE email_verified_at END,
				updated_at = now() WHERE id = ${id} RETURNING id, display_name AS "displayName", email`;
			return { before, after };
		});
	} catch (err) {
		if ((err as { code?: string }).code === '23505') return { problem: 'That name or email is already used.' };
		throw err;
	}
}

/** Disables or re-enables an account. Disabling signs it out everywhere. The owner can't be disabled. */
export async function setAccountDisabled(id: string, disabled: boolean, reason: string | null): Promise<boolean> {
	const rows = await sql`
		UPDATE users SET
			disabled_at = ${disabled ? sql`now()` : null},
			disabled_reason = ${disabled ? reason : null},
			updated_at = now()
		WHERE id = ${id} AND role <> 'owner'
		RETURNING id
	`;
	return rows.length > 0;
}
