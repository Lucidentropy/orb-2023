import { error, redirect, type RequestEvent } from '@sveltejs/kit';
import { ROLES, type Role, type User } from '$lib/types/auth';

/** Returns the signed-in user, or sends the visitor to log in and come back. */
export function requireUser(event: Pick<RequestEvent, 'locals' | 'url'>): User {
	const user = event.locals.user;
	if (!user) redirect(303, `/login?redirectTo=${encodeURIComponent(event.url.pathname + event.url.search)}`);
	return user;
}

export function hasRole(user: Pick<User, 'role'> | null, role: Role): boolean {
	return !!user && ROLES.indexOf(user.role) >= ROLES.indexOf(role);
}

/** Like requireUser, but also needs `role` or higher. */
export function requireRole(event: Pick<RequestEvent, 'locals' | 'url'>, role: Role): User {
	const user = requireUser(event);
	if (!hasRole(user, role)) error(403, 'Forbidden');
	return user;
}

/** Only same-site paths are allowed after login, so the redirect can't send people elsewhere. */
export function safeRedirectPath(value: string | null | undefined, fallback = '/account'): string {
	if (!value || !value.startsWith('/') || value.startsWith('//') || value.startsWith('/\\')) return fallback;
	return value;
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
