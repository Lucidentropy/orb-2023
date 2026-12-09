import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { refuseUnknownCharacter } from '$lib/server/wow/knownCharacters';
import { getCharacterReputation } from '$lib/server/wow/reputation';
import { characterSlug } from '$lib/wow/characters';

export const GET: RequestHandler = async ({ url }) => {
	const realm = url.searchParams.get('realm')?.toLowerCase();
	const name = characterSlug(url.searchParams.get('name') ?? '');
	if (!realm || !name) {
		return json({ error: true, message: 'Missing realm or name' }, { status: 400 });
	}

	const refused = await refuseUnknownCharacter(realm, name);
	if (refused) return refused;

	try {
		return json(await getCharacterReputation(realm, name));
	} catch (err) {
		console.warn('[wow reputation]', err);
		return json(
			{ error: true, message: 'Could not load reputation from Battle.net.' },
			{ status: 500 }
		);
	}
};
