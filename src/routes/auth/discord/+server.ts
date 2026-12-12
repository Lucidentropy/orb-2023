import { redirect } from '@sveltejs/kit';
import { notFound } from '$lib/server/notFound';
import { startProvider } from '$lib/server/auth/providerFlow';
import { discordClient, DISCORD_SCOPES } from '$lib/server/auth/providers';
import { generateCodeVerifier } from 'arctic';
import { dev } from '$app/environment';

export const GET = async (event) => {
	const client = discordClient(event.url.origin);
	if (!client) return notFound(event);
	const state = await startProvider(event, 'discord');
	const verifier = generateCodeVerifier();
	event.cookies.set('discord_oauth_verifier', verifier, {
		path: '/',
		httpOnly: true,
		secure: !dev,
		sameSite: 'lax',
		maxAge: 600
	});
	const target = client.createAuthorizationURL(state, verifier, DISCORD_SCOPES);
	redirect(302, target.toString());
};

export const fallback = notFound;
