import { json } from '@sveltejs/kit';
import { listClips } from '$lib/server/pogotron';

export const GET = async () => {
	const clips = await listClips();
	return json(clips.map(({ game, domain, token }) => ({ game, domain, token })), {
		headers: { 'cache-control': 'public, max-age=300' }
	});
};
