import { FACTIONS } from '$lib/data/orbitalVelocity/factions';
import { SHIPS } from '$lib/data/orbitalVelocity/ships';
import { SYSTEM_RADIUS } from '$lib/data/orbitalVelocity/space';
import type { FactionId, ShipState, SystemObject } from '$lib/types/orbitalVelocity';
import { toHex } from '$lib/orbitalVelocity/colors';
import { drawBox, type HudPalette } from './hud';
import { drawBrackets } from './targeting';

/** Half the size of a ship's dot, and the least and most with a mass scanner. */
const DOT_SIZE = 1.75;
const DOT_SIZES = [1, 5];
/** Between the radar's box and its circle. */
const EDGE = 7;

export interface RadarShip {
	ship: ShipState;
	/** Nobody is flying it. */
	trader: boolean;
	faction: FactionId | undefined;
	targeted: boolean;
	/** It's shooting at the player, which shows whatever scanner is fitted. */
	hostile?: boolean;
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
	/** Static from the system itself, 0 to 1: contacts flicker and wander, and snow lies over them. */
	interference?: number;
}

export const radarSize = (viewWidth: number) => (viewWidth < 640 ? 110 : 150);

function dotSize({ shipClass }: ShipState): number {
	const { mass } = SHIPS[shipClass].specs;
	const [least, most] = DOT_SIZES;
	return Math.min(most, Math.max(least, Math.cbrt(mass) * 0.31));
}

/**
 * Draws the radar around (`rx`, `ry`), with the ship in the middle and as far around it as the
 * system's edge is from the system's middle. Without scanners, every ship is the same dot.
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
	ctx.fillStyle = radarObject;
	for (const { x, y, kind } of objects) {
		ctx.beginPath();
		if (kind === 'planet') ctx.arc(x * scale, y * scale, 3.5, 0, Math.PI * 2);
		else ctx.rect(x * scale - 2, y * scale - 2, 4, 4);
		ctx.fill();
	}
	ctx.strokeStyle = highlight;
	if (target) drawBrackets(ctx, target.x * scale, target.y * scale, 7, 3);
	const flicker = calm ? 0 : interference;
	for (const { ship, trader, faction, targeted, hostile } of ships) {
		if (!targeted && Math.random() < flicker * 0.5) continue;
		const wander = () => (Math.random() - 0.5) * flicker * 9;
		const [x, y] = [ship.x * scale + wander(), ship.y * scale + wander()];
		const half = scanMass ? dotSize(ship) : DOT_SIZE;
		ctx.fillStyle = radarShip;
		if (scanFaction && !trader) ctx.fillStyle = radarPlayer;
		else if (scanFaction && faction) ctx.fillStyle = toHex(FACTIONS[faction].color);
		if (hostile) ctx.fillStyle = palette.low;
		ctx.beginPath();
		ctx.arc(x, y, half, 0, Math.PI * 2);
		ctx.fill();
		if (targeted) drawBrackets(ctx, x, y, half + 4, 3);
	}
	ctx.restore();
	if (interference > 0 && !calm) {
		ctx.fillStyle = muted;
		for (let grain = 0; grain < radius * 3 * interference; grain++) {
			ctx.globalAlpha = Math.random() * 0.6;
			ctx.fillRect((Math.random() * 2 - 1) * radius, (Math.random() * 2 - 1) * radius, 1.5, 1.5);
		}
		ctx.globalAlpha = 1;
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
		for (let grain = 0; grain < radius * 6; grain++) {
			ctx.globalAlpha = Math.random() * 0.7;
			ctx.fillRect((Math.random() * 2 - 1) * radius, (Math.random() * 2 - 1) * radius, 1.5, 1.5);
		}
		ctx.globalAlpha = 1;
	}
	ctx.fillStyle = low;
	ctx.font = `12px ${letters}`;
	ctx.textAlign = 'center';
	ctx.textBaseline = 'middle';
	ctx.fillText('NO SIGNAL', 0, 0);
}
