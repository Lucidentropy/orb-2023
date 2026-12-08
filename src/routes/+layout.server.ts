import { toPublicUser } from '$lib/server/auth/users';
import { devOutbox, emailEnabled } from '$lib/server/email/send';

export const load = ({ locals }) => ({
	user: locals.user ? toPublicUser(locals.user) : null,
	devMail: devOutbox(),
	emailEnabled: emailEnabled()
});
