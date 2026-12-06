import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { getCharacterProgress } from '$lib/server/wow/progress';
import { characterSlug, editionForRealm } from '$lib/wow/characters';
import { refuseUnknownCharacter } from '$lib/server/wow/knownCharacters';

export const GET: RequestHandler = async ({ url }) => {
	const realm = url.searchParams.get('realm')?.toLowerCase();
	const name = url.searchParams.get('name');
	if (!realm || !name) {
		return json({ error: true, message: 'Missing realm or name' }, { status: 400 });
	}
	if (!editionForRealm(realm).features.progress) {
		return json({ error: true, message: 'Not available for this character' }, { status: 404 });
	}

	const refused = await refuseUnknownCharacter(realm, name);
	if (refused) return refused;

	try {
		return json(await getCharacterProgress(realm, characterSlug(name)));
	} catch (error: unknown) {
		const message = error instanceof Error ? error.message : 'Unknown error';
		return json({ error: true, message }, { status: 500 });
	}
};
