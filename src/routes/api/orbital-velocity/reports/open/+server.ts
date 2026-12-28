import { json } from '@sveltejs/kit';
import { ovRights } from '$lib/server/games/ovRights';
import { openReportIds } from '$lib/server/games/reports';
import { notFound } from '$lib/server/notFound';

/** The ids of the open reports, for the count that admins see while flying. */
export const GET = async (event) => {
	if (!ovRights(event).admin) return notFound(event);
	return json(await openReportIds('orbital-velocity'));
};
