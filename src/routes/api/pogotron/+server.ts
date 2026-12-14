import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { activeClips, reportFailure } from '$lib/server/pogotron';
import { rateLimiter } from '$lib/server/rateLimit';

const withinLimit = rateLimiter(20, 60 * 60 * 1000);

export const GET: RequestHandler = async () => {
	return json(await activeClips(), { headers: { 'cache-control': 'public, max-age=300' } });
};

/** The player reports a clip whose every source answered 403 or 404. */
export const POST: RequestHandler = async ({ request, getClientAddress }) => {
	// Caddy forwards the visitor's address; without it every report would come from the proxy.
	const ip = request.headers.get('x-forwarded-for')?.split(',')[0].trim() || getClientAddress();
	if (!withinLimit(ip)) return new Response(null, { status: 429 });
	let body: Record<string, unknown>;
	try {
		body = await request.json();
	} catch {
		return new Response(null, { status: 400 });
	}
	const status = Number(body.status);
	if (typeof body.domain !== 'string' || typeof body.token !== 'string' || (status !== 403 && status !== 404)) {
		return new Response(null, { status: 400 });
	}
	await reportFailure(body.domain, body.token, status, ip);
	return new Response(null, { status: 204 });
};
