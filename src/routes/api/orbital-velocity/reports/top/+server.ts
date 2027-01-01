import { json } from '@sveltejs/kit';
import { ovRights } from '$lib/server/games/ovRights';
import { topReporters } from '$lib/server/games/reports';
import { notFound } from '$lib/server/notFound';

/** The three testers with the most reports, for the Report issue window. */
export const GET = async (event) => {
	if (!ovRights(event).test) return notFound(event);
	return json(await topReporters('orbital-velocity', 3));
};
