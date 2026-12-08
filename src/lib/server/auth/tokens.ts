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
		await tx`DELETE FROM email_tokens WHERE user_id = ${userId} AND purpose = ${purpose}`;
		await tx`
			INSERT INTO email_tokens (id, user_id, purpose, email, expires_at)
			VALUES (${hashToken(token)}, ${userId}, ${purpose}, ${email}, ${new Date(Date.now() + TOKEN_TTL_MS)})
		`;
	});
	return token;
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
