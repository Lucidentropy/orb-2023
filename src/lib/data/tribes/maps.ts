import type { TribesMap, TribesReplay } from '$lib/types/tribes';

/** Broadside: two floating command bases over lush hills. Values come from Broadside.MIS and .ted. */
export const broadside: TribesMap = {
	id: 'broadside',
	name: 'Broadside',
	terrain: '/data/tribes/maps/broadside/terrain.bin',
	origin: -3072,
	heightRange: [13.86, 232.11],
	world: {
		tiles: '/images/tribes/worlds/lush/tiles.png',
		sky: '/images/tribes/worlds/lush/sky.png'
	},
	interiors: {
		data: '/data/tribes/maps/broadside/interiors.bin',
		textures: '/images/tribes/maps/broadside/interiors.png',
		lightmaps: '/images/tribes/maps/broadside/lightmaps.png'
	},
	haze: [400, 600],
	skyHeight: Math.atan(600 / 800),
	sun: { azimuth: (178.663 * Math.PI) / 180, incidence: (49 * Math.PI) / 180 },
	bases: [
		[-182.189, -208.301, 180.907, 1.57065],
		[-479.887, -215.625, 174, -2.04189]
	],
	spots: [
		['Blood Eagle Roof', -182.2, -208.3, 226, 48, 16, 1.7],
		['Blood Eagle Base Orbit', -203.6, -195.4, 200, 170, 15, 3.4],
		['Diamond Sword Base Orbit', -454.8, -213.7, 193, 170, 15, 6.8]
	],
	observers: [
		['Blood Eagle Cargo', -192.216, -215.125, 199.408, -0.374171, -0.835957, -0.1, 0.03],
		['Blood Eagle Generator Deck', -171.051, -218.603, 217.209, -0.307781, 0.814691],
		['Diamond Sword Roof', -501, -222.654, 214.729, -0.311776, -1.17512, 0.25],
		['Diamond Sword Generator Deck', -495, -219.75, 210.577, -0.337777, -1.21069],
		['Diamond Sword Cargo', -473.882, -227.232, 191.885, -0.348196, 0.346721],
		['Blood Eagle Flag Cam', -193.6, -205.6, 197.6, -0.15, 2.36],
		['Diamond Sword Flag Cam', -464.1, -218.3, 190.7, -0.15, 2.36],
		['Blood Eagle Radar', -163, -208, 229, -0.25, 0.844]
	]
};

export const tribesMaps: Record<string, TribesMap> = { broadside };

/** Recordings converted with scripts/tribes/recording/export.mjs. */
export const tribesReplays: TribesReplay[] = [
	{
		id: 'fsb-spy-vs-dvcxpanda',
		map: 'broadside',
		title: 'FSB-SPY vs DVCxPanda',
		file: '/data/tribes/replays/fsb-spy-vs-dvcxpanda.json'
	}
];
