import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { getCategoryAchievements, searchAchievements } from '$lib/server/wow/progress';
import { characterSlug, editionForRealm } from '$lib/wow/characters';
import { refuseUnknownCharacter } from '$lib/server/wow/knownCharacters';

const MIN_QUERY = 3;

export const GET: RequestHandler = async ({ url }) => {
	const realm = url.searchParams.get('realm')?.toLowerCase();
	const name = url.searchParams.get('name');
	const category = Number(url.searchParams.get('category'));
	const query = url.searchParams.get('q')?.trim().slice(0, 60) ?? '';
	const searching = query.length >= MIN_QUERY;
	if (!realm || !name || (!searching && (!Number.isInteger(category) || category <= 0))) {
		return json(
			{ error: true, message: 'Missing realm, name, category or search' },
			{ status: 400 }
		);
	}
	if (!editionForRealm(realm).features.progress) {
		return json({ error: true, message: 'Not available for this character' }, { status: 404 });
	}

	const refused = await refuseUnknownCharacter(realm, name);
	if (refused) return refused;

	try {
		const slug = characterSlug(name);
		return json(
			searching
				? await searchAchievements(realm, slug, query)
				: await getCategoryAchievements(realm, slug, category)
		);
	} catch (error: unknown) {
		const message = error instanceof Error ? error.message : 'Unknown error';
		return json({ error: true, message }, { status: 500 });
	}
};
