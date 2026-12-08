import { error, redirect } from '@sveltejs/kit';
import { dev } from '$app/environment';
import { safeRedirectPath } from '$lib/server/auth/guards';
import { steamEnabled, steamLoginUrl } from '$lib/server/auth/providers';

const COOKIE = { path: '/', httpOnly: true, secure: !dev, sameSite: 'lax', maxAge: 600 } as const;

/** Starts a Steam sign-in, or links Steam when someone is already signed in. */
export const GET = ({ url, cookies }) => {
	if (!steamEnabled()) error(404, 'Not Found');
	cookies.set('steam_login_redirect', safeRedirectPath(url.searchParams.get('redirectTo')), COOKIE);
	redirect(302, steamLoginUrl(url.origin, `${url.origin}/auth/steam/callback`));
};
