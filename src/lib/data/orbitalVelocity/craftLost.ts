import type { SavedShip } from '$lib/types/orbitalVelocity';
import { isFleetCaptain } from './shipCareers';
import { SHIPS } from './ships';

/** The most fighters or drones any ship carries. */
export const MOST_CRAFT = 10;

export const readCraftLost = (value: unknown): number =>
	typeof value === 'number' && Number.isInteger(value)
		? Math.max(0, Math.min(MOST_CRAFT, value))
		: 0;

/** A ship with this many of its fighters or drones lost. Landing brings it back to none. */
export function withCraftLost(ship: SavedShip, count: number): SavedShip {
	const lost = SHIPS[ship.shipClass].flags.canHaveHangarBay ? readCraftLost(count) : 0;
	if (lost === (ship.craftLost ?? 0)) return ship;
	const next = { ...ship, craftLost: lost };
	if (!lost) delete (next as SavedShip).craftLost;
	return next;
}

/** A ship after its pilot's game says how many it has lost. In flight, only a fleet captain's gets any back. */
export function craftReported(ship: SavedShip, told: unknown): SavedShip {
	if (typeof told !== 'number') return ship;
	const lost = readCraftLost(told);
	const back = lost < (ship.craftLost ?? 0);
	return back && !isFleetCaptain(ship.shipClass) ? ship : withCraftLost(ship, lost);
}
