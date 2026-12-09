import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { getAccessToken } from '$lib/server/wow/blizzard';
import { getCharacterDetails } from '$lib/server/wow/character';
import { getModelData } from '$lib/server/wow/model';
import { getCharacterProgress } from '$lib/server/wow/progress';
import { getCharacterReputation } from '$lib/server/wow/reputation';
import { characterSlug, editionForRealm } from '$lib/wow/characters';
import { isLocalRequest } from '$lib/server/adminAccess';

/** Refetches one character from Blizzard. Only the maintainer's own machine can ask. */
export const POST: RequestHandler = async (event) => {
	const { url } = event;
	if (!isLocalRequest(event)) return json({ error: true, message: 'Not available' }, { status: 403 });

	const realm = url.searchParams.get('realm')?.toLowerCase();
	const name = url.searchParams.get('name');
	if (!realm || !name) {
		return json({ error: true, message: 'Missing realm or name' }, { status: 400 });
	}

	const slug = characterSlug(name);
	try {
		await getCharacterDetails(realm, slug, true);
		const reputation = getCharacterReputation(realm, slug, true).catch((err) =>
			console.warn('[wow refresh] reputation:', err)
		);
		if (editionForRealm(realm).features.progress) {
			await getCharacterProgress(realm, slug, true).catch((err) =>
				console.warn('[wow refresh] progress:', err)
			);
		}
		if (editionForRealm(realm).features.model3d) {
			await getModelData(realm, slug, await getAccessToken(), true).catch((err) =>
				console.warn('[wow refresh] model:', err)
			);
		}
		await reputation;
		return json({ ok: true });
	} catch (error: unknown) {
		const message = error instanceof Error ? error.message : 'Unknown error';
		return json({ error: true, message }, { status: message.includes('404') ? 404 : 502 });
	}
};
