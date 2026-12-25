import { listReports } from '$lib/server/games/reports';

const LIMIT = 500;

export const load = async () => ({
	reports: await listReports('orbital-velocity', null, LIMIT),
	limit: LIMIT
});
