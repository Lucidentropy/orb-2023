import { error, redirect } from '@sveltejs/kit';
import { generateCodeVerifier, generateState } from 'arctic';
import { dev } from '$app/environment';
import { safeRedirectPath } from '$lib/server/auth/guards';
import { DISCORD_SCOPES, discordClient } from '$lib/server/auth/providers';

const COOKIE = { path: '/', httpOnly: true, secure: !dev, sameSite: 'lax', maxAge: 600 } as const;

export const GET = ({ url, cookies }) => {
	const discord = discordClient(url.origin);
	if (!discord) error(404, 'Not Found');

	const state = generateState();
	const verifier = generateCodeVerifier();
	cookies.set('discord_oauth_state', state, COOKIE);
	cookies.set('discord_oauth_verifier', verifier, COOKIE);
	cookies.set('discord_oauth_redirect', safeRedirectPath(url.searchParams.get('redirectTo')), COOKIE);

	const authUrl = discord.createAuthorizationURL(state, verifier, DISCORD_SCOPES);
	// Skips Discord's approval screen for people who have already approved these scopes.
	authUrl.searchParams.set('prompt', 'none');
	redirect(302, authUrl.toString());
};
