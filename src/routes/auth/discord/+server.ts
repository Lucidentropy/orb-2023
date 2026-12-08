import { error, redirect } from '@sveltejs/kit';
import { generateCodeVerifier, generateState } from 'arctic';
import { dev } from '$app/environment';
import { safeRedirectPath } from '$lib/server/auth/guards';
import { discordClient } from '$lib/server/auth/providers';

const COOKIE = { path: '/', httpOnly: true, secure: !dev, sameSite: 'lax', maxAge: 600 } as const;

export const GET = ({ url, cookies, locals }) => {
	const discord = discordClient(url.origin);
	if (!discord) error(404, 'Not Found');

	const state = generateState();
	const verifier = generateCodeVerifier();
	cookies.set('discord_oauth_state', state, COOKIE);
	cookies.set('discord_oauth_verifier', verifier, COOKIE);
	const fallback = locals.user ? '/account/connections' : '/account';
	cookies.set('discord_oauth_redirect', safeRedirectPath(url.searchParams.get('redirectTo'), fallback), COOKIE);

	redirect(302, discord.createAuthorizationURL(state, verifier, ['identify', 'email']).toString());
};
