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

const targetArm = (half: number) => Math.min(14, half * 0.45);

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
	const arm = targetArm(half);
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

const NAME_SIZE = { targeted: 17, other: 14 };

/** Sets the font for a name in space and gives the name's width. */
function measureName(
	ctx: CanvasRenderingContext2D,
	name: string,
	letters: string,
	targeted: boolean
): number {
	const spacing = targeted ? 2 : 1;
	ctx.font = `600 ${targeted ? NAME_SIZE.targeted : NAME_SIZE.other}px ${letters}`;
	ctx.letterSpacing = `${spacing}px`;
	return ctx.measureText(name.toUpperCase()).width - spacing;
}

/** The name over a ship, place or crate. The target's is larger and glows. */
export function drawName(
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
	ctx.save();
	ctx.textAlign = 'left';
	const width = measureName(ctx, name, letters, targeted);
	const half = width / 2 + 8;
	const middle = within ? Math.max(half, Math.min(within - half, x)) : x;
	ctx.translate(middle, y);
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
	}
	ctx.lineWidth = 3;
	ctx.strokeStyle = outline;
	ctx.strokeText(text, -width / 2, 0);
	ctx.fillStyle = color;
	ctx.fillText(text, -width / 2, 0);
	ctx.restore();
}

/** Highest that a name in space can be, in pixels from the top of the view. */
export const NAME_TOP = 26;

export interface Mark {
	name: string;
	x: number;
	y: number;
	/** From the middle to a side of the brackets. */
	half: number;
	/** From the middle up to the name, for when something else is in its usual place. */
	above?: number;
}

/**
 * Brackets and a name for anything that gets them. The name is on the brackets' top line, or over it
 * if it doesn't fit between the corners, and stays in view while part of the thing is. The target's
 * glow and flare. `flare` is null for what's marked without being the target.
 */
export function drawMark(
	ctx: CanvasRenderingContext2D,
	{ name, x, y, half, above }: Mark,
	color: string,
	palette: Pick<HudPalette, 'letters' | 'outline'>,
	view: { width: number; height: number },
	flare: number | null
): void {
	if (x + half < 0 || y + half < 0 || x - half > view.width || y - half > view.height) return;
	const targeted = flare !== null;
	if (targeted) drawTargetBrackets(ctx, x, y, half, color, palette, flare);
	else {
		ctx.save();
		ctx.strokeStyle = color;
		ctx.lineWidth = 2;
		drawBrackets(ctx, x, y, half, 13);
		ctx.restore();
	}
	ctx.save();
	const width = measureName(ctx, name, palette.letters, targeted);
	ctx.restore();
	const arm = targeted ? targetArm(half) : 13;
	const onLine = half - (targeted ? NAME_SIZE.targeted : NAME_SIZE.other) * 0.35;
	const fits = width / 2 + 8 <= half - arm;
	const top = Math.max(NAME_TOP, y - (above ?? (fits ? onLine : Math.max(38, half + 14))));
	drawName(ctx, name, x, top, color, palette, { targeted, within: view.width });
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
