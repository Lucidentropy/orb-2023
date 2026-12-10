import { error } from '@sveltejs/kit';
import { profileGames } from '$lib/data/members/games';
import { getMemberProfile } from '$lib/server/members/profiles';
import { getGameArt } from '$lib/server/steamGames';

export const load = async ({ params, locals, depends }) => {
	depends('members:profiles');
	const profile = await getMemberProfile(params.handle.toLowerCase(), locals.user);
	if (!profile) error(404, 'No member by that name');

	const games = profileGames.filter((g) => profile.games.includes(g.id));
	const appIds = games.flatMap((g) => (g.steamAppId ? [g.steamAppId] : []));
	const art = appIds.length ? await getGameArt(appIds).catch(() => null) : null;

	return {
		profile,
		games: games.map((g) => ({
			name: g.name,
			href: g.href ?? null,
			icon: (g.steamAppId && art?.[g.steamAppId]?.small) || g.image || null
		})),
		isOwner: !!locals.user && profile.handle === locals.user.handle
	};
};
