import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { activeClips } from '$lib/server/pogotron';

export const GET: RequestHandler = async () => {
	return json(await activeClips(), { headers: { 'cache-control': 'public, max-age=300' } });
};
