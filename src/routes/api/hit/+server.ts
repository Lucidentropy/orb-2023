import type { RequestHandler } from './$types';
import { recordHit } from '$lib/server/analytics';
import { rateLimiter } from '$lib/server/rateLimit';

// Well above anyone clicking through pages, so only scripted floods get turned away.
const withinLimit = rateLimiter(30, 60 * 1000);

export const POST: RequestHandler = async ({ request, url, getClientAddress }) => {
	// Caddy forwards the visitor's address; without it every hit would come from the proxy.
	const forwarded = request.headers.get('x-forwarded-for')?.split(',')[0].trim();
	const ip = forwarded || getClientAddress();
	if (!withinLimit(ip)) return new Response(null, { status: 429 });

	let body: Record<string, unknown>;
	try {
		body = await request.json();
	} catch {
		return new Response(null, { status: 400 });
	}

	await recordHit({
		path: String(body.path ?? ''),
		title: String(body.title ?? ''),
		referrer: String(body.referrer ?? ''),
		width: Number(body.width) || 0,
		language: String(body.language ?? ''),
		entry: body.entry === true,
		returning: typeof body.returning === 'boolean' ? body.returning : null,
		host: url.host,
		ip,
		userAgent: request.headers.get('user-agent') ?? ''
	});

	return new Response(null, { status: 204 });
};
