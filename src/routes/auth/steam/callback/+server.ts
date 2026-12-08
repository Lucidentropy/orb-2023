import { error, redirect } from '@sveltejs/kit';
import { audit } from '$lib/server/audit';
import { completeSignIn } from '$lib/server/auth/challenge';
import { accountUrl, safeRedirectPath } from '$lib/server/auth/guards';
import { fetchSteamName, steamEnabled, verifySteamLogin } from '$lib/server/auth/providers';
import {
	availableDisplayName,
	createUser,
	findUserIdByProvider,
	linkProvider,
	upgradeGuestUser
} from '$lib/server/auth/users';

export const GET = async (event) => {
	const { url, cookies, locals } = event;
	if (!steamEnabled()) error(404, 'Not Found');

	const next = safeRedirectPath(cookies.get('steam_login_redirect'));
	cookies.delete('steam_login_redirect', { path: '/' });
	const failTo = locals.user ? accountUrl(next, 'connections', 'steam_failed') : '/login?error=steam_failed';

	let steamId: string | null = null;
	try {
		steamId = await verifySteamLogin(url, `${url.origin}/auth/steam/callback`);
	} catch (err) {
		console.error('[auth] Steam callback failed:', err);
	}
	if (!steamId) redirect(303, failTo);

	const steamName = await fetchSteamName(steamId);
	const ownerId = await findUserIdByProvider('steam', steamId);
	const name = steamName ?? 'Player';

	// Signed in already: this links Steam to the current account.
	if (locals.user) {
		if (ownerId && ownerId !== locals.user.id)
			redirect(303, accountUrl(next, 'connections', 'steam_linked_elsewhere'));
		await linkProvider(locals.user.id, 'steam', steamId, steamName);
		if (!ownerId) await audit(event, { action: 'provider_linked', details: { provider: 'steam', username: steamName } });
		if (locals.user.anonymous) await upgradeGuestUser(locals.user.id, { displayName: await availableDisplayName(name) });
		redirect(303, accountUrl(next, 'connections', 'steam_linked'));
	}

	let userId = ownerId;
	if (!userId) {
		const user = await createUser({ displayName: await availableDisplayName(name), email: null });
		await audit(event, { action: 'sign_up', actor: { id: user.id, displayName: user.displayName }, details: { via: 'steam' } });
		userId = user.id;
	}
	await linkProvider(userId, 'steam', steamId, steamName);

	return completeSignIn(event, userId, next, 'steam');
};
