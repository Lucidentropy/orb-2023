import { isCloud } from '$lib/data/orbitalVelocity/phenomena';
import { approach, distanceTo } from '$lib/orbitalVelocity/flight';
import { occluderOf } from '$lib/orbitalVelocity/occlusion';
import { distanceText } from '$lib/orbitalVelocity/units';
import type { ShipState, SystemObject } from '$lib/types/orbitalVelocity';
import type { HudPalette } from './hud';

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

/** The furthest from its middle that a click counts. Clouds are mostly empty space. */
const solidRadius = (object: SystemObject): number => (isCloud(object) ? 60 : object.radius * 1.1);

/** The object drawn at a point in the system, the topmost if several are. */
export function objectAt(objects: SystemObject[], x: number, y: number): SystemObject | null {
	return (
		objects.findLast(
			(object) => Math.hypot(object.x - x, object.y - y) <= solidRadius(object) + CLICK_MARGIN
		) ?? null
	);
}

/**
 * Whether a click on both a ship and an object goes to the object: when the object is the smaller
 * one, or when the ship is already the target, so clicking again reaches what's behind it.
 */
export const clicksThrough = (
	shipLength: number,
	object: SystemObject,
	targeted: 'ship' | 'object' | null
): boolean => (targeted ? targeted === 'ship' : object.radius * 2 < shipLength);

export const OCCLUDED = 'Landing zone is occluded';

/** Whether a port is behind something, so nobody can land there for now. Gateways always let ships in. */
export const isOccluded = (object: SystemObject, objects: SystemObject[]): boolean =>
	!object.gateway && !!occluderOf(object, objects);

export function targetHint(
	object: SystemObject,
	ship: ShipState,
	objects: SystemObject[],
	extra = 0,
	mustAsk = false
): string {
	const state = object.landable || object.gateway ? approach(object, ship, extra) : 'far';
	const land = object.gateway ? 'enter' : object.kind === 'station' ? 'dock at' : 'land on';
	if (state !== 'far' && isOccluded(object, objects)) return OCCLUDED;
	if (state !== 'far' && mustAsk) return `Ask to ${land} ${object.name} (L)`;
	if (state === 'ready') return `Ready to ${land} ${object.name} (L)`;
	if (state === 'fast') return `Slow down to ${land} ${object.name}`;
	return `${object.name} · ${distanceText(distanceTo(object, ship))} away`;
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

/** A ring around the own ship, `reach` pixels from its middle to its nose, with a notch where it's pointing. */
export function drawOwnRing(
	ctx: CanvasRenderingContext2D,
	x: number,
	y: number,
	reach: number,
	heading: number,
	{ highlight, outline }: Pick<HudPalette, 'highlight' | 'outline'>
): void {
	const radius = Math.max(20, reach + 10);
	ctx.save();
	ctx.translate(x, y);
	ctx.rotate(heading);
	ctx.beginPath();
	ctx.arc(0, 0, radius, 0, Math.PI * 2);
	ctx.moveTo(-5, -radius - 2);
	ctx.lineTo(0, -radius - 9);
	ctx.lineTo(5, -radius - 2);
	for (const [color, width] of [
		[outline, 4],
		[highlight, 1.5]
	] as const) {
		ctx.strokeStyle = color;
		ctx.lineWidth = width;
		ctx.stroke();
	}
	ctx.restore();
}
