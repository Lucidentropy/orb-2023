import { json } from '@sveltejs/kit';
import { dev } from '$app/environment';
import { analyticsLive } from '$lib/server/analyticsStats';
import { addLiveDemoHit } from '$lib/server/analyticsDemo';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ url }) => {
	const demo = dev && url.searchParams.has('demo');
	if (demo && Math.random() < 0.7) await addLiveDemoHit();
	return json(await analyticsLive(demo ? 'page_hits_demo' : 'page_hits'));
};
