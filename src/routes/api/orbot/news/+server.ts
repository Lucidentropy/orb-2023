import { jsonObject } from '$lib/server/inputs';
import { notFound } from '$lib/server/notFound';
import { orbotContext } from '$lib/server/orbot/client';
import { newsSummary, sendNews } from '$lib/server/orbot/news';
import { allowed, answer, OFFLINE, refuse } from '$lib/server/orbot/relayApi';

/** How many people get the news, and when it last went out. */
export const GET = async (event) => {
	if (!(await allowed(event))) return notFound(event);
	return answer(await newsSummary());
};

/** Sends `text` to everyone who asked for the news. */
export const POST = async (event) => {
	if (!(await allowed(event))) return notFound(event);
	const { text } = await jsonObject(event.request);
	if (typeof text !== 'string') return refuse('Needs text.', 400);
	const ctx = orbotContext();
	return ctx ? answer(await sendNews(ctx, text)) : refuse(OFFLINE, 503);
};
