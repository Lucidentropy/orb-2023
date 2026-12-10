import { fail, redirect } from '@sveltejs/kit';
import { clearChallenge, readChallenge } from '$lib/server/auth/challenge';
import { accountUrl, clientMeta } from '$lib/server/auth/guards';
import { loginByIp, twoStepByUser } from '$lib/server/auth/rateLimit';
import { sql } from '$lib/server/db';
import { hashToken, createSession, setSessionCookie } from '$lib/server/auth/session';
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
		const result = await sql.begin(async (tx) => {
			const [user] = await tx<{ id: string; displayName: string }[]>`SELECT id, display_name AS "displayName" FROM users WHERE id = ${challenge.sub} AND auth_version = ${challenge.version}
				AND totp_enabled_at IS NOT NULL AND disabled_at IS NULL FOR UPDATE`;
			if (!user) return null;
			const id = hashToken(challenge.nonce);
			const [pending] = await tx`SELECT id FROM auth_flows WHERE id = ${id} AND purpose = 'two-step' AND expires_at > clock_timestamp() FOR UPDATE`;
			if (!pending) return null;
			const method = await verifySecondFactor(challenge.sub, form.get('code'), tx);
			if (!method) return null;
			await tx`DELETE FROM auth_flows WHERE id = ${id}`;
			return { actor: user, method, ...await createSession(challenge.sub, meta, tx) };
		});
		if (!result) {
			const who = await getUserById(challenge.sub);
			twoStepByUser.fail(challenge.sub);
			await audit(event, { action: 'two_step_failed', actor: who });
			return fail(400, { message: "That code didn't work. Check your app and try again." });
		}

		clearChallenge(event.cookies);
		const { token, session, method } = result;
		setSessionCookie(event.cookies, token, session.expiresAt);
		await audit(event, { action: 'sign_in', actor: result.actor, details: { method: challenge.method ?? 'unknown', twoStep: method } });
		redirect(303, method === 'recovery' ? accountUrl(challenge.next, 'account', 'recovery_used') : challenge.next);
	}
};
