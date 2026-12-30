export type SensorId =
	| 'mass'
	| 'faction'
	| 'threat'
	| 'filter'
	| 'cloak'
	| 'ore'
	| 'salvage'
	| 'cargo'
	| 'array'
	| 'vectors'
	| 'wakes'
	| 'heat'
	| 'hulls'
	| 'missiles'
	| 'gravity'
	| 'signals';

interface Sensor {
	id: SensorId;
	name: string;
	/** What it changes on the radar and the system map. */
	about: string;
}

/** Equipment the game has that shows on the radar or the system map, or could. */
export const REAL_SENSORS: Sensor[] = [
	{ id: 'mass', name: 'Mass scanner', about: 'Ships are drawn larger the heavier they are.' },
	{ id: 'faction', name: 'Faction scanner', about: 'Ships are in the color of who they fly for.' },
	{
		id: 'threat',
		name: 'Threat analyzer',
		about: 'Friends are green, neutral ships blue and disabled ones gray.'
	},
	{ id: 'filter', name: 'Signal filter', about: 'Takes away most of the static.' },
	{ id: 'cloak', name: 'Cloak scanner', about: 'Cloaked ships show as an outline.' },
	{
		id: 'ore',
		name: 'Ore pinger',
		about: 'Rocks with something in them are marked. The real one needs a ping for it.'
	},
	{ id: 'salvage', name: 'Salvage tool', about: 'Wrecks show, as crosses.' },
	{
		id: 'cargo',
		name: 'Cargo scanner',
		about: 'What each ship carries, after its name on the map. The real one only reads the target.'
	}
];

/** Ideas for equipment that isn't in the game. */
export const SENSOR_IDEAS: Sensor[] = [
	{ id: 'array', name: 'Long-range array', about: 'The radar and the map reach twice as far.' },
	{ id: 'vectors', name: 'Course plotter', about: 'A line to where each ship will be in 5 s.' },
	{ id: 'wakes', name: 'Wake tracer', about: 'Trails go back 8 s instead of 1.5.' },
	{ id: 'heat', name: 'Heat sensor', about: 'Ships that burn their engines or fire have a glow.' },
	{ id: 'hulls', name: 'Hull scanner', about: 'Shield and hull bars under ships in a fight.' },
	{ id: 'missiles', name: 'Missile warning', about: 'Missiles from hostile ships show in red.' },
	{ id: 'gravity', name: 'Gravimeter', about: 'Where you can’t jump from shows without a course.' },
	{ id: 'signals', name: 'Signal locator', about: 'Hidden signals are marked without a ping.' }
];

/** How strong each one is when it's simulated. */
export const SENSOR_STRENGTHS = {
	/** The share of the static that the filter clears. */
	filter: 0.75,
	array: 2,
	/** Seconds. */
	vectors: 5,
	wakes: 8,
	/** The standing with a faction from which its ships are friends. */
	friends: 10,
	/** The static to try them under, 0 to 1. */
	static: 0.6
};
