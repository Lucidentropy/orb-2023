import type { ShipClassId } from '$lib/types/orbitalVelocity';

/** Fishing in space: a bobber on a line, and a click at the right moment. */
export const FISHING = {
	/** How far past the ship's own hull a line reaches, in pixels, and the closest a bobber settles. */
	range: 900,
	closest: 70,
	/** How far from the hull the line holds before it snaps. */
	snaps: 1500,
	/** Pixels a second a bobber flies, on average, and the least seconds it takes. */
	speed: 520,
	shortest: 0.7,
	/** How many times something has a look at the bobber before it bites. */
	nibbles: [1, 3] as [number, number],
	/** Seconds before the first nibble, and then between each of them and before the bite. */
	settles: [2, 5] as [number, number],
	between: [1.6, 4.5] as [number, number],
	/** Seconds there are to click once it bites. */
	bite: 1.3,
	/** The least time between two catches, in ms. */
	gap: 2000
};

/** Whether a ship has fishing gear, which is built in and can't be bought. */
export const canFish = (shipClass: ShipClassId): boolean => shipClass === 'puffin';

/** How many space fish make a ton. */
export const FISH_PER_TON = 10;

export const fishTons = (fish: number) => fish / FISH_PER_TON;
