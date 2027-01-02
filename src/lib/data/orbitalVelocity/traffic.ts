import type {
	Fleet,
	MapRegion,
	ShipClass,
	ShipClassId,
	ShipGroup,
	ShipGroupId,
	SystemTraffic
} from '$lib/types/orbitalVelocity';
import { FACTIONS } from './factions';
import { isObject } from './lookTuning';
import { SHIPS } from './ships';
import { isAllowed, type NumberControl } from './tuning';

/** What a system gets unless it has its own. */
export const DEFAULT_TRAFFIC: SystemTraffic = {
	most: 7,
	every: [4, 12],
	// Escape pods, spacesuits, carrier fighters and flagships never travel alone.
	ships: {
		dreadnought: 0,
		anvil: 0,
		breakwater: 0,
		spearhead: 0,
		bellwether: 0,
		dinghy: 0,
		onesie: 0,
		picket: 0
	},
	factions: { blue: 1, red: 1, gold: 1, white: 1 },
	fleets: 0.12,
	pilots: 0.03,
	groups: {
		'traders-light': 2.5,
		'traders-heavy': 0.8,
		'port-services': 0.5,
		passengers: 0.8,
		miners: 0.4,
		'military-patrols': 0.4
	}
};

export const SHIP_GROUPS: Record<ShipGroupId, ShipGroup> = {
	'traders-light': {
		name: 'Light traders',
		description: 'Small cargo ships making short runs between nearby systems.',
		ships: {
			shuttle: 0.9,
			'tide-hop': 0.55,
			foldwing: 0.65,
			clinker: 0.9,
			courier: 2,
			'light-freighter': 3,
			clipper: 2,
			jitney: 2,
			handcart: 2,
			transit: 2
		}
	},
	'traders-heavy': {
		name: 'Heavy traders',
		description: 'Big freighters and tankers, usually with an escort.',
		ships: {
			'heavy-freighter': 3,
			tanker: 2,
			'bulk-hauler': 1,
			longhaul: 1,
			drover: 2,
			caravan: 1,
			moth: 2,
			waybill: 1,
			hinterland: 0.2,
			vise: 0.4
		},
		fleets: ['heavy-freighter', 'tanker', 'bulk-hauler', 'caravan', 'waybill', 'hinterland', 'vise']
	},
	'port-services': {
		name: 'Port services',
		description: 'Lighters, shuttles and fishing boats that keep busy ports running.',
		ships: {
			puffin: 3,
			lighter: 3,
			jitney: 1,
			handcart: 1
		}
	},
	passengers: {
		name: 'Passengers',
		description: 'Liners and shuttles carrying people around.',
		ships: {
			liner: 2,
			belvedere: 2,
			excursion: 2,
			petrel: 3,
			transit: 2,
			jitney: 2,
			shuttle: 0.6,
			'tide-hop': 0.75,
			foldwing: 0.45,
			clinker: 0.2,
			clipper: 1
		},
		fleets: ['liner', 'belvedere', 'petrel']
	},
	miners: {
		name: 'Miners',
		description: 'Mining ships working the rocks, and freighters hauling the ore away.',
		ships: { miner: 4, magpie: 1, grizzly: 2, wolverine: 1, overburden: 0.5, 'light-freighter': 1 },
		fleets: ['light-freighter', 'grizzly', 'wolverine', 'overburden']
	},
	explorers: {
		name: 'Explorers',
		description: 'Scouts and survey ships, mostly out at the edges.',
		ships: { scout: 3, parallax: 3, pathfinder: 2, sounding: 1, perennial: 0.3 },
		fleets: ['pathfinder', 'sounding', 'perennial']
	},
	smugglers: {
		name: 'Smugglers',
		description: 'Fast ships that would rather not be scanned.',
		ships: { 'blockade-runner': 3, courier: 2, azimuth: 1, kestrel: 1, transit: 1 }
	},
	'attack-raiders': {
		name: 'Raiders',
		description:
			'Fighters and gunboats looking for easy targets. Common in dangerous fringe systems.',
		ships: {
			fighter: 3,
			'heavy-fighter': 2,
			gunboat: 2,
			kestrel: 2,
			'blockade-runner': 1,
			zenith: 1,
			sledge: 1,
			kraken: 0.5,
			sextant: 1
		},
		fleets: ['heavy-fighter', 'corvette']
	},
	'military-patrols': {
		name: 'Military patrols',
		description: 'Warships keeping an eye on things, mostly around faction homeworlds.',
		ships: {
			corvette: 3,
			destroyer: 2,
			gunboat: 2,
			fighter: 2,
			bobcat: 1,
			truncheon: 3,
			chandler: 2,
			warden: 2,
			sextant: 1,
			doorstop: 1,
			nacre: 2,
			lancet: 1
		},
		fleets: ['corvette', 'destroyer', 'cruiser', 'warden']
	},
	'capital-fleets': {
		name: 'Capital fleets',
		description: 'Cruisers and bigger, seldom seen outside the most important systems.',
		ships: {
			cruiser: 2,
			battlecruiser: 2,
			crucible: 1,
			nutcracker: 1,
			mortar: 1,
			mantle: 1,
			caliper: 1
		},
		fleets: [
			'cruiser',
			'battlecruiser',
			'dreadnought',
			'anvil',
			'spearhead',
			'breakwater',
			'bellwether',
			'crucible',
			'mortar',
			'mantle',
			'caliper'
		]
	}
};

