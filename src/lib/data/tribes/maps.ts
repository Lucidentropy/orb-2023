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
	cdTrack: 3,
	skyHeight: Math.atan(600 / 800),
	sun: { azimuth: (178.663 * Math.PI) / 180, incidence: (49 * Math.PI) / 180 },
	bases: [
		[-182.189, -208.301, 180.907, 1.57065],
		[-479.887, -215.625, 174, -2.04189]
	],
	// From scripts/tribes/mission.mjs.
	observers: [
		['Midfield Camera 1', -354.173, -162, 207.125, -0.392179, 2.19821],
		['Midfield Camera 2', -269.228, -113.176, 206.108, -0.410177, -2.50872],
		['Blood Eagle Camera 1', -192.216, -215.125, 199.408, -0.374171, -0.835957],
		['Blood Eagle Camera 2', -171.051, -218.603, 217.209, -0.307781, 0.814691],
		['Blood Eagle Camera 3', -167.063, -194.962, 221.592, -0.283778, 2.28906],
		['Diamond Sword Camera 1', -501, -222.654, 214.729, -0.311776, -1.17512],
		['Diamond Sword Camera 2', -495, -219.75, 210.577, -0.337777, -1.21069],
		['Diamond Sword Camera 3', -473.882, -227.232, 191.885, -0.348196, 0.346721]
	]
};

export const tribesMaps: Record<string, TribesMap> = { broadside };

/** Recordings converted with scripts/tribes/recording/export.mjs. */
export const tribesReplays: TribesReplay[] = [
	{
		id: 'fsb-spy-vs-dvcxpanda',
		map: 'broadside',
		title: 'FSB-SPY vs DVCxPanda',
		file: '/data/tribes/replays/fsb-spy-vs-dvcxpanda.json',
		mod: 'base',
		date: '30 June 2000',
		missionType: 'Capture the Flag',
		recordedBy: 'FSB-SPY'
	}
];
