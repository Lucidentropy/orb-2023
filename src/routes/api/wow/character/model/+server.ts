// routes/api/wow/character/model/+server.ts
import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { getAccessToken } from '$lib/server/wow/blizzard';
import { getModelData } from '$lib/server/wow/model';
import { editionForRealm } from '$lib/wow/characters';
import { refuseUnknownCharacter } from '$lib/server/wow/knownCharacters';

export const GET: RequestHandler = async ({ url }) => {
    const realm = url.searchParams.get('realm')?.toLowerCase();
    const name = url.searchParams.get('name')?.toLowerCase();
    if (!realm || !name) {
        return json({ error: true, message: 'Missing realm or name' }, { status: 400 });
    }
    if (!editionForRealm(realm).features.model3d) {
        return json({ error: true, message: 'No 3D model for this character' }, { status: 404 });
    }

    const refused = await refuseUnknownCharacter(realm, name);
    if (refused) return refused;

    try {
        const accessToken = await getAccessToken();
        return json(await getModelData(realm, name, accessToken));
    } catch (error: unknown) {
        console.error('[wow model]', error);
        return json({ error: true, message: 'Model data unavailable' }, { status: 502 });
    }
};
