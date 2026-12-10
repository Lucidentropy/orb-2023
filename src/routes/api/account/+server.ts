import { error, json, type RequestEvent } from '@sveltejs/kit';
import { audit } from '$lib/server/audit';
import { sendPasswordResetEmail, sendVerificationEmail } from '$lib/server/auth/emails';
import { emailEnabled } from '$lib/server/email/send';
import { clientMeta } from '$lib/server/auth/guards';
import { battleNetEnabled, discordEnabled, steamEnabled } from '$lib/server/auth/providers';
import { hashPassword, passwordProblem, verifyPassword } from '$lib/server/auth/password';
import { emailByAddress, emailByIp, twoStepByUser } from '$lib/server/auth/rateLimit';
import {
	deleteSessionCookie,
	invalidateSession,
	invalidateUserSessions,
	listUserSessions
} from '$lib/server/auth/session';
import {
	DISPLAY_NAME_RULES,
	deleteUser,
	getLinkedAccounts,
	getUserById,
	isDisplayNameTaken,
	normalizeEmail,
	setUnconfirmedEmail,
	setPasswordHash,
	unlinkBattleNet,
	unlinkProvider,
	updateDisplayName,
	validDisplayName
} from '$lib/server/auth/users';
import {
	confirmTwoFactorSetup,
	disableTwoFactor,
	recoveryCodesLeft,
	regenerateRecoveryCodes,
	startTwoFactorSetup,
	verifySecondFactor
} from '$lib/server/auth/twoFactor';
import {
	countMemberCharacters,
	getProfileSettings,
	handleFor,
	saveProfileSettings
} from '$lib/server/members/profiles';
import type { AccountData } from '$lib/types/auth';

function currentUser(event: RequestEvent) {
	const user = event.locals.user;
	if (!user) error(401, 'Not signed in');
	return user;
}

function reply(ok: boolean, message: string, status = ok ? 200 : 400) {
	return json({ ok, message }, { status });
}

export const GET = async (event) => {
	const user = currentUser(event);
	const [sessions, linked, profile, characterCount] = await Promise.all([
		listUserSessions(user.id),
		getLinkedAccounts(user.id),
		getProfileSettings(user.id),
		countMemberCharacters(user.id)
	]);
	const data: AccountData = {
		displayName: user.displayName,
		email: user.email,
		emailVerified: user.emailVerified,
		hasPassword: user.hasPassword,
		anonymous: user.anonymous,
		role: user.role,
		createdAt: user.createdAt.toISOString(),
		discordEnabled: discordEnabled(),
		battleNetEnabled: battleNetEnabled(),
		steamEnabled: steamEnabled(),
		characterCount,
		handle: handleFor(user.displayName),
		profile,
		twoFactor: user.twoFactor,
		recoveryCodesLeft: user.twoFactor ? await recoveryCodesLeft(user.id) : 0,
		linked: linked.map((a) => ({ provider: a.provider, username: a.username })),
		sessions: sessions.map((s) => ({
			id: s.id,
			current: s.id === event.locals.session?.id,
			createdAt: s.createdAt.toISOString(),
			lastSeenAt: s.lastSeenAt.toISOString(),
			ip: s.ip,
			userAgent: s.userAgent
		}))
	};
	return json(data, { headers: { 'cache-control': 'no-store' } });
};