export const WORKBOATS: Partial<Record<ShipClassId, number>> = {
	patchbay: 0.8,
	marquee: 0.45,
	binrunner: 0.8,
	cleathand: 0.85,
	'pallet-mite': 0.85,
	'lift-shoe': 0.65,
	foamwatch: 0.35,
	waymark: 0.55,
	dustskim: 0.65,
	umbilical: 0.64
};

export const WORKBOAT_NUMBERS = { share: 0.9, most: 10, perPort: 4 };

export const workboatsFor = (most: number, ports: number): number =>
	Math.min(
		WORKBOAT_NUMBERS.most,
		ports * WORKBOAT_NUMBERS.perPort,
		Math.round(most * WORKBOAT_NUMBERS.share)
	);

export const TRAFFIC_NUMBERS: Record<'most' | 'fleets' | 'pilots', NumberControl> = {
	most: { label: 'Most at once', min: 0, max: 40, step: 1 },
	fleets: { label: 'Share of fleets', min: 0, max: 1, step: 0.01 },
	pilots: { label: 'Share of captains', min: 0, max: 1, step: 0.01 }
};
export const ARRIVAL_SECONDS: NumberControl = { label: 'Arrivals', min: 1, max: 300, step: 1 };
/** How common a ship class, faction or group is next to the others. */
export const WEIGHT: NumberControl = { label: 'Weight', min: 0, max: 10, step: 0.05 };

/** The only place where special ships turn up on their own, rather than with their pilot. */
export const SPECIALS_SYSTEM = 'sandbox';

/** How common a class is where a system doesn't say so. Escorts never come alone. */
export const usualWeight = (
	{ special, escortOf, tier, portWorkboat }: ShipClass,
	specials = false
) => (escortOf || portWorkboat || (special && !specials) ? 0 : 1 / tier);

/** How much of the usual share of traffic each tier gets, from 1. */
const TIER_SHARE = [1, 0.85, 0.65, 0.35, 0.15, 0.06];
/** What is left of that for each level a ship's tier is above the tech of the best port around. */
const OVER_TECH = 0.5;

/** How often a ship is seen next to one of tier 1. Ships without a career come as often as ever. */
export const wildShare = ({ careerTier }: Pick<ShipClass, 'careerTier'>, tech: number): number =>
	careerTier ? TIER_SHARE[careerTier - 1] * OVER_TECH ** Math.max(0, careerTier - tech) : 1;

/** Whether whoever flies a ship has any traffic somewhere. Ships that anyone flies always do. */
export const fliesIn = ({ faction }: ShipClass, factions: SystemTraffic['factions']): boolean =>
	!faction || !!factions[faction];

