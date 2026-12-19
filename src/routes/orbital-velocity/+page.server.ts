import { SMALL_VIEW, VIEW_COOKIE } from '$lib/data/orbitalVelocity/viewSize';
import { getGameOptions } from '$lib/server/games/options';
import type { PageServerLoad } from './$types';

async function loadAccount(id: string): Promise<{ id: string; options: unknown }> {
	try {
		return { id, options: await getGameOptions(id, 'orbital-velocity') };
	} catch (err) {
		// The browser keeps a copy, which the game then uses.
		console.error('[orbital-velocity] loading options failed:', err);
		return { id, options: null };
	}
}

export const load: PageServerLoad = async ({ cookies, depends, locals }) => {
	depends('orbital-velocity:view');
	return {
		fillPage: cookies.get(VIEW_COOKIE) !== SMALL_VIEW,
		account: locals.user && !locals.user.anonymous ? await loadAccount(locals.user.id) : null
	};
};
