import { error } from '@sveltejs/kit';
import {
	HEADER_COOKIE,
	HIDDEN_HEADER,
	SMALL_VIEW,
	VIEW_COOKIE
} from '$lib/data/orbitalVelocity/viewSize';
import { NEW_PILOT, readPilotSave } from '$lib/data/orbitalVelocity/pilotSave';
import { SESSION_RULE, sessionIn } from '$lib/data/orbitalVelocity/sandbox';
import { SANDBOX_SCREEN } from '$lib/data/orbitalVelocity/screens';
import { isLocalhostRequest } from '$lib/server/adminAccess';
import { getGameOptions } from '$lib/server/games/options';
import { ovRights } from '$lib/server/games/ovRights';
import { getGameSave } from '$lib/server/games/saves';
import type { User } from '$lib/types/auth';
import type { PageServerLoad } from './$types';

const GAME = 'orbital-velocity';

async function loadAccount({ id, displayName, flags }: User) {
	const [options, pilot] = await Promise.all([
		// The browser keeps a copy, which the game uses if this fails.
		getGameOptions(id, GAME).catch((err) => {
			console.error('[orbital-velocity] loading options failed:', err);
			return null;
		}),
		getGameSave(id, GAME).catch((err) => {
			console.error('[orbital-velocity] loading the pilot failed:', err);
			// They may well have a pilot, so this doesn't introduce them as a new one.
			return { ...NEW_PILOT, introduced: true };
		})
	]);
	// Null until they've started a pilot, so the game can show them how to begin.
	return { id, name: displayName, options, pilot: readPilotSave(pilot), player: flags.OV_PLAYER ?? null };
}

/** On the dev machine a guest can start the game too, with nothing saved, so it can be tried without logging in. */
function localGuest({ id, displayName }: User) {
	return { id, name: displayName, options: null, pilot: readPilotSave(null), player: null };
}

export const load: PageServerLoad = async (event) => {
	const { cookies, depends, locals, params, url } = event;
	depends('orbital-velocity:view');
	const { user } = locals;
	const fillPage = cookies.get(VIEW_COOKIE) !== SMALL_VIEW;
	const session = params.screen === SANDBOX_SCREEN ? sessionIn(url) : null;
	if (session === undefined) error(400, SESSION_RULE);
	return {
		session,
		fillPage,
		hideHeader: fillPage && cookies.get(HEADER_COOKIE) === HIDDEN_HEADER,
		rights: ovRights(event),
		account: !user
			? null
			: !user.anonymous
				? await loadAccount(user)
				: isLocalhostRequest(event)
					? localGuest(user)
					: null
	};
};
