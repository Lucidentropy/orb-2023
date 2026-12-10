import { error } from '@sveltejs/kit';
import { getUserPosts } from '$lib/server/forums/archive';
import { intParam } from '../params';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ url }) => {
	const results = await getUserPosts(intParam(url, 'author_id'), intParam(url, 'start'));
	if (!results) error(404, 'The requested user does not exist.');
	return { results };
};
