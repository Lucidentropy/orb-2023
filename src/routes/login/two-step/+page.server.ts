import { fail, redirect } from '@sveltejs/kit';
import { clearChallenge, readChallenge } from '$lib/server/auth/challenge';
import { accountUrl, clientMeta } from '$lib/server/auth/guards';
import { loginByIp, twoStepByUser } from '$lib/server/auth/rateLimit';
import { createSession, setSessionCookie } from '$lib/server/auth/session';
import { audit } from '$lib/server/audit';
import { verifySecondFactor } from '$lib/server/auth/twoFactor';
import { getUserById } from '$lib/server/auth/users';

export const load = ({ cookies }) => {
	if (!readChallenge(cookies)) redirect(303, '/login?error=two_step_expired');
	return { layoutType: 'fullWidth' };
};

export const actions = {
	default: async (event) => {
		const challenge = readChallenge(event.cookies);
		if (!challenge) redirect(303, '/login?error=two_step_expired');

		const meta = clientMeta(event);
		if (!loginByIp(meta.ip ?? 'unknown') || twoStepByUser.blocked(challenge.sub))
			return fail(429, { message: 'Too many attempts. Wait a few minutes and try again.' });

		const form = await event.request.formData();
		const method = await verifySecondFactor(challenge.sub, form.get('code'));
		const user = await getUserById(challenge.sub);
		const who = user ? { id: user.id, displayName: user.displayName } : null;
		if (!method) {
			twoStepByUser.fail(challenge.sub);
			await audit(event, { action: 'two_step_failed', actor: who });
			return fail(400, { message: "That code didn't work. Check your app and try again." });
		}

		clearChallenge(event.cookies);
		const { token, session } = await createSession(challenge.sub, meta);
		setSessionCookie(event.cookies, token, session.expiresAt);
		await audit(event, { action: 'sign_in', actor: who, details: { method: challenge.method ?? 'unknown', twoStep: method } });
		redirect(303, method === 'recovery' ? accountUrl(challenge.next, 'security', 'recovery_used') : challenge.next);
	}
};
