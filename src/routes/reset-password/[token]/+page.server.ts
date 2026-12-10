import { fail, redirect } from '@sveltejs/kit';
import { completeSignIn } from '$lib/server/auth/challenge';
import { accountUrl } from '$lib/server/auth/guards';
import { passwordProblem } from '$lib/server/auth/password';
import { resetPassword, peekEmailToken } from '$lib/server/auth/tokens';
import { audit } from '$lib/server/audit';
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

		const user = await resetPassword(event.params.token, password as string);
		if (!user) return fail(400, { message: 'This reset link is no longer valid.' });
		await audit(event, { action: 'password_reset', actor: user });
		await completeSignIn(event, user, accountUrl('/', 'account', 'reset'), 'reset');
	}
};
