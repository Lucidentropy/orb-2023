import type { RequestEvent } from '@sveltejs/kit';
import { isLocalhostRequest, isOwner } from '$lib/server/adminAccess';
import { can } from '$lib/types/auth';
import type { OvRights } from '$lib/types/orbitalVelocity';

/** What this visitor may do in Orbital Velocity. The dev machine may do everything but see accounts. */
export function ovRights(event: Pick<RequestEvent, 'locals' | 'request' | 'getClientAddress'>): OvRights {
	const local = isLocalhostRequest(event);
	const { user } = event.locals;
	return {
		play: local || can(user, 'ov.play'),
		test: local || can(user, 'ov.test'),
		text: local || can(user, 'ov.text'),
		tune: local || can(user, 'ov.tune'),
		admin: local || can(user, 'ov.admin'),
		edit: local,
		accounts: isOwner(event)
	};
}
