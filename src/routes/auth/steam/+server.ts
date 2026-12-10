import { error, redirect } from '@sveltejs/kit';
import { startProvider } from '$lib/server/auth/providerFlow';
import { steamEnabled, steamLoginUrl } from '$lib/server/auth/providers';

export const GET = async (event) => {
	if (!steamEnabled()) error(404, 'Not Found');
	const state = await startProvider(event, 'steam');
	redirect(
		302,
		steamLoginUrl(event.url.origin, `${event.url.origin}/auth/steam/callback?state=${state}`)
	);
};
