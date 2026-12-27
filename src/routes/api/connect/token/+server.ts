import { json } from '@sveltejs/kit';
import { tradeCode, tradeRefresh } from '$lib/server/auth/connector';
import { clientMeta } from '$lib/server/auth/guards';
import { rateLimiter } from '$lib/server/rateLimit';

const withinLimit = rateLimiter(120, 15 * 60_000);
const headers = { 'cache-control': 'no-store' };
const refuse = (error: string, status = 400) => json({ error }, { status, headers });

/** Gives Claude its tokens for a code from /connect, or new ones for a refresh token. */
export const POST = async (event) => {
	if (!withinLimit(clientMeta(event).ip ?? 'unknown')) return refuse('slow_down', 429);
	const form = await event.request.formData().catch(() => null);
	const sent = (name: string) => {
		const value = form?.get(name);
		return typeof value === 'string' ? value : '';
	};
	const clientId = sent('client_id');
	const kind = sent('grant_type');
	if (!clientId) return refuse('invalid_request');
	if (kind !== 'authorization_code' && kind !== 'refresh_token')
		return refuse('unsupported_grant_type');
	const tokens = await (kind === 'refresh_token'
		? tradeRefresh(sent('refresh_token'), clientId)
		: tradeCode(sent('code'), clientId, sent('code_verifier')));
	return tokens ? json(tokens, { headers }) : refuse('invalid_grant');
};
