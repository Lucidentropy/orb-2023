import { isOwner } from '$lib/server/adminAccess';
import { orbotStatus } from '$lib/server/orbot/client';

export const load = (event) => {
	event.depends('orbot:status');
	return { orbotState: orbotStatus().state, owner: isOwner(event) };
};
