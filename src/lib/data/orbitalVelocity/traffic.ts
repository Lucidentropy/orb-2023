import type { Fleet, SystemTraffic } from '$lib/types/orbitalVelocity';

/** What a system gets unless it has its own. */
export const DEFAULT_TRAFFIC: SystemTraffic = {
	most: 7,
	every: [4, 12],
	ships: { dreadnought: 0 },
	factions: { blue: 1, red: 1, gold: 1, white: 1 },
	fleets: 0.12,
	pilots: 0.04
};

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
