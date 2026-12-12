import { redirect } from '@sveltejs/kit';
import { notFound } from '$lib/server/notFound';
import { startProvider } from '$lib/server/auth/providerFlow';
import { steamEnabled, steamLoginUrl } from '$lib/server/auth/providers';

export const GET = async (event) => {
	if (!steamEnabled()) return notFound(event);
	const state = await startProvider(event, 'steam');
	redirect(
		302,
		steamLoginUrl(event.url.origin, `${event.url.origin}/auth/steam/callback?state=${state}`)
	);
};

export const fallback = notFound;
