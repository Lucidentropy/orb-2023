import { fail, redirect } from '@sveltejs/kit';
import { sql } from '$lib/server/db';
import { audit } from '$lib/server/audit';
import { sendVerificationEmail } from '$lib/server/auth/emails';
import { accountUrl, clientMeta } from '$lib/server/auth/guards';
import { hashPassword, passwordProblem } from '$lib/server/auth/password';
import { signupByIp } from '$lib/server/auth/rateLimit';
import { emailEnabled } from '$lib/server/email/send';
import { createSession, setSessionCookie } from '$lib/server/auth/session';
import {
	DISPLAY_NAME_RULES,
	createUser,
	getUserByEmail,
	isDisplayNameTaken,
	normalizeEmail,
	upgradeGuestUser,
	validDisplayName
} from '$lib/server/auth/users';

export const load = ({ locals }) => {
	if (locals.user && !locals.user.anonymous) redirect(303, accountUrl('/'));
	return { layoutType: 'fullWidth' };
};

export const actions = {
	default: async (event) => {
		if (!emailEnabled()) return fail(403, { displayName: '', email: '', message: 'Email services are not available.' });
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

		if (await isDisplayNameTaken(displayName, event.locals.user?.anonymous ? event.locals.user.id : undefined))
			return fail(400, { ...values, message: 'That display name is taken.' });
		if (await getUserByEmail(email))
			return fail(400, {
				...values,
				message: 'An account already uses that email. Try logging in or resetting your password.'
			});

		const passwordHash = await hashPassword(password as string);
		const guest = event.locals.user?.anonymous ? event.locals.user : null;
		const result = await sql.begin(async (tx) => {
			const user = guest
				? await upgradeGuestUser(guest.id, { displayName, email, passwordHash }, tx)
				: await createUser({ displayName, email, passwordHash }, tx);
			return { user, ...await createSession(user.id, meta, tx) };
		}).catch((err) => {
			if (err.code === '23505') return null;
			throw err;
		});
		if (!result) return fail(409, { ...values, message: 'That email or display name is already in use.' });
		const { user, token, session } = result;
		setSessionCookie(event.cookies, token, session.expiresAt);
		await audit(event, { action: 'sign_up', actor: { id: user.id, displayName: user.displayName }, details: { via: 'email', ...(guest ? { fromGuest: true } : {}) } });

		try { await sendVerificationEmail(user, event.url.origin); }
		catch { redirect(303, accountUrl('/', 'account', 'verification_failed')); }
		redirect(303, accountUrl('/', 'account', 'welcome'));
	}
};
