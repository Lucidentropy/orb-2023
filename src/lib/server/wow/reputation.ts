import type { WowReputation } from '$lib/types/wow';
import { cachedFetch, charBaseUrl, getAccessToken, profileNs, region, TTL } from './blizzard';

export async function getCharacterReputation(realm: string, name: string, bust = false) {
	const data = await cachedFetch<{ reputations?: WowReputation[] }>(
		['char', region, realm, name, 'reputations'],
		TTL.character,
		`${charBaseUrl(realm, name)}/reputations?${profileNs(realm)}`,
		await getAccessToken(),
		bust
	);
	return { reputations: data.reputations ?? [] };
}
