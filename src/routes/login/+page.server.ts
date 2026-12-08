import { fail, redirect } from '@sveltejs/kit';
import { env } from '$env/dynamic/private';
import { clientMeta, safeRedirectPath } from '$lib/server/auth/guards';
import { hashPassword, verifyPassword } from '$lib/server/auth/password';
import { loginByEmail, loginByIp } from '$lib/server/auth/rateLimit';
import { createSession, setSessionCookie } from '$lib/server/auth/session';
import { getUserByEmail, normalizeEmail } from '$lib/server/auth/users';

const ERRORS: Record<string, string> = {
	discord_failed: "Discord sign-in didn't go through. Try again.",
	discord_email_taken:
		'An account already uses the email on that Discord account. Log in with your password, then link Discord from your account page.',
	discord_linked_elsewhere: 'That Discord account is already linked to a different Orb account.'
};

// Checked against when the email is unknown, so a miss takes as long as a wrong password.
let dummyHash: Promise<string> | null = null;

export const load = ({ locals, url }) => {
	if (locals.user) redirect(303, safeRedirectPath(url.searchParams.get('redirectTo')));
	return {
		discordEnabled: !!(env.DISCORD_CLIENT_ID && env.DISCORD_CLIENT_SECRET),
		error: ERRORS[url.searchParams.get('error') ?? ''] ?? null
	};
};

export const actions = {
	default: async (event) => {
		const form = await event.request.formData();
		const email = normalizeEmail(form.get('email'));
		const password = form.get('password');
		const meta = clientMeta(event);

		if (!email || typeof password !== 'string' || !password)
			return fail(400, { email: String(form.get('email') ?? ''), message: 'Enter your email and password.' });
		if (!loginByIp(meta.ip ?? 'unknown') || !loginByEmail(email))
			return fail(429, { email, message: 'Too many attempts. Wait a few minutes and try again.' });

		const user = await getUserByEmail(email);
		const valid = user?.passwordHash
			? await verifyPassword(user.passwordHash, password)
			: await verifyPassword(await (dummyHash ??= hashPassword('not a real password')), password);
		if (!user || !valid) return fail(400, { email, message: "That email and password don't match." });

		const { token, session } = await createSession(user.id, meta);
		setSessionCookie(event.cookies, token, session.expiresAt);
		redirect(303, safeRedirectPath(event.url.searchParams.get('redirectTo')));
	}
};
