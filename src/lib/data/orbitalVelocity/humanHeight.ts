import type { ShipClass } from '$lib/types/orbitalVelocity';

/** How tall a person stands, in meters. */
const PERSON = 1.8;

/** How tall a person would be next to a ship, in the same units as its length. */
export const humanHeight = ({ stats, meters }: Pick<ShipClass, 'stats' | 'meters'>) =>
	(PERSON * stats.length) / meters;

/** A ship's real length for a label: "560 m". */
export const metersLong = ({ meters }: Pick<ShipClass, 'meters'>) =>
	`${meters.toLocaleString('en-US')} m`;
