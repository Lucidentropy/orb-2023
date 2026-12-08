import { fail, redirect } from '@sveltejs/kit';
import { completeSignIn } from '$lib/server/auth/challenge';
import { accountUrl } from '$lib/server/auth/guards';
import { hashPassword, passwordProblem } from '$lib/server/auth/password';
import { invalidateUserSessions } from '$lib/server/auth/session';
import { consumeEmailToken, peekEmailToken } from '$lib/server/auth/tokens';
import { audit } from '$lib/server/audit';
import { getUserById, markEmailVerified, setPasswordHash } from '$lib/server/auth/users';
import { emailEnabled } from '$lib/server/email/send';

export const load = async ({ params }) => {
	if (!emailEnabled()) redirect(303, '/login');
	return { layoutType: 'fullWidth', valid: (await peekEmailToken(params.token, 'reset')) !== null };
};

export const actions = {
	default: async (event) => {
		if (!emailEnabled()) return fail(403, { message: 'Email sign-in is turned off. Use Discord or Battle.net.' });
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

		const user = await getUserById(token.userId);
		if (user) await audit(event, { action: 'password_reset', actor: { id: user.id, displayName: user.displayName } });
		await completeSignIn(event, token.userId, accountUrl('/', 'account', 'reset'), 'reset');
	}
};
