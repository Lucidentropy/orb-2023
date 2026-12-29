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

/** Seconds the target's brackets flare for when their color changes. */
const FLARE_SECONDS = 0.7;

/** Notices when the target's color changes, such as when it turns hostile or loses power. */
export class TargetFlare {
	private target: unknown = null;
	private color = '';
	private since = -Infinity;

	/** How strong the flare is, from 1 down to 0. `now` is in milliseconds. */
	of(target: unknown, color: string, now: number): number {
		if (target === this.target && color !== this.color) this.since = now;
		else if (target !== this.target) this.since = -Infinity;
		this.target = target;
		this.color = color;
		return Math.max(0, 1 - (now - this.since) / 1000 / FLARE_SECONDS);
	}
}

/** Brackets that glow in their color, for whatever is targeted. */
export function drawTargetBrackets(
	ctx: CanvasRenderingContext2D,
	x: number,
	y: number,
	half: number,
	color: string,
	{ outline }: Pick<HudPalette, 'outline'>,
	flare: number
): void {
	const arm = Math.min(14, half * 0.45);
	ctx.save();
	ctx.strokeStyle = color;
	ctx.lineCap = 'round';
	ctx.lineJoin = 'round';
	for (const [width, strength] of [
		[14, 0.07],
		[9, 0.12],
		[5, 0.24]
	]) {
		ctx.lineWidth = width * (1 + flare * 0.8);
		ctx.globalAlpha = strength * (1 + flare * 1.5);
		drawBrackets(ctx, x, y, half, arm);
	}
	ctx.globalAlpha = 1;
	ctx.lineCap = 'butt';
	ctx.lineJoin = 'miter';
	for (const [width, stroke] of [
		[5, outline],
		[2, color]
	] as const) {
		ctx.strokeStyle = stroke;
		ctx.lineWidth = width + flare;
		drawBrackets(ctx, x, y, half, arm);
	}
	ctx.restore();
}

/** How far a ship's name leans, as the tangent of 12 degrees, like the titles of windows. */
const LEAN = 0.2126;
const STREAK = 56;

/** A ship's name over it. The target's is larger and glows, between two lines that fade out. */
export function drawShipName(
	ctx: CanvasRenderingContext2D,
	name: string,
	x: number,
	y: number,
	color: string,
	{ letters, outline }: Pick<HudPalette, 'letters' | 'outline'>,
	/** `within` keeps the name inside a view of that width. */
	{ targeted, within }: { targeted: boolean; within?: number }
): void {
	const text = name.toUpperCase();
	const spacing = targeted ? 2 : 1;
	ctx.save();
	ctx.font = `600 ${targeted ? 17 : 14}px ${letters}`;
	ctx.letterSpacing = `${spacing}px`;
	ctx.textAlign = 'left';
	const width = ctx.measureText(text).width - spacing;
	const half = width / 2 + 8;
	const middle = within ? Math.max(half, Math.min(within - half, x)) : x;
	ctx.translate(middle, y);
	ctx.transform(1, 0, -LEAN, 1, 0, 0);
	ctx.lineJoin = 'round';
	ctx.strokeStyle = color;
	if (targeted) {
		for (const [size, strength] of [
			[12, 0.08],
			[7, 0.16]
		]) {
			ctx.lineWidth = size;
			ctx.globalAlpha = strength;
			ctx.strokeText(text, -width / 2, 0);
		}
		ctx.globalAlpha = 1;
		for (const side of [-1, 1]) {
			const from = side * (width / 2 + 10);
			const to = from + side * STREAK;
			const fade = ctx.createLinearGradient(from, 0, to, 0);
			fade.addColorStop(0, color);
			fade.addColorStop(1, 'transparent');
			ctx.fillStyle = fade;
			ctx.fillRect(Math.min(from, to), -7, STREAK, 2);
		}
	}
	ctx.lineWidth = 3;
	ctx.strokeStyle = outline;
	ctx.strokeText(text, -width / 2, 0);
	ctx.fillStyle = color;
	ctx.fillText(text, -width / 2, 0);
	ctx.restore();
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
