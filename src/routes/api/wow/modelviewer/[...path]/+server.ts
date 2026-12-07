// routes/api/wow/modelviewer/[...path]/+server.ts
// Relays Wowhead's model files: their CDN refuses browser requests coming from other sites.
import { error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { TIMEOUT } from '$lib/apiConfig';

const UPSTREAM = 'https://wow.zamimg.com/modelviewer/live/';

// Only plain asset paths (no dots in folder names, so no traversal) with known file types.
const ASSET_PATH = /^(?:[a-z0-9_-]+\/)+[a-z0-9_-]+\.(json|mo3|m2|skin|skel|anim|bone|phys|webp|png|jpg)$/i;

// Uses the global fetch on purpose: SvelteKit's event.fetch adds an Origin header, which gets a 403.
export const GET: RequestHandler = async ({ params }) => {
    if (!ASSET_PATH.test(params.path)) error(404, 'Not found');

    const res = await fetch(UPSTREAM + params.path, { signal: AbortSignal.timeout(TIMEOUT.wow.modelViewer) });
    if (!res.ok) error(res.status === 404 ? 404 : 502, 'Model file unavailable');

    return new Response(res.body, {
        headers: {
            'Content-Type': res.headers.get('content-type') ?? 'application/octet-stream',
            'Cache-Control': 'public, max-age=604800'
        }
    });
};
