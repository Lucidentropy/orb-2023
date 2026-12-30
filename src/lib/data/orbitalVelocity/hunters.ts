import type { BehaviorClassId, ShipClassId } from '$lib/types/orbitalVelocity';
import type { KitId } from './loadouts';

/** A pirate squadron that comes looking for a pilot with a price on them, like EV's bounty hunters. */
export interface HunterSquad {
	id: string;
	/** Who leads it, and what they fly. */
	leader: { name: string; ship: ShipClassId; kit?: KitId };
	/**
	 * The rest of it. Each wingman is called after the squad's `callsign`, numbered from 2. A `kit`
	 * arms them for a job of their own rather than as the other hunters are.
	 */
	wings: { ship: ShipClassId; count: [number, number]; kit?: KitId }[];
	callsign: string;
	/** How they behave, if not as others in their ships do. */
	behaviorClass?: BehaviorClassId;
}

export const HUNTER_SQUADS: HunterSquad[] = [
	{
		id: 'vultures',
		leader: { name: 'Sable Kint', ship: 'kestrel' },
		wings: [
			{ ship: 'fighter', count: [1, 2] },
			{ ship: 'fighter', count: [1, 2], kit: 'tethers' },
			{ ship: 'picket', count: [1, 1], kit: 'support' }
		],
		callsign: 'Vulture'
	},
	{
		id: 'gristle',
		leader: { name: 'Mags Gristle', ship: 'knucklebone', kit: 'breakers' },
		wings: [
			{ ship: 'wishbone', count: [1, 2], kit: 'breakers' },
			{ ship: 'fighter', count: [1, 1], kit: 'tethers' },
			{ ship: 'fighter', count: [0, 1] }
		],
		callsign: 'Gristle'
	},
	{
		id: 'hollow-point',
		leader: { name: 'Dutch Vance', ship: 'zenith' },
		wings: [
			{ ship: 'sledge', count: [1, 2] },
			{ ship: 'heavy-fighter', count: [1, 1], kit: 'tethers' },
			{ ship: 'heavy-fighter', count: [1, 1], kit: 'support' }
		],
		callsign: 'Hollow'
	}
];

/** Lone hunters who only bother with pilots of this combat rating, and how often one comes in place of a squad. */
export const BOUNTY_RATING = 5;
export const BOUNTY_CHANCE = 0.3;
export const BOUNTY_HUNTERS: HunterSquad[] = [
	{
		id: 'ledger',
		leader: { name: 'The Ledger', ship: 'sextant' },
		wings: [],
		callsign: 'Ledger',
		behaviorClass: 'bounty-hunter'
	},
	{
		id: 'nine-lives',
		leader: { name: 'Nine Lives Okoro', ship: 'fighter' },
		wings: [],
		callsign: 'Okoro',
		behaviorClass: 'bounty-hunter'
	},
	{
		id: 'last-rites',
		leader: { name: 'Sister Last Rites', ship: 'corvette' },
		wings: [],
		callsign: 'Rites',
		behaviorClass: 'bounty-hunter'
	}
];

/**
 * Hunters for trying out fights in a big ship, in the Sandbox: heavier squads, sooner and more often,
 * several at once, and slow to give up.
 */
export const HUNTER_RAID = {
	firstWait: [4, 8] as [number, number],
	wait: [14, 24] as [number, number],
	/** The most squads around at once. */
	squads: 3,
	/** Seconds out of reach of the pilot before a squad gives up. */
	patience: 240
};

/** The squads that raid, each built around a warship and a job. */
export const RAID_SQUADS: HunterSquad[] = [
	{
		id: 'wrecking-crew',
		leader: { name: 'Orla Brack', ship: 'destroyer', kit: 'breakers' },
		wings: [
			{ ship: 'corvette', count: [1, 2] },
			{ ship: 'heavy-fighter', count: [2, 3], kit: 'breakers' },
			{ ship: 'heavy-fighter', count: [2, 2], kit: 'tethers' },
			{ ship: 'picket', count: [1, 2], kit: 'support' }
		],
		callsign: 'Wrecker'
	},
	{
		id: 'long-knives',
		leader: { name: 'Teo Marrow', ship: 'corvette' },
		wings: [
			{ ship: 'sledge', count: [1, 2], kit: 'breakers' },
			{ ship: 'fighter', count: [3, 4] },
			{ ship: 'heavy-fighter', count: [2, 3], kit: 'tethers' },
			{ ship: 'picket', count: [1, 1], kit: 'support' }
		],
		callsign: 'Knife'
	},
	{
		id: 'siege-line',
		leader: { name: 'Wren Oskar', ship: 'destroyer', kit: 'siege' },
		wings: [
			{ ship: 'corvette', count: [1, 1], kit: 'siege' },
			{ ship: 'knucklebone', count: [1, 2], kit: 'siege' },
			{ ship: 'fighter', count: [3, 4] },
			{ ship: 'heavy-fighter', count: [1, 1], kit: 'support' }
		],
		callsign: 'Siege'
	}
];

/** Seconds after arriving somewhere before a squad may turn up, and between tries after that. */
export const HUNTER_FIRST_WAIT: [number, number] = [6, 15];
export const HUNTER_WAIT: [number, number] = [25, 50];
/** The chance that a squad turns up each time it may. */
export const HUNTER_CHANCE = 0.75;
/** How far from the player a squad drops out of hyperspace, in pixels. */
export const HUNTER_DISTANCE: [number, number] = [900, 1300];
