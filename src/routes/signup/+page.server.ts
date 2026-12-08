import { fail, redirect } from '@sveltejs/kit';
import { sendVerificationEmail } from '$lib/server/auth/emails';
import { clientMeta } from '$lib/server/auth/guards';
import { hashPassword, passwordProblem } from '$lib/server/auth/password';
import { signupByIp } from '$lib/server/auth/rateLimit';
import { createSession, setSessionCookie } from '$lib/server/auth/session';
import {
	DISPLAY_NAME_RULES,
	createUser,
	getUserByEmail,
	isDisplayNameTaken,
	normalizeEmail,
	validDisplayName
} from '$lib/server/auth/users';

export const load = ({ locals }) => {
	if (locals.user) redirect(303, '/account');
	return { layoutType: 'fullWidth' };
};

export const actions = {
	default: async (event) => {
		const form = await event.request.formData();
		const values = {
			displayName: String(form.get('displayName') ?? ''),
			email: String(form.get('email') ?? '')
		};
		const displayName = validDisplayName(form.get('displayName'));
		const email = normalizeEmail(form.get('email'));
		const password = form.get('password');
		const meta = clientMeta(event);

		if (!displayName) return fail(400, { ...values, message: `Display names are ${DISPLAY_NAME_RULES}.` });
		if (!email) return fail(400, { ...values, message: "That email address doesn't look right." });
		const problem = passwordProblem(password);
		if (problem) return fail(400, { ...values, message: problem });
		if (password !== form.get('confirm')) return fail(400, { ...values, message: "The passwords don't match." });
		if (!signupByIp(meta.ip ?? 'unknown'))
			return fail(429, { ...values, message: 'Too many sign-ups from here. Try again later.' });

		if (await isDisplayNameTaken(displayName))
			return fail(400, { ...values, message: 'That display name is taken.' });
		if (await getUserByEmail(email))
			return fail(400, {
				...values,
				message: 'An account already uses that email. Try logging in or resetting your password.'
			});

		const user = await createUser({
			displayName,
			email,
			passwordHash: await hashPassword(password as string)
		});
		await sendVerificationEmail(user, event.url.origin);

		const { token, session } = await createSession(user.id, meta);
		setSessionCookie(event.cookies, token, session.expiresAt);
		redirect(303, '/account?welcome=1');
	}
};
