import type { StarSystem, SystemObject, SystemTraffic } from '$lib/types/orbitalVelocity';
import { placePhenomenon } from '../phenomena';
import { prisonIn } from '../prisonPlaces';
import { DEFAULT_TRAFFIC } from '../traffic';
import { chartedSystem } from './charted';
import { GALAXY, type ChartedSystem } from './galaxy';
import { gatewaysIn } from './gates';
import { CORDON, GUTTER, HALLAM, SHOALS } from './outer';

/** Each system's file, which only has what was edited in the game. */
const FILES = import.meta.glob<object>('./*.json', { eager: true, import: 'default' });

/** Traffic by region. A system's own faction flies there most. */
const TRAFFIC: Record<string, Partial<SystemTraffic>> = {
	inner: { most: 7, every: [6, 18], factions: { white: 3, gold: 2, blue: 0.7 } },
	'hallam-reach': HALLAM,
	cordon: CORDON,
	gutter: GUTTER,
	shoals: SHOALS,
	array: {
		most: 6,
		every: [8, 22],
		fleets: 0.08,
		factions: { rose: 5, white: 1, blue: 0.4 },
		groups: { explorers: 3, 'traders-light': 1, 'port-services': 0.7 }
	},
	orchard: {
		most: 8,
		every: [5, 15],
		fleets: 0.12,
		factions: { green: 5, gold: 1.5, white: 0.7 },
		groups: { 'traders-heavy': 2, 'traders-light': 2, 'port-services': 0.6 }
	},
	free: {
		most: 6,
		every: [7, 22],
		fleets: 0.1,
		factions: { white: 1.5, gold: 1, red: 1, teal: 0.7, pirates: 0.4 },
		groups: { smugglers: 1.5, 'traders-light': 1.5, explorers: 1, miners: 1 }
	}
};

const EMPTY: Partial<SystemTraffic> = {
	most: 2,
	every: [30, 90],
	fleets: 0.03,
	pilots: 0.01,
	groups: { explorers: 3, miners: 1, 'attack-raiders': 0.5 }
};
const OUTPOSTS: Partial<SystemTraffic> = {
	most: 4,
	every: [14, 40],
	fleets: 0.05,
	groups: { explorers: 2, 'traders-light': 1.5, miners: 1 }
};
const HAVENS: Partial<SystemTraffic> = { ...GUTTER, most: 6, every: [7, 20] };

/** What a prison colony adds to its system's patrols, and how many more ships there are for it, unless patrols are already that common. */
const GUARDED = { patrols: 2.5, ships: 1.1 };

function guarded(traffic: Partial<SystemTraffic>): Partial<SystemTraffic> {
	const { most, every, groups = {} } = { ...DEFAULT_TRAFFIC, ...traffic };
	const patrols = groups['military-patrols'] ?? 0;
	if (patrols >= GUARDED.patrols) return traffic;
	return {
		...traffic,
		most: Math.round(most * GUARDED.ships),
		every: [every[0] / GUARDED.ships, every[1] / GUARDED.ships],
		groups: {
			...groups,
			'military-patrols': patrols + GUARDED.patrols
		}
	};
}

function trafficOf({ region, faction, posts, worlds }: ChartedSystem): Partial<SystemTraffic> {
	if (region !== 'border') {
		const traffic = TRAFFIC[region] ?? {};
		return faction && faction !== 'pirates'
			? { ...traffic, factions: { ...traffic.factions, [faction]: 6 } }
			: traffic;
	}
	if (faction === 'pirates') return HAVENS;
	return [...(posts ?? []), ...(worlds ?? [])].some(({ offers }) => offers?.length)
		? OUTPOSTS
		: EMPTY;
}

/** The far ends of the wormholes that never come out in the same place twice. */
const ADRIFT: Record<string, { name: string; description: string }> = {
	edge69: {
		name: 'The Way Back',
		description: 'A wormhole that people come out of a lot more often than they go in.'
	},
	edge128: {
		name: 'The Way Out',
		description: 'A wormhole. It’s the most normal thing here.'
	}
};

const adriftIn = (system: string): SystemObject[] =>
	ADRIFT[system]
		? [
				placePhenomenon(`${system}-wormhole`, {
					...ADRIFT[system],
					x: 3100,
					y: 2900,
					radius: 90,
					gateway: { system: 'edge', object: 'edge-wormhole' },
					adrift: true,
					look: { phenomenon: 'wormhole' }
				})
			]
		: [];

/** Makes one of the systems that the map describes in full. */
export const chart = (system: ChartedSystem): StarSystem =>
	chartedSystem(
		system,
		FILES[`./${system.id}.json`] ?? {},
		prisonIn(system.id) ? guarded(trafficOf(system)) : trafficOf(system),
		[...gatewaysIn(system.id), ...adriftIn(system.id)]
	);

/** The systems that the map describes in full, other than those nobody can find yet. */
export const CHARTED_SYSTEMS: StarSystem[] = GALAXY.systems
	.filter(({ seed, undiscovered }) => seed !== undefined && !undiscovered)
	.map(chart);
