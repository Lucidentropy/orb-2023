import { SYSTEM_RADIUS } from './space';

/** Messages that pilots leave in space for whoever comes by. */
export const BEACONS = {
	/** The most characters in a message. */
	length: 140,
	/** How many a pilot can have out, in all systems. Another one replaces their oldest. */
	each: 5,
	/** How many fit in one system. */
	inSystem: 20,
	days: 30,
	/** The least time between two from the same pilot, in ms. */
	gap: 10_000,
	/** How far past the ship's own hull one can be put, in pixels. */
	reach: 500,
	/** How close a ship has to come for its message to be read out. */
	near: 700
};

export const BEACON_MS = BEACONS.days * 24 * 60 * 60_000;

interface Spot {
	x: number;
	y: number;
}

/**
 * A message on one line, or null if it's empty or too long. Takes out characters that can't be seen
 * or that turn the text around them, and accents piled up on one letter.
 */
export function readBeaconText(value: unknown): string | null {
	if (typeof value !== 'string' || value.length > BEACONS.length * 4) return null;
	const text = value
		.normalize('NFC')
		.replace(/\s+/gu, ' ')
		.replace(/\p{C}/gu, '')
		.replace(/(\p{M}{2})\p{M}+/gu, '$1')
		.trim();
	return text && text.length <= BEACONS.length ? text : null;
}

/** The closest a beacon can be put to `spot` from a ship, inside the system. `hull` is half the ship's length. */
export function beaconSpot(ship: Spot, spot: Spot, hull: number): Spot {
	const [dx, dy] = [spot.x - ship.x, spot.y - ship.y];
	const share = Math.min(1, (hull + BEACONS.reach) / Math.max(1, Math.hypot(dx, dy)));
	const [x, y] = [ship.x + dx * share, ship.y + dy * share];
	const inside = Math.min(1, SYSTEM_RADIUS / Math.max(1, Math.hypot(x, y)));
	return { x: Math.round(x * inside), y: Math.round(y * inside) };
}
