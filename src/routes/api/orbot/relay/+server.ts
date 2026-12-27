import { json, type RequestEvent } from '@sveltejs/kit';
import { jsonObject } from '$lib/server/inputs';
import { notFound } from '$lib/server/notFound';
import { orbotContext } from '$lib/server/orbot/client';
import {
	liveVersion,
	relayHistory,
	relayKeyValid,
	relayNotes,
	relayPost
} from '$lib/server/orbot/relay';
import { rateLimiter } from '$lib/server/rateLimit';
import type { RelayRefusal } from '$lib/types/orbotRelay';

const SNOWFLAKE = /^\d{17,20}$/;
const DAY_MS = 24 * 60 * 60 * 1000;
const MAX_MESSAGES = 500;
const canRead = rateLimiter(60, 10 * 60 * 1000);
const canPost = rateLimiter(20, 10 * 60 * 1000);

const NO_STORE = { 'cache-control': 'no-store' };
const refuse = (message: string, status: number) =>
	json({ message }, { status, headers: NO_STORE });

const isRefusal = (result: object): result is RelayRefusal => 'refused' in result;

function answer(result: object) {
	return isRefusal(result)
		? refuse(result.refused, result.status)
		: json(result, { headers: NO_STORE });
}

function allowed(event: RequestEvent): Promise<boolean> {
	return relayKeyValid(event.request.headers.get('authorization'));
}

/** An optional message or thread ID: null when absent, undefined when it isn't one. */
function snowflake(value: unknown): string | null | undefined {
	if (value === null || value === undefined) return null;
	return typeof value === 'string' && SNOWFLAKE.test(value) ? value : undefined;
}

/** Recent messages in the relay's channel, or with `?status` just whether it's up and the live game version. */
export const GET = async (event) => {
	if (!(await allowed(event))) return notFound(event);
	const ctx = orbotContext();
	const params = event.url.searchParams;
	if (params.has('status')) return answer({ version: liveVersion, online: !!ctx });
	if (!canRead('relay')) return refuse('Too many reads for now.', 429);
	if (!ctx) return refuse("Orbot isn't online on this copy of the site.", 503);
	const before = snowflake(params.get('before'));
	const thread = snowflake(params.get('thread'));
	const since = params.has('since') ? Date.parse(params.get('since')!) : Date.now() - DAY_MS;
	const limit = Number(params.get('limit') ?? 100);
	if (before === undefined || thread === undefined || Number.isNaN(since))
		return refuse('Bad before, thread or since.', 400);
	if (!Number.isInteger(limit) || limit < 1 || limit > MAX_MESSAGES)
		return refuse(`The limit is 1 to ${MAX_MESSAGES}.`, 400);
	return answer(await relayHistory(ctx, { since, limit, before, thread }));
};

/** Posts `text` as Orbot, or as the change notes of `version` when that's given. */
export const POST = async (event) => {
	if (!(await allowed(event))) return notFound(event);
	const body = await jsonObject(event.request);
	const replyTo = snowflake(body.replyTo);
	const thread = snowflake(body.thread);
	if (typeof body.text !== 'string' || replyTo === undefined || thread === undefined)
		return refuse('Needs text, and replyTo and thread must be IDs.', 400);
	if (!canPost('relay')) return refuse('Too many posts for now.', 429);
	const ctx = orbotContext();
	if (!ctx) return refuse("Orbot isn't online on this copy of the site.", 503);
	return answer(
		body.version === undefined
			? await relayPost(ctx, { text: body.text, replyTo, thread })
			: await relayNotes(ctx, String(body.version), body.text)
	);
};
