import { sessionOf } from '$lib/data/orbitalVelocity/sandbox';
import { jsonObject } from '$lib/server/inputs';
import { json } from '@sveltejs/kit';
import { GAME_SLUG, mintGameToken } from '$lib/server/auth/gameTokens';
import { isLocalhostRequest } from '$lib/server/adminAccess';
import { ensureLocalGuest } from '$lib/server/games/localGuest';
import { ovRights } from '$lib/server/games/ovRights';
import { notFound } from '$lib/server/notFound';

/**
 * Hands a game a short-lived token for the signed-in player. With `guest: true`, someone signed out
 * on the dev machine plays as a temporary guest, who isn't in the database.
 */
export const POST = async (event) => {
	const body = await jsonObject(event.request);
	const game = typeof body.game === 'string' ? body.game : '';
	if (!GAME_SLUG.test(game)) return json({ message: 'Unknown game.' }, { status: 400 });
	// Orbital Velocity is the only game, and it's open only to accounts flagged for it.
	const inSandbox = sessionOf(game) !== undefined;
	if (game !== 'orbital-velocity' && !inSandbox) return json({ message: 'Unknown game.' }, { status: 400 });
	const allowed = ovRights(event);
	if (!allowed.play || (inSandbox && !allowed.edit)) return notFound(event);
	const rights = (['test', 'create', 'admin', 'edit'] as const).filter((right) => allowed[right]);

	const { user } = event.locals;
	if (!user && (body.guest !== true || !isLocalhostRequest(event)))
		return json({ message: 'Not signed in.' }, { status: 401 });
	const { id, displayName } = user ?? ensureLocalGuest(event.cookies);
	const guest = user?.anonymous ?? true;

	const { token, expiresAt } = mintGameToken({
		sub: id,
		game,
		name: displayName,
		guest,
		rights
	});
	return json({ token, expiresAt, user: { id, displayName, guest } });
};
