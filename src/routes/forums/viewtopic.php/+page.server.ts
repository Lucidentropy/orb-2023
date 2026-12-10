import { error, redirect } from '@sveltejs/kit';
import { findPost, getTopic } from '$lib/server/forums/archive';
import { intParam } from '../params';
import { topicUrl } from '../format';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ url }) => {
	const postId = intParam(url, 'p');
	if (postId) {
		const found = await findPost(postId);
		if (!found) error(404, 'The requested post does not exist.');
		redirect(301, `${topicUrl(found.topicId, found.start)}#p${postId}`);
	}

	const topic = await getTopic(intParam(url, 't'), intParam(url, 'start'));
	if (!topic) error(404, 'The requested topic does not exist.');
	return { topic, crumbs: topic.crumbs };
};
