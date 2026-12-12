import type { RequestEvent } from '@sveltejs/kit';

// No route matches this, so asking for it gets the same answer as any missing page.
const MISSING_PATH = '/__missing__';

/**
 * Answers exactly as an address with nothing behind it would, with the site's own 404 page. Use it
 * to hide a page or endpoint, not error(404), which a hook or +server file turns into SvelteKit's
 * plain fallback page and so gives away that something is there.
 */
export async function notFound(event: RequestEvent): Promise<Response> {
	const forwarded = new Headers(event.request.headers);
	for (const name of ['content-length', 'content-type', 'transfer-encoding'])
		forwarded.delete(name);
	const res = await event.fetch(MISSING_PATH + event.url.search, {
		method: event.request.method === 'HEAD' ? 'HEAD' : 'GET',
		headers: forwarded
	});
	const headers = new Headers(res.headers);
	headers.delete('content-length');
	if (!headers.get('content-type')?.startsWith('text/html')) {
		return new Response(res.body, { status: 404, headers });
	}
	// The page writes its own address into og:url, so put the real one back.
	const html = (await res.text()).replaceAll(
		event.url.origin + MISSING_PATH,
		event.url.origin + event.url.pathname
	);
	return new Response(html, { status: 404, headers });
}
