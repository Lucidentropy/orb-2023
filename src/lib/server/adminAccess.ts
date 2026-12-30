// Signed-in admins have access. Local read access can be enabled explicitly in development.
import { dev } from '$app/environment';
import { env } from '$env/dynamic/private';
import type { RequestEvent } from '@sveltejs/kit';
import { DASHBOARD_TABS } from '$lib/data/admin/dashboard';
import { navItems } from '$lib/data/nav/navItems';
import type { Permission } from '$lib/types/auth';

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

// Nav links marked localOnly.
const LOCAL_PATHS = [
	...navItems
		.flatMap((item) => item.subItems ?? [])
		.filter((item) => item.localOnly)
		.flatMap((item) => (item.url ? [item.url, `/api${item.url}`] : []))
];

// Nav links that need a permission, with their APIs. Orbital Velocity's title screen is open to
// everyone, but not its APIs or /api/games, which hands out the tokens to play it.
const PERMISSION_PATHS: [string, Permission][] = [
	['/api/games', 'ov.play'],
	['/api/orbital-velocity', 'ov.play'],
	...navItems
		.flatMap((item) => item.subItems ?? [])
		.flatMap((item): [string, Permission][] =>
			item.url && item.permission
				? [
						[item.url, item.permission],
						[`/api${item.url}`, item.permission]
					]
				: []
		)
];

// Open to everyone even though a path above covers them.
const OPEN_PATHS = ['/api/orbital-velocity/online', '/api/orbital-velocity/stories'];

const matchesPath = (paths: string[], pathname: string) =>
	paths.some((path) => pathname === path || pathname.startsWith(`${path}/`));

/** The permission a page or API needs beyond being signed in, if any. */
export function pathPermission(pathname: string): Permission | null {
	if (OPEN_PATHS.includes(pathname)) return null;
	return PERMISSION_PATHS.find(([path]) => matchesPath([path], pathname))?.[1] ?? null;
}

const OWNER_PATHS = DASHBOARD_TABS.filter((tab) => tab.ownerOnly).map((tab) => tab.href);

/** True for the site's owner, and for local requests with LOCAL_ADMIN on. */
export function isOwner(
	event: Pick<RequestEvent, 'locals' | 'request' | 'getClientAddress'>
): boolean {
	return event.locals.user?.role === 'owner' || isLocalRequest(event);
}

export function isOwnerPath(pathname: string): boolean {
	return matchesPath(OWNER_PATHS, pathname);
}

export function isAdminPath(pathname: string): boolean {
	return matchesPath(ADMIN_PATHS, pathname);
}

export function isLocalOnlyPath(pathname: string): boolean {
	return matchesPath(LOCAL_PATHS, pathname);
}
