import { error, redirect } from '@sveltejs/kit';
import { generateState } from 'arctic';
import { dev } from '$app/environment';
import { safeRedirectPath } from '$lib/server/auth/guards';
import { BATTLENET_SCOPES, battleNetClient } from '$lib/server/auth/providers';

const COOKIE = { path: '/', httpOnly: true, secure: !dev, sameSite: 'lax', maxAge: 600 } as const;

/** Starts a Battle.net sign-in, or links Battle.net when someone is already signed in. */
export const GET = ({ url, cookies }) => {
	const battleNet = battleNetClient(url.origin);
	if (!battleNet) error(404, 'Not Found');

	const state = generateState();
	cookies.set('battlenet_oauth_state', state, COOKIE);
	cookies.set('battlenet_oauth_redirect', safeRedirectPath(url.searchParams.get('redirectTo')), COOKIE);
	redirect(302, battleNet.createAuthorizationURL(state, BATTLENET_SCOPES).toString());
};
