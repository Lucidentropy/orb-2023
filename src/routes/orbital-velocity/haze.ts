import { SHIPS } from '$lib/data/orbitalVelocity/ships';
import type { LinearColor, ShipClassId, StarSystem } from '$lib/types/orbitalVelocity';
import { graphics } from './graphics';

/** Ships shorter than the first of these are clear. Those longer than the second have the most haze. */
const LENGTHS = [350, 1500];
const MOST = 0.55;
/** How bright the haze is, as shown on screen. */
const BRIGHTNESS = 0.36;
/** Where the sky has no gas to take a color from. */
const PLAIN: LinearColor = [0.5, 0.65, 1];

export interface Haze {
	/** As shown on screen. */
	color: LinearColor;
	strength: number;
}

/**
 * The haze between the player and a large ship, which passes far below smaller ones. It takes the
 * color of the system's nebula, and follows the player's Fog option.
 */
export function hazeOver({ sky }: StarSystem, shipClass: ShipClassId): Haze | null {
	const { length } = SHIPS[shipClass].stats;
	const [from, to] = LENGTHS;
	const share = Math.min(1, Math.max(0, (length - from) / (to - from)));
	const strength = MOST * Math.sqrt(share) * Math.min(1, graphics.fog / 100);
	if (!strength) return null;
	const shown = (sky.nebula?.cloud ?? PLAIN).map((part) => part ** (1 / 2.2));
	const brightest = Math.max(...shown) || 1;
	const color = shown.map((part) => (part / brightest) * BRIGHTNESS) as LinearColor;
	return { color, strength };
}
