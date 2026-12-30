import type { HunterSquad } from './hunters';
import { strengthOf } from './ships';

/**
 * The ships missions bring in, like EV's `düde` classes: who a bounty is on, who has to be cleared
 * out of a system, and who comes after the pilot. From the easiest to the hardest. The leader's name
 * here is only a stand-in, as each mission names its own.
 */
export const MISSION_SQUADS = {
	stray: {
		id: 'stray',
		leader: { name: 'A stray', ship: 'handcart' },
		wings: [],
		callsign: 'Stray'
	},
	loner: {
		id: 'loner',
		leader: { name: 'A loner', ship: 'fighter' },
		wings: [],
		callsign: 'Stray'
	},
	pair: {
		id: 'pair',
		leader: { name: 'A pair', ship: 'fighter' },
		wings: [{ ship: 'fighter', count: [1, 1] }],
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
			{ ship: 'fighter', count: [1, 2] },
			{ ship: 'heavy-fighter', count: [1, 1] }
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
	company: {
		id: 'company',
		leader: { name: 'A company', ship: 'warden' },
		wings: [
			{ ship: 'corvette', count: [1, 1] },
			{ ship: 'heavy-fighter', count: [2, 2] }
		],
		callsign: 'Hound'
	},
	warband: {
		id: 'warband',
		leader: { name: 'A warband', ship: 'destroyer' },
		wings: [
			{ ship: 'corvette', count: [1, 2] },
			{ ship: 'heavy-fighter', count: [1, 2] }
		],
		callsign: 'Reaver'
	},
	flotilla: {
		id: 'flotilla',
		leader: { name: 'A flotilla', ship: 'battlecruiser' },
		wings: [
			{ ship: 'destroyer', count: [1, 1] },
			{ ship: 'corvette', count: [1, 2] }
		],
		callsign: 'Marauder'
	},
	armada: {
		id: 'armada',
		leader: { name: 'An armada', ship: 'dreadnought' },
		wings: [{ ship: 'destroyer', count: [2, 2] }],
		callsign: 'Leviathan'
	},
	'grand-fleet': {
		id: 'grand-fleet',
		leader: { name: 'A grand fleet', ship: 'dreadnought' },
		wings: [
			{ ship: 'battlecruiser', count: [2, 2] },
			{ ship: 'destroyer', count: [2, 2] }
		],
		callsign: 'Behemoth'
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

/** What a squad counts for in a fight at the least, on the scale of `strengthOf`. */
export function squadStrength({ leader, wings }: HunterSquad): number {
	return wings.reduce(
		(sum, { ship, count: [least] }) => sum + strengthOf(ship) * least,
		strengthOf(leader.ship)
	);
}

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
