import { fail, redirect } from '@sveltejs/kit';
import { audit } from '$lib/server/audit';
import { completeSignIn } from '$lib/server/auth/challenge';
import { battleNetEnabled, discordEnabled, steamEnabled } from '$lib/server/auth/providers';
import { clientMeta, safeRedirectPath } from '$lib/server/auth/guards';
import { randomBytes } from 'node:crypto';
import { hashPassword, verifyLoginPassword } from '$lib/server/auth/password';
import { loginByEmail, loginByIp } from '$lib/server/auth/rateLimit';
import { getUserByEmail, normalizeEmail } from '$lib/server/auth/users';

const ERRORS: Record<string, string> = {
	discord_failed: "Discord sign-in didn't go through. Try again.",
	discord_email_taken:
		'An account already uses the email on that Discord account. Log in with your password, then link Discord from your account page.',
	discord_linked_elsewhere: 'That Discord account is already linked to a different Orb account.',
	steam_failed: "Steam sign-in didn't go through. Try again.",
	battlenet_failed: "Battle.net sign-in didn't go through. Try again.",
	account_disabled: "This account has been disabled. Ask an admin in the Discord if you think that's a mistake.",
	two_step_expired: 'That took too long. Log in again.'
};

// Checked against when the email is unknown, so a miss takes as long as a wrong password.
let dummyHash: Promise<string> | null = null;
function timingHash() {
	return dummyHash ??= hashPassword(randomBytes(32).toString('hex'));
}

export const load = ({ locals, url }) => {
	if (locals.user && !locals.user.anonymous) redirect(303, safeRedirectPath(url.searchParams.get('redirectTo')));
	return {
		discordEnabled: discordEnabled(),
		battleNetEnabled: battleNetEnabled(),
		steamEnabled: steamEnabled(),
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
		const valid = await verifyLoginPassword(user?.passwordHash ?? null, password, timingHash);
		if (!user || !valid) {
			await audit(event, {
				action: 'sign_in_failed',
				actor: user ? { id: user.id, displayName: user.displayName } : null,
				details: { method: 'password', ...(user ? {} : { email }) }
			});
			return fail(400, { email, message: "That email and password don't match." });
		}

		await completeSignIn(event, user, safeRedirectPath(event.url.searchParams.get('redirectTo')), 'password');
	}
};
