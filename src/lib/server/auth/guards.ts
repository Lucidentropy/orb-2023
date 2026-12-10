import { error, redirect, type RequestEvent } from '@sveltejs/kit';
import { roleAtLeast, type Role, type User } from '$lib/types/auth';

/** Returns the signed-in user, or sends the visitor to log in and come back. */
export function requireUser(event: Pick<RequestEvent, 'locals' | 'url'>): User {
	const user = event.locals.user;
	if (!user) redirect(303, `/login?redirectTo=${encodeURIComponent(event.url.pathname + event.url.search)}`);
	return user;
}

export function hasRole(user: Pick<User, 'role'> | null, role: Role): boolean {
	return roleAtLeast(user?.role, role);
}

/** Like requireUser, but also needs `role` or higher. */
export function requireRole(event: Pick<RequestEvent, 'locals' | 'url'>, role: Role): User {
	const user = requireUser(event);
	if (!hasRole(user, role)) error(403, 'Forbidden');
	return user;
}

/** Only same-site paths are allowed after login, so the redirect can't send people elsewhere. */
export function safeRedirectPath(value: string | null | undefined, fallback = '/'): string {
	if (!value?.startsWith('/') || value.startsWith('//') || /[\\\p{Cc}]/u.test(value)) return fallback;
	try {
		const url = new URL(value, 'https://site.invalid');
		return url.origin === 'https://site.invalid' && !url.pathname.startsWith('//')
			? url.pathname + url.search + url.hash : fallback;
	} catch {
		return fallback;
	}
}

/** A same-site URL that opens the account modal on `tab`, optionally showing a notice. */
export function accountUrl(path: string, tab: 'account' | 'profile' = 'account', notice?: string): string {
	const url = new URL(safeRedirectPath(path), 'http://x');
	url.searchParams.delete('notice');
	if (notice) url.searchParams.set('notice', notice);
	return `${url.pathname}${url.search}#${tab === 'account' ? 'account' : `account-${tab}`}`;
}

export function recentSignIn(session: { createdAt: Date } | null): boolean {
	return !!session && Date.now() - session.createdAt.getTime() < 10 * 60 * 1000;
}

export function clientMeta(event: Pick<RequestEvent, 'getClientAddress' | 'request'>): {
	ip: string | null;
	userAgent: string | null;
} {
	let ip: string | null = null;
	try {
		ip = event.getClientAddress();
	} catch {
		ip = null;
	}
	return { ip, userAgent: event.request.headers.get('user-agent') };
}
