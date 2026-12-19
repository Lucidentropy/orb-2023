import type { RequestEvent } from '@sveltejs/kit';
import { tribesMaps } from '$lib/data/tribes/maps';

// Written by scripts/tribes/export-guides.mjs.
const guides = import.meta.glob<string>('/src/lib/data/tribes/guides/*.md', {
	query: '?raw',
	import: 'default'
});

function plainText(body: string, status: number) {
	return new Response(body, {
		status,
		headers: {
			'content-type': 'text/plain; charset=utf-8',
			'cache-control': status === 200 ? 'public, max-age=3600' : 'no-store',
			'x-content-type-options': 'nosniff',
			'x-robots-tag': 'noindex'
		}
	});
}

/** Answers /tribes?map=<id>&ai with the map's Markdown guide, or null for any other request. */
export async function tribesMapGuide({ route, url, request, isDataRequest }: RequestEvent) {
	if (route.id !== '/tribes' || isDataRequest || !/^(?:GET|HEAD)$/.test(request.method))
		return null;
	const id = url.searchParams.get('map')?.toLowerCase();
	if (!id || !url.searchParams.has('ai')) return null;
	const load = guides[`/src/lib/data/tribes/guides/${id}.md`];
	if (load) return plainText(await load(), 200);
	const known = Object.keys(tribesMaps).join('\n');
	return plainText(`There is no map called "${id}". The maps are:\n\n${known}\n`, 404);
}