/** A ship's share of a group, so that each group adds up to 1. */
function groupShare({ ships }: ShipGroup, id: ShipClassId): number {
	const total = Object.values(ships).reduce((sum, share) => sum + share, 0);
	return total ? (ships[id] ?? 0) / total : 0;
}

/**
 * The odds of each class, adding up to 1. Everyone gets a turn in proportion to the system's
 * weights, and each group it leans toward adds its own ships on top, as often as everyone else
 * together at a weight of 1. Special ships only come where `specials` is set, whatever their weight,
 * and a ship only one faction flies only where that faction does. The higher a ship's tier, the rarer
 * it is, above all where no port has the tech for it.
 */
export function classOdds(
	{ ships, groups = {}, factions }: SystemTraffic,
	tech: number,
	specials = false,
	maker?: MapRegion['maker']
): [ShipClass, number][] {
	const base = Object.values(SHIPS).map((ship): [ShipClass, number] => [
		ship,
		(ship.special && !specials) || !fliesIn(ship, factions)
			? 0
			: (ships[ship.id] ?? usualWeight(ship, specials))
	]);
	const total = base.reduce((sum, [, share]) => sum + share, 0) || 1;
	const leanings = Object.entries(groups) as [ShipGroupId, number][];
	const odds = base.map(([ship, share]): [ShipClass, number] => [
		ship,
		fliesIn(ship, factions)
			? wildShare(ship, tech) *
				(share / total +
					leanings.reduce(
						(sum, [id, weight]) => sum + weight * groupShare(SHIP_GROUPS[id], ship.id),
						0
					))
			: 0
	]);
	const all = odds.reduce((sum, [, share]) => sum + share, 0) || 1;
	const even = odds.map(([ship, share]): [ShipClass, number] => [ship, share / all]);
	return maker ? leaningTo(even, maker) : even;
}

/** Odds with a maker's ships making up its share of them, and everyone else the rest. */
function leaningTo(
	odds: [ShipClass, number][],
	{ id, share }: NonNullable<MapRegion['maker']>
): [ShipClass, number][] {
	const theirs = odds.reduce((sum, [ship, odd]) => sum + (ship.maker === id ? odd : 0), 0);
	if (!theirs || theirs >= 1) return odds;
	return odds.map(([ship, odd]) => [
		ship,
		ship.maker === id ? (odd / theirs) * share : (odd / (1 - theirs)) * (1 - share)
	]);
}

const areWeights = (value: unknown, known: object) =>
	isObject(value) &&
	Object.entries(value).every(
		([id, weight]) => Object.hasOwn(known, id) && isAllowed(WEIGHT, weight)
	);

const TRAFFIC_CHECKS: Record<keyof SystemTraffic, (value: unknown) => boolean> = {
	most: (value) => isAllowed(TRAFFIC_NUMBERS.most, value),
	every: (value) =>
		Array.isArray(value) &&
		value.length === 2 &&
		value.every((seconds) => isAllowed(ARRIVAL_SECONDS, seconds)) &&
		value[0] <= value[1],
	fleets: (value) => isAllowed(TRAFFIC_NUMBERS.fleets, value),
	pilots: (value) => isAllowed(TRAFFIC_NUMBERS.pilots, value),
	ships: (value) => areWeights(value, SHIPS),
	factions: (value) => areWeights(value, FACTIONS),
	groups: (value) => areWeights(value, SHIP_GROUPS)
};

/** The parts of a system's traffic that are there and allowed. */
function allowedTraffic(value: unknown): Partial<SystemTraffic> {
	if (!isObject(value)) return {};
	const fine = Object.entries(TRAFFIC_CHECKS).filter(([key, isFine]) => isFine(value[key]));
	return Object.fromEntries(fine.map(([key]) => [key, value[key]]));
}

