// routes/api/wow/character/model/+server.ts
import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { getAccessToken } from '$lib/server/blizzard';
import { getModelData } from '$lib/server/wowModel';

export const GET: RequestHandler = async ({ url }) => {
    const realm = url.searchParams.get('realm')?.toLowerCase();
    const name = url.searchParams.get('name')?.toLowerCase();
    if (!realm || !name) {
        return json({ error: true, message: 'Missing realm or name' }, { status: 400 });
    }

    try {
        const accessToken = await getAccessToken();
        return json(await getModelData(encodeURIComponent(realm), encodeURIComponent(name), accessToken));
    } catch (error: unknown) {
        console.error('[wow model]', error);
        return json({ error: true, message: 'Model data unavailable' }, { status: 502 });
    }
};
