import type { StarSystem, SystemTraffic } from '$lib/types/orbitalVelocity';
import { placePhenomenon } from '../phenomena';
import { placeStation } from '../stations';
import { hypergate, onMap } from './gates';
import { generateSystem, type SystemRecipe } from './generate';

/** Each system's file, which only has what was edited in the game. */
const FILES = import.meta.glob<object>('./*.json', { eager: true, import: 'default' });

export const HALLAM: Partial<SystemTraffic> = {
	most: 10,
	every: [3, 9],
	fleets: 0.15,
	factions: { gold: 2, white: 1, blue: 0.5 },
	groups: { 'traders-heavy': 1.5, 'traders-light': 1, 'port-services': 0.5, miners: 0.5 }
};

export const CORDON: Partial<SystemTraffic> = {
	most: 12,
	every: [3, 8],
	fleets: 0.5,
	pilots: 0.015,
	factions: { blue: 6, white: 1 },
	groups: { 'military-patrols': 4, 'capital-fleets': 0.8 }
};

export const GUTTER: Partial<SystemTraffic> = {
	most: 8,
	every: [5, 14],
	fleets: 0.35,
	pilots: 0.045,
	factions: { pirates: 1 },
	groups: { 'attack-raiders': 6, smugglers: 1 }
};

/** Strata's corner of the Reach: its own ore haulers and miners, with Bastion looking in. */
const STRATA: Partial<SystemTraffic> = {
	...HALLAM,
	factions: { teal: 3, gold: 1, blue: 0.5 },
	groups: { miners: 2, 'traders-heavy': 1.5, 'traders-light': 0.5, 'capital-fleets': 0.3 }
};

export const SHOALS: Partial<SystemTraffic> = {
	most: 4,
	every: [10, 30],
	fleets: 0.08,
	groups: { explorers: 2, miners: 1.5 }
};

/** Makes a region's systems, with its traffic unless a system has its own, in the colors of the nebula each one is in. */
const made =
	(traffic: Partial<SystemTraffic>, extra: Partial<SystemRecipe> = {}) =>
	(recipe: Parameters<typeof onMap>[0]) =>
		generateSystem(
			onMap({ traffic, ...extra, ...recipe, skyFromMap: true }),
			FILES[`./${recipe.id}.json`] ?? {}
		);

const hallam = made(HALLAM);
const cordon = made(CORDON);
const gutter = made(GUTTER, { noLanding: true });
const shoals = made(SHOALS);

/** The ends of the Mail Corps' wormholes, which only holders of its pass can use. */
const MAIL_ENDS = ['rivet', 'muster', 'shoal'];

function mailWormhole(system: string, name: string, description: string, x: number, y: number) {
	const [gateway, ...gates] = MAIL_ENDS.filter((end) => end !== system).map((end) => ({
		system: end,
		object: `${end}-mail`
	}));
	return placePhenomenon(`${system}-mail`, {
		name,
		description,
		x,
		y,
		radius: 80,
		gateway,
		gates,
		look: { phenomenon: 'wormhole' }
	});
}

