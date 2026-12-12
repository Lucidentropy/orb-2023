import { redirect } from '@sveltejs/kit';
import { notFound } from '$lib/server/notFound';
import { consumeProvider, finishProvider } from '$lib/server/auth/providerFlow';
import { discordClient, fetchDiscordProfile } from '$lib/server/auth/providers';
import { normalizeEmail } from '$lib/server/auth/users';

export const GET = async (event) => {
	const client = discordClient(event.url.origin);
	if (!client) return notFound(event);
	const { next, failTo } = await consumeProvider(event, 'discord');
	const code = event.url.searchParams.get('code');
	let identity;
	try {
		const verifier = event.cookies.get('discord_oauth_verifier');
		event.cookies.delete('discord_oauth_verifier', { path: '/' });
		if (!verifier || !code) throw new Error('Missing OAuth proof');
		const tokens = await client.validateAuthorizationCode(code, verifier);
		const p = await fetchDiscordProfile(tokens.accessToken());
		identity = {
			id: p.id,
			username: p.username,
			name: p.globalName ?? p.username,
			email: p.emailVerified ? normalizeEmail(p.email) : null,
			avatarUrl: p.avatarUrl
		};
	} catch {
		redirect(303, failTo);
	}
	return finishProvider(event, 'discord', identity, next, failTo);
};

export const fallback = notFound;
