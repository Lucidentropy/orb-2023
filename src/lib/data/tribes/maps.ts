import type { TribesMap, TribesReplay } from '$lib/types/tribes';

/** Broadside: two floating command bases over lush hills. Values come from Broadside.MIS and .ted. */
export const broadside: TribesMap = {
	id: 'broadside',
	name: 'Broadside',
	terrain: '/data/tribes/maps/broadside/terrain.bin',
	origin: -3072,
	heightRange: [13.86, 232.11],
	world: {
		tiles: '/images/tribes/maps/broadside/tiles.png',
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

/** Raindance: two bases across a rainy lush valley. Values come from Raindance.MIS and .ted. */
export const raindance: TribesMap = {
	id: 'raindance',
	name: 'Raindance',
	terrain: '/data/tribes/maps/raindance/terrain.bin',
	heightRange: [6.64, 70.26],
	world: {
		tiles: '/images/tribes/maps/raindance/tiles.png',
		sky: '/images/tribes/worlds/lush/sky.png'
	},
	interiors: {
		data: '/data/tribes/maps/raindance/interiors.bin',
		textures: '/images/tribes/maps/raindance/interiors.png',
		lightmaps: '/images/tribes/maps/raindance/lightmaps.png'
	},
	// From scripts/tribes/mission.mjs.
	origin: -3072,
	haze: [200, 450],
	cdTrack: 4,
	skyHeight: Math.atan(600 / 800),
	skyShift: 1,
	sun: { azimuth: (-90 * Math.PI) / 180, incidence: (54 * Math.PI) / 180 },
	rain: { intensity: 1, wind: [-0.219999, 0.149999, -75] },
	bases: [
		[-221.813, 14.991, 15.666, 0],
		[-379.024, 648.392, 29.769, 3.12303]
	],
	observers: [
		['Blood Eagle Camera 1', -176.682, 22.106, 69.809, -0.431933, 1.13643],
		['Midfield Camera 1', -217.721, 264.396, 90.373, -0.47193, 1.1885],
		['Diamond Sword Camera 1', -417.425, 592.875, 77.929, -0.467927, -1.23724],
		['Blood Eagle Camera 2', -264.5, -3.134, 32.123, -0.743922, -2.12581],
		['Diamond Sword Camera 2', -336.942, 635.259, 39.572, -0.649921, 0.61948],
		['Midfield Camera 2', -445.328, 444.013, 85.166, -0.411921, -1.34941],
		['Midfield Camera 3', -447.417, 62.585, 94.087, -0.461917, -1.06727]
	],
	spawns: [
		[
			[-256.5, -10.355, 35.783],
			[-263.39, 8.827, 35.199],
			[-259.141, 8.897, 35.599],
			[-253.421, 8.992, 35.199],
			[-253.313, 2.392, 35.998],
			[-257.391, 2.324, 35.398],
			[-262.326, 2.242, 35.799],
			[-265.145, -3.716, 35.199],
			[-260.416, -3.311, 35.398],
			[-255.841, -3.235, 34.999],
			[-248.634, -3.116, 34.999],
			[-250.757, -8.69, 35.398],
			[-253.3, -10.649, 35.199],
			[-260.75, -10.772, 35.998],
			[-264.903, -14.861, 35.599],
			[-259.662, -17.732, 35.799],
			[-255.824, -17.669, 35.199],
			[-196.05, 111.669, 38.472],
			[-236.289, -57.413, 41.413],
			[-368.403, 76.462, 34.379],
			[-349.509, 37.971, 28.466],
			[-317.672, -23.352, 29.079],
			[-293.634, 127.781, 42.015],
			[-278.718, 60.556, 26.357]
		],
		[
			[-344.921, 641.657, 42.983],
			[-338.84, 636.533, 42.837],
			[-345.75, 636.382, 42.637],
			[-349.903, 637.304, 42.837],
			[-355.929, 635.184, 42.637],
			[-351.675, 629.27, 43.037],
			[-347.978, 629.009, 42.637],
			[-344.584, 628.772, 42.637],
			[-339.455, 628.415, 42.637],
			[-335.982, 628.171, 43.237],
			[-335.128, 640.394, 42.637],
			[-330.705, 641.033, 42.637],
			[-338.972, 651.233, 43.037],
			[-343.912, 651.58, 42.837],
			[-349.563, 651.973, 43.037],
			[-354.684, 646.379, 42.637],
			[-350.834, 645.875, 42.837],
			[-346.649, 645.817, 42.637],
			[-341.684, 645.468, 42.637],
			[-400.689, 561.515, 55.343],
			[-392.073, 696.324, 41.66],
			[-200.418, 498.964, 21.954],
			[-282.609, 572.271, 26.423],
			[-258.532, 627.131, 41.422],
			[-315.751, 426.332, 48.983],
			[-262.91, 552.06, 34.387],
			[-336.897, 635.029, 42.438]
		]
	],
	bots: 6
};

/** Scarabrae values are from the original mission and terrain block. */
export const scarabrae: TribesMap = {
	id: 'scarabrae',
	name: 'Scarabrae',
	terrain: '/data/tribes/maps/scarabrae/terrain.bin',
	origin: -3072,
	heightRange: [13.86, 232.11],
	world: {
		tiles: '/images/tribes/maps/scarabrae/tiles.png',
		sky: '/images/tribes/worlds/lush/sky.png'
	},
	interiors: {
		data: '/data/tribes/maps/scarabrae/interiors.bin',
		textures: '/images/tribes/maps/scarabrae/interiors.png',
		lightmaps: '/images/tribes/maps/scarabrae/lightmaps.png'
	},
	haze: [269, 600],
	cdTrack: 9,
	skyHeight: Math.atan(600 / 800),
	sun: { azimuth: (178.661 * Math.PI) / 180, incidence: (49 * Math.PI) / 180 },
	bases: [
		[-464.972, -698.425, 150.31, -2.33983],
		[-365.538, 292.79, 158.53, 0.73998]
	],
	observers: [
		['Midfield Camera 1', -228.798, 308.875, 202.753, -0.455991, 2.00592],
		['Diamond Sword Camera 1', -410.824, 279.218, 168.071, -0.463994, -1.62595],
		['Diamond Sword Camera 2', -356.597, 328.191, 189.875, -0.565989, 3.10514],
		['Diamond Sword Camera 3', -338.363, 300.641, 162.468, -0.25199, 1.47471],
		['Diamond Sword Camera 4', -378.668, 270.265, 195.212, -0.422197, 0.410506],
		['Diamond Sword Camera 5', -389.685, 189.8, 208.82, -0.510196, -0.414526],
		['Midfield Camera 2', -229.909, -244.625, 198, -0.45219, 0.825038],
		['Midfield Camera 3', -592.074, -694.339, 172.509, -0.26219, -1.44596],
		['Blood Eagle Camera 1', -420.414, -682.273, 158.841, -0.410192, 1.5613],
		['Blood Eagle Camera 2', -471.477, -734.966, 178.236, -0.422191, -0.00625799],
		['Blood Eagle Camera 3', -492.125, -710.697, 154.186, -0.248189, -1.51694],
		['Blood Eagle Camera 4', -452.616, -675.002, 186.171, -0.450193, -2.73713],
		['Midfield Camera 4', -438.541, -560.944, 164.197, -0.326192, 2.80007],
		['Midfield Camera 5', -176.934, -250.781, 180.329, -0.180189, 1.08838]
	]
};

export const dangerouscrossing: TribesMap = {
	id: 'dangerouscrossing',
	name: 'Dangerous Crossing',
	terrain: '/data/tribes/maps/dangerouscrossing/terrain.bin',
	origin: -3072,
	heightRange: [15.73, 284.24],
	world: {
		tiles: '/images/tribes/maps/dangerouscrossing/tiles.png',
		sky: broadside.world.sky
	},
	interiors: {
		data: '/data/tribes/maps/dangerouscrossing/interiors.bin',
		textures: '/images/tribes/maps/dangerouscrossing/interiors.png',
		lightmaps: '/images/tribes/maps/dangerouscrossing/lightmaps.png'
	},
	haze: [150, 300],
	cdTrack: 7,
	skyHeight: Math.atan(800 / 800),
	sun: { azimuth: (60 * Math.PI) / 180, incidence: (45 * Math.PI) / 180 },
	bases: [
		[368.375, 87.277, 97.486, -2.07982],
		[145.815, -229.125, 102.272, -2.17983]
	],
	observers: [
		['Midfield Camera 1', 244.419, -62.448, 120.601, -0.575973, 1.37445],
		['Diamond Sword Camera 1', 261.762, -257.424, 115.08, -0.585969, 0.546519],
		['Midfield Camera 2', -17.981, -102.438, 120.072, -0.477965, -1.7013],
		['Midfield Camera 3', 100.282, 77.75, 69.653, -0.32796, -0.548994],
		['Blood Eagle Camera 1', 345.175, 103.877, 127.323, -0.569956, -2.97292],
		['Midfield Camera 4', 405.283, -107.894, 89.752, -0.419954, 1.45177]
	]
};

export const stonehenge: TribesMap = {
	id: 'stonehenge',
	name: 'Stonehenge',
	terrain: '/data/tribes/maps/stonehenge/terrain.bin',
	origin: -3072,
	heightRange: [-5.49, 170.49],
	world: { tiles: '/images/tribes/maps/stonehenge/tiles.png' },
	interiors: {
		data: '/data/tribes/maps/stonehenge/interiors.bin',
		textures: '/images/tribes/maps/stonehenge/interiors.png',
		lightmaps: '/images/tribes/maps/stonehenge/lightmaps.png'
	},
	haze: [150, 290],
	cdTrack: 7,
	skyHeight: Math.atan(14000 / 800),
	skyColor: [0.699988, 0.699988, 0.699988],
	sun: { azimuth: (120 * Math.PI) / 180, incidence: (40 * Math.PI) / 180 },
	rain: { intensity: 1, wind: [-0.0690998, -0.249996, -75] },
	bases: [
		[208.803, 267.305, 100.945, 2.3809],
		[552.583, 556.706, 117.837, -0.63998]
	],
	observers: [
		['Diamond Sword Camera 1', 591.607, 549.024, 157.11, -0.29397, 1.77736],
		['Diamond Sword Camera 2', 537.25, 507.521, 145.085, -0.377785, 0.358261],
		['Diamond Sword Camera 3', 475.283, 518.607, 154.599, -0.431782, -1.30963],
		['Midfield Camera 1', 407.82, 351.184, 183.209, -0.407778, -0.210436],
		['Blood Eagle Camera 1', 302.832, 278.292, 129.972, -0.355775, 1.51551],
		['Blood Eagle Camera 2', 232.976, 307.489, 130.137, -0.343779, -3.12418],
		['Blood Eagle Camera 3', 177.218, 275.875, 138.549, -0.349778, -1.50212],
		['Midfield Camera 2', 399.639, 360.785, 178.082, -0.435772, 1.82709]
	]
};

export const blastside: TribesMap = {
	...broadside,
	id: 'blastside',
	name: 'Blastside',
	interiors: {
		data: '/data/tribes/maps/blastside/interiors.bin',
		textures: '/images/tribes/maps/blastside/interiors.png',
		lightmaps: '/images/tribes/maps/blastside/lightmaps.png'
	},
	sun: { azimuth: (178.661 * Math.PI) / 180, incidence: (49 * Math.PI) / 180 },
	bases: [
		[-182.187, -208.299, 180.905, 1.57063],
		[-479.885, -215.625, 174, -2.04187]
	],
	observers: [
		['Midfield Camera 1', -354.171, -162, 207.125, -0.392177, 2.19819],
		['Midfield Camera 2', -269.226, -113.174, 206.106, -0.410175, -2.5087],
		['Blood Eagle Camera 1', -192.214, -215.125, 199.406, -0.374169, -0.835955],
		['Blood Eagle Camera 2', -171.049, -218.601, 217.207, -0.307779, 0.814689],
		['Blood Eagle Camera 3', -167.061, -194.96, 221.59, -0.283776, 2.28904],
		['Diamond Sword Camera 1', -501, -222.652, 214.727, -0.311774, -1.1751],
		['Diamond Sword Camera 2', -495, -219.75, 210.575, -0.337775, -1.21067],
		['Diamond Sword Camera 3', -473.88, -227.23, 191.883, -0.348194, 0.346719]
	]
};

export const simoom: TribesMap = {
	id: 'simoom',
	name: 'Simoom',
	terrain: '/data/tribes/maps/simoom/terrain.bin',
	origin: -3072,
	heightRange: [34.19, 182.91],
	world: { tiles: '/images/tribes/maps/simoom/tiles.png' },
	interiors: {
		data: '/data/tribes/maps/simoom/interiors.bin',
		textures: '/images/tribes/maps/simoom/interiors.png',
		lightmaps: '/images/tribes/maps/simoom/lightmaps.png'
	},
	haze: [120, 245],
	cdTrack: 6,
	skyHeight: Math.atan(600 / 800),
	skyColor: [0.799984, 0.699984, 0.599984],
	sun: { azimuth: (75 * Math.PI) / 180, incidence: (35 * Math.PI) / 180 },
	bases: [
		[-322.562, 110.53, 89.338, 0],
		[322.56, -110.528, 89.338, 3.14151]
	],
	observers: [
		['Blood Eagle Camera 1', -351.405, 51.019, 126.409, -0.399981, -0.785496],
		['Midfield Camera 1', -410.23, -74.772, 85.92, 0, -0.241684],
		['Diamond Sword Camera 1', 401.043, -85.928, 113.927, -0.339986, -0.718434],
		['Diamond Sword Camera 2', 269.334, -63.963, 111.804, -0.339985, -2.28915]
	]
};

export const snowblind: TribesMap = {
	id: 'snowblind',
	name: 'Snowblind',
	terrain: '/data/tribes/maps/snowblind/terrain.bin',
	origin: -3072,
	heightRange: [0, 208.46],
	world: { tiles: '/images/tribes/maps/snowblind/tiles.png' },
	interiors: {
		data: '/data/tribes/maps/snowblind/interiors.bin',
		textures: '/images/tribes/maps/snowblind/interiors.png',
		lightmaps: '/images/tribes/maps/snowblind/lightmaps.png'
	},
	haze: [150, 285],
	cdTrack: 10,
	skyHeight: Math.atan(600 / 800),
	skyColor: [0.839205, 0.882341, 0.909791],
	sun: { azimuth: (315 * Math.PI) / 180, incidence: (60 * Math.PI) / 180 },
	bases: [
		[-237.129, 181.696, 94.308, 2.4431],
		[-172.989, -62.468, 150.22, -1.01988]
	],
	observers: [
		['Midfield Camera 1', 84.713, 158.742, 138.659, -0.36012, -2.25382],
		['Diamond Sword Camera 1', -119.31, -80.763, 185.571, -0.308118, 0.815519],
		['Blood Eagle Camera 1', -300.153, 167.03, 149.271, -0.396114, -1.72618],
		['Midfield Camera 2', -383.423, -5.279, 131.706, -0.360112, 0.913161],
		['Midfield Camera 3', -468.115, -0.742, 126.901, -0.404111, -0.546394],
		['Midfield Camera 4', 152.959, 128.395, 136.927, -0.464109, 2.40506]
	]
};

export const rollercoaster: TribesMap = {
	id: 'rollercoaster',
	name: 'Rollercoaster',
	terrain: '/data/tribes/maps/rollercoaster/terrain.bin',
	origin: -3072,
	heightRange: [2.75, 100.08],
	world: {
		tiles: '/images/tribes/maps/rollercoaster/tiles.png',
		sky: '/images/tribes/worlds/mars/marsdaycloud.png'
	},
	interiors: {
		data: '/data/tribes/maps/rollercoaster/interiors.bin',
		textures: '/images/tribes/maps/rollercoaster/interiors.png',
		lightmaps: '/images/tribes/maps/rollercoaster/lightmaps.png'
	},
	haze: [350, 475],
	cdTrack: 8,
	skyHeight: Math.atan(400 / 800),
	sun: { azimuth: (-69 * Math.PI) / 180, incidence: (38 * Math.PI) / 180 },
	bases: [
		[486.569, 857.576, 41.563, -1.87986],
		[363.14, 79.241, 40.839, 1.16309]
	],
	observers: [
		['Blood Eagle Camera 1', 403.316, 775.834, 103.75, -0.373971, -0.823291],
		['Blood Eagle Camera 2', 426.112, 851.642, 85.058, -0.481971, -2.64382],
		['Blood Eagle Camera 3', 522.875, 827.785, 75.593, -0.319969, -2.78559],
		['Diamond Sword Camera 1', 348.63, 189.781, 94, -0.271969, -2.9375],
		['Diamond Sword Camera 2', 324.917, 120.467, 84.945, -0.331966, -1.33318],
		['Diamond Sword Camera 3', 427.125, 97.548, 74.786, -0.383965, -2.85501]
	]
};

export const canyoncrusade: TribesMap = {
	id: 'canyoncrusade',
	name: 'Canyon Crusade',
	terrain: '/data/tribes/maps/canyoncrusade/terrain.bin',
	origin: -1536,
	heightRange: [42.38, 131.74],
	world: { tiles: '/images/tribes/maps/canyoncrusade/tiles.png' },
	interiors: {
		data: '/data/tribes/maps/canyoncrusade/interiors.bin',
		textures: '/images/tribes/maps/canyoncrusade/interiors.png',
		lightmaps: '/images/tribes/maps/canyoncrusade/lightmaps.png'
	},
	haze: [280, 400],
	cdTrack: 6,
	skyHeight: Math.atan(600 / 800),
	skyColor: [0.799945, 0.89994, 0.699936],
	sun: { azimuth: (25 * Math.PI) / 180, incidence: (60 * Math.PI) / 180 },
	bases: [
		[-284.644, -2.366, 49.862, -0.15997],
		[267.037, 25.189, 49.459, 0.04]
	],
	observers: [
		['Blood Eagle Camera 1', -207.882, -26.58, 59.74, 0, 0.819965],
		['Diamond Sword Camera 1', 170.668, -26.512, 61.708, 0, -0.719953],
		['Midfield Camera 1', -405.625, 108.375, 79.37, -0.199968, -2.13966],
		['Midfield Camera 2', 360.435, 137, 76.048, -0.199969, 2.11966],
		['Blood Eagle Camera 2', -221.125, 20.296, 43.938, -0.29997, -2.25966],
		['Midfield Camera 3', 116.175, 27.698, 82.008, -0.19997, 1.15969],
		['Diamond Sword Camera 2', 177.875, 12.306, 44.162, -0.299971, 1.0597]
	]
};

export const sulfurious: TribesMap = {
	id: 'sulfurious',
	name: 'Sulfurious',
	terrain: '/data/tribes/maps/sulfurious/terrain.bin',
	origin: -768,
	heightRange: [6.51, 69.14],
	world: {
		tiles: '/images/tribes/maps/sulfurious/tiles.png',
		sky: '/images/tribes/worlds/mud/mudsky_day.png'
	},
	interiors: {
		data: '/data/tribes/maps/sulfurious/interiors.bin',
		textures: '/images/tribes/maps/sulfurious/interiors.png',
		lightmaps: '/images/tribes/maps/sulfurious/lightmaps.png'
	},
	haze: [200, 400],
	cdTrack: 2,
	skyHeight: Math.atan(280 / 800),
	sun: { azimuth: (220 * Math.PI) / 180, incidence: (60 * Math.PI) / 180 },
	bases: [
		[6.927, -163.75, 33.27, 1.35946],
		[-72.586, 154, 32.938, 0]
	],
	observers: [
		['Diamond Sword Camera 1', -106.278, 113.693, 51.941, -0.199963, -0.959952],
		['Blood Eagle Camera 1', 61.724, -116.899, 62.607, -0.199963, 2.41963],
		['Blood Eagle Camera 2', 46.713, -200.445, 39.022, -0.19996, 1.1196],
		['Diamond Sword Camera 2', -42.231, 196.641, 42.944, -0.199964, 2.17962],
		['Diamond Sword Camera 3', -69.739, 216.671, 68.325, -0.299964, -2.76281],
		['Blood Eagle Camera 3', 26.076, -224.458, 62.799, -0.399963, -0.299965],
		['Midfield Camera 1', -9.789, -5.215, 48.803, -0.0299964, 0.739962]
	]
};

export const acrophobia: TribesMap = {
	id: 'acrophobia',
	name: 'Acrophobia',
	terrain: '/data/tribes/maps/acrophobia/terrain.bin',
	origin: -3072,
	heightRange: [33.89, 233.48],
	world: {
		tiles: '/images/tribes/maps/acrophobia/tiles.png',
		sky: '/images/tribes/worlds/ice/icenitesky.png'
	},
	interiors: {
		data: '/data/tribes/maps/acrophobia/interiors.bin',
		textures: '/images/tribes/maps/acrophobia/interiors.png',
		lightmaps: '/images/tribes/maps/acrophobia/lightmaps.png'
	},
	haze: [300, 500],
	cdTrack: 3,
	skyHeight: Math.atan(600 / 800),
	sun: { azimuth: (40 * Math.PI) / 180, incidence: (60 * Math.PI) / 180 },
	snow: { intensity: 1, wind: [70, 70, -35] },
	bases: [
		[372.129, 576.29, 356.456, -0.78538],
		[-372.129, -576.29, 356.456, 2.34983]
	],
	observers: [
		['Midfield Camera 1', 76.877, -21.791, 137.029, -0.299982, 1.57061],
		['Midfield Camera 2', 291.553, 409.851, 324.153, 0, -0.399981],
		['Midfield Camera 3', -218.013, -579.875, 300.638, -0.199983, 1.57062]
	]
};

export const avalanchemkii: TribesMap = {
	id: 'avalanchemkii',
	name: 'Avalanche Mk II',
	terrain: '/data/tribes/maps/avalanchemkii/terrain.bin',
	origin: -3072,
	heightRange: [-2.44, 172.44],
	world: { tiles: '/images/tribes/maps/avalanchemkii/tiles.png' },
	interiors: {
		data: '/data/tribes/maps/avalanchemkii/interiors.bin',
		textures: '/images/tribes/maps/avalanchemkii/interiors.png',
		lightmaps: '/images/tribes/maps/avalanchemkii/lightmaps.png'
	},
	haze: [150, 310],
	cdTrack: 10,
	skyHeight: Math.atan(600 / 800),
	skyColor: [0.839174, 0.88231, 0.90976],
	sun: { azimuth: (315 * Math.PI) / 180, incidence: (60 * Math.PI) / 180 },
	snow: { intensity: 1, wind: [0, 0, -35] },
	bases: [
		[361.027, 209.832, 39.929, 1.57065],
		[-361.026, -209.831, 39.929, -1.57066]
	],
	observers: [
		['Midfield Camera 1', -249, -24.625, 89.161, -0.38598, 2.33597],
		['Blood Eagle Camera 1', 301.701, 235.419, 87.934, -0.257979, -2.4798],
		['Midfield Camera 2', -22.328, -11.25, 191.227, -0.631974, -1.22455],
		['Midfield Camera 3', 17.723, 0.251, 206.125, -0.741971, 1.84639],
		['Blood Eagle Camera 2', 385.924, 122.75, 99.181, -0.373969, 0.953387]
	]
};

export const cloakofnight: TribesMap = {
	id: 'cloakofnight',
	name: 'Cloak of Night',
	terrain: '/data/tribes/maps/cloakofnight/terrain.bin',
	origin: -1536,
	heightRange: [32.47, 192.07],
	world: { tiles: '/images/tribes/maps/cloakofnight/tiles.png' },
	interiors: {
		data: '/data/tribes/maps/cloakofnight/interiors.bin',
		textures: '/images/tribes/maps/cloakofnight/interiors.png',
		lightmaps: '/images/tribes/maps/cloakofnight/lightmaps.png'
	},
	haze: [75, 250],
	cdTrack: 2,
	skyHeight: Math.atan(600 / 800),
	skyColor: [0.099999, 0.099999, 0.099999],
	sun: { azimuth: (45 * Math.PI) / 180, incidence: (60 * Math.PI) / 180 },
	snow: { intensity: 1, wind: [20, 20, -35] },
	bases: [
		[367.775, 362.856, 90.182, -2.35609],
		[-367.774, -362.856, 90.183, 0.77999]
	],
	observers: [
		['Diamond Sword Camera 1', -422.819, -433.773, 122.585, -0.199993, -0.785391],
		['Diamond Sword Camera 2', -391.209, -331.617, 113.64, -0.149993, -3.14152],
		['Blood Eagle Camera 1', 416.151, 380.72, 114.07, 0, 1.57073]
	]
};

export const desertofdeath: TribesMap = {
	id: 'desertofdeath',
	name: 'Desert of Death',
	terrain: '/data/tribes/maps/desertofdeath/terrain.bin',
	origin: -3072,
	heightRange: [2.25, 106.58],
	world: { tiles: '/images/tribes/maps/desertofdeath/tiles.png' },
	interiors: {
		data: '/data/tribes/maps/desertofdeath/interiors.bin',
		textures: '/images/tribes/maps/desertofdeath/interiors.png',
		lightmaps: '/images/tribes/maps/desertofdeath/lightmaps.png'
	},
	haze: [500, 600],
	cdTrack: 11,
	skyHeight: Math.atan(600 / 800),
	skyColor: [0, 0, 0],
	sun: { azimuth: (157 * Math.PI) / 180, incidence: (17 * Math.PI) / 180 },
	bases: [
		[40.294, -390.188, 57.177, 0.64576],
		[22.124, 678.978, 55.287, -1.46599]
	],
	observers: [
		['Blood Eagle Camera 1', -44.916, -394.75, 94.438, -0.333993, -0.897253],
		['Midfield Camera 1', -40.037, -51.593, 92.068, -0.379991, -2.50521],
		['Midfield Camera 2', 78.111, 160.915, 115.296, -0.423988, -2.26652],
		['Midfield Camera 3', 2.808, 388, 85.55, -0.391986, -0.656712],
		['Diamond Sword Camera 1', 90.318, 740.033, 94.381, -0.193985, 2.74514]
	]
};

export const domino: TribesMap = {
	id: 'domino',
	name: 'Domino',
	terrain: '/data/tribes/maps/domino/terrain.bin',
	origin: -3072,
	heightRange: [55.28, 198.29],
	world: {
		tiles: '/images/tribes/maps/domino/tiles.png',
		sky: '/images/tribes/worlds/lush/litesky.png'
	},
	interiors: {
		data: '/data/tribes/maps/domino/interiors.bin',
		textures: '/images/tribes/maps/domino/interiors.png',
		lightmaps: '/images/tribes/maps/domino/lightmaps.png'
	},
	haze: [275, 400],
	cdTrack: 8,
	skyHeight: Math.atan(600 / 800),
	sun: { azimuth: (33 * Math.PI) / 180, incidence: (60 * Math.PI) / 180 },
	bases: [
		[-205.942, 201.52, 73.281, -0.78539],
		[293.937, -306.022, 82.516, -2.35604]
	],
	observers: [
		['Midfield Camera 1', -30.487, -33.112, 101.583, -0.19997, -1.22769],
		['Midfield Camera 2', 321.8, 330.875, 221.425, -0.0999969, 0.0834267],
		['Diamond Sword Camera 1', 278.3, -218.204, 147.985, 0, 3.06291],
		['Blood Eagle Camera 1', -209.428, 315.803, 137.099, 0, 2.08309],
		['Midfield Camera 3', -413.173, -409.75, 228.551, 0, -1.23688]
	]
};

export const iceridge: TribesMap = {
	id: 'iceridge',
	name: 'Ice Ridge',
	terrain: '/data/tribes/maps/iceridge/terrain.bin',
	origin: -3072,
	heightRange: [15.44, 143.92],
	world: { tiles: '/images/tribes/maps/iceridge/tiles.png' },
	interiors: {
		data: '/data/tribes/maps/iceridge/interiors.bin',
		textures: '/images/tribes/maps/iceridge/interiors.png',
		lightmaps: '/images/tribes/maps/iceridge/lightmaps.png'
	},
	haze: [150, 350],
	cdTrack: 6,
	skyHeight: Math.atan(7500 / 20000),
	skyColor: [0.869965, 0.879954, 0.879966],
	sun: { azimuth: (0 * Math.PI) / 180, incidence: (89 * Math.PI) / 180 },
	bases: [
		[-16.878, 65.358, 156.221, 3.12128],
		[68.585, 359.825, 109.105, -0.59999]
	],
	observers: [
		['Diamond Sword Camera 1', 11.912, 363.033, 123.483, -0.417988, 1.45448],
		['Midfield Camera 1', -100.581, 428.002, 73.563, -0.383985, -2.09845],
		['Diamond Sword Camera 2', 47.526, 376.942, 125.78, -0.195983, -2.84434],
		['Blood Eagle Camera 1', -20.271, 49.012, 172.597, -0.365979, -0.592272],
		['Midfield Camera 2', 207.65, 54.353, 119.903, -0.501976, 2.49893],
		['Midfield Camera 3', 135.513, -53.426, 62.216, -0.381973, 0.759241]
	]
};

export const nightslide: TribesMap = {
	id: 'nightslide',
	name: 'Night Slide',
	terrain: '/data/tribes/maps/nightslide/terrain.bin',
	origin: -1536,
	heightRange: [10.99, 240.83],
	world: {
		tiles: '/images/tribes/maps/nightslide/tiles.png',
		sky: '/images/tribes/worlds/ice/icenitesky.png'
	},
	interiors: {
		data: '/data/tribes/maps/nightslide/interiors.bin',
		textures: '/images/tribes/maps/nightslide/interiors.png',
		lightmaps: '/images/tribes/maps/nightslide/lightmaps.png'
	},
	haze: [350, 500],
	cdTrack: 5,
	skyHeight: Math.atan(600 / 800),
	sun: { azimuth: (90 * Math.PI) / 180, incidence: (15 * Math.PI) / 180 },
	bases: [
		[6.415, 481.319, 118.125, -1.57049],
		[33.163, -522.584, 117.641, 1.5705]
	],
	observers: [
		['Midfield Camera 1', 17.048, -20.303, 210.438, 0, 0],
		['Midfield Camera 2', 16.699, -9.993, 207.038, 0, -3.14149],
		['Blood Eagle Camera 1', 14.854, 490.709, 199.714, 0, -3.14149],
		['Diamond Sword Camera 1', 26.649, -531.391, 192.841, 0, 0]
	]
};

export const northernlights: TribesMap = {
	id: 'northernlights',
	name: 'Northern Lights',
	terrain: '/data/tribes/maps/northernlights/terrain.bin',
	origin: -1536,
	heightRange: [6.44, 152.64],
	world: {
		tiles: '/images/tribes/maps/northernlights/tiles.png',
		sky: '/images/tribes/worlds/ice/icenitesky.png'
	},
	interiors: {
		data: '/data/tribes/maps/northernlights/interiors.bin',
		textures: '/images/tribes/maps/northernlights/interiors.png',
		lightmaps: '/images/tribes/maps/northernlights/lightmaps.png'
	},
	haze: [200, 300],
	cdTrack: 2,
	skyHeight: Math.atan(600 / 800),
	sun: { azimuth: (0 * Math.PI) / 180, incidence: (60 * Math.PI) / 180 },
	bases: [
		[177.273, -21.928, 126.342, -3.14145],
		[33, 240.985, 140.806, 3.14147]
	],
	observers: [
		['Midfield Camera 1', -118.719, -222.395, 171.182, 0, -2.05604],
		['Midfield Camera 2', -3.257, -216.932, 189.272, -0.5, 2.35604],
		['Diamond Sword Camera 1', -12.404, 219.885, 146.102, 0, -0.785386],
		['Diamond Sword Camera 2', 117.642, 260.655, 179.666, -0.299987, 1.57066]
	]
};

export const obfuscation: TribesMap = {
	id: 'obfuscation',
	name: 'Obfuscation',
	terrain: '/data/tribes/maps/obfuscation/terrain.bin',
	origin: -1536,
	heightRange: [5.59, 49.58],
	world: { tiles: '/images/tribes/maps/obfuscation/tiles.png' },
	interiors: {
		data: '/data/tribes/maps/obfuscation/interiors.bin',
		textures: '/images/tribes/maps/obfuscation/interiors.png',
		lightmaps: '/images/tribes/maps/obfuscation/lightmaps.png'
	},
	haze: [55, 120],
	cdTrack: 2,
	skyHeight: Math.atan(600 / 800),
	skyColor: [0.699972, 0.699972, 0.699972],
	sun: { azimuth: (0 * Math.PI) / 180, incidence: (60 * Math.PI) / 180 },
	rain: { intensity: 1, wind: [0, 0, -75] },
	bases: [
		[-292.625, 313.106, 45.922, 0],
		[217.544, -276.133, 26.289, 0]
	],
	observers: [
		['Blood Eagle Camera 1', -192.641, 257.178, 62.338, -0.199973, 0.985371],
		['Diamond Sword Camera 1', 242.337, -266.5, 67.556, -0.29998, 2.35599],
		['Diamond Sword Camera 2', 311.728, -300.103, 72.782, -0.299979, 0.785364]
	]
};

export const reliquary: TribesMap = {
	id: 'reliquary',
	name: 'Reliquary',
	terrain: '/data/tribes/maps/reliquary/terrain.bin',
	origin: -1536,
	heightRange: [46.28, 142.19],
	world: {
		tiles: '/images/tribes/maps/reliquary/tiles.png',
		sky: '/images/tribes/worlds/lush/lushsky_night.png'
	},
	interiors: {
		data: '/data/tribes/maps/reliquary/interiors.bin',
		textures: '/images/tribes/maps/reliquary/interiors.png',
		lightmaps: '/images/tribes/maps/reliquary/lightmaps.png'
	},
	haze: [400, 500],
	cdTrack: 10,
	skyHeight: Math.atan(600 / 800),
	sun: { azimuth: (60 * Math.PI) / 180, incidence: (50 * Math.PI) / 180 },
	bases: [
		[-32.698, -245.814, 176.547, 0],
		[32.698, 245.814, 176.547, 0]
	],
	observers: [
		['Midfield Camera 1', -106.802, 283.549, 78.248, 0, 0.359994],
		['Midfield Camera 2', -181.609, 356.706, 126.25, -0.399995, -1.87994],
		['Midfield Camera 3', 16.556, -385.114, 95.879, 0, -0.839991],
		['Midfield Camera 4', 119.655, -368.094, 81.633, -0.0999995, 0]
	]
};

export const anthill: TribesMap = {
	id: 'anthill',
	name: 'Ant Hill',
	terrain: '/data/tribes/maps/anthill/terrain.bin',
	origin: -3072,
	heightRange: [7.29, 152.83],
	world: { tiles: '/images/tribes/maps/anthill/tiles.png' },
	interiors: {
		data: '/data/tribes/maps/anthill/interiors.bin',
		textures: '/images/tribes/maps/anthill/interiors.png',
		lightmaps: '/images/tribes/maps/anthill/lightmaps.png'
	},
	haze: [200, 300],
	cdTrack: 11,
	skyHeight: Math.atan(200 / 800),
	skyShift: 1,
	skyColor: [0.899982, 0.799965, 0.699972],
	sun: { azimuth: (60 * Math.PI) / 180, incidence: (48 * Math.PI) / 180 },
	bases: [
		[-314.553, 209.451, 133.692, 2.0398],
		[355.75, 112.554, 103.152, -0.25998]
	],
	observers: [
		['Diamond Sword Camera 1', 301.609, 64.883, 139.375, -0.425976, -0.784045],
		['Diamond Sword Camera 2', 349.954, 80.971, 112.072, -0.281975, 0.0892284],
		['Diamond Sword Camera 3', 346.181, 91.377, 118.151, -0.439976, -0.875916],
		['Diamond Sword Camera 4', 347.214, 103.692, 123.102, -0.207979, -2.56828],
		['Diamond Sword Camera 5', 323.353, 142.046, 117.846, -0.125976, -2.45642],
		['Midfield Camera 1', 96.119, 128.706, 115.795, -0.373974, 0.716993],
		['Midfield Camera 2', -34.263, 231.801, 41.506, -0.672193, -1.61138],
		['Blood Eagle Camera 1', -284.394, 252.875, 151.466, -0.244196, 2.64029],
		['Blood Eagle Camera 2', -298.393, 235.07, 149.979, -0.297779, 0.992678],
		['Blood Eagle Camera 3', -314.971, 194.421, 158, -0.533781, -0.089518],
		['Blood Eagle Camera 4', -226.862, 200.417, 160.219, -0.473779, 1.29453],
		['Midfield Camera 3', -73.567, 357.842, 128.428, -0.539771, -2.58332],
		['Midfield Camera 4', -27.745, 272.079, -29.516, 0.51778, -2.41193]
	]
};

export const citadels: TribesMap = {
	id: 'citadels',
	name: 'Citadels',
	terrain: '/data/tribes/maps/citadels/terrain.bin',
	origin: -3072,
	heightRange: [68.94, 94.01],
	world: {
		tiles: '/images/tribes/maps/citadels/tiles.png',
		sky: '/images/tribes/worlds/alien/aliensky_cloudyday.png'
	},
	interiors: {
		data: '/data/tribes/maps/citadels/interiors.bin',
		textures: '/images/tribes/maps/citadels/interiors.png',
		lightmaps: '/images/tribes/maps/citadels/lightmaps.png'
	},
	haze: [300, 600],
	cdTrack: 10,
	skyHeight: Math.atan(1500 / 800),
	sun: { azimuth: (60 * Math.PI) / 180, incidence: (45 * Math.PI) / 180 },
	bases: [
		[-613.36, -661.69, 129.154, 2.29988],
		[323.291, 366.478, 129.154, -0.47998]
	],
	observers: [
		['Diamond Sword Camera 1', 340.558, 302.542, 159.209, -0.307993, 0.422748],
		['Midfield Camera 1', 327.845, 12.847, 154.409, -0.311992, 2.40661],
		['Midfield Camera 2', -130.478, -40.984, 189.611, -0.417991, 3.11653],
		['Midfield Camera 3', -599.862, -141.111, 174.528, -0.225991, -2.53057],
		['Blood Eagle Camera 1', -611.138, -593.011, 157.229, -0.32599, 3.12041]
	]
};

export const crisscross: TribesMap = {
	id: 'crisscross',
	name: 'Criss Cross',
	terrain: '/data/tribes/maps/crisscross/terrain.bin',
	origin: -3072,
	heightRange: [7.58, 152.12],
	world: {
		tiles: '/images/tribes/maps/crisscross/tiles.png',
		sky: '/images/tribes/worlds/mars/marsday.png'
	},
	interiors: {
		data: '/data/tribes/maps/crisscross/interiors.bin',
		textures: '/images/tribes/maps/crisscross/interiors.png',
		lightmaps: '/images/tribes/maps/crisscross/lightmaps.png'
	},
	haze: [750, 900],
	cdTrack: 10,
	skyHeight: Math.atan(800 / 800),
	sun: { azimuth: (60 * Math.PI) / 180, incidence: (45 * Math.PI) / 180 },
	bases: [
		[119.966, -636.317, 104.434, -1.17984],
		[-154.516, 948.426, 110.517, 1.39985]
	],
	observers: [
		['Midfield Camera 1', 56.017, 143.424, 116.667, -0.199994, 1.38315],
		['Midfield Camera 2', -477.815, 508.303, 72.792, -0.199994, 0.323236],
		['Diamond Sword Camera 1', -172.978, 880.934, 131.46, -0.199994, -0.116743],
		['Midfield Camera 3', -477.774, -247.036, 179.98, -0.199994, -0.116742],
		['Blood Eagle Camera 1', 58.864, -625.315, 122.009, -0.199994, -1.65665]
	]
};

export const peakperformance: TribesMap = {
	id: 'peakperformance',
	name: 'Peak Performance',
	terrain: '/data/tribes/maps/peakperformance/terrain.bin',
	origin: -3072,
	heightRange: [1.5, 167.36],
	world: {
		tiles: '/images/tribes/maps/peakperformance/tiles.png',
		sky: '/images/tribes/worlds/desert/deserttansky.png'
	},
	interiors: {
		data: '/data/tribes/maps/peakperformance/interiors.bin',
		textures: '/images/tribes/maps/peakperformance/interiors.png',
		lightmaps: '/images/tribes/maps/peakperformance/lightmaps.png'
	},
	haze: [240, 269],
	cdTrack: 4,
	skyHeight: Math.atan(400 / 800),
	sun: { azimuth: (110 * Math.PI) / 180, incidence: (80 * Math.PI) / 180 },
	bases: [
		[87.267, -138.961, 127.461, 0],
		[86.818, -138.812, 127.626, 0]
	],
	observers: [
		['Midfield Camera 1', 223.764, 22.219, 191.463, -0.199989, 0.699989],
		['Midfield Camera 2', -51.66, 155.532, 163.814, -0.199988, 1.1199],
		['Diamond Sword Camera 1', 76.041, -139.629, 145.251, -0.199988, 0.623217],
		['Midfield Camera 3', -91.088, -304.092, 164.212, -0.199988, -2.79986],
		['Midfield Camera 4', 238.486, -479.129, 177.945, -0.199986, 0.823215]
	]
};

export const templeofdoom: TribesMap = {
	id: 'templeofdoom',
	name: 'Temple of Doom',
	terrain: '/data/tribes/maps/templeofdoom/terrain.bin',
	origin: -3072,
	heightRange: [146.79, 72.67],
	world: { tiles: '/images/tribes/maps/templeofdoom/tiles.png' },
	interiors: {
		data: '/data/tribes/maps/templeofdoom/interiors.bin',
		textures: '/images/tribes/maps/templeofdoom/interiors.png',
		lightmaps: '/images/tribes/maps/templeofdoom/lightmaps.png'
	},
	haze: [400, 500],
	cdTrack: 7,
	skyHeight: Math.atan(400 / 800),
	// Its 14-panel nitesky.dml has no known layout yet, so it uses the mission's sky colour.
	skyColor: [0, 0, 0],
	sun: { azimuth: (140.25 * Math.PI) / 180, incidence: (10 * Math.PI) / 180 },
	bases: [
		[236.932, 538.607, 151.05, -1.59949],
		[297.267, -486.849, 150.445, 0]
	],
	observers: [
		['Midfield Camera 1', -100.813, 42.529, 180.516, -0.0479681, 2.34684],
		['Blood Eagle Camera 1', 179.5, 484.2, 183.484, -0.177962, -1.17486],
		['Midfield Camera 2', 202.416, -565.15, 183.011, -0.199958, -0.871055],
		['Midfield Camera 3', -245.945, -49.971, 200.931, -0.217956, -0.868942],
		['Midfield Camera 4', -168.15, 8.814, 159.134, -0.301949, 2.22205],
		['Midfield Camera 5', -206.75, 7.636, 167.281, -0.159949, -2.31444],
		['Midfield Camera 6', -191.241, -22.414, 177.637, -0.315949, -0.494617],
		['Midfield Camera 7', -193.141, 3.975, 219.224, -0.535783, -2.53653]
	]
};

export const towers: TribesMap = {
	id: 'towers',
	name: 'Towers',
	terrain: '/data/tribes/maps/towers/terrain.bin',
	origin: -3072,
	heightRange: [24.86, 229.94],
	world: {
		tiles: '/images/tribes/maps/towers/tiles.png',
		sky: '/images/tribes/worlds/lush/litesky.png'
	},
	interiors: {
		data: '/data/tribes/maps/towers/interiors.bin',
		textures: '/images/tribes/maps/towers/interiors.png',
		lightmaps: '/images/tribes/maps/towers/lightmaps.png'
	},
	haze: [300, 700],
	cdTrack: 5,
	skyHeight: Math.atan(600 / 800),
	sun: { azimuth: (140 * Math.PI) / 180, incidence: (42 * Math.PI) / 180 },
	bases: [
		[-197.803, 241.956, 141.599, 0],
		[203.419, -180.831, 158.439, 0]
	],
	observers: [
		['Midfield Camera 1', -35.295, -174.807, 214.464, -0.423984, 2.67052],
		['Midfield Camera 2', -371.447, -182.275, 181.834, -0.369979, -0.839149],
		['Midfield Camera 3', -431.362, 106.948, 169.183, -0.351978, -1.72096],
		['Midfield Camera 4', 16.731, 36.978, 215.954, -0.511974, 2.45222],
		['Midfield Camera 5', 219.33, 14.11, 205.935, -0.375972, 1.14713]
	]
};

export const valhalla: TribesMap = {
	id: 'valhalla',
	name: 'Valhalla',
	terrain: '/data/tribes/maps/valhalla/terrain.bin',
	origin: -3072,
	heightRange: [0.7, 148.4],
	world: { tiles: '/images/tribes/maps/valhalla/tiles.png' },
	interiors: {
		data: '/data/tribes/maps/valhalla/interiors.bin',
		textures: '/images/tribes/maps/valhalla/interiors.png',
		lightmaps: '/images/tribes/maps/valhalla/lightmaps.png'
	},
	haze: [150, 275],
	cdTrack: 10,
	skyHeight: Math.atan(600 / 800),
	skyColor: [0.839206, 0.882342, 0.909794],
	sun: { azimuth: (-135 * Math.PI) / 180, incidence: (35.264 * Math.PI) / 180 },
	snow: { intensity: 1, wind: [0.199992, 0.299992, -35] },
	bases: [
		[172.441, -655.929, 76.863, -2.9399],
		[335.764, -66.602, 32.81, 3.12307]
	],
	observers: [
		['Blood Eagle Camera 1', 177.977, -592.387, 103.709, 0, 2.75577],
		['Diamond Sword Camera 1', 313.989, -123.731, 61.395, 0, -0.839987],
		['Midfield Camera 1', 180.812, -375.537, 99.182, 0, -1.69991],
		['Midfield Camera 2', 400.875, -356.251, 98.856, 0, -1.93991],
		['Midfield Camera 3', 67.464, -291.825, 70.641, 0, 0.279999]
	]
};

export const annihilator: TribesMap = {
	id: 'annihilator',
	name: 'Annihilator',
	terrain: '/data/tribes/maps/annihilator/terrain.bin',
	origin: -1536,
	heightRange: [1.39, 17.08],
	world: {
		tiles: '/images/tribes/maps/annihilator/tiles.png',
		sky: '/images/tribes/worlds/desert/deserttansky.png'
	},
	interiors: {
		data: '/data/tribes/maps/annihilator/interiors.bin',
		textures: '/images/tribes/maps/annihilator/interiors.png',
		lightmaps: '/images/tribes/maps/annihilator/lightmaps.png'
	},
	haze: [250, 400],
	cdTrack: 2,
	skyHeight: Math.atan(600 / 800),
	sun: { azimuth: (0 * Math.PI) / 180, incidence: (60 * Math.PI) / 180 },
	bases: [
		[108.754, -246.089, 6.712, 0.78539],
		[-108.754, 246.089, 6.712, 0.78539]
	],
	observers: [
		['Blood Eagle Camera 1', 91.138, -181.368, 45.856, -0.299993, -3.14152],
		['Midfield Camera 1', 28.68, 4.549, 31.199, -0.299993, 1.57072],
		['Diamond Sword Camera 1', -166.789, 250.972, 39.756, -0.299993, -1.57072]
	]
};

export const hexbreaker: TribesMap = {
	id: 'hexbreaker',
	name: 'Hexbreaker',
	terrain: '/data/tribes/maps/hexbreaker/terrain.bin',
	origin: -1536,
	heightRange: [1.79, 94.06],
	world: {
		tiles: '/images/tribes/maps/hexbreaker/tiles.png',
		sky: '/images/tribes/worlds/alien/aliensky_cloudyday.png'
	},
	interiors: {
		data: '/data/tribes/maps/hexbreaker/interiors.bin',
		textures: '/images/tribes/maps/hexbreaker/interiors.png',
		lightmaps: '/images/tribes/maps/hexbreaker/lightmaps.png'
	},
	haze: [400, 500],
	cdTrack: 5,
	skyHeight: Math.atan(600 / 800),
	sun: { azimuth: (0 * Math.PI) / 180, incidence: (60 * Math.PI) / 180 },
	bases: [
		[-1.53, 224.001, 56.099, 0],
		[1.327, -224.632, 55.825, 0]
	],
	observers: [
		['Midfield Camera 1', -231.663, 134.917, 98.664, -0.299993, 1.38314],
		['Midfield Camera 2', -309.521, -127.645, 60.066, 0, 2.28314],
		['Midfield Camera 3', -61.486, -386.753, 70.238, -0.0999993, -0.899988],
		['Midfield Camera 4', 329.349, -218.506, 90.464, -0.349993, 1.04314],
		['Midfield Camera 5', 413.424, 129.903, 105.148, -0.399993, 1.60313],
		['Blood Eagle Camera 1', -20.059, 288.108, 63.495, 0, -0.479991]
	]
};

export const adishbestservedcold: TribesMap = {
	id: 'adishbestservedcold',
	name: 'A Dish Best Served Cold',
	terrain: '/data/tribes/maps/adishbestservedcold/terrain.bin',
	origin: -3072,
	heightRange: [-21.84, 241.84],
	world: {
		tiles: '/images/tribes/maps/adishbestservedcold/tiles.png',
		sky: '/images/tribes/worlds/ice/greysky.png'
	},
	interiors: {
		data: '/data/tribes/maps/adishbestservedcold/interiors.bin',
		textures: '/images/tribes/maps/adishbestservedcold/interiors.png',
		lightmaps: '/images/tribes/maps/adishbestservedcold/lightmaps.png'
	},
	haze: [400, 500],
	cdTrack: 11,
	skyHeight: Math.atan(600 / 13000),
	sun: { azimuth: (60 * Math.PI) / 180, incidence: (61 * Math.PI) / 180 },
	bases: [
		[590.392, 229.795, 52.235, -2.1396],
		[-571.625, -351.272, 92.486, 0.82029]
	],
	observers: [
		['Blood Eagle Camera 1', 496.062, 162.627, 141.703, -0.299982, -0.556703],
		['Midfield Camera 1', 161.438, -0.41, 252.338, -0.399982, 0.556702],
		['Midfield Camera 2', -371.25, -330.144, 151.287, -0.299984, 0.556701]
	]
};

export const bloodyvengeance: TribesMap = {
	id: 'bloodyvengeance',
	name: 'Bloody Vengeance',
	terrain: '/data/tribes/maps/bloodyvengeance/terrain.bin',
	origin: -3072,
	heightRange: [2.75, 104.91],
	world: {
		tiles: '/images/tribes/maps/bloodyvengeance/tiles.png',
		sky: '/images/tribes/worlds/mars/marsdaycloud.png'
	},
	interiors: {
		data: '/data/tribes/maps/bloodyvengeance/interiors.bin',
		textures: '/images/tribes/maps/bloodyvengeance/interiors.png',
		lightmaps: '/images/tribes/maps/bloodyvengeance/lightmaps.png'
	},
	haze: [350, 475],
	cdTrack: 8,
	skyHeight: Math.atan(400 / 800),
	sun: { azimuth: (-69 * Math.PI) / 180, incidence: (38 * Math.PI) / 180 },
	bases: [
		[608.63, 722.251, 98.999, 0],
		[369.055, 119.029, 97.774, 3.10317]
	],
	observers: [
		['Blood Eagle Camera 1', 510.122, 659.404, 140.472, -0.353773, -0.783187],
		['Midfield Camera 1', 709.97, 836.147, 151.491, -0.489771, 2.20412],
		['Blood Eagle Camera 2', 676.723, 799.835, 79.858, -0.481765, 2.31914],
		['Blood Eagle Camera 3', 580.963, 799.98, 80.059, -0.577764, -2.36582],
		['Blood Eagle Camera 4', 604.942, 616.887, 108.173, 0.0142341, 0.0154529],
		['Midfield Camera 2', 406.362, 459.135, 115.594, -0.247764, -0.884973],
		['Diamond Sword Camera 1', 463.846, 164.673, 147.54, -0.403762, 2.32632],
		['Midfield Camera 3', 271.144, 1.299, 157.84, -0.47576, -0.826751],
		['Diamond Sword Camera 2', 297.686, 43.514, 78.764, -0.782201, -0.832189],
		['Diamond Sword Camera 3', 304.857, 32.827, 78.602, -0.280203, -0.957902],
		['Diamond Sword Camera 4', 393.671, 39.873, 78.606, -0.598201, 0.693507],
		['Midfield Camera 4', 379.184, 246.443, 112.084, -0.130203, 3.11963],
		['Midfield Camera 5', 610.678, 375.097, 109.045, -0.152203, 1.77263]
	]
};

export const hammerdown: TribesMap = {
	id: 'hammerdown',
	name: 'Hammer Down',
	terrain: '/data/tribes/maps/hammerdown/terrain.bin',
	origin: -3072,
	heightRange: [25.5, 261.11],
	world: {
		tiles: '/images/tribes/maps/hammerdown/tiles.png',
		sky: '/images/tribes/worlds/lush/litesky.png'
	},
	interiors: {
		data: '/data/tribes/maps/hammerdown/interiors.bin',
		textures: '/images/tribes/maps/hammerdown/interiors.png',
		lightmaps: '/images/tribes/maps/hammerdown/lightmaps.png'
	},
	haze: [650, 1000],
	cdTrack: 4,
	skyHeight: Math.atan(1000 / 800),
	sun: { azimuth: (60 * Math.PI) / 180, incidence: (45 * Math.PI) / 180 },
	bases: [
		[-181.46, 277.602, 219.951, 0],
		[307.848, -399.832, 103.04, 1.57073]
	],
	observers: [
		['Diamond Sword Camera 1', 233.487, -426.777, 125.255, -0.417988, -1.00545],
		['Midfield Camera 1', 585.625, -195.334, 186.211, -0.217984, 1.40541],
		['Midfield Camera 2', -66.165, -407.782, 99.335, -0.217981, 1],
		['Midfield Camera 3', -409.405, 60.169, 232, -0.217977, -1.5],
		['Midfield Camera 4', 317.142, 344.19, 198.564, -0.217975, 1.5],
		['Blood Eagle Camera 1', -117.689, 309.616, 264.75, -0.217972, 1.79996]
	]
};

export const noquarter: TribesMap = {
	id: 'noquarter',
	name: 'No Quarter',
	terrain: '/data/tribes/maps/noquarter/terrain.bin',
	origin: -3072,
	heightRange: [0.18, 85.59],
	world: {
		tiles: '/images/tribes/maps/noquarter/tiles.png',
		sky: '/images/tribes/worlds/alien/aliensky_cloudyday.png'
	},
	interiors: {
		data: '/data/tribes/maps/noquarter/interiors.bin',
		textures: '/images/tribes/maps/noquarter/interiors.png',
		lightmaps: '/images/tribes/maps/noquarter/lightmaps.png'
	},
	haze: [300, 650],
	cdTrack: 11,
	skyHeight: Math.atan(600 / 800),
	sun: { azimuth: (60 * Math.PI) / 180, incidence: (32 * Math.PI) / 180 },
	bases: [
		[46.82, -117.161, 70.152, -1.81993],
		[-534.151, -132.653, 65.299, 1.46317]
	],
	observers: [
		['Blood Eagle Camera 1', 91.239, -58.008, 117.555, -0.345945, 2.03486],
		['Blood Eagle Camera 2', 49.36, -131.459, 109.534, -0.541943, 0.537784],
		['Midfield Camera 1', -69.264, -166.781, 95.785, -0.399941, -0.859954],
		['Midfield Camera 2', -307.959, -308.937, 60.212, -0.139941, 0.514263],
		['Diamond Sword Camera 1', -581.679, -182.001, 109.903, -0.387939, -1.18544],
		['Diamond Sword Camera 2', -541.621, -145.593, 104.59, -0.277945, -0.853943],
		['Midfield Camera 3', -402.864, -37.478, 106.717, -0.357943, 2.42536],
		['Midfield Camera 4', -151.11, 59.406, 60.068, -0.149943, -2.61166]
	]
};

export const seekanddestroy: TribesMap = {
	id: 'seekanddestroy',
	name: 'Seek and Destroy',
	terrain: '/data/tribes/maps/seekanddestroy/terrain.bin',
	origin: -3072,
	heightRange: [44.38, 159.27],
	world: { tiles: '/images/tribes/maps/seekanddestroy/tiles.png' },
	interiors: {
		data: '/data/tribes/maps/seekanddestroy/interiors.bin',
		textures: '/images/tribes/maps/seekanddestroy/interiors.png',
		lightmaps: '/images/tribes/maps/seekanddestroy/lightmaps.png'
	},
	haze: [220, 600],
	cdTrack: 8,
	skyHeight: Math.atan(800 / 1200),
	skyColor: [0, 0, 0],
	sun: { azimuth: (115 * Math.PI) / 180, incidence: (43 * Math.PI) / 180 },
	bases: [
		[-128.595, 356.5, 96.229, 0],
		[188.317, -184.952, 101.375, 0]
	],
	observers: [
		['Midfield Camera 1', 46.863, 92.177, 211.011, 0, -2.73978],
		['Midfield Camera 2', 67.901, 118.384, 210.96, 0, 0.639976],
		['Midfield Camera 3', 282.61, 233.893, 102.927, 0, -0.779976],
		['Midfield Camera 4', -309.391, -26.617, 82.919, 0, 2.33978]
	]
};

export const siege: TribesMap = {
	id: 'siege',
	name: 'Siege',
	terrain: '/data/tribes/maps/siege/terrain.bin',
	origin: -3072,
	heightRange: [0.03, 249.88],
	world: { tiles: '/images/tribes/maps/siege/tiles.png' },
	interiors: {
		data: '/data/tribes/maps/siege/interiors.bin',
		textures: '/images/tribes/maps/siege/interiors.png',
		lightmaps: '/images/tribes/maps/siege/lightmaps.png'
	},
	haze: [300, 400],
	cdTrack: 7,
	skyHeight: Math.atan(14000 / 800),
	skyColor: [0, 0, 0],
	sun: { azimuth: (60 * Math.PI) / 180, incidence: (45 * Math.PI) / 180 },
	bases: [
		[-354.014, 868.412, 130.384, 2.53969],
		[-647.313, 317.206, 112.203, -0.42008]
	],
	observers: [
		['Diamond Sword Camera 1', -655.003, 434.25, 109.625, -0.169981, -2.90506],
		['Diamond Sword Camera 2', -622, 354.718, 105.752, -0.561978, 0.190703],
		['Diamond Sword Camera 3', -661.594, 307.17, 135.946, -0.441981, -0.933428],
		['Diamond Sword Camera 4', -652.943, 302.052, 87.47, -0.370178, 2.71619],
		['Midfield Camera 1', -350.177, 496.082, 221.293, -0.658174, 0.750218],
		['Blood Eagle Camera 1', -349.255, 754.024, 131.087, -0.200175, 0.204197],
		['Blood Eagle Camera 2', -385.823, 836.209, 123.55, -0.446174, -3.07289],
		['Blood Eagle Camera 3', -369.75, 864.25, 155.312, -0.499776, -1.31716],
		['Blood Eagle Camera 4', -344.955, 882.375, 105.938, -0.469773, -0.609407],
		['Blood Eagle Camera 5', -261.375, 861.07, 183.137, -0.471769, 1.88149],
		['Diamond Sword Camera 5', -731.189, 302.375, 156.327, -0.451766, -1.05747]
	]
};

export const tribesMaps: Record<string, TribesMap> = {
	broadside,
	raindance,
	scarabrae,
	dangerouscrossing,
	stonehenge,
	blastside,
	simoom,
	snowblind,
	rollercoaster,
	canyoncrusade,
	sulfurious,
	acrophobia,
	avalanchemkii,
	cloakofnight,
	desertofdeath,
	domino,
	iceridge,
	nightslide,
	northernlights,
	obfuscation,
	reliquary,
	anthill,
	citadels,
	crisscross,
	peakperformance,
	templeofdoom,
	towers,
	valhalla,
	annihilator,
	hexbreaker,
	adishbestservedcold,
	bloodyvengeance,
	hammerdown,
	noquarter,
	seekanddestroy,
	siege
};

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
