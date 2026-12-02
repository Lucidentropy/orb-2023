import { communityGames } from '$lib/data/about/games';
import { getGameArt, getGameLogo } from '$lib/server/steamGames';
import type { CommunityGameMedia } from '$lib/types/about';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async () => {
	const appIds = communityGames.flatMap((g) => (g.steamAppId ? [g.steamAppId] : []));
	const [art, logos] = await Promise.all([
		getGameArt(appIds),
		Promise.all(appIds.map(getGameLogo))
	]);
	const logoById = new Map(appIds.map((id, i) => [id, logos[i]]));

	const games: CommunityGameMedia[] = communityGames.map((game) => {
		if (!game.steamAppId) {
			return { name: game.name, image: game.image ?? null, logo: null };
		}
		const a = art[game.steamAppId];
		return {
			name: game.name,
			image: a?.hero ?? a?.capsule ?? null,
			logo: logoById.get(game.steamAppId) ?? a?.logo ?? null
		};
	});

	return { games };
};
