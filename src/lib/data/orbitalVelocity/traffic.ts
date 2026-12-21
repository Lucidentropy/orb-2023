import type { Fleet, ShipGroup, ShipGroupId, SystemTraffic } from '$lib/types/orbitalVelocity';

/** What a system gets unless it has its own. */
export const DEFAULT_TRAFFIC: SystemTraffic = {
	most: 7,
	every: [4, 12],
	ships: { dreadnought: 0 },
	factions: { blue: 1, red: 1, gold: 1, white: 1 },
	fleets: 0.12,
	pilots: 0.04
};

export const SHIP_GROUPS: Record<ShipGroupId, ShipGroup> = {
	'traders-light': {
		name: 'Light traders',
		description: 'Small cargo ships making short runs between nearby systems.',
		ships: { shuttle: 3, courier: 2, 'light-freighter': 3, clipper: 2 }
	},
	'traders-heavy': {
		name: 'Heavy traders',
		description: 'Big freighters and tankers, usually with an escort.',
		ships: { 'heavy-freighter': 3, tanker: 2, 'bulk-hauler': 1 },
		fleets: ['heavy-freighter', 'tanker', 'bulk-hauler']
	},
	passengers: {
		name: 'Passengers',
		description: 'Liners and shuttles carrying people around.',
		ships: { liner: 3, shuttle: 2, clipper: 1 },
		fleets: ['liner']
	},
	miners: {
		name: 'Miners',
		description: 'Mining ships working the rocks, and freighters hauling the ore away.',
		ships: { miner: 4, 'light-freighter': 1 }
	},
	explorers: {
		name: 'Explorers',
		description: 'Scouts and survey ships, mostly out at the edges.',
		ships: { scout: 3, pathfinder: 2 },
		fleets: ['pathfinder']
	},
	smugglers: {
		name: 'Smugglers',
		description: 'Fast ships that would rather not be scanned.',
		ships: { 'blockade-runner': 3, courier: 2, kestrel: 1 }
	},
	'attack-raiders': {
		name: 'Raiders',
		description:
			'Fighters and gunboats looking for easy targets. Common in dangerous fringe systems.',
		ships: { fighter: 3, 'heavy-fighter': 2, gunboat: 2, kestrel: 2, 'blockade-runner': 1 },
		fleets: ['heavy-fighter', 'corvette']
	},
	'military-patrols': {
		name: 'Military patrols',
		description: 'Warships keeping an eye on things, mostly around faction homeworlds.',
		ships: { corvette: 3, destroyer: 2, gunboat: 2, fighter: 2 },
		fleets: ['corvette', 'destroyer', 'cruiser']
	},
	'capital-fleets': {
		name: 'Capital fleets',
		description: 'Cruisers and bigger, seldom seen outside the most important systems.',
		ships: { cruiser: 2, battlecruiser: 2, dreadnought: 1 },
		fleets: ['cruiser', 'battlecruiser', 'dreadnought']
	}
};

/** The most a group can be leaned toward. */
export const GROUP_MOST = 10;

/** Reads a system's ship groups from a request or file, or null if any is not allowed. */
export function readGroups(value: unknown): NonNullable<SystemTraffic['groups']> | null {
	if (value === undefined) return {};
	if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
	const entries = Object.entries(value);
	const fine = entries.every(
		([id, weight]) =>
			id in SHIP_GROUPS &&
			typeof weight === 'number' &&
			Number.isFinite(weight) &&
			weight >= 0 &&
			weight <= GROUP_MOST
	);
	return fine ? Object.fromEntries(entries.filter(([, weight]) => weight > 0)) : null;
}

/** A system's traffic with the groups saved in its data file. */
export function savedTraffic(saved: object, base = DEFAULT_TRAFFIC): SystemTraffic {
	const { traffic } = saved as { traffic?: { groups?: unknown } };
	return { ...base, groups: readGroups(traffic?.groups) ?? {} };
}

export const FLEETS: Fleet[] = [
	{
		lead: 'dreadnought',
		escorts: [{ ship: 'destroyer', count: [2, 3] }],
		share: 0.5,
		patrols: true
	},
	{
		lead: 'battlecruiser',
		escorts: [
			{ ship: 'corvette', count: [2, 2] },
			{ ship: 'fighter', count: [0, 2] }
		],
		share: 1,
		patrols: true
	},
	{ lead: 'cruiser', escorts: [{ ship: 'corvette', count: [2, 3] }], share: 2, patrols: true },
	{ lead: 'destroyer', escorts: [{ ship: 'gunboat', count: [2, 4] }], share: 2, patrols: true },
	{ lead: 'corvette', escorts: [{ ship: 'fighter', count: [2, 4] }], share: 3, patrols: true },
	{ lead: 'heavy-fighter', escorts: [{ ship: 'fighter', count: [2, 4] }], share: 3, patrols: true },
	{ lead: 'heavy-freighter', escorts: [{ ship: 'gunboat', count: [2, 3] }], share: 3 },
	{ lead: 'bulk-hauler', escorts: [{ ship: 'corvette', count: [1, 2] }], share: 1 },
	{ lead: 'liner', escorts: [{ ship: 'fighter', count: [2, 2] }], share: 1.5 },
	{ lead: 'tanker', escorts: [{ ship: 'light-freighter', count: [1, 2] }], share: 2 },
	{ lead: 'pathfinder', escorts: [{ ship: 'scout', count: [2, 3] }], share: 1.5 }
];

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
