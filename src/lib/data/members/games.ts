import { communityGames } from '$lib/data/about/games';

export interface ProfileGame {
	id: string;
	name: string;
	steamAppId?: number;
	/** The site's own art, for games that aren't on Steam. */
	image?: string;
	/** The site's own page for the game. */
	href?: string;
}

const SITE_PAGES: Record<string, string> = {
	'elite-dangerous': '/elite',
	'gta-5-online': '/gta',
	warframe: '/warframe',
	'world-of-warcraft': '/wow'
};

const slug = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/** Games a member can list on their profile: the community's games plus the site's own game pages. */
export const profileGames: ProfileGame[] = [
	...communityGames.map((g) => ({ id: slug(g.name), name: g.name, steamAppId: g.steamAppId, image: g.image, href: SITE_PAGES[slug(g.name)] })),
	{ id: 'palia', name: 'Palia', href: '/palia' },
	{ id: 'starsiege-tribes', name: 'Starsiege: Tribes', href: '/tribes' }
].sort((a, b) => a.name.localeCompare(b.name));

export const profileGameIds = new Set(profileGames.map((g) => g.id));
