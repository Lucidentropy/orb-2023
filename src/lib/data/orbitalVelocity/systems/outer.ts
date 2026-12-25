import type { StarSystem, SystemTraffic } from '$lib/types/orbitalVelocity';
import { placePhenomenon } from '../phenomena';
import { placeStation } from '../stations';
import { hypergate } from './gates';
import { generateSystem, type SystemRecipe } from './generate';

/** Each system's file, which only has what was edited in the game. */
const FILES = import.meta.glob<object>('./*.json', { eager: true, import: 'default' });

const HALLAM: Partial<SystemTraffic> = {
	most: 10,
	every: [3, 9],
	fleets: 0.15,
	factions: { gold: 2, white: 1, blue: 0.5 },
	groups: { 'traders-heavy': 1.5, 'traders-light': 1, 'port-services': 0.5, miners: 0.5 }
};

const CORDON: Partial<SystemTraffic> = {
	most: 12,
	every: [3, 8],
	fleets: 0.5,
	pilots: 0.015,
	factions: { blue: 6, white: 1 },
	groups: { 'military-patrols': 4, 'capital-fleets': 0.8 }
};

const GUTTER: Partial<SystemTraffic> = {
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

const SHOALS: Partial<SystemTraffic> = {
	most: 4,
	every: [10, 30],
	fleets: 0.08,
	groups: { explorers: 2, miners: 1.5 }
};

/** Makes a region's systems, with its traffic unless a system has its own, in the colors of the nebula each one is in. */
const made =
	(traffic: Partial<SystemTraffic>, extra: Partial<SystemRecipe> = {}) =>
	(recipe: SystemRecipe) =>
		generateSystem(
			{ traffic, ...extra, ...recipe, skyFromMap: true },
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
		name: 'Hallamgate',
		map: { x: -420, y: -40 },
		links: ['rivet', 'slagheap', 'boltwell', 'foundry', 'tally'],
		seed: 101,
		planets: [4, 5],
		stations: [3, 4],
		asteroids: 'some',
		rocks: 'iron',
		extras: [
			placeStation('gate', {
				id: 'hallamgate-gate',
				name: 'Hallam Gate',
				description:
					'The gate the Reach is named for. Hallam built it to get its freighters to market, and charges nobody for using it.',
				x: -3400,
				y: 2300,
				...hypergate('hallamgate-gate')
			})
		]
	}),
	hallam({
		id: 'rivet',
		name: 'Rivet',
		map: { x: -320, y: 30 },
		links: ['quillon', 'hallamgate', 'washer', 'slagheap'],
		seed: 102,
		planets: [2, 3],
		stations: [1, 2],
		asteroids: 'few',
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
		faction: 'teal',
		traffic: STRATA,
		name: 'Slagheap',
		map: { x: -360, y: -150 },
		links: ['rivet', 'hallamgate', 'boltwell', 'muster'],
		seed: 103,
		planets: [1, 3],
		stations: [1, 2],
		asteroids: 'many',
		rocks: 'iron'
	}),
	hallam({
		id: 'boltwell',
		faction: 'teal',
		traffic: STRATA,
		name: 'Boltwell',
		map: { x: -530, y: -125 },
		links: ['hallamgate', 'slagheap', 'foundry'],
		seed: 104,
		planets: [2, 4],
		stations: [1, 2],
		asteroids: 'some',
		rocks: 'stony'
	}),
	hallam({
		id: 'foundry',
		faction: 'teal',
		traffic: STRATA,
		name: 'Foundry Row',
		map: { x: -560, y: 25 },
		links: ['hallamgate', 'boltwell', 'tally'],
		seed: 105,
		planets: [2, 3],
		stations: [2, 3],
		asteroids: 'dense',
		rocks: 'copper'
	}),
	hallam({
		id: 'tally',
		name: 'Tally',
		map: { x: -480, y: 125 },
		links: ['hallamgate', 'foundry', 'washer'],
		seed: 106,
		planets: [1, 3],
		stations: [1, 1],
		asteroids: 'few',
		rocks: 'distant'
	}),
	hallam({
		id: 'washer',
		name: 'Washer',
		map: { x: -345, y: 145 },
		links: ['rivet', 'tally', 'sol'],
		seed: 107,
		planets: [2, 3],
		stations: [1, 2],
		asteroids: 'some',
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
		name: 'Gatehouse',
		map: { x: 120, y: -235 },
		links: ['ashfall', 'bastion', 'sentry'],
		seed: 111,
		planets: [1, 2],
		stations: [2, 2],
		asteroids: 'none',
		rocks: 'stony',
		extras: [
			placeStation('gate', {
				id: 'gatehouse-gate',
				name: 'Cordon Gate',
				description:
					'The navy’s way in and out of the Cordon. Everything that comes through it does so in front of a lot of guns.',
				x: 3100,
				y: -2600,
				...hypergate('gatehouse-gate')
			})
		]
	}),
	cordon({
		id: 'bastion',
		name: 'Bastion',
		map: { x: 0, y: -335 },
		links: ['gatehouse', 'muster', 'redoubt', 'parade', 'quartermaster'],
		seed: 112,
		planets: [3, 5],
		stations: [3, 4],
		asteroids: 'few',
		rocks: 'distant',
		// Fleet headquarters, which only lets in pilots the navy is on good terms with.
		guarded: 10,
		traffic: { ...CORDON, most: 16, groups: { 'military-patrols': 5, 'capital-fleets': 2 } }
	}),
	cordon({
		id: 'muster',
		name: 'Muster',
		map: { x: -115, y: -255 },
		links: ['bastion', 'redoubt', 'slagheap'],
		seed: 113,
		planets: [2, 3],
		stations: [1, 2],
		asteroids: 'some',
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
		name: 'Redoubt',
		map: { x: -165, y: -390 },
		links: ['muster', 'bastion', 'quartermaster'],
		seed: 114,
		planets: [1, 3],
		stations: [1, 2],
		asteroids: 'few',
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
		name: 'Parade Ground',
		map: { x: 115, y: -425 },
		links: ['bastion', 'sentry', 'quartermaster'],
		seed: 115,
		planets: [2, 3],
		stations: [1, 2],
		asteroids: 'none',
		rocks: 'stony'
	}),
	cordon({
		id: 'sentry',
		name: 'Sentry',
		map: { x: 245, y: -320 },
		links: ['gatehouse', 'parade', 'crown'],
		seed: 116,
		planets: [1, 2],
		stations: [1, 1],
		asteroids: 'some',
		rocks: 'passing'
	}),
	cordon({
		id: 'quartermaster',
		name: 'Quartermaster',
		map: { x: -10, y: -495 },
		links: ['bastion', 'redoubt', 'parade'],
		seed: 117,
		planets: [2, 4],
		stations: [2, 3],
		asteroids: 'few',
		rocks: 'stony'
	}),

	// The Gutter, to the east. Nowhere to land.
	gutter({
		id: 'skint',
		name: 'Skint',
		map: { x: 385, y: -40 },
		links: ['lantern', 'gutter', 'knuckle'],
		seed: 121,
		planets: [1, 2],
		stations: [0, 0],
		asteroids: 'many',
		rocks: 'rubble'
	}),
	gutter({
		id: 'gutter',
		name: 'The Gutter',
		map: { x: 490, y: 65 },
		links: ['skint', 'knuckle', 'sorrow', 'redeye', 'blackwater'],
		seed: 122,
		planets: [2, 3],
		stations: [0, 1],
		asteroids: 'dense',
		rocks: 'thick',
		traffic: { ...GUTTER, most: 11 }
	}),
	gutter({
		id: 'knuckle',
		name: 'Knuckle',
		map: { x: 610, y: -45 },
		links: ['skint', 'gutter', 'blackwater'],
		seed: 123,
		planets: [1, 2],
		stations: [0, 0],
		asteroids: 'many',
		rocks: 'boulders'
	}),
	gutter({
		id: 'sorrow',
		name: 'Small Sorrow',
		map: { x: 565, y: 180 },
		links: ['gutter', 'redeye', 'blackwater', 'lastcall'],
		seed: 124,
		planets: [1, 3],
		stations: [0, 0],
		asteroids: 'some',
		rocks: 'coal'
	}),
	gutter({
		id: 'redeye',
		name: 'Redeye',
		map: { x: 415, y: 205 },
		links: ['gutter', 'sorrow', 'tidewrack', 'lowtide'],
		seed: 125,
		planets: [1, 2],
		stations: [0, 1],
		asteroids: 'some',
		rocks: 'coal'
	}),
	gutter({
		id: 'blackwater',
		name: 'Blackwater',
		map: { x: 700, y: 95 },
		links: ['knuckle', 'gutter', 'sorrow', 'lastcall'],
		seed: 126,
		planets: [0, 1],
		stations: [0, 0],
		asteroids: 'many',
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
		name: 'Last Call',
		map: { x: 670, y: 270 },
		links: ['sorrow', 'blackwater'],
		seed: 127,
		planets: [1, 2],
		stations: [0, 0],
		asteroids: 'dense',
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
		name: 'Shoal',
		map: { x: -60, y: 280 },
		links: ['ember', 'driftwood', 'saltmarsh', 'longquiet'],
		seed: 131,
		planets: [2, 3],
		stations: [1, 1],
		asteroids: 'many',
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
		name: 'Driftwood',
		map: { x: 80, y: 305 },
		links: ['shoal', 'lowtide'],
		seed: 132,
		planets: [1, 3],
		stations: [0, 1],
		asteroids: 'dense',
		rocks: 'thick'
	}),
	shoals({
		id: 'saltmarsh',
		name: 'Saltmarsh',
		map: { x: -200, y: 300 },
		links: ['sol', 'shoal', 'cinderlight'],
		seed: 133,
		planets: [2, 4],
		stations: [1, 1],
		asteroids: 'some',
		rocks: 'crystal'
	}),
	shoals({
		id: 'lowtide',
		name: 'Low Tide',
		map: { x: 200, y: 385 },
		links: ['driftwood', 'redeye', 'gull'],
		seed: 134,
		planets: [1, 2],
		stations: [0, 1],
		asteroids: 'many',
		rocks: 'copper'
	}),
	shoals({
		id: 'longquiet',
		name: 'Long Quiet',
		map: { x: -30, y: 410 },
		links: ['shoal', 'gull', 'farthing'],
		seed: 135,
		planets: [0, 1],
		stations: [0, 0],
		asteroids: 'few',
		rocks: 'icy'
	}),
	shoals({
		id: 'cinderlight',
		name: 'Cinderlight',
		map: { x: -290, y: 430 },
		links: ['saltmarsh', 'farthing'],
		seed: 136,
		planets: [2, 3],
		stations: [0, 1],
		asteroids: 'some',
		rocks: 'coal'
	}),
	shoals({
		id: 'gull',
		name: 'Gull',
		map: { x: 115, y: 505 },
		links: ['lowtide', 'longquiet', 'edge'],
		seed: 137,
		planets: [1, 3],
		stations: [0, 1],
		asteroids: 'dense',
		rocks: 'crystal'
	}),
	shoals({
		id: 'farthing',
		name: 'Farthing',
		map: { x: -150, y: 525 },
		links: ['longquiet', 'cinderlight', 'edge'],
		seed: 138,
		planets: [1, 2],
		stations: [0, 1],
		asteroids: 'many',
		rocks: 'boulders'
	}),
	shoals({
		id: 'edge',
		name: 'Edge of the Map',
		map: { x: 10, y: 615 },
		links: ['gull', 'farthing'],
		seed: 139,
		planets: [0, 2],
		stations: [0, 0],
		asteroids: 'some',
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
