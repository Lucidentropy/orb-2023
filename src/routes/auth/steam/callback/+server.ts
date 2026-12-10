import { error, redirect } from '@sveltejs/kit';
import { consumeProvider, finishProvider } from '$lib/server/auth/providerFlow';
import { steamEnabled, fetchSteamName, verifySteamLogin } from '$lib/server/auth/providers';

export const GET = async (event) => {
	if (!steamEnabled()) error(404, 'Not Found');
	const { state, next, failTo } = await consumeProvider(event, 'steam');
	let identity;
	try {
		const id = await verifySteamLogin(
			event.url,
			`${event.url.origin}/auth/steam/callback?state=${state}`
		);
		if (!id) throw new Error('Steam verification failed');
		const username = await fetchSteamName(id);
		identity = { id, username, name: username ?? 'Player' };
	} catch {
		redirect(303, failTo);
	}
	return finishProvider(event, 'steam', identity, next, failTo);
};
