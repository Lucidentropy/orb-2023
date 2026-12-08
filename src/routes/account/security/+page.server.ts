import { fail } from '@sveltejs/kit';
import { sendPasswordResetEmail } from '$lib/server/auth/emails';
import { requireUser } from '$lib/server/auth/guards';
import { hashPassword, passwordProblem, verifyPassword } from '$lib/server/auth/password';
import { emailByAddress } from '$lib/server/auth/rateLimit';
import {
	invalidateSession,
	invalidateUserSessions,
	listUserSessions
} from '$lib/server/auth/session';
import { getUserById, setPasswordHash } from '$lib/server/auth/users';

export const load = async (event) => {
	const user = requireUser(event);
	const sessions = await listUserSessions(user.id);
	return {
		sessions: sessions.map((s) => ({
			id: s.id,
			current: s.id === event.locals.session?.id,
			createdAt: s.createdAt,
			lastSeenAt: s.lastSeenAt,
			ip: s.ip,
			userAgent: s.userAgent
		}))
	};
};

export const actions = {
	password: async (event) => {
		const user = requireUser(event);
		const form = await event.request.formData();
		const current = form.get('current');
		const password = form.get('password');

		const full = await getUserById(user.id);
		if (!full?.passwordHash) return fail(400, { passwordError: "This account doesn't have a password yet." });
		if (typeof current !== 'string' || !(await verifyPassword(full.passwordHash, current)))
			return fail(400, { passwordError: 'Your current password is wrong.' });
		const problem = passwordProblem(password);
		if (problem) return fail(400, { passwordError: problem });
		if (password !== form.get('confirm')) return fail(400, { passwordError: "The new passwords don't match." });

		await setPasswordHash(user.id, await hashPassword(password as string));
		await invalidateUserSessions(user.id, event.locals.session?.id);
		return { passwordSaved: true };
	},

	// Accounts made through Discord set their first password through the emailed reset link.
	setPassword: async (event) => {
		const user = requireUser(event);
		if (!user.email) return fail(400, { passwordError: 'Add an email to your account first.' });
		if (!emailByAddress(user.email)) return fail(429, { passwordError: 'Too many emails sent. Try again in an hour.' });
		await sendPasswordResetEmail(user, event.url.origin);
		return { setLinkSent: true };
	},

	revoke: async (event) => {
		const user = requireUser(event);
		const form = await event.request.formData();
		const id = String(form.get('id') ?? '');
		const owned = (await listUserSessions(user.id)).some((s) => s.id === id);
		if (owned && id !== event.locals.session?.id) await invalidateSession(id);
		return {};
	},

	revokeOthers: async (event) => {
		const user = requireUser(event);
		await invalidateUserSessions(user.id, event.locals.session?.id);
		return { revokedOthers: true };
	}
};
