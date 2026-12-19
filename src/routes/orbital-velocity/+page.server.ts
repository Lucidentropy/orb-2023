import { SMALL_VIEW, VIEW_COOKIE } from '$lib/data/orbitalVelocity/viewSize';
import { readPilotSave } from '$lib/data/orbitalVelocity/pilotSave';
import { getGameOptions } from '$lib/server/games/options';
import { getGameSave } from '$lib/server/games/saves';
import type { User } from '$lib/types/auth';
import type { PageServerLoad } from './$types';

const GAME = 'orbital-velocity';

async function loadAccount({ id, displayName }: User) {
	const [options, pilot] = await Promise.all([
		// The browser keeps a copy, which the game uses if this fails.
		getGameOptions(id, GAME).catch((err) => {
			console.error('[orbital-velocity] loading options failed:', err);
			return null;
		}),
		getGameSave(id, GAME).catch((err) => {
			console.error('[orbital-velocity] loading the pilot failed:', err);
			return null;
		})
	]);
	return { id, name: displayName, options, pilot: readPilotSave(pilot) };
}

export const load: PageServerLoad = async ({ cookies, depends, locals }) => {
	depends('orbital-velocity:view');
	return {
		fillPage: cookies.get(VIEW_COOKIE) !== SMALL_VIEW,
		account: locals.user && !locals.user.anonymous ? await loadAccount(locals.user) : null
	};
};
