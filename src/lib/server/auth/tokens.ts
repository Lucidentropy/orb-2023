import { hashPassword } from './password';
import { USER_COLUMNS, type UserRow, toUser } from './users';
import { sql } from '$lib/server/db';
import { generateToken, hashToken } from '$lib/server/auth/session';
import type { EmailTokenPurpose } from '$lib/types/auth';

const TOKEN_TTL_MS = 60 * 60 * 1000;

/** Issues a one-hour token for an emailed link, replacing any earlier one for the same purpose. */
export async function createEmailToken(
	userId: string,
	purpose: EmailTokenPurpose,
	email: string
): Promise<string> {
	const token = generateToken();
	await sql.begin(async (tx) => {
		const [owner] = await tx`SELECT id FROM users WHERE id = ${userId} AND lower(email) = ${email.toLowerCase()} AND disabled_at IS NULL FOR UPDATE`;
		if (!owner) throw new Error('Email address changed');
		await tx`
			INSERT INTO email_tokens (id, user_id, purpose, email, expires_at)
			VALUES (${hashToken(token)}, ${userId}, ${purpose}, ${email}, ${new Date(Date.now() + TOKEN_TTL_MS)})
			ON CONFLICT (user_id, purpose) DO UPDATE SET id = EXCLUDED.id, email = EXCLUDED.email,
				expires_at = EXCLUDED.expires_at, created_at = now()
		`;
	});
	return token;
}

export async function resetPassword(token: string, password: string) {
	const pending = await peekEmailToken(token, 'reset');
	if (!pending) return null;
	const passwordHash = await hashPassword(password);
	return sql.begin(async (tx) => {
		const [user] = await tx`SELECT id FROM users WHERE id = ${pending.userId} AND lower(email) = ${pending.email.toLowerCase()}
			AND disabled_at IS NULL FOR UPDATE`;
		if (!user) return null;
		const used = await tx`DELETE FROM email_tokens WHERE id = ${hashToken(token)} AND user_id = ${user.id}
			AND purpose = 'reset' AND expires_at > clock_timestamp() RETURNING id`;
		if (!used.length) return null;
		const [row] = await tx<UserRow[]>`UPDATE users AS u SET password_hash = ${passwordHash}, email_verified_at = now(), updated_at = now()
			WHERE id = ${user.id} RETURNING u.id, ${USER_COLUMNS}`;
		await tx`DELETE FROM sessions WHERE user_id = ${user.id}`;
		return toUser(row);
	});
}

/** Checks a token without using it up, for showing the reset form. */
export async function peekEmailToken(
	token: string,
	purpose: EmailTokenPurpose
): Promise<{ userId: string; email: string } | null> {
	const [row] = await sql<{ userId: string; email: string }[]>`
		SELECT user_id AS "userId", email FROM email_tokens
		WHERE id = ${hashToken(token)} AND purpose = ${purpose} AND expires_at > now()
	`;
	return row ?? null;
}

/** Uses up a token. Returns who it was for, or null when it's unknown, used or expired. */
export async function consumeEmailToken(
	token: string,
	purpose: EmailTokenPurpose
): Promise<{ userId: string; email: string } | null> {
	const [row] = await sql<{ userId: string; email: string; expiresAt: Date }[]>`
		DELETE FROM email_tokens WHERE id = ${hashToken(token)} AND purpose = ${purpose}
		RETURNING user_id AS "userId", email, expires_at AS "expiresAt"
	`;
	if (!row || row.expiresAt.getTime() <= Date.now()) return null;
	return { userId: row.userId, email: row.email };
}
