// Signed-in admins have access. Local read access can be enabled explicitly in development.
import { dev } from '$app/environment';
import { env } from '$env/dynamic/private';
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
		.filter((item) => !item.publicPage)
		.flatMap((item) => (item.url ? [item.url, `/api${item.url}`] : []))
];

/** True when the request was made on the machine running the server, not through the proxy. */
export function isLocalRequest(event: Pick<RequestEvent, 'request' | 'getClientAddress'>): boolean {
	return env.LOCAL_ADMIN === 'on' && isLocalhostRequest(event);
}

/** Like isLocalRequest, without needing LOCAL_ADMIN: for pages that are only unfinished, not private. */
export function isLocalhostRequest(event: Pick<RequestEvent, 'request' | 'getClientAddress'>): boolean {
	if (!dev) return false;
	if (PROXY_HEADERS.some((header) => event.request.headers.has(header))) return false;
	try {
		return LOOPBACK.has(event.getClientAddress());
	} catch {
		return false;
	}
}

// Nav links marked localOnly. /api/games hands out game tokens, and its only game is local-only for now.
const LOCAL_PATHS = [
	'/api/games',
	...navItems
		.flatMap((item) => item.subItems ?? [])
		.filter((item) => item.localOnly)
		.flatMap((item) => (item.url ? [item.url, `/api${item.url}`] : []))
];

const matchesPath = (paths: string[], pathname: string) =>
	paths.some((path) => pathname === path || pathname.startsWith(`${path}/`));

export function isAdminPath(pathname: string): boolean {
	return matchesPath(ADMIN_PATHS, pathname);
}

export function isLocalOnlyPath(pathname: string): boolean {
	return matchesPath(LOCAL_PATHS, pathname);
}
