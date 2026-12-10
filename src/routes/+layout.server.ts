import { toPublicUser } from '$lib/server/auth/users';
import { devOutbox, emailEnabled } from '$lib/server/email/send';
import { isLocalRequest } from '$lib/server/adminAccess';

export const load = (event) => {
	event.depends('account:identity');
	return {
		localAdmin: isLocalRequest(event),
		user: event.locals.user ? toPublicUser(event.locals.user) : null,
		devMail: event.locals.user?.role === 'owner' ? devOutbox() : [],
		emailEnabled: emailEnabled()
	};
};
