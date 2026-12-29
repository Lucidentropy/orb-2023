import { RADAR_RANGES, RADAR_REACH } from '$lib/data/orbitalVelocity/space';
import type { RadarRange } from '$lib/types/orbitalVelocity';

interface Spot {
	x: number;
	y: number;
}

/** Turns a place in the system into where it goes on a radar or map. */
export type Placing = (place: Spot) => [number, number];

/** How much more room the radar gives to what's close by. At 0 every distance is drawn alike. */
const BEND = 3;
/** Sides of a ring that's drawn as a polygon, as the radar's scale bends circles out of shape. */
const SIDES = 96;

/** How far out something goes on the radar, as a share of its radius, by its share of the reach. */
export const bend = (share: number) => (share * (1 + BEND)) / (1 + BEND * share);
/** The other way around. */
export const unbend = (share: number) => share / (1 + BEND - BEND * share);

/** How far the radar shows things at a speed in pixels a second. */
export function radarReachAt(range: RadarRange, speed: number): number {
	const { close, still, fast } = RADAR_RANGES;
	if (range === 'close') return close;
	if (range === 'wide') return RADAR_REACH;
	return still + (RADAR_REACH - still) * Math.min(1, speed / fast);
}

/** Places things on a radar with its middle at `me`, `radius` pixels to the edge of its reach. */
export function radarPlacing(me: Spot, radius: number, reach: number): Placing {
	return ({ x, y }) => {
		const [dx, dy] = [x - me.x, y - me.y];
		const far = Math.hypot(dx, dy);
		if (!far) return [0, 0];
		const out = (bend(far / reach) * radius) / far;
		return [dx * out, dy * out];
	};
}

/** Adds an oval around a place to the path. */
export function traceRing(
	ctx: CanvasRenderingContext2D,
	placing: Placing,
	{ x, y }: Spot,
	across: number,
	down = across
): void {
	for (let side = 0; side < SIDES; side++) {
		const angle = (side / SIDES) * Math.PI * 2;
		const spot = { x: x + Math.cos(angle) * across, y: y + Math.sin(angle) * down };
		if (side) ctx.lineTo(...placing(spot));
		else ctx.moveTo(...placing(spot));
	}
	ctx.closePath();
}
