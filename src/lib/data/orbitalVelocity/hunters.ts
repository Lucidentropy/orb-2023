import type { ShipClassId } from '$lib/types/orbitalVelocity';

/** A pirate squadron that comes looking for a pilot with a price on them, like EV's bounty hunters. */
export interface HunterSquad {
	id: string;
	/** Who leads it, and what they fly. */
	leader: { name: string; ship: ShipClassId };
	/** The rest of it. Each wingman is called after the squad's `callsign`, numbered from 2. */
	wings: { ship: ShipClassId; count: [number, number] }[];
	callsign: string;
}

export const HUNTER_SQUADS: HunterSquad[] = [
	{
		id: 'vultures',
		leader: { name: 'Sable Kint', ship: 'kestrel' },
		wings: [{ ship: 'azimuth', count: [2, 3] }],
		callsign: 'Vulture'
	},
	{
		id: 'gristle',
		leader: { name: 'Mags Gristle', ship: 'knucklebone' },
		wings: [
			{ ship: 'wishbone', count: [1, 2] },
			{ ship: 'fighter', count: [0, 1] }
		],
		callsign: 'Gristle'
	},
	{
		id: 'hollow-point',
		leader: { name: 'Dutch Vance', ship: 'sledge' },
		wings: [
			{ ship: 'zenith', count: [1, 2] },
			{ ship: 'heavy-fighter', count: [0, 1] }
		],
		callsign: 'Hollow'
	}
];

/** Seconds after arriving somewhere before a squad may turn up, and between tries after that. */
export const HUNTER_FIRST_WAIT: [number, number] = [6, 15];
export const HUNTER_WAIT: [number, number] = [25, 50];
/** The chance that a squad turns up each time it may. */
export const HUNTER_CHANCE = 0.75;
/** How far from the player a squad drops out of hyperspace, in pixels. */
export const HUNTER_DISTANCE: [number, number] = [900, 1300];
