import { json } from '@sveltejs/kit';
import { MENU_SEEDS } from '$lib/data/orbitalVelocity/menuSeeds';
import { jsonObject } from '$lib/server/inputs';
import { likePlanet } from '$lib/server/planetLikes';
import { rateLimiter } from '$lib/server/rateLimit';

const withinLimit = rateLimiter(30, 60_000);

/** Counts a like for a title screen planet. It sits outside /api/orbital-velocity, which needs `ov.play`. */
export const POST = async (event) => {
	if (!withinLimit(event.getClientAddress()))
		return json({ message: 'Too many likes for now.' }, { status: 429 });
	const { seed } = await jsonObject(event.request);
	if (typeof seed !== 'number' || !Number.isInteger(seed) || seed < 0 || seed >= MENU_SEEDS)
		return json({ message: 'Unknown seed.' }, { status: 400 });
	await likePlanet(seed);
	return new Response(null, { status: 204 });
};