/** Reads a system's traffic from a request, or null if any of it is missing or not allowed. */
export function readTraffic(value: unknown): SystemTraffic | null {
	const read = allowedTraffic(value);
	return Object.keys(TRAFFIC_CHECKS).every((key) => key in read) ? (read as SystemTraffic) : null;
}

/** A system's traffic with what's saved in its data file. */
export function savedTraffic(saved: object, base = DEFAULT_TRAFFIC): SystemTraffic {
	const { traffic } = saved as { traffic?: unknown };
	return { ...base, groups: { ...base.groups }, ...allowedTraffic(traffic) };
}

export const FLEETS: Fleet[] = [
	{
		lead: 'dreadnought',
		escorts: [{ ship: 'destroyer', count: [2, 3] }],
		share: 0.5,
		discipline: 1
	},
	{
		lead: 'anvil',
		escorts: [{ ship: 'mortar', count: [2, 3] }],
		share: 0.5,
		discipline: 1
	},
	{
		lead: 'battlecruiser',
		escorts: [
			{ ship: 'corvette', count: [2, 2] },
			{ ship: 'fighter', count: [0, 2] }
		],
		share: 1,
		discipline: 0.95
	},
	{
		lead: 'cruiser',
		escorts: [{ ship: 'corvette', count: [2, 3] }],
		share: 2,
		discipline: 0.9
	},
	{
		lead: 'destroyer',
		escorts: [{ ship: 'gunboat', count: [2, 4] }],
		share: 2,
		discipline: 0.85
	},
	{
		lead: 'corvette',
		escorts: [{ ship: 'fighter', count: [2, 4] }],
		share: 3,
		discipline: 0.7
	},
	{
		lead: 'heavy-fighter',
		escorts: [{ ship: 'fighter', count: [2, 4] }],
		share: 3,
		discipline: 0.6
	},
	{
		lead: 'heavy-freighter',
		escorts: [{ ship: 'gunboat', count: [2, 3] }],
		share: 3,
		discipline: 0.55
	},
	{
		lead: 'bulk-hauler',
		escorts: [{ ship: 'corvette', count: [1, 2] }],
		share: 1,
		discipline: 0.6
	},
	{ lead: 'liner', escorts: [{ ship: 'fighter', count: [2, 2] }], share: 1, discipline: 0.45 },
	{ lead: 'belvedere', escorts: [{ ship: 'fighter', count: [2, 2] }], share: 1, discipline: 0.45 },
	{
		lead: 'tanker',
		escorts: [{ ship: 'light-freighter', count: [1, 2] }],
		share: 2,
		discipline: 0.3
	},
	{ lead: 'caravan', escorts: [{ ship: 'picket', count: [2, 4] }], share: 1.5, discipline: 0.75 },
	{ lead: 'pathfinder', escorts: [{ ship: 'scout', count: [2, 3] }], share: 1.5, discipline: 0.35 },
	{ lead: 'sounding', escorts: [{ ship: 'scout', count: [2, 2] }], share: 0.8, discipline: 0.5 },
	{
		lead: 'perennial',
		escorts: [
			{ ship: 'pathfinder', count: [1, 1] },
			{ ship: 'parallax', count: [1, 2] }
		],
		share: 0.4,
		discipline: 0.6
	},
	{
		lead: 'light-freighter',
		escorts: [{ ship: 'miner', count: [2, 2] }],
		share: 1,
		discipline: 0.3
	},
	{ lead: 'grizzly', escorts: [{ ship: 'miner', count: [1, 2] }], share: 1, discipline: 0.35 },
	{
		lead: 'wolverine',
		escorts: [
			{ ship: 'miner', count: [1, 1] },
			{ ship: 'magpie', count: [1, 1] }
		],
		share: 0.7,
		discipline: 0.4
	},
	{
		lead: 'overburden',
		escorts: [
			{ ship: 'grizzly', count: [1, 1] },
			{ ship: 'miner', count: [1, 2] }
		],
		share: 0.5,
		discipline: 0.4
	},
	{ lead: 'waybill', escorts: [{ ship: 'gunboat', count: [1, 2] }], share: 1, discipline: 0.55 },
	{ lead: 'vise', escorts: [{ ship: 'sledge', count: [2, 3] }], share: 0.6, discipline: 0.5 },
	{
		lead: 'hinterland',
		escorts: [
			{ ship: 'chandler', count: [1, 2] },
			{ ship: 'handcart', count: [2, 3] }
		],
		share: 0.4,
		discipline: 0.5
	},
	{ lead: 'petrel', escorts: [{ ship: 'fighter', count: [1, 2] }], share: 1, discipline: 0.45 },
	{
		lead: 'warden',
		escorts: [{ ship: 'corvette', count: [1, 2] }],
		share: 1.5,
		discipline: 0.85
	},
	{
		lead: 'caliper',
		escorts: [{ ship: 'picket', count: [2, 3] }],
		share: 0.8,
		discipline: 0.85
	},
	{
		lead: 'mantle',
		escorts: [{ ship: 'warden', count: [1, 2] }],
		share: 0.6,
		discipline: 0.95
	},
	{
		lead: 'mortar',
		escorts: [
			{ ship: 'doorstop', count: [2, 2] },
			{ ship: 'sledge', count: [0, 2] }
		],
		share: 0.6,
		discipline: 0.7
	},
	{
		lead: 'crucible',
		escorts: [{ ship: 'sledge', count: [2, 2] }],
		share: 0.5,
		discipline: 0.8
	},
	{
		lead: 'bellwether',
		escorts: [
			{ ship: 'warden', count: [1, 2] },
			{ ship: 'corvette', count: [2, 2] }
		],
		share: 0.5,
		discipline: 1
	},
	{
		lead: 'breakwater',
		escorts: [{ ship: 'destroyer', count: [2, 3] }],
		share: 0.2,
		discipline: 1
	},
	{
		lead: 'spearhead',
		escorts: [
			{ ship: 'cruiser', count: [2, 2] },
			{ ship: 'destroyer', count: [2, 2] }
		],
		share: 0.1,
		discipline: 1
	},
	// A raid: gunboats from whoever the system's owner is at odds with.
	{
		lead: 'gunboat',
		escorts: [{ ship: 'fighter', count: [2, 3] }],
		share: 0.6,
		discipline: 0.5,
		visits: 'enemy'
	},
	// A courtesy call from an ally's navy.
	{
		lead: 'destroyer',
		escorts: [{ ship: 'corvette', count: [1, 2] }],
		share: 0.5,
		discipline: 0.9,
		factions: ['white', 'blue', 'gold'],
		visits: 'allied'
	},
	// Never turns up by chance: Lefty the Dingo brings it in.
	{
		lead: 'jawbone',
		escorts: [
			{ ship: 'knucklebone', count: [1, 1] },
			{ ship: 'hambone', count: [1, 1] }
		],
		share: 0,
		discipline: 0.2,
		factions: ['pirates']
	}
];

/** Takes people to a prison colony. Only comes to systems that have one, for whoever runs it. */
export const PRISON_TRANSPORT: Fleet & { name: string } = {
	name: 'Prison transport',
	lead: 'petrel',
	escorts: [{ ship: 'corvette', count: [2, 2] }],
	share: 0,
	discipline: 0.9
};

/** Seconds a trader stays docked. */
export const DOCKED_SECONDS: [number, number] = [5, 15];

/** Names for ships that nobody is playing. */
export const TRADER_NAMES = [
	'Second Breakfast',
	'Loose Change',
	'Slow Comet',
	'Paper Lantern',
	'Borrowed Time',
	'Quiet Margin',
	'Left Boot',
	'Good Enough',
	'Cold Coffee',
	'Long Way Round',
	'Tin Whistle',
	'Spare Parts',
	'Marigold',
	'No Refunds',
	'Rusty Halo',
	'Early Bird',
	'Three Wishes',
	'Wet Match',
	'Old Receipt',
	'Penny Dreadful',
	'Lucky Guess',
	'Night Market',
	'Plan B',
	'Soft Landing'
];
