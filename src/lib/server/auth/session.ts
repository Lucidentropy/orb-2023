import { createHash, randomBytes } from 'node:crypto';
import type { Cookies } from '@sveltejs/kit';
import { dev } from '$app/environment';
import { sql, type Query } from '$lib/server/db';
import { USER_COLUMNS, type UserRow, toUser } from '$lib/server/auth/users';
import type { Session, User } from '$lib/types/auth';

const DAY_MS = 24 * 60 * 60 * 1000;
const SESSION_DAYS = 30;
const RENEW_WITHIN_DAYS = 15;
const SEEN_INTERVAL_MS = 60 * 60 * 1000;

export const SESSION_COOKIE = 'orb_session';

export function generateToken(): string {
	return randomBytes(20).toString('base64url');
}

export function hashToken(token: string): string {
	return createHash('sha256').update(token).digest('hex');
}

const SESSION_COLUMNS = sql`
	s.id, s.user_id AS "userId", s.created_at AS "createdAt", s.last_seen_at AS "lastSeenAt",
	s.expires_at AS "expiresAt", s.ip, s.user_agent AS "userAgent"
`;

export async function createSession(
	userId: string,
	meta: { ip: string | null; userAgent: string | null },
	db: Query = sql
): Promise<{ token: string; session: Session }> {
	const token = generateToken();
	const expiresAt = new Date(Date.now() + SESSION_DAYS * DAY_MS);
	const [session] = await db<Session[]>`
		INSERT INTO sessions AS s (id, user_id, expires_at, ip, user_agent)
		VALUES (${hashToken(token)}, ${userId}, ${expiresAt}, ${meta.ip}, ${meta.userAgent?.slice(0, 300) ?? null})
		RETURNING ${SESSION_COLUMNS}
	`;
	return { token, session };
}

/**
 * Looks up the session behind a cookie token and slides its expiry forward when it's past halfway.
 * Works from any request, including WebSocket upgrades.
 */
export async function validateSessionToken(
	token: string
): Promise<{ session: Session; user: User } | null> {
	const rows = await sql<(Session & UserRow)[]>`
		SELECT ${SESSION_COLUMNS}, ${USER_COLUMNS}
		FROM sessions s JOIN users u ON u.id = s.user_id
		WHERE s.id = ${hashToken(token)} AND s.expires_at > now() AND u.disabled_at IS NULL
	`;
	const row = rows[0];
	if (!row) return null;

	const session: Session = {
		id: row.id,
		userId: row.userId,
		createdAt: row.createdAt,
		lastSeenAt: row.lastSeenAt,
		expiresAt: row.expiresAt,
		ip: row.ip,
		userAgent: row.userAgent
	};
	const now = Date.now();
	const renew = session.expiresAt.getTime() - now < RENEW_WITHIN_DAYS * DAY_MS;
	if (renew || now - session.lastSeenAt.getTime() > SEEN_INTERVAL_MS) {
		if (renew) session.expiresAt = new Date(now + SESSION_DAYS * DAY_MS);
		session.lastSeenAt = new Date(now);
		await sql`
			UPDATE sessions SET expires_at = ${session.expiresAt}, last_seen_at = ${session.lastSeenAt}
			WHERE id = ${session.id}
		`;
	}
	return { session, user: toUser({ ...row, id: row.userId }) };
}

export async function invalidateSession(sessionId: string): Promise<void> {
	await sql`DELETE FROM sessions WHERE id = ${sessionId}`;
}

export async function revokeOwnedSession(userId: string, id: string, keep?: string): Promise<boolean> {
	return (await sql`DELETE FROM sessions WHERE user_id = ${userId} AND id = ${id} AND id <> ${keep ?? ''}`).count > 0;
}

/** Signs a user out everywhere, optionally keeping the session they're using. */
export async function invalidateUserSessions(userId: string, exceptSessionId?: string): Promise<void> {
	await sql`
		DELETE FROM sessions
		WHERE user_id = ${userId} AND id <> ${exceptSessionId ?? ''}
	`;
}

export async function listUserSessions(userId: string): Promise<Session[]> {
	return sql<Session[]>`
		SELECT ${SESSION_COLUMNS} FROM sessions s
		WHERE s.user_id = ${userId} AND s.expires_at > now()
		ORDER BY s.last_seen_at DESC
	`;
}

export async function deleteExpiredSessions(): Promise<{ sessions: number; emailTokens: number }> {
	await sql`DELETE FROM auth_flows WHERE expires_at <= now()`;
	await sql`DELETE FROM connector_grants WHERE expires_at <= now()`;
	const sessions = await sql`DELETE FROM sessions WHERE expires_at <= now()`;
	const emailTokens = await sql`DELETE FROM email_tokens WHERE expires_at <= now()`;
	return { sessions: sessions.count, emailTokens: emailTokens.count };
}

export function setSessionCookie(cookies: Cookies, token: string, expiresAt: Date): void {
	cookies.set(SESSION_COOKIE, token, {
		path: '/',
		httpOnly: true,
		sameSite: 'lax',
		secure: !dev,
		expires: expiresAt
	});
}

export function deleteSessionCookie(cookies: Cookies): void {
	cookies.delete(SESSION_COOKIE, { path: '/' });
}
