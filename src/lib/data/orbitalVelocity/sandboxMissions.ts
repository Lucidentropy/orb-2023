import type { MissionOffer, SavedShip } from '$lib/types/orbitalVelocity';
import { cantTake } from './missions';
import { STORY_STEPS } from './missionStories';
import { effectsOf, weaponsOn } from './outfits';
import { newShip } from './pilotSave';
import { SHIPS } from './ships';
import { TEST_SHIPS, testShipFit } from './testShips';

/** The kinds of mission the Sandbox makes up, each between random places in the real game. */
export const RANDOM_MISSIONS = {
	delivery: 'Delivery',
	bulk: 'Freight baron contract',
	smuggling: 'Smuggling',
	passengers: 'Passengers',
	repair: 'Repair',
	service: 'Faction work',
	bounty: 'Bounty',
	survey: 'Survey a planet',
	patrol: 'Patrol for contraband',
	search: 'Search by clues',
	scientists: 'Scientists to a survey',
	tour: 'Sightseeing tour',
	tow: 'Ship to tow',
	breeds: 'Cargo that grows',
	melts: 'Cargo that melts',
	volatile: 'Volatile cargo',
	timed: 'Timed delivery',
	hunted: 'Risky job from a bar',
	hail: 'Job from a ship',
	derelict: 'Derelict to board',
	prisoners: 'Beaten pirate to board'
};

export type RandomMission = keyof typeof RANDOM_MISSIONS;

/** Missions that are written out rather than made up. */
export const SET_MISSIONS: Record<string, string> = {
	'first-job': 'First job',
	...Object.fromEntries(STORY_STEPS.map(({ id }) => [id, `Story: ${id.replace('-', ' ')}`]))
};

/** The ship to try a mission in: `own` if it can do it, or else the cheapest that can, if any. */
export function shipFor(offer: MissionOffer, own: SavedShip): SavedShip | undefined {
	if (offer.lends) return own;
	const can = (ship: SavedShip) =>
		!cantTake({ ship, cargo: {}, missions: [], spares: [], escorts: [] }, offer) &&
		(!offer.scan || !!effectsOf(ship).probes) &&
		(!offer.ships || weaponsOn(ship).length > 0);
	if (can(own)) return own;
	const sold = Object.values(SHIPS)
		.filter(({ special, notSold }) => !special && !notSold)
		.sort((a, b) => a.specs.price - b.specs.price)
		.map(({ id }) => newShip(id));
	const tests = TEST_SHIPS.map((test) => ({ ...newShip(test.shipClass), ...testShipFit(test) }));
	return [...sold, ...tests].find(can);
}
