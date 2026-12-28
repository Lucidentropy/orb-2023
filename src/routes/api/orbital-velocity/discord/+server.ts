import { json } from '@sveltejs/kit';
import { jsonObject } from '$lib/server/inputs';
import { chooseNews, newsChoice } from '$lib/server/orbot/news';
import { rateLimiter } from '$lib/server/rateLimit';

const withinLimit = rateLimiter(30, 60_000);

/** Whether the player has Discord linked, and whether they asked for the game's news there. */
export const GET = async ({ locals }) =>
	json(locals.user ? await newsChoice(locals.user.id) : { linked: false, news: false });

/** Turns the news on or off for them. */
export const PUT = async ({ locals, request }) => {
	const { user } = locals;
	if (!user) return json({ message: 'Not signed in.' }, { status: 401 });
	if (!withinLimit(user.id)) return json({ message: 'Too many changes.' }, { status: 429 });
	const { news } = await jsonObject(request);
	if (typeof news !== 'boolean') return json({ message: 'Needs news on or off.' }, { status: 400 });
	const { linked } = await newsChoice(user.id);
	if (news && !linked)
		return json({ message: 'Link Discord to your account first.' }, { status: 409 });
	await chooseNews(user.id, news);
	return json({ linked, news });
};
