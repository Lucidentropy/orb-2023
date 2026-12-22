import { approach, distanceTo } from '$lib/orbitalVelocity/flight';
import type { ShipState, SystemObject } from '$lib/types/orbitalVelocity';

/** How far outside an object a click still counts, in pixels. */
const CLICK_MARGIN = 8;

export function closestLandable(objects: SystemObject[], ship: ShipState): SystemObject | null {
	let closest: SystemObject | null = null;
	for (const object of objects)
		if (
			(object.landable || object.gateway) &&
			!object.untargetable &&
			(!closest || distanceTo(object, ship) < distanceTo(closest, ship))
		)
			closest = object;
	return closest;
}

/** The furthest from its middle that a click counts. Remnants are mostly empty space. */
const solidRadius = (object: SystemObject): number =>
	object.kind === 'phenomenon' && object.phenomenon === 'remnant' ? 60 : object.radius * 1.1;

/** The object drawn at a point in the system, the topmost if several are. */
export function objectAt(objects: SystemObject[], x: number, y: number): SystemObject | null {
	return (
		objects.findLast(
			(object) => Math.hypot(object.x - x, object.y - y) <= solidRadius(object) + CLICK_MARGIN
		) ?? null
	);
}

export function targetHint(object: SystemObject, ship: ShipState, extra = 0): string {
	const state = object.landable || object.gateway ? approach(object, ship, extra) : 'far';
	const land = object.gateway ? 'enter' : object.kind === 'station' ? 'dock at' : 'land on';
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
