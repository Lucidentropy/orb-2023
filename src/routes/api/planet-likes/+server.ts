import { json } from '@sveltejs/kit';
import { readCreationSeed } from '$lib/orbitalVelocity/creationSeed';
import { jsonObject } from '$lib/server/inputs';
import { likeCreation, likePlanet } from '$lib/server/planetLikes';
import { rateLimiter } from '$lib/server/rateLimit';

const withinLimit = rateLimiter(30, 60_000);

/** Counts a like for a seed from the title screen or the Planet Creator. It sits outside /api/orbital-velocity, which needs `ov.play`. */
export const POST = async (event) => {
	if (!withinLimit(event.getClientAddress()))
		return json({ message: 'Too many likes for now.' }, { status: 429 });
	const { seed } = await jsonObject(event.request);
	const wanted = readCreationSeed(String(seed));
	if (!wanted) return json({ message: 'Unknown seed.' }, { status: 400 });
	if (wanted.phenomenon || wanted.changes) await likeCreation(String(seed));
	else await likePlanet(wanted.seed);
	return new Response(null, { status: 204 });
};
