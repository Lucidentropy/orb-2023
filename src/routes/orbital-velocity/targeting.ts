import { motionOf } from '$lib/data/orbitalVelocity/orbits';
import type { ShipState, SystemObject } from '$lib/types/orbitalVelocity';

/** How far past an object's edge a ship can still land, in pixels. */
const LANDING_REACH = 40;
/** Pixels per second. */
const LANDING_SPEED = 100;
/** How far outside an object a click still counts, in pixels. */
const CLICK_MARGIN = 8;

export type Approach = 'far' | 'fast' | 'ready';

/** Pixels from a ship to an object's edge, 0 when over it. */
export function distanceTo(object: SystemObject, ship: ShipState): number {
	return Math.max(0, Math.hypot(object.x - ship.x, object.y - ship.y) - object.radius);
}

export function closestLandable(objects: SystemObject[], ship: ShipState): SystemObject | null {
	let closest: SystemObject | null = null;
	for (const object of objects)
		if (object.landable && (!closest || distanceTo(object, ship) < distanceTo(closest, ship)))
			closest = object;
	return closest;
}

/** The object after `target` in the list, then nothing, then the first again. */
export function nextTarget(
	objects: SystemObject[],
	target: SystemObject | null
): SystemObject | null {
	return objects[target ? objects.indexOf(target) + 1 : 0] ?? null;
}

/** The object drawn at a point in the system, the topmost if several are. */
export function objectAt(objects: SystemObject[], x: number, y: number): SystemObject | null {
	return (
		objects.findLast(
			(object) => Math.hypot(object.x - x, object.y - y) <= object.radius * 1.1 + CLICK_MARGIN
		) ?? null
	);
}

/** Whether a ship is close enough to land, and slow enough next to an object that may be moving too. */
export function approach(object: SystemObject, ship: ShipState): Approach {
	if (distanceTo(object, ship) > LANDING_REACH) return 'far';
	const { vx, vy } = motionOf(object);
	return Math.hypot(ship.vx - vx, ship.vy - vy) > LANDING_SPEED ? 'fast' : 'ready';
}

export function targetHint(object: SystemObject, ship: ShipState): string {
	const state = object.landable ? approach(object, ship) : 'far';
	const land = object.kind === 'station' ? 'dock at' : 'land on';
	if (state === 'ready') return `Ready to ${land} ${object.name} (L)`;
	if (state === 'fast') return `Slow down to ${land} ${object.name}`;
	return `${object.name} · ${Math.round(distanceTo(object, ship))} away`;
}

/** The four corners of a square around (`x`, `y`). `half` is from the middle to a side. */
export function drawBrackets(
	ctx: CanvasRenderingContext2D,
	x: number,
	y: number,
	half: number,
	arm: number
): void {
	ctx.beginPath();
	for (const [sx, sy] of [
		[-1, -1],
		[1, -1],
		[1, 1],
		[-1, 1]
	]) {
		ctx.moveTo(x + sx * (half - arm), y + sy * half);
		ctx.lineTo(x + sx * half, y + sy * half);
		ctx.lineTo(x + sx * half, y + sy * (half - arm));
	}
	ctx.stroke();
}
