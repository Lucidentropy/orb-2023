import { error, redirect } from '@sveltejs/kit';
import { startProvider } from '$lib/server/auth/providerFlow';
import { battleNetClient, BATTLENET_SCOPES } from '$lib/server/auth/providers';

export const GET = async (event) => {
	const client = battleNetClient(event.url.origin);
	if (!client) error(404, 'Not Found');
	const state = await startProvider(event, 'battlenet');
	redirect(302, client.createAuthorizationURL(state, BATTLENET_SCOPES).toString());
};
