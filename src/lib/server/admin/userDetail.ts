import { sql } from '$lib/server/db';
import { invalidateUserSessions, listUserSessions } from '$lib/server/auth/session';
import { recoveryCodesLeft } from '$lib/server/auth/twoFactor';
import {
	getLinkedAccounts,
	getUserById,
	isDisplayNameTaken,
	normalizeEmail,
	validDisplayName,
	DISPLAY_NAME_RULES
} from '$lib/server/auth/users';
import { getProfileSettings, handleFor } from '$lib/server/members/profiles';
import type { AdminUserDetail } from '$lib/types/admin';

/** Everything the admin user page shows about one account, or null when there's no such account. */
export async function getAdminUserDetail(id: string): Promise<AdminUserDetail | null> {
	const user = await getUserById(id);
	if (!user) return null;

	const [[extra], linked, sessions, profile, characters, codesLeft] = await Promise.all([
		sql<{ disabledAt: Date | null; disabledReason: string | null; updatedAt: Date }[]>`
			SELECT disabled_at AS "disabledAt", disabled_reason AS "disabledReason", updated_at AS "updatedAt"
			FROM users WHERE id = ${id}
		`,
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
		handle: handleFor(user.displayName),
		email: user.email,
		emailVerified: user.emailVerified,
		hasPassword: user.hasPassword,
		role: user.role,
		anonymous: user.anonymous,
		twoFactor: user.twoFactor,
		recoveryCodesLeft: codesLeft,
		createdAt: user.createdAt.toISOString(),
		updatedAt: extra.updatedAt.toISOString(),
		disabledAt: extra.disabledAt?.toISOString() ?? null,
		disabledReason: extra.disabledReason,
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

/** Changes a display name and email for an admin. A changed email has to be confirmed again. Returns an error message, or null. */
export async function adminUpdateAccount(id: string, input: { displayName: unknown; email: unknown }): Promise<string | null> {
	const user = await getUserById(id);
	if (!user) return 'That account no longer exists.';

	const displayName = validDisplayName(input.displayName);
	if (!displayName) return `Display names are ${DISPLAY_NAME_RULES}.`;
	if (await isDisplayNameTaken(displayName, id)) return 'That display name is taken.';

	const rawEmail = typeof input.email === 'string' ? input.email.trim() : '';
	const email = rawEmail ? normalizeEmail(rawEmail) : null;
	if (rawEmail && !email) return "That doesn't look like an email address.";
	if (!email && user.hasPassword) return 'This account signs in with a password, so it needs an email.';

	const emailChanged = (email ?? null) !== (user.email?.toLowerCase() ?? null);
	try {
		await sql`
			UPDATE users SET display_name = ${displayName}, email = ${email},
				email_verified_at = CASE WHEN ${emailChanged} THEN NULL ELSE email_verified_at END,
				updated_at = now()
			WHERE id = ${id}
		`;
	} catch (err) {
		if ((err as { code?: string }).code === '23505') return 'Another account already uses that email.';
		throw err;
	}
	return null;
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
	if (rows.length && disabled) await invalidateUserSessions(id);
	return rows.length > 0;
}
