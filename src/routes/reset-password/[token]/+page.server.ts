import { fail, redirect } from '@sveltejs/kit';
import { clientMeta } from '$lib/server/auth/guards';
import { hashPassword, passwordProblem } from '$lib/server/auth/password';
import {
	createSession,
	invalidateUserSessions,
	setSessionCookie
} from '$lib/server/auth/session';
import { consumeEmailToken, peekEmailToken } from '$lib/server/auth/tokens';
import { markEmailVerified, setPasswordHash } from '$lib/server/auth/users';

export const load = async ({ params }) => ({
	layoutType: 'fullWidth',
	valid: (await peekEmailToken(params.token, 'reset')) !== null
});

export const actions = {
	default: async (event) => {
		const form = await event.request.formData();
		const password = form.get('password');
		const problem = passwordProblem(password);
		if (problem) return fail(400, { message: problem });
		if (password !== form.get('confirm')) return fail(400, { message: "The passwords don't match." });

		const token = await consumeEmailToken(event.params.token, 'reset');
		if (!token) return fail(400, { message: 'This reset link has expired or was already used.' });

		await setPasswordHash(token.userId, await hashPassword(password as string));
		// Following the emailed link proves they own the address.
		await markEmailVerified(token.userId, token.email);
		await invalidateUserSessions(token.userId);

		const { token: sessionToken, session } = await createSession(token.userId, clientMeta(event));
		setSessionCookie(event.cookies, sessionToken, session.expiresAt);
		redirect(303, '/account?reset=1');
	}
};
