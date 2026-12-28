import { jsonObject } from '$lib/server/inputs';
import { notFound } from '$lib/server/notFound';
import { orbotContext } from '$lib/server/orbot/client';
import { allowed, answer, OFFLINE, refuse } from '$lib/server/orbot/relayApi';
import { askedTickets, askReporter, ticketConversation } from '$lib/server/orbot/tickets';
import { rateLimiter } from '$lib/server/rateLimit';

const canRead = rateLimiter(100, 10 * 60 * 1000);
const canAsk = rateLimiter(10, 10 * 60 * 1000);

const isId = (value: unknown): value is number =>
	Number.isSafeInteger(value) && (value as number) > 0 && (value as number) < 2 ** 31;

/** The questions and answers about one report with `?id=`, or else the open reports that have any. */
export const GET = async (event) => {
	if (!(await allowed(event))) return notFound(event);
	if (!canRead('tickets')) return refuse('Too many reads for now.', 429);
	const asked = event.url.searchParams.get('id');
	if (asked === null) return answer({ tickets: await askedTickets() });
	const id = Number(asked);
	if (!isId(id)) return refuse('Bad id.', 400);
	const ctx = orbotContext();
	return ctx ? answer(await ticketConversation(ctx, id)) : refuse(OFFLINE, 503);
};

/** Asks whoever sent report `id` the question in `text`. */
export const POST = async (event) => {
	if (!(await allowed(event))) return notFound(event);
	const { id, text } = await jsonObject(event.request);
	if (!isId(id) || typeof text !== 'string') return refuse('Needs an id and text.', 400);
	if (!canAsk('tickets')) return refuse('Too many questions for now.', 429);
	const ctx = orbotContext();
	return ctx ? answer(await askReporter(ctx, id, text)) : refuse(OFFLINE, 503);
};
