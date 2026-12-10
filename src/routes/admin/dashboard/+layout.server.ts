import { orbotStatus } from '$lib/server/orbot/client';

export const load = ({ depends }) => {
	depends('orbot:status');
	return { orbotState: orbotStatus().state };
};
