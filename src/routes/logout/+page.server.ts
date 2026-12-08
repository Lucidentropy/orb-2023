import { redirect } from '@sveltejs/kit';
import { deleteSessionCookie, invalidateSession } from '$lib/server/auth/session';

// Logging out is a form POST, so a link or prefetch can't sign anyone out.
export const load = () => redirect(303, '/');

export const actions = {
	default: async ({ locals, cookies }) => {
		if (locals.session) await invalidateSession(locals.session.id);
		deleteSessionCookie(cookies);
		redirect(303, '/');
	}
};
