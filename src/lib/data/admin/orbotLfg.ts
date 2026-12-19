import type { LfgGame, LfgSettings } from '$lib/types/orbotLfg';

export const LFG_GAMES: LfgGame[] = [
	{
		id: 'gta',
		name: 'GTA Online',
		role: 'GTA Heists',
		activities: [
			{ id: 'cayo', name: 'Cayo Perico', sizes: [2, 3, 4] },
			{ id: 'casino', name: 'Diamond Casino', sizes: [2, 3, 4] },
			{ id: 'doomsday', name: 'Doomsday', sizes: [2, 3, 4] },
			{ id: 'kortz', name: 'Kortz Center', sizes: [2, 3, 4] },
			{ id: 'fleeca', name: 'The Fleeca Job', sizes: [2] },
			{ id: 'prison', name: 'The Prison Break', sizes: [4] },
			{ id: 'humane', name: 'The Humane Labs Raid', sizes: [4] },
			{ id: 'series-a', name: 'Series A Funding', sizes: [4] },
			{ id: 'pacific', name: 'The Pacific Standard Job', sizes: [4] }
		]
	},
	{
		id: 'wow',
		name: 'World of Warcraft',
		role: 'WoW Raids',
		activities: [
			{ id: 'raid-normal', name: 'Normal raid', sizes: [10, 15, 20, 25, 30] },
			{ id: 'raid-heroic', name: 'Heroic raid', sizes: [10, 15, 20, 25, 30] },
			{ id: 'raid-mythic', name: 'Mythic raid', sizes: [20] },
			{ id: 'dungeon', name: 'Mythic+ dungeon', sizes: [5] }
		]
	}
];

export const LFG_HOURS = [2, 6, 12, 24];

export const LFG_DEFAULTS: LfgSettings = {
	layout: 'posts',
	room: 'full',
	move: true,
	hours: 12,
	pingHours: 2
};

/** Made-up members for the preview. */
export const LFG_PEOPLE = ['Vex', 'Marlowe', 'Juno', 'Tibbs', 'Sable'];
