import { redirect } from '@sveltejs/kit';
import { notFound } from '$lib/server/notFound';
import { consumeProvider, finishProvider } from '$lib/server/auth/providerFlow';
import { battleNetClient, fetchBattleNetAccount } from '$lib/server/auth/providers';

export const GET = async (event) => {
	const client = battleNetClient(event.url.origin);
	if (!client) return notFound(event);
	const { next, failTo } = await consumeProvider(event, 'battlenet');
	const code = event.url.searchParams.get('code');
	let identity;
	try {
		if (!code) throw new Error('Missing OAuth code');
		const tokens = await client.validateAuthorizationCode(code);
		const p = await fetchBattleNetAccount(tokens.accessToken());
		identity = {
			id: p.id,
			username: p.battleTag,
			name: p.battleTag?.split('#')[0] ?? 'Player',
			characters: p.characters
		};
	} catch {
		redirect(303, failTo);
	}
	return finishProvider(event, 'battlenet', identity, next, failTo);
};

export const fallback = notFound;
