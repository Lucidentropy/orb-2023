// routes/api/wow/character/+server.ts
import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { getCharacterDetails } from '$lib/server/wow/character';
import { characterSlug } from '$lib/wow/characters';
import { refuseUnknownCharacter } from '$lib/server/wow/knownCharacters';

export const GET: RequestHandler = async ({ url }) => {
    const realm = url.searchParams.get('realm')?.toLowerCase();
    const name = url.searchParams.get('name');
    if (!realm || !name) {
        return json({ error: true, message: 'Missing realm or name' }, { status: 400 });
    }

    const refused = await refuseUnknownCharacter(realm, name);
    if (refused) return refused;

    try {
        return json(await getCharacterDetails(realm, characterSlug(name)));
    } catch (error: unknown) {
        const message = error instanceof Error ? error.message : 'Unknown error';
        const notFound = message.includes('404');
        return json({ error: true, notFound, message }, { status: notFound ? 404 : 500 });
    }
};
