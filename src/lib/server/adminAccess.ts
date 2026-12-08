// Admin pages are for the maintainer's own machine, and for signed-in admins (checked in hooks).
import type { RequestEvent } from '@sveltejs/kit';
import { navItems } from '$lib/data/nav/navItems';

const LOOPBACK = new Set(['127.0.0.1', '::1', '::ffff:127.0.0.1']);

// Caddy and similar proxies add one of these, so a visitor coming through the proxy, whose
// connection also arrives from this machine, is never taken for a local request.
const PROXY_HEADERS = ['x-forwarded-for', 'forwarded', 'x-real-ip', 'cf-connecting-ip'];

// Everything under /admin, plus the pages in the nav's dev-only group; their APIs live under /api/<page>.
const ADMIN_PATHS = [
	'/admin',
	'/api/admin',
	...navItems
		.filter((item) => item.devOnly)
		.flatMap((item) => item.subItems ?? [])
		.flatMap((item) => (item.url ? [item.url, `/api${item.url}`] : []))
];

/** True when the request was made on the machine running the server, not through the proxy. */
export function isLocalRequest(event: Pick<RequestEvent, 'request' | 'getClientAddress'>): boolean {
	if (PROXY_HEADERS.some((header) => event.request.headers.has(header))) return false;
	try {
		return LOOPBACK.has(event.getClientAddress());
	} catch {
		return false;
	}
}

export function isAdminPath(pathname: string): boolean {
	return ADMIN_PATHS.some((path) => pathname === path || pathname.startsWith(`${path}/`));
}
