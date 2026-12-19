import { json } from '@sveltejs/kit';
import { readOptions } from '$lib/data/orbitalVelocity/options';
import { saveGameOptions } from '$lib/server/games/options';
import { jsonObject } from '$lib/server/inputs';
import { rateLimiter } from '$lib/server/rateLimit';

const withinLimit = rateLimiter(60, 60_000);

/** Saves a member's game options to their account. */
export const PUT = async ({ locals, request }) => {
	if (!locals.user) return json({ message: 'Not signed in.' }, { status: 401 });
	if (!withinLimit(locals.user.id)) return json({ message: 'Too many changes.' }, { status: 429 });
	const options = readOptions(await jsonObject(request));
	await saveGameOptions(locals.user.id, 'orbital-velocity', options);
	return json(options);
};
