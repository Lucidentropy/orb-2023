import { createHash } from 'node:crypto';
import { generateToken, hashToken } from '$lib/server/auth/session';
import { USER_COLUMNS, toUser, type UserRow } from '$lib/server/auth/users';
import { sql, type Query } from '$lib/server/db';
import { can, type User } from '$lib/types/auth';

const MINUTE_MS = 60_000;
const DAY_MS = 24 * 60 * MINUTE_MS;
const LASTS_MS = { code: MINUTE_MS, access: 60 * MINUTE_MS, refresh: 30 * DAY_MS };
type GrantKind = keyof typeof LASTS_MS;

export const CONNECTOR_PATH = '/api/mcp';
export const CONNECTOR_PERMISSION = 'ov.admin';
/** The only place a code is ever sent, so nobody else can ask for one. */
const CLAUDE_CALLBACK = 'https://claude.ai/api/mcp/auth_callback';

export interface ConnectRequest {
	clientId: string;
	challenge: string;
	state: string | null;
}

export interface ConnectorTokens {
	access_token: string;
	token_type: 'Bearer';
	expires_in: number;
	refresh_token: string;
}

const isClaude = (clientId: string) =>
	clientId.length <= 300 &&
	URL.canParse(clientId) &&
	new URL(clientId).origin === 'https://claude.ai';

/** What Claude asks for when someone connects it, or null when any of it isn't as Claude would ask. */
export function readConnectRequest(url: URL): ConnectRequest | null {
	const asked = (name: string) => {
		const values = url.searchParams.getAll(name);
		return values.length === 1 ? values[0] : null;
	};
	const clientId = asked('client_id');
	const challenge = asked('code_challenge');
	const resource = asked('resource');
	if (!clientId || !isClaude(clientId)) return null;
	if (asked('redirect_uri') !== CLAUDE_CALLBACK || asked('response_type') !== 'code') return null;
	if (asked('code_challenge_method') !== 'S256' || !challenge || !/^[\w-]{43}$/.test(challenge))
		return null;
	if (resource !== null && resource !== url.origin + CONNECTOR_PATH) return null;
	return { clientId, challenge, state: asked('state') };
}

/** Where to send the browser back to, with either a code or an error. */
export function connectAnswer({ state }: ConnectRequest, answer: Record<string, string>): string {
	const url = new URL(CLAUDE_CALLBACK);
	for (const [name, value] of Object.entries(answer)) url.searchParams.set(name, value);
	if (state !== null) url.searchParams.set('state', state);
	return url.href;
}

async function grant(
	kind: GrantKind,
	user: { id: string; authVersion: number },
	clientId: string,
	challenge: string | null = null,
	db: Query = sql
): Promise<string> {
	const token = generateToken();
	await db`
		INSERT INTO connector_grants (id, kind, user_id, auth_version, client_id, challenge, expires_at)
		VALUES (${hashToken(token)}, ${kind}, ${user.id}, ${user.authVersion}, ${clientId}, ${challenge},
			${new Date(Date.now() + LASTS_MS[kind])})
	`;
	return token;
}

export const createConnectCode = (user: User, { clientId, challenge }: ConnectRequest) =>
	grant('code', user, clientId, challenge);

/** Trades a code or a refresh token, which only work once, for new tokens. Null when it's no good. */
async function trade(
	kind: 'code' | 'refresh',
	token: string,
	clientId: string,
	challenge: string | null
): Promise<ConnectorTokens | null> {
	return sql.begin(async (tx) => {
		const [used] = await tx<
			{
				userId: string;
				authVersion: number;
				clientId: string;
				challenge: string | null;
				live: boolean;
			}[]
		>`
			DELETE FROM connector_grants WHERE id = ${hashToken(token)} AND kind = ${kind}
			RETURNING user_id AS "userId", auth_version AS "authVersion", client_id AS "clientId",
				challenge, expires_at > now() AS live
		`;
		if (!used?.live || used.clientId !== clientId || used.challenge !== challenge) return null;
		const user = await currentUser(used, tx);
		if (!user) return null;
		return {
			access_token: await grant('access', user, clientId, null, tx),
			token_type: 'Bearer',
			expires_in: LASTS_MS.access / 1000,
			refresh_token: await grant('refresh', user, clientId, null, tx)
		};
	});
}

export function tradeCode(code: string, clientId: string, verifier: string) {
	if (!/^[\w.~-]{43,128}$/.test(verifier)) return null;
	return trade('code', code, clientId, createHash('sha256').update(verifier).digest('base64url'));
}

export const tradeRefresh = (token: string, clientId: string) =>
	trade('refresh', token, clientId, null);

/** Whoever a grant was for, unless they've changed how they sign in since or lost the right to connect. */
async function currentUser(
	{ userId, authVersion }: { userId: string; authVersion: number },
	db: Query = sql
): Promise<User | null> {
	const [row] = await db<UserRow[]>`
		SELECT u.id, ${USER_COLUMNS} FROM users u
		WHERE u.id = ${userId} AND u.auth_version = ${authVersion} AND u.disabled_at IS NULL
	`;
	const user = row ? toUser(row) : null;
	return can(user, CONNECTOR_PERMISSION) ? user : null;
}

/** The admin behind a connector's `Authorization` header, or null. */
export async function connectorUser(authorization: string | null): Promise<User | null> {
	const token = authorization?.match(/^Bearer ([\w-]{20,100})$/i)?.[1];
	if (!token) return null;
	const [found] = await sql<{ userId: string; authVersion: number }[]>`
		SELECT user_id AS "userId", auth_version AS "authVersion" FROM connector_grants
		WHERE id = ${hashToken(token)} AND kind = 'access' AND expires_at > now()
	`;
	return found ? currentUser(found) : null;
}
