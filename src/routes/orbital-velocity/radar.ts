import { FACTIONS } from '$lib/data/orbitalVelocity/factions';
import { SHIPS } from '$lib/data/orbitalVelocity/ships';
import { SYSTEM_RADIUS } from '$lib/data/orbitalVelocity/space';
import type { FactionId, ShipState, SystemObject } from '$lib/types/orbitalVelocity';
import { toHex } from '$lib/orbitalVelocity/colors';
import { drawBox, type HudPalette } from './hud';
import { drawBrackets } from './targeting';

/** Half the size of a ship's square, and the least and most with a mass scanner. */
const DOT_SIZE = 1.75;
const DOT_SIZES = [1, 5];
/** Between the radar's box and its circle. */
const EDGE = 7;
/** How long static holds still before it changes, in milliseconds. */
const STATIC_MS = 50;
/** How far interference throws a contact off at most, in pixels. */
const WANDER = 7;

export interface RadarShip {
	ship: ShipState;
	/** Nobody is flying it. */
	trader: boolean;
	faction: FactionId | undefined;
	targeted: boolean;
	/** It's shooting at the player, which shows whatever scanner is fitted. */
	hostile?: boolean;
	/** It has lost power. */
	disabled?: boolean;
}

interface RadarView {
	objects: SystemObject[];
	target: SystemObject | null;
	me: ShipState;
	ships: RadarShip[];
	/** What the ship's scanners show. */
	scanMass: boolean;
	scanFaction: boolean;
	/** The way to the next system in radians, and how far out ships can jump. */
	course: { bearing: number; jumpDistance: number } | null;
	/** Knocked out by damage, so it shows static, or a still message with `calm`, and no contacts. */
	jammed?: boolean;
	calm?: boolean;
	/** Static from the system itself, 0 to 1: contacts jitter and drop out, and snow lies over them. */
	interference?: number;
}

export const radarSize = (viewWidth: number) => (viewWidth < 640 ? 110 : 150);

/** Random numbers from 0 to 1 that stay the same until the static changes. */
function staticNoise(): () => number {
	let seed = Math.imul(Math.floor(performance.now() / STATIC_MS), 0x9e3779b1);
	return () => {
		seed = (seed + 0x6d2b79f5) | 0;
		let mixed = Math.imul(seed ^ (seed >>> 15), 1 | seed);
		mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
		return ((mixed ^ (mixed >>> 14)) >>> 0) / 2 ** 32;
	};
}

/** Specks and short streaks over the radar, more of them the higher `amount` is. */
function drawSnow(
	ctx: CanvasRenderingContext2D,
	radius: number,
	amount: number,
	noise: () => number
): void {
	for (let grain = 0; grain < radius * 6 * amount; grain++) {
		ctx.globalAlpha = noise() * 0.7;
		const wide = noise() < 0.12 ? 5 : 1.5;
		ctx.fillRect((noise() * 2 - 1) * radius, (noise() * 2 - 1) * radius, wide, 1.5);
	}
	ctx.globalAlpha = 1;
}

function dotSize({ shipClass }: ShipState): number {
	const { mass } = SHIPS[shipClass].specs;
	const [least, most] = DOT_SIZES;
	return Math.min(most, Math.max(least, Math.cbrt(mass) * 0.31));
}

/**
 * Draws the radar around (`rx`, `ry`), with the ship in the middle and as far around it as the
 * system's edge is from the system's middle. Without scanners, every ship is the same square.
 */
