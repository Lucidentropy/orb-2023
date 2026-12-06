import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { getCategoryAchievements } from '$lib/server/wow/progress';
import { characterSlug, editionForRealm } from '$lib/wow/characters';
import { refuseUnknownCharacter } from '$lib/server/wow/knownCharacters';

export const GET: RequestHandler = async ({ url }) => {
	const realm = url.searchParams.get('realm')?.toLowerCase();
	const name = url.searchParams.get('name');
	const category = Number(url.searchParams.get('category'));
	if (!realm || !name || !Number.isInteger(category) || category <= 0) {
		return json({ error: true, message: 'Missing realm, name or category' }, { status: 400 });
	}
	if (!editionForRealm(realm).features.progress) {
		return json({ error: true, message: 'Not available for this character' }, { status: 404 });
	}

	const refused = await refuseUnknownCharacter(realm, name);
	if (refused) return refused;

	try {
		return json(await getCategoryAchievements(realm, characterSlug(name), category));
	} catch (error: unknown) {
		const message = error instanceof Error ? error.message : 'Unknown error';
		return json({ error: true, message }, { status: 500 });
	}
};
