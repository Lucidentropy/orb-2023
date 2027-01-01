import { VERSION } from '$lib/data/orbitalVelocity/version';
import { sessionOf } from '$lib/data/orbitalVelocity/sandbox';
import { jsonObject } from '$lib/server/inputs';
import { json } from '@sveltejs/kit';
import { GAME_SLUG, mintGameToken } from '$lib/server/auth/gameTokens';
import { isLocalhostRequest } from '$lib/server/adminAccess';
import { ensureLocalGuest } from '$lib/server/games/localGuest';
import { ovRights } from '$lib/server/games/ovRights';
import { markAlphaTester } from '$lib/server/auth/users';
import { notFound } from '$lib/server/notFound';
import { labelsOf, type Flag, type User } from '$lib/types/auth';

/** The labels a player goes by. Whoever plays while the game is in alpha is an alpha tester from then on. */
async function playerLabels({ id, flags, anonymous }: User, inSandbox: boolean): Promise<Flag[]> {
	if (anonymous) return [];
	if (inSandbox || flags.OV_ALPHA !== undefined || !VERSION.endsWith('alpha'))
		return labelsOf(flags);
	try {
		await markAlphaTester(id);
		return labelsOf({ ...flags, OV_ALPHA: true });
	} catch (err) {
		console.error('[orbital-velocity] labeling an alpha tester failed:', err);
		return labelsOf(flags);
	}
}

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
	const rights = (['test', 'text', 'tune', 'admin', 'edit'] as const).filter((right) => allowed[right]);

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
		rights,
		labels: user ? await playerLabels(user, inSandbox) : []
	});
	return json({ token, expiresAt, user: { id, displayName, guest } });
};
