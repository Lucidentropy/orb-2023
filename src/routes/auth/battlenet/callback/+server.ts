import { error, redirect } from '@sveltejs/kit';
import { audit } from '$lib/server/audit';
import { completeSignIn } from '$lib/server/auth/challenge';
import { accountUrl, safeRedirectPath } from '$lib/server/auth/guards';
import { battleNetClient, fetchBattleNetAccount } from '$lib/server/auth/providers';
import {
	availableDisplayName,
	createUser,
	dropBattleNetLink,
	findUserIdByProvider,
	linkProvider,
	upgradeGuestUser
} from '$lib/server/auth/users';
import { replaceMemberCharacters } from '$lib/server/members/profiles';

export const GET = async (event) => {
	const { url, cookies, locals } = event;
	const battleNet = battleNetClient(url.origin);
	if (!battleNet) error(404, 'Not Found');

	const expectedState = cookies.get('battlenet_oauth_state');
	const next = safeRedirectPath(cookies.get('battlenet_oauth_redirect'));
	for (const name of ['battlenet_oauth_state', 'battlenet_oauth_redirect']) cookies.delete(name, { path: '/' });

	const failTo = locals.user ? accountUrl(next, 'connections', 'battlenet_failed') : '/login?error=battlenet_failed';
	const code = url.searchParams.get('code');
	const state = url.searchParams.get('state');
	if (!code || !state || !expectedState || state !== expectedState) redirect(303, failTo);

	let account;
	try {
		const tokens = await battleNet.validateAuthorizationCode(code);
		account = await fetchBattleNetAccount(tokens.accessToken());
	} catch (err) {
		console.error('[auth] Battle.net callback failed:', err);
		redirect(303, failTo);
	}

	const ownerId = await findUserIdByProvider('battlenet', account.id);
	// "Lucid#1234" becomes "Lucid".
	const name = account.battleTag?.split('#')[0] ?? 'Player';

	// Signed in already: this links Battle.net to the current account, or refreshes its characters.
	if (locals.user) {
		if (ownerId && ownerId !== locals.user.id)
			redirect(303, accountUrl(next, 'connections', 'battlenet_linked_elsewhere'));
		// Linking a different Battle.net account replaces the old one.
		if (!ownerId) await dropBattleNetLink(locals.user.id);
		await linkProvider(locals.user.id, 'battlenet', account.id, account.battleTag);
		if (!ownerId) await audit(event, { action: 'provider_linked', details: { provider: 'battlenet', username: account.battleTag } });
		if (locals.user.anonymous) await upgradeGuestUser(locals.user.id, { displayName: await availableDisplayName(name) });
		await replaceMemberCharacters(locals.user.id, account.characters);
		redirect(303, accountUrl(next, 'connections', 'battlenet_linked'));
	}

	let userId = ownerId;
	if (!userId) {
		const user = await createUser({ displayName: await availableDisplayName(name), email: null });
		await audit(event, { action: 'sign_up', actor: { id: user.id, displayName: user.displayName }, details: { via: 'battlenet' } });
		userId = user.id;
	}
	// Each sign-in refreshes the BattleTag and character list, since Battle.net gives no way to fetch them later.
	await linkProvider(userId, 'battlenet', account.id, account.battleTag);
	await replaceMemberCharacters(userId, account.characters);

	return completeSignIn(event, userId, next, 'battlenet');
};
