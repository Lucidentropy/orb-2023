import { toPublicUser } from '$lib/server/auth/users';
import { devOutbox, emailEnabled } from '$lib/server/email/send';
import { isLocalhostRequest, isLocalRequest } from '$lib/server/adminAccess';
import { getDisabledHeaderEffects } from '$lib/server/siteSettings';

export const load = async (event) => {
	event.depends('account:identity');
	event.depends('site:header-effects');
	return {
		localAdmin: isLocalRequest(event),
		localhost: isLocalhostRequest(event),
		user: event.locals.user ? toPublicUser(event.locals.user) : null,
		devMail: event.locals.user?.role === 'owner' ? devOutbox() : [],
		emailEnabled: emailEnabled(),
		disabledHeaderEffects: await getDisabledHeaderEffects()
	};
};