export const POST = async (event) => {
	const user = currentUser(event);
	const body = (await event.request.json().catch(() => ({}))) as Record<string, unknown>;

	const EMAIL_ACTIONS = ['addEmail', 'resendVerification', 'password', 'setPassword'];
	if (typeof body.action === 'string' && EMAIL_ACTIONS.includes(body.action) && !emailEnabled())
		return reply(false, 'Email and password sign-in are turned off on this site for now.', 403);

	switch (body.action) {
		case 'displayName': {
			const name = validDisplayName(body.displayName);
			if (!name) return reply(false, `Display names are ${DISPLAY_NAME_RULES}.`);
			if (await isDisplayNameTaken(name, user.id)) return reply(false, 'That display name is taken.');
			await updateDisplayName(user.id, name);
			return reply(true, 'Saved.');
		}

		case 'addEmail': {
			if (user.anonymous) return reply(false, 'Sign up first.');
			if (user.emailVerified) return reply(false, 'Your account already has a confirmed email.');
			const email = normalizeEmail(body.email);
			if (!email) return reply(false, "That doesn't look like an email address.");
			if (!emailByIp(clientMeta(event).ip ?? 'unknown') || !emailByAddress(email))
				return reply(false, 'Too many emails sent. Try again in an hour.', 429);
			const updated = await setUnconfirmedEmail(user.id, email);
			if (updated === 'taken') return reply(false, 'Another account already uses that email.');
			if (!updated) return reply(false, 'Your account already has a confirmed email.');
			await sendVerificationEmail(updated, event.url.origin);
			await audit(event, { action: 'email_added', details: { email } });
			return reply(true, `Check ${email} for a link to confirm it.`);
		}

		case 'resendVerification': {
			if (user.emailVerified || !user.email) return reply(true, 'Your email is already confirmed.');
			if (!emailByIp(clientMeta(event).ip ?? 'unknown') || !emailByAddress(user.email))
				return reply(false, 'Too many emails sent. Try again in an hour.', 429);
			await sendVerificationEmail(user, event.url.origin);
			return reply(true, `A new link is on its way to ${user.email}.`);
		}

		case 'password': {
			const full = await getUserById(user.id);
			if (!full?.passwordHash) return reply(false, "This account doesn't have a password yet.");
			if (typeof body.current !== 'string' || !(await verifyPassword(full.passwordHash, body.current)))
				return reply(false, 'Your current password is wrong.');
			const problem = passwordProblem(body.password);
			if (problem) return reply(false, problem);
			if (body.password !== body.confirm) return reply(false, "The new passwords don't match.");
			await setPasswordHash(user.id, await hashPassword(body.password as string));
			await invalidateUserSessions(user.id, event.locals.session?.id);
			await audit(event, { action: 'password_changed' });
			return reply(true, 'Password changed. Your other devices are signed out.');
		}

		// Accounts made through Discord set their first password through the emailed reset link.
		case 'setPassword': {
			if (!user.email) return reply(false, 'Add an email to your account first.');
			if (!emailByAddress(user.email)) return reply(false, 'Too many emails sent. Try again in an hour.', 429);
			await sendPasswordResetEmail(user, event.url.origin);
			await audit(event, { action: 'password_link_sent' });
			return reply(true, `Check ${user.email} for a link to set your password.`);
		}

		case 'revoke': {
			const id = String(body.id ?? '');
			const owned = (await listUserSessions(user.id)).some((s) => s.id === id);
			if (owned && id !== event.locals.session?.id) await invalidateSession(id);
			return reply(true, 'Signed out.');
		}

		case 'revokeOthers':
			await invalidateUserSessions(user.id, event.locals.session?.id);
			return reply(true, 'Every other device is signed out.');

		case 'unlinkDiscord':
			if (!(await unlinkProvider(user.id, 'discord')))
				return reply(false, 'Discord is your only way to sign in. Set a password first, then you can unlink it.');
			await audit(event, { action: 'provider_unlinked', details: { provider: 'discord' } });
			return reply(true, 'Discord is unlinked.');

		case 'profile':
			if (user.anonymous) return reply(false, 'Sign up first, then you can fill in a profile.');
			await saveProfileSettings(user.id, body);
			return reply(true, 'Profile saved.');

		case 'unlinkSteam':
			if (!(await unlinkProvider(user.id, 'steam')))
				return reply(false, 'Steam is your only way to sign in. Set a password or link Discord first, then you can unlink it.');
			await audit(event, { action: 'provider_unlinked', details: { provider: 'steam' } });
			return reply(true, 'Steam is unlinked.');

		case 'unlinkBattleNet':
			if (!(await unlinkBattleNet(user.id)))
				return reply(false, 'Battle.net is your only way to sign in. Set a password or link Discord first, then you can unlink it.');
			await audit(event, { action: 'provider_unlinked', details: { provider: 'battlenet' } });
			return reply(true, 'Battle.net is unlinked and your characters are off your profile.');

		case 'twoFactorStart': {
			if (user.anonymous) return reply(false, 'Sign up first, then you can turn on two-step authentication.');
			const setup = await startTwoFactorSetup(user.id, user.email ?? user.displayName);
			if (!setup) return reply(false, 'Two-step authentication is already on.');
			return json({ ok: true, message: '', ...setup });
		}

		case 'twoFactorConfirm': {
			if (twoStepByUser.blocked(user.id)) return reply(false, 'Too many attempts. Wait a few minutes and try again.', 429);
			const recoveryCodes = await confirmTwoFactorSetup(user.id, body.code);
			if (!recoveryCodes) {
				twoStepByUser.fail(user.id);
				return reply(false, "That code didn't work. Check the time on your phone and try a fresh one.");
			}
			await audit(event, { action: 'two_step_on' });
			return json({ ok: true, message: 'Two-step authentication is on.', recoveryCodes });
		}

		case 'recoveryCodes': {
			if (!user.twoFactor) return reply(false, 'Two-step authentication is off.');
			if (twoStepByUser.blocked(user.id)) return reply(false, 'Too many attempts. Wait a few minutes and try again.', 429);
			if (!(await verifySecondFactor(user.id, body.code))) {
				twoStepByUser.fail(user.id);
				return reply(false, "That code didn't work.");
			}
			const recoveryCodes = await regenerateRecoveryCodes(user.id);
			await audit(event, { action: 'recovery_codes_new' });
			return json({ ok: true, message: 'New recovery codes are ready. The old ones no longer work.', recoveryCodes });
		}

		case 'twoFactorDisable': {
			if (!user.twoFactor) return reply(true, 'Two-step authentication is already off.');
			if (twoStepByUser.blocked(user.id)) return reply(false, 'Too many attempts. Wait a few minutes and try again.', 429);
			if (!(await verifySecondFactor(user.id, body.code))) {
				twoStepByUser.fail(user.id);
				return reply(false, "That code didn't work.");
			}
			await disableTwoFactor(user.id);
			await audit(event, { action: 'two_step_off' });
			return reply(true, 'Two-step authentication is off.');
		}

		case 'deleteAccount': {
			if (user.role === 'owner') return reply(false, "The owner's account can't be deleted from the site.");
			const full = await getUserById(user.id);
			const confirm = typeof body.confirm === 'string' ? body.confirm : '';
			const confirmed = full?.passwordHash
				? await verifyPassword(full.passwordHash, confirm)
				: confirm.trim().toLowerCase() === user.displayName.toLowerCase();
			if (!confirmed)
				return reply(false, full?.passwordHash ? 'That password is wrong.' : "That doesn't match your display name.");
			await audit(event, { action: 'account_deleted', details: { email: user.email } });
			await deleteUser(user.id);
			deleteSessionCookie(event.cookies);
			return reply(true, 'Your account is deleted.');
		}

		default:
			return reply(false, 'Unknown action.');
	}
};
