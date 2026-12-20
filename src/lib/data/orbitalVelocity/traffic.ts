import type { SystemTraffic } from '$lib/types/orbitalVelocity';

/** What a system gets unless it has its own. */
export const DEFAULT_TRAFFIC: SystemTraffic = { most: 7, every: [4, 12], ships: {} };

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
