import { error } from '@sveltejs/kit';
import { getForum } from '$lib/server/forums/archive';
import { intParam } from '../params';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ url }) => {
	const forum = await getForum(intParam(url, 'f'), intParam(url, 'start'));
	if (!forum) error(404, 'The forum you selected does not exist.');
	return { forum, crumbs: forum.crumbs };
};
