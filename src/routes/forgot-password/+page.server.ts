import { fail } from '@sveltejs/kit';
import { sendPasswordResetEmail } from '$lib/server/auth/emails';
import { clientMeta } from '$lib/server/auth/guards';
import { emailByAddress, emailByIp } from '$lib/server/auth/rateLimit';
import { getUserByEmail, normalizeEmail } from '$lib/server/auth/users';
import { emailEnabled } from '$lib/server/email/send';

export const load = () => ({ layoutType: 'fullWidth' });

export const actions = {
	default: async (event) => {
		if (!emailEnabled()) return fail(403, { message: 'Email services are not available.' });
		const form = await event.request.formData();
		const email = normalizeEmail(form.get('email'));
		if (!email) return fail(400, { email: String(form.get('email') ?? ''), message: 'Enter the email on your account.' });

		const ip = clientMeta(event).ip ?? 'unknown';
		if (!emailByIp(ip)) return fail(429, { email, message: 'Too many requests. Try again later.' });

		// The reply is the same whether or not the account exists, so this can't be used to look up emails.
		if (emailByAddress(email)) {
			const user = await getUserByEmail(email);
			if (user && !user.disabled) {
				try { await sendPasswordResetEmail(user, event.url.origin); }
				catch { console.error('[mail] password reset request could not be delivered'); }
			}
		}
		return { sent: true, email };
	}
};
