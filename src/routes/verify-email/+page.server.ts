import { emailEnabled } from '$lib/server/email/send';
import { fail } from '@sveltejs/kit';
import { sendVerificationEmail } from '$lib/server/auth/emails';
import { clientMeta, requireUser } from '$lib/server/auth/guards';
import { emailByAddress, emailByIp } from '$lib/server/auth/rateLimit';
import { consumeEmailToken } from '$lib/server/auth/tokens';
import { markEmailVerified } from '$lib/server/auth/users';

export const load = async ({ url, locals }) => {
	const token = url.searchParams.get('token');
	if (!token) {
		return {
			layoutType: 'fullWidth',
			status: locals.user?.emailVerified ? 'verified' : 'pending',
			email: locals.user?.email ?? null
		};
	}
	const used = await consumeEmailToken(token, 'verify');
	const verified = used ? await markEmailVerified(used.userId, used.email) : false;
	return { layoutType: 'fullWidth', status: verified ? 'verified' : 'invalid', email: used?.email ?? null };
};

export const actions = {
	resend: async (event) => {
		const user = requireUser(event);
		if (!emailEnabled()) return fail(403, { message: 'Email services are unavailable.' });
		if (user.emailVerified || !user.email) return { resent: false };
		if (!emailByIp(clientMeta(event).ip ?? 'unknown') || !emailByAddress(user.email))
			return fail(429, { message: 'Too many emails sent. Try again in an hour.' });
		await sendVerificationEmail(user, event.url.origin);
		return { resent: true };
	}
};
