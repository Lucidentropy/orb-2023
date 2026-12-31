import { error } from '@sveltejs/kit';
import {
	HEADER_COOKIE,
	HIDDEN_HEADER,
	SMALL_VIEW,
	VIEW_COOKIE
} from '$lib/data/orbitalVelocity/viewSize';
import { newPilot, readPilotSave, startingShipOf } from '$lib/data/orbitalVelocity/pilotSave';
import { backInGame } from '$lib/data/orbitalVelocity/questShip';
import { SESSION_RULE, sessionIn } from '$lib/data/orbitalVelocity/sandbox';
import { SANDBOX_SCREEN } from '$lib/data/orbitalVelocity/screens';
import { isLocalhostRequest } from '$lib/server/adminAccess';
import { getGameOptions } from '$lib/server/games/options';
import { readLocalGuest, type LocalGuest } from '$lib/server/games/localGuest';
import { freshEdits, gameEdits } from '$lib/server/games/ovEdits';
import { ovRights } from '$lib/server/games/ovRights';
import { getGameSave } from '$lib/server/games/saves';
import { givesCopies } from '$lib/server/games/sealedCopies';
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
			return { ...newPilot(startingShipOf(id)), introduced: true };
		})
	]);
	// Null until they've started a pilot, so the game can show them how to begin.
	const { save } = backInGame(
		pilot ? readPilotSave(pilot) : newPilot(startingShipOf(id)),
		Date.now()
	);
	return {
		id,
		name: displayName,
		guest: false,
		options,
		pilot: save,
		player: flags.OV_PLAYER ?? null,
		copies: givesCopies()
	};
}

/** On the dev machine a guest can start the game too, with nothing saved, so it can be tried without logging in. */
function guestAccount({ id, displayName }: LocalGuest) {
	return {
		id,
		name: displayName,
		guest: true,
		options: null,
		pilot: newPilot(startingShipOf(id)),
		player: null,
		copies: false
	};
}

export const load: PageServerLoad = async (event) => {
	const { cookies, depends, locals, params, untrack, url } = event;
	depends('orbital-velocity:view');
	const { user } = locals;
	const guest = !isLocalhostRequest(event) ? null : user?.anonymous ? user : readLocalGuest(cookies);
	await freshEdits();
	const fillPage = cookies.get(VIEW_COOKIE) !== SMALL_VIEW;
	const session = untrack(() => params.screen) === SANDBOX_SCREEN ? sessionIn(url) : null;
	if (session === undefined) error(400, SESSION_RULE);
	return {
		session,
		fillPage,
		hideHeader: fillPage && cookies.get(HEADER_COOKIE) === HIDDEN_HEADER,
		rights: ovRights(event),
		edits: gameEdits(),
		account: user && !user.anonymous ? await loadAccount(user) : guest && guestAccount(guest)
	};
};
