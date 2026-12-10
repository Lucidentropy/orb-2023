import { error, redirect, type RequestEvent } from '@sveltejs/kit';
import { dev } from '$app/environment';
import { sql } from '$lib/server/db';
import { providerStarts } from './rateLimit';
import { audit } from '$lib/server/audit';
import { replaceMemberCharacters, type SyncedCharacter } from '$lib/server/members/profiles';
import type { OAuthProvider } from '$lib/types/auth';
import { accountUrl, clientMeta, recentSignIn, safeRedirectPath } from './guards';
import { completeSignIn } from './challenge';
import { createSession, generateToken, hashToken, setSessionCookie } from './session';
import {
	availableDisplayName,
	createUser,
	toUser,
	upgradeGuestUser,
	USER_COLUMNS,
	type UserRow
} from './users';

const cookie = { path: '/', httpOnly: true, secure: !dev, sameSite: 'lax', maxAge: 600 } as const;

export async function startProvider(event: RequestEvent, provider: OAuthProvider) {
	const { locals, cookies, url } = event;
	const next = safeRedirectPath(url.searchParams.get('redirectTo'));
	if (locals.user && !locals.user.anonymous && !recentSignIn(locals.session))
		redirect(303, accountUrl(next, 'account', 'sign_in_again'));
	if (!providerStarts(clientMeta(event).ip ?? 'unknown'))
		error(429, 'Too many sign-in requests. Try again later.');
	const state = generateToken();
	await sql`INSERT INTO auth_flows(id, purpose, session_id, expires_at)
		VALUES (${hashToken(state)}, ${provider}, ${locals.session?.id ?? null}, now() + interval '10 minutes')`;
	cookies.set(provider + '_state', state, cookie);
	cookies.set(provider + '_next', next, cookie);
	return state;
}

export async function consumeProvider(event: RequestEvent, provider: OAuthProvider) {
	const { url, cookies, locals } = event;
	const state = cookies.get(provider + '_state');
	const next = safeRedirectPath(cookies.get(provider + '_next'));
	cookies.delete(provider + '_state', { path: '/' });
	cookies.delete(provider + '_next', { path: '/' });
	const failTo = locals.user
		? accountUrl(next, 'account', provider + '_failed')
		: '/login?error=' + provider + '_failed';
	if (!state || state !== url.searchParams.get('state')) redirect(303, failTo);
	const consumed =
		await sql`DELETE FROM auth_flows WHERE id = ${hashToken(state)} AND purpose = ${provider}
		AND session_id IS NOT DISTINCT FROM ${locals.session?.id ?? null} AND expires_at > now() RETURNING id`;
	if (!consumed.length) redirect(303, failTo);
	return { state, next, failTo };
}

interface Identity {
	id: string;
	username: string | null;
	name: string;
	email?: string | null;
	avatarUrl?: string | null;
	characters?: SyncedCharacter[];
}

export async function finishProvider(
	event: RequestEvent,
	provider: OAuthProvider,
	identity: Identity,
	next: string,
	failTo: string
): Promise<never> {
	const { locals } = event;
	const result = await sql
		.begin(async (tx) => {
			await tx`SELECT pg_advisory_xact_lock(hashtextextended(${provider + ':' + identity.id}, 0))`;
			const [owner] =
				await tx`SELECT user_id FROM oauth_accounts WHERE provider = ${provider} AND provider_user_id = ${identity.id}`;
			if (owner && locals.user && owner.user_id !== locals.user.id)
				return { failure: accountUrl(next, 'account', provider + '_linked_elsewhere') };
			const id = locals.user?.id ?? owner?.user_id;
			const [row] = id
				? await tx<
						UserRow[]
					>`SELECT u.id, ${USER_COLUMNS} FROM users u WHERE u.id = ${id} AND disabled_at IS NULL FOR UPDATE`
				: [];
			if (
				owner &&
				!locals.user &&
				!(
					await tx`SELECT 1 FROM oauth_accounts WHERE user_id = ${id} AND provider = ${provider} AND provider_user_id = ${identity.id}`
				).length
			)
				return { failure: failTo };
			if (id && !row) return { failure: '/login?error=account_disabled' };
			if (locals.session) {
				const [session] =
					await tx`SELECT id FROM sessions WHERE id = ${locals.session.id} AND user_id = ${id} AND expires_at > now() FOR UPDATE`;
				if (!session || (!row.anonymous && !recentSignIn(locals.session)))
					return { failure: accountUrl(next, 'account', 'sign_in_again') };
			}
			let user = row ? toUser(row) : null;
			const guest = !!user?.anonymous;
			if (!user || guest) {
				let email = identity.email ?? null;
				if (email && (await tx`SELECT id FROM users WHERE lower(email) = ${email}`).length) {
					if (!guest) return { failure: '/login?error=discord_email_taken' };
					email = null;
				}
				const input = {
					displayName: await availableDisplayName(identity.name, tx),
					email,
					emailVerified: !!email,
					avatarUrl: identity.avatarUrl
				};
				user = user ? await upgradeGuestUser(user.id, input, tx) : await createUser(input, tx);
			}
			await tx`INSERT INTO oauth_accounts (provider, provider_user_id, user_id, username)
			VALUES (${provider}, ${identity.id}, ${user.id}, ${identity.username})
			ON CONFLICT (user_id, provider) DO UPDATE SET provider_user_id = EXCLUDED.provider_user_id, username = EXCLUDED.username`;
			if (identity.characters) await replaceMemberCharacters(user.id, identity.characters, tx);
			const session = guest ? await createSession(user.id, clientMeta(event), tx) : null;
			return { user, session, newUser: !row, newLink: !owner };
		})
		.catch((err) => {
			if (err.code === '23505') return { failure: failTo };
			throw err;
		});
	if ('failure' in result && result.failure) redirect(303, result.failure);
	if (!('user' in result) || !result.user) redirect(303, failTo);
	const { user, session } = result;
	if (session) setSessionCookie(event.cookies, session.token, session.session.expiresAt);
	if (result.newUser)
		await audit(event, { action: 'sign_up', actor: user, details: { via: provider } });
	if (locals.user) {
		if (result.newLink)
			await audit(event, {
				action: 'provider_linked',
				actor: user,
				details: { provider, username: identity.username }
			});
		redirect(303, accountUrl(next, 'account', provider + '_linked'));
	}
	return completeSignIn(event, user, next, provider);
}