/** The systems around the Inner Run, each in a region of its own kind. */
export const OUTER_SYSTEMS: StarSystem[] = [
	// Hallam Reach, to the west.
	hallam({
		id: 'hallamgate',
		seed: 101,
		planets: [4, 5],
		stations: [3, 4],
		rocks: 'iron',
		extras: [
			placeStation('gate', {
				id: 'hallamgate-gate',
				name: 'Hallam Gate',
				description:
					'The gate the Reach is named for. Hallam built it to get its freighters to market, and charges nobody for using it.',
				x: -3400,
				y: 2300,
				...hypergate('hallamgate')
			})
		]
	}),
	hallam({
		id: 'rivet',
		seed: 102,
		planets: [2, 3],
		stations: [1, 2],
		rocks: 'rubble',
		extras: [
			mailWormhole(
				'rivet',
				'West Sorting',
				'The western end of the Mail Corps’ private wormholes. A buoy asks everyone who comes close for their employee number.',
				3500,
				-2800
			)
		]
	}),
	hallam({
		id: 'slagheap',
		traffic: STRATA,
		seed: 103,
		planets: [1, 3],
		stations: [1, 2],
		rocks: 'iron'
	}),
	hallam({
		id: 'boltwell',
		traffic: STRATA,
		seed: 104,
		planets: [2, 4],
		stations: [1, 2],
		rocks: 'stony'
	}),
	hallam({
		id: 'foundry',
		traffic: STRATA,
		seed: 105,
		planets: [2, 3],
		stations: [2, 3],
		rocks: 'copper'
	}),
	hallam({
		id: 'tally',
		seed: 106,
		planets: [1, 3],
		stations: [1, 1],
		rocks: 'distant'
	}),
	hallam({
		id: 'washer',
		seed: 107,
		planets: [2, 3],
		stations: [1, 2],
		rocks: 'icy',
		extras: [
			placePhenomenon('washer-wormhole', {
				name: 'The Spin Cycle',
				description:
					'A wormhole Hallam’s surveyors gave up on charting, since it never came out in the same place twice.',
				x: 3300,
				y: 2900,
				radius: 90,
				gateway: { system: 'edge', object: 'edge-wormhole' },
				adrift: true,
				look: { phenomenon: 'wormhole' }
			})
		]
	}),

	// The Cordon, to the north.
	cordon({
		id: 'gatehouse',
		seed: 111,
		planets: [1, 2],
		stations: [2, 2],
		rocks: 'stony',
		extras: [
			placeStation('gate', {
				id: 'gatehouse-gate',
				name: 'Cordon Gate',
				description:
					'The navy’s way in and out of the Cordon. Everything that comes through it does so in front of a lot of guns.',
				x: 3100,
				y: -2600,
				...hypergate('gatehouse')
			})
		]
	}),
	cordon({
		id: 'bastion',
		seed: 112,
		planets: [3, 5],
		stations: [3, 4],
		rocks: 'distant',
		// Fleet headquarters, which only lets in pilots the navy is on good terms with.
		guarded: 10,
		traffic: { ...CORDON, most: 16, groups: { 'military-patrols': 5, 'capital-fleets': 2 } }
	}),
	cordon({
		id: 'muster',
		seed: 113,
		planets: [2, 3],
		stations: [1, 2],
		rocks: 'boulders',
		extras: [
			mailWormhole(
				'muster',
				'North Sorting',
				'The northern end of the Mail Corps’ private wormholes. Bastion lets it stay because its own mail comes this way.',
				-3400,
				2900
			)
		]
	}),
	cordon({
		id: 'redoubt',
		seed: 114,
		planets: [1, 3],
		stations: [1, 2],
		rocks: 'iron',
		middle: placePhenomenon('redoubt-star', {
			name: 'Redoubt',
			description:
				'A neutron star. The navy likes it because nobody else wants to live next to one.',
			x: 0,
			y: 0,
			radius: 24,
			axis: [0.3, 0.9, 0.3],
			look: { phenomenon: 'neutron-star' }
		})
	}),
	cordon({
		id: 'parade',
		seed: 115,
		planets: [2, 3],
		stations: [1, 2],
		rocks: 'stony'
	}),
	cordon({
		id: 'sentry',
		seed: 116,
		planets: [1, 2],
		stations: [1, 1],
		rocks: 'passing'
	}),
	cordon({
		id: 'quartermaster',
		seed: 117,
		planets: [2, 4],
		stations: [2, 3],
		rocks: 'stony'
	}),

	// The Gutter, to the east. Nowhere to land.
	gutter({
		id: 'skint',
		seed: 121,
		planets: [1, 2],
		stations: [0, 0],
		rocks: 'rubble'
	}),
	gutter({
		id: 'gutter',
		seed: 122,
		planets: [2, 3],
		stations: [0, 1],
		rocks: 'thick',
		traffic: { ...GUTTER, most: 11 }
	}),
	gutter({
		id: 'knuckle',
		seed: 123,
		planets: [1, 2],
		stations: [0, 0],
		rocks: 'boulders'
	}),
	gutter({
		id: 'sorrow',
		seed: 124,
		planets: [1, 3],
		stations: [0, 0],
		rocks: 'coal'
	}),
	gutter({
		id: 'redeye',
		seed: 125,
		planets: [1, 2],
		stations: [0, 1],
		rocks: 'coal'
	}),
	gutter({
		id: 'blackwater',
		seed: 126,
		planets: [0, 1],
		stations: [0, 0],
		rocks: 'icy',
		middle: placePhenomenon('blackwater-hole', {
			name: 'Blackwater',
			description:
				'A black hole. The pirates dump what they can’t sell in here, and some of what they can.',
			x: 0,
			y: 0,
			radius: 110,
			axis: [0.22, 0.95, 0.24],
			look: { phenomenon: 'black-hole' }
		})
	}),
	gutter({
		id: 'lastcall',
		seed: 127,
		planets: [1, 2],
		stations: [0, 0],
		rocks: 'rubble',
		extras: [
			placePhenomenon('lastcall-wormhole', {
				name: 'The Back Door',
				description:
					'A wormhole that doesn’t stay put at the far end. People who owe money here are fond of it.',
				x: 3000,
				y: -3300,
				radius: 90,
				gateway: { system: 'edge', object: 'edge-wormhole' },
				adrift: true,
				look: { phenomenon: 'wormhole' }
			})
		]
	}),

	// The Far Shoals, to the south.
	shoals({
		id: 'shoal',
		seed: 131,
		planets: [2, 3],
		stations: [1, 1],
		rocks: 'mixed',
		extras: [
			mailWormhole(
				'shoal',
				'South Sorting',
				'The southern end of the Mail Corps’ private wormholes, and the reason anyone in the Shoals gets a birthday card on time.',
				3300,
				3000
			)
		]
	}),
	shoals({
		id: 'driftwood',
		seed: 132,
		planets: [1, 3],
		stations: [0, 1],
		rocks: 'thick'
	}),
	shoals({
		id: 'saltmarsh',
		seed: 133,
		planets: [2, 4],
		stations: [1, 1],
		rocks: 'crystal'
	}),
	shoals({
		id: 'lowtide',
		seed: 134,
		planets: [1, 2],
		stations: [0, 1],
		rocks: 'copper'
	}),
	shoals({
		id: 'longquiet',
		seed: 135,
		planets: [0, 1],
		stations: [0, 0],
		rocks: 'icy'
	}),
	shoals({
		id: 'cinderlight',
		seed: 136,
		planets: [2, 3],
		stations: [0, 1],
		rocks: 'coal'
	}),
	shoals({
		id: 'gull',
		seed: 137,
		planets: [1, 3],
		stations: [0, 1],
		rocks: 'crystal'
	}),
	shoals({
		id: 'farthing',
		seed: 138,
		planets: [1, 2],
		stations: [0, 1],
		rocks: 'boulders'
	}),
	shoals({
		id: 'edge',
		seed: 139,
		planets: [0, 2],
		stations: [0, 0],
		rocks: 'icy',
		middle: placePhenomenon('edge-star', {
			name: 'Edge of the Map',
			description:
				'A neutron star at the far end of the charts. Whoever drew them stopped here and wrote “and so on”.',
			x: 0,
			y: 0,
			radius: 22,
			axis: [0.5, 0.8, 0.3],
			look: { phenomenon: 'neutron-star' }
		}),
		extras: [
			placePhenomenon('edge-wormhole', {
				name: 'And So On',
				description:
					'A wormhole past the last thing on the charts. Where it comes out changes from one trip to the next.',
				x: -3200,
				y: 3000,
				radius: 90,
				gateway: { system: 'lastcall', object: 'lastcall-wormhole' },
				adrift: true,
				look: { phenomenon: 'wormhole' }
			})
		]
	})
];
