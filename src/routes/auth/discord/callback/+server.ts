import { error, redirect } from '@sveltejs/kit';
import { clientMeta, safeRedirectPath } from '$lib/server/auth/guards';
import { discordClient, fetchDiscordProfile } from '$lib/server/auth/providers';
import { createSession, setSessionCookie } from '$lib/server/auth/session';
import {
	availableDisplayName,
	createUser,
	findUserIdByProvider,
	getUserByEmail,
	linkProvider
} from '$lib/server/auth/users';

export const GET = async (event) => {
	const { url, cookies, locals } = event;
	const discord = discordClient(url.origin);
	if (!discord) error(404, 'Not Found');

	const expectedState = cookies.get('discord_oauth_state');
	const verifier = cookies.get('discord_oauth_verifier');
	const next = safeRedirectPath(cookies.get('discord_oauth_redirect'));
	for (const name of ['discord_oauth_state', 'discord_oauth_verifier', 'discord_oauth_redirect'])
		cookies.delete(name, { path: '/' });

	const code = url.searchParams.get('code');
	const state = url.searchParams.get('state');
	const failTo = locals.user ? '/account/connections?error=discord_failed' : '/login?error=discord_failed';
	if (!code || !state || !expectedState || !verifier || state !== expectedState) redirect(303, failTo);

	let profile;
	try {
		const tokens = await discord.validateAuthorizationCode(code, verifier);
		profile = await fetchDiscordProfile(tokens.accessToken());
	} catch (err) {
		console.error('[auth] Discord callback failed:', err);
		redirect(303, failTo);
	}

	const ownerId = await findUserIdByProvider('discord', profile.id);

	// Signed in already: this is linking Discord to the current account.
	if (locals.user) {
		if (ownerId && ownerId !== locals.user.id)
			redirect(303, '/account/connections?error=discord_linked_elsewhere');
		if (!ownerId) await linkProvider(locals.user.id, 'discord', profile.id, profile.username);
		redirect(303, '/account/connections?linked=discord');
	}

	let userId = ownerId;
	if (!userId) {
		const email = profile.email && profile.emailVerified ? profile.email.toLowerCase() : null;
		// Matching emails aren't merged automatically; the owner links Discord after logging in.
		if (email && (await getUserByEmail(email))) redirect(303, '/login?error=discord_email_taken');

		const user = await createUser({
			displayName: await availableDisplayName(profile.globalName ?? profile.username),
			email,
			emailVerified: !!email,
			avatarUrl: profile.avatarUrl
		});
		await linkProvider(user.id, 'discord', profile.id, profile.username);
		userId = user.id;
	}

	const { token, session } = await createSession(userId, clientMeta(event));
	setSessionCookie(cookies, token, session.expiresAt);
	redirect(303, next);
};
