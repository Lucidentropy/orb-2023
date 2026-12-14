export interface HomeGame {
	name: string;
	url: string;
	blurb?: string;
	image?: string;
}

export const featuredGames: HomeGame[] = [
	{
		name: 'World of Warcraft',
		url: '/wow',
		blurb: 'Guild roster and stats',
		image: '/images/wow/character_bg_1.webp'
	},
	{
		name: 'Tribes',
		url: '/tribes',
		blurb: 'Server browser and downloads',
		image: '/images/tribes/titanshot6.jpg'
	},
	{
		name: 'GTA Online',
		url: '/gta',
		blurb: 'Crew, guides and vehicles',
		image: '/images/gta/EntryScreen-GTAO-TextureFiles-Heists.webp'
	}
];

export const otherGames: HomeGame[] = [
	{ name: 'Elite', url: '/elite' },
	{ name: 'Palia', url: '/palia' },
	{ name: 'Valheim', url: '/valheim' },
	{ name: 'Warframe', url: '/warframe' }
];