export function drawRadar(
	ctx: CanvasRenderingContext2D,
	rx: number,
	ry: number,
	size: number,
	palette: HudPalette,
	{
		objects,
		target,
		me,
		ships,
		scanMass,
		scanFaction,
		course,
		jammed,
		calm,
		interference = 0
	}: RadarView
): void {
	const { highlight, muted, line, ink, radarShip, radarObject, radarPlayer } = palette;
	const radius = size / 2 - EDGE;
	const scale = radius / SYSTEM_RADIUS;
	ctx.save();
	drawBox(ctx, { x: rx - size / 2, y: ry - size / 2, width: size }, size, palette);
	ctx.translate(rx, ry);
	ctx.lineWidth = 1;
	ctx.fillStyle = palette.well;
	ctx.strokeStyle = muted;
	ctx.beginPath();
	ctx.arc(0, 0, radius, 0, Math.PI * 2);
	ctx.fill();
	ctx.stroke();
	ctx.strokeStyle = line;
	ctx.beginPath();
	ctx.moveTo(-radius, 0);
	ctx.lineTo(radius, 0);
	ctx.moveTo(0, -radius);
	ctx.lineTo(0, radius);
	ctx.moveTo(radius / 2, 0);
	ctx.arc(0, 0, radius / 2, 0, Math.PI * 2);
	ctx.stroke();
	ctx.beginPath();
	ctx.arc(0, 0, radius, 0, Math.PI * 2);
	ctx.save();
	ctx.clip();
	if (jammed) {
		drawStatic(ctx, radius, palette, calm);
		ctx.restore();
		ctx.restore();
		return;
	}
	ctx.translate(-me.x * scale, -me.y * scale);
	if (course) {
		ctx.strokeStyle = highlight;
		ctx.setLineDash([2, 3]);
		ctx.beginPath();
		ctx.arc(0, 0, course.jumpDistance * scale, 0, Math.PI * 2);
		ctx.stroke();
		ctx.setLineDash([]);
	}
	const flicker = calm ? 0 : interference;
	const noise = staticNoise();
	const wander = () => (noise() * 2 - 1) * flicker * WANDER;
	ctx.fillStyle = radarObject;
	ctx.strokeStyle = highlight;
	for (const object of objects) {
		const [x, y] = [object.x * scale + wander(), object.y * scale + wander()];
		const lost = noise() < flicker * 0.4;
		const half = object.kind === 'planet' ? 3.5 : 2;
		if (object === target) drawBrackets(ctx, x, y, 7, 3);
		else if (lost) continue;
		ctx.fillRect(x - half, y - half, half * 2, half * 2);
	}
	for (const { ship, trader, faction, targeted, hostile, disabled } of ships) {
		const [x, y] = [ship.x * scale + wander(), ship.y * scale + wander()];
		if (noise() < flicker * 0.5 && !targeted) continue;
		const half = scanMass ? dotSize(ship) : DOT_SIZE;
		ctx.fillStyle = radarShip;
		if (scanFaction && !trader) ctx.fillStyle = radarPlayer;
		else if (scanFaction && faction) ctx.fillStyle = toHex(FACTIONS[faction].color);
		if (hostile) ctx.fillStyle = palette.low;
		ctx.fillRect(x - half, y - half, half * 2, half * 2);
		if (!targeted) continue;
		ctx.strokeStyle = disabled ? palette.disabled : highlight;
		drawBrackets(ctx, x, y, half + 4, 3);
	}
	ctx.restore();
	if (flicker > 0) {
		ctx.save();
		ctx.beginPath();
		ctx.arc(0, 0, radius, 0, Math.PI * 2);
		ctx.clip();
		ctx.fillStyle = muted;
		drawSnow(ctx, radius, flicker, noise);
		ctx.restore();
	}
	ctx.fillStyle = ink;
	ctx.fillRect(-2, -2, 4, 4);
	if (course) {
		ctx.rotate(course.bearing);
		ctx.fillStyle = highlight;
		ctx.beginPath();
		ctx.moveTo(0, -radius - 4);
		ctx.lineTo(5, -radius + 6);
		ctx.lineTo(-5, -radius + 6);
		ctx.fill();
	}
	ctx.restore();
}

/** What a knocked-out radar shows: snow, and what's wrong. */
function drawStatic(
	ctx: CanvasRenderingContext2D,
	radius: number,
	{ muted, low, letters }: HudPalette,
	calm = false
): void {
	if (!calm) {
		ctx.fillStyle = muted;
		drawSnow(ctx, radius, 1, staticNoise());
	}
	ctx.fillStyle = low;
	ctx.font = `12px ${letters}`;
	ctx.textAlign = 'center';
	ctx.textBaseline = 'middle';
	ctx.fillText('NO SIGNAL', 0, 0);
}
