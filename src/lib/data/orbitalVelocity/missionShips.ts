import type { HunterSquad } from './hunters';

/**
 * The ships missions bring in, like EV's `düde` classes: who a bounty is on, who has to be cleared
 * out of a system, and who comes after the pilot. From the easiest to the hardest. The leader's name
 * here is only a stand-in, as each mission names its own.
 */
export const MISSION_SQUADS = {
	loner: {
		id: 'loner',
		leader: { name: 'A loner', ship: 'fighter' },
		wings: [],
		callsign: 'Stray'
	},
	pair: {
		id: 'pair',
		leader: { name: 'A pair', ship: 'azimuth' },
		wings: [{ ship: 'azimuth', count: [1, 1] }],
		callsign: 'Magpie'
	},
	raiders: {
		id: 'raiders',
		leader: { name: 'Raiders', ship: 'heavy-fighter' },
		wings: [{ ship: 'fighter', count: [1, 2] }],
		callsign: 'Rook'
	},
	gang: {
		id: 'gang',
		leader: { name: 'A gang', ship: 'kestrel' },
		wings: [
			{ ship: 'azimuth', count: [1, 2] },
			{ ship: 'zenith', count: [1, 1] }
		],
		callsign: 'Jackal'
	},
	crew: {
		id: 'crew',
		leader: { name: 'A crew', ship: 'corvette' },
		wings: [
			{ ship: 'heavy-fighter', count: [2, 2] },
			{ ship: 'picket', count: [1, 1], kit: 'support' }
		],
		callsign: 'Mastiff'
	},
	/** One slow, lightly armed ship, for jobs that end in boarding it. */
	scrapper: {
		id: 'scrapper',
		leader: { name: 'A scrapper', ship: 'gunboat' },
		wings: [],
		callsign: 'Scrap'
	}
} satisfies Record<string, HunterSquad>;

export type MissionSquadId = keyof typeof MISSION_SQUADS;

/** The squads a bounty or a patrol can be on, easiest first, and what each adds to the pay. */
export const SQUAD_TIERS: { squad: MissionSquadId; pay: number; favor: number }[] = [
	{ squad: 'loner', pay: 2500, favor: 4 },
	{ squad: 'pair', pay: 5000, favor: 6 },
	{ squad: 'raiders', pay: 8500, favor: 8 },
	{ squad: 'gang', pay: 15000, favor: 10 },
	{ squad: 'crew', pay: 28000, favor: 14 }
];

export const isMissionSquad = (value: unknown): value is MissionSquadId =>
	typeof value === 'string' && Object.hasOwn(MISSION_SQUADS, value);

/** People with a price on them, or a grudge. */
export const OUTLAW_NAMES = [
	'Brass Mallory',
	'Nell Quarry',
	'Tobias Wick',
	'The Lamprey',
	'Ossian Vane',
	'Dee Harrow',
	'Lucky Strand',
	'Cato Pell',
	'Marguerite Flint',
	'Old Sixpence',
	'Raff Underhill',
	'Juno Tallow',
	'Silas Brine',
	'Wide Margaret'
];
