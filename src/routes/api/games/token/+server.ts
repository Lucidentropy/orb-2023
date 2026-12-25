import { sessionOf } from '$lib/data/orbitalVelocity/sandbox';
import { jsonObject } from '$lib/server/inputs';
import { json } from '@sveltejs/kit';
import { GAME_SLUG, mintGameToken } from '$lib/server/auth/gameTokens';
import { clientMeta } from '$lib/server/auth/guards';
import { guestByIp } from '$lib/server/auth/rateLimit';
import { createSession, setSessionCookie } from '$lib/server/auth/session';
import { createGuestUser } from '$lib/server/auth/users';
import { ovRights } from '$lib/server/games/ovRights';
import { notFound } from '$lib/server/notFound';

/**
 * Hands a game a short-lived token for the signed-in player. With `guest: true`, a visitor who
 * isn't signed in gets a guest account first, so they can play straight away.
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

	let user = event.locals.user;
	if (!user) {
		if (body.guest !== true) return json({ message: 'Not signed in.' }, { status: 401 });
		const meta = clientMeta(event);
		if (!guestByIp(meta.ip ?? 'unknown')) return json({ message: 'Too many guest accounts. Try again later.' }, { status: 429 });
		user = await createGuestUser();
		const { token, session } = await createSession(user.id, meta);
		setSessionCookie(event.cookies, token, session.expiresAt);
	}

	const { token, expiresAt } = mintGameToken({
		sub: user.id,
		game,
		name: user.displayName,
		guest: user.anonymous,
		rights
	});
	return json({ token, expiresAt, user: { id: user.id, displayName: user.displayName, guest: user.anonymous } });
};
