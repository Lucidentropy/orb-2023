import { FACTIONS } from '$lib/data/orbitalVelocity/factions';
import { SHIPS } from '$lib/data/orbitalVelocity/ships';
import { RADAR_REACH } from '$lib/data/orbitalVelocity/space';
import { starColor } from '$lib/data/orbitalVelocity/stars';
import type { FactionId, ShipState, SystemObject } from '$lib/types/orbitalVelocity';
import { toHex } from '$lib/orbitalVelocity/colors';
import type { JumpBlocker } from '$lib/orbitalVelocity/jump';
import { drawBox, type HudPalette } from './hud';
import { nameColor, type Known } from './names';
import { PING_SQUASH } from './pings';
import { radarPlacing, traceRing, unbend, type Placing } from './radarScale';
import { drawEchoes, drawSignalMark, type EchoRing } from './signals';
import { drawBrackets } from './targeting';

/** Half the size of a ship's square, and the least and most with a mass scanner. */
const DOT_SIZE = 1.75;
const DOT_SIZES = [1, 5];
/** Between the radar's box and its circle. */
const EDGE = 7;
/** From the point of the arrow for a player out of the radar's reach to its back. */
const ARROW = 7;
/** Seconds of flight that a ship's tail shows, and its least and most length in pixels. */
const TAIL = { seconds: 1.5, least: 2, most: 12 };
/** How long static holds still before it changes, in milliseconds. */
const STATIC_MS = 50;
/** How far interference throws a contact off at most, in pixels. */
const WANDER = 7;

export interface RadarShip {
	ship: ShipState;
	/** Nobody is flying it. */
	trader: boolean;
	/** Whose it is, when that gives it a color. */
	known?: Known;
	faction: FactionId | undefined;
	targeted: boolean;
	/** A mission is about it. */
	job?: boolean;
	/** It's shooting at the player, which shows whatever scanner is fitted. */
	hostile?: boolean;
	/** It has lost power. */
	disabled?: boolean;
}

export interface RadarView {
	objects: SystemObject[];
	target: SystemObject | null;
	/** The places that missions want the pilot at, by ID. */
	jobPorts?: ReadonlySet<string>;
	me: ShipState;
	/** How far from the ship the radar shows things just now. */
	reach: number;
	ships: RadarShip[];
	/** What the ship's scanners show. */
	scanMass: boolean;
	scanFaction: boolean;
	/** The way to the next system in radians. */
	course: {
		bearing: number;
		/** What it has to get clear of to jump. */
		blockers: JumpBlocker[];
	} | null;
	/** Knocked out by damage, so it shows static, or a still message with `calm`, and no contacts. */
	jammed?: boolean;
	calm?: boolean;
	/** The pilot's own ping on its way out, and the rocks one found ore in. */
	ping?: { x: number; y: number; radius: number; reach: number };
	lodes?: { x: number; y: number }[];
	/** Crates adrift, and the one that's targeted. */
	crates?: { x: number; y: number }[];
	crate?: { x: number; y: number } | null;
	/** Wrecks a salvage tool finds, and the one that's targeted. */
	wrecks?: { x: number; y: number }[];
	wreck?: { x: number; y: number } | null;
	/** Message beacons. */
	beacons?: { x: number; y: number }[];
	/** Where a hidden signal could be, going by its echoes, and those whose place is known. */
	echoes?: EchoRing[];
	signals?: { x: number; y: number }[];
	/** The whale, and how much of it is in our space, 0 to 1. */
	whale?: { x: number; y: number; heading: number; shown: number } | null;
	/** Static from the system itself, 0 to 1: contacts jitter and drop out, and snow lies over them. */
	interference?: number;
}

/** A wreck's mark, a small cross on its side. */
export function drawWreck(
	ctx: CanvasRenderingContext2D,
	x: number,
	y: number,
	half: number,
	color: string
): void {
	ctx.strokeStyle = color;
	ctx.beginPath();
	ctx.moveTo(x - half, y - half);
	ctx.lineTo(x + half, y + half);
	ctx.moveTo(x + half, y - half);
	ctx.lineTo(x - half, y + half);
	ctx.stroke();
}

export const radarSize = (viewWidth: number) => (viewWidth < 640 ? 110 : 150);

/**
 * What a point of the radar stands for, as pixels from its middle: the place in the system, and how
 * far from it others are on the radar, in pixels. Null outside its circle.
 */
export function placeOnRadar(
	[dx, dy]: [number, number],
	size: number,
	me: { x: number; y: number },
	reach: number
): { x: number; y: number; awayFrom: (place: { x: number; y: number }) => number } | null {
	const radius = size / 2 - EDGE;
	const out = Math.hypot(dx, dy);
	if (out > radius) return null;
	const scale = out ? (unbend(out / radius) * reach) / out : 0;
	const placing = radarPlacing(me, radius, reach);
	return {
		x: me.x + dx * scale,
		y: me.y + dy * scale,
		awayFrom(place) {
			const [x, y] = placing(place);
			return Math.hypot(x - dx, y - dy);
		}
	};
}

/** A star: a disc in its own color with four rays, where other places are squares. */
export function drawStar(
	ctx: CanvasRenderingContext2D,
	x: number,
	y: number,
	color: string,
	half = 3.2
): void {
	ctx.save();
	ctx.fillStyle = ctx.strokeStyle = color;
	ctx.beginPath();
	ctx.arc(x, y, half, 0, Math.PI * 2);
	ctx.fill();
	ctx.beginPath();
	for (let ray = 0; ray < 4; ray++) {
		const [c, s] = [Math.cos((ray * Math.PI) / 2), Math.sin((ray * Math.PI) / 2)];
		ctx.moveTo(x + c * (half + 1.3), y + s * (half + 1.3));
		ctx.lineTo(x + c * (half + 3.8), y + s * (half + 3.8));
	}
	ctx.stroke();
	ctx.restore();
}

/** Random numbers from 0 to 1 that stay the same until the static changes. */
export function staticNoise(): () => number {
	let seed = Math.imul(Math.floor(performance.now() / STATIC_MS), 0x9e3779b1);
	return () => {
		seed = (seed + 0x6d2b79f5) | 0;
		let mixed = Math.imul(seed ^ (seed >>> 15), 1 | seed);
		mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
		return ((mixed ^ (mixed >>> 14)) >>> 0) / 2 ** 32;
	};
}

/** Specks and short streaks over the radar, more of them the higher `amount` is. */
export function drawSnow(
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

/** The color of a ship's square and half its size, going by what the scanners can tell about it. */
export function contactLook(
	{ ship, known, faction, hostile }: RadarShip,
	{ scanMass, scanFaction }: Pick<RadarView, 'scanMass' | 'scanFaction'>,
	palette: HudPalette
): { color: string; half: number } {
	const half = scanMass ? dotSize(ship) : DOT_SIZE;
	if (hostile) return { color: palette.low, half };
	const named = nameColor(palette, known);
	if (named) return { color: named, half };
	const scanned = scanFaction && faction;
	return { color: scanned ? toHex(FACTIONS[faction].color) : palette.radarShip, half };
}

/**
 * Dashes around everywhere ships can't jump from, leaving out those inside another part of it. `scale`
 * is about how many pixels each of the system's takes up, which sets how many dashes there are.
 */
export function drawJumpEdge(
	ctx: CanvasRenderingContext2D,
	blockers: JumpBlocker[],
	placing: Placing,
	scale: number,
	dash: number,
	gap: number
): void {
	ctx.beginPath();
	for (const blocker of blockers) {
		const reach = blocker.reach * scale;
		const near = blockers.filter(
			(other) =>
				other !== blocker &&
				Math.hypot(other.x - blocker.x, other.y - blocker.y) < other.reach + blocker.reach
		);
		const count = Math.max(6, Math.round((reach * Math.PI * 2) / (dash + gap)));
		const step = (Math.PI * 2) / count;
		for (let i = 0; i < count; i++) {
			const angle = i * step;
			const [dx, dy] = [Math.cos(angle), Math.sin(angle)];
			const [x, y] = [blocker.x + dx * blocker.reach, blocker.y + dy * blocker.reach];
			if (near.some((other) => Math.hypot(other.x - x, other.y - y) < other.reach)) continue;
			const end = angle + (step * dash) / (dash + gap);
			ctx.moveTo(...placing({ x, y }));
			ctx.lineTo(
				...placing({
					x: blocker.x + Math.cos(end) * blocker.reach,
					y: blocker.y + Math.sin(end) * blocker.reach
				})
			);
		}
	}
	ctx.stroke();
}

/**
 * Draws the radar around (`rx`, `ry`), with the ship in the middle and everything within `reach`
 * around it. What's close by gets more room than what's far off (`radarPlacing`). Ships on the move have a tail
 * behind them. Other players and special captains always have their own colors. Out of its reach,
 * players are an arrow at the edge, and so are hostile and targeted ships up to `RADAR_REACH`. Every
 * other ship is the same square until a scanner can tell what it is.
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
		jobPorts,
		me,
		reach,
		ships,
		scanMass,
		scanFaction,
		course,
		jammed,
		calm,
		ping,
		lodes = [],
		crates = [],
		crate,
		wrecks = [],
		wreck,
		beacons = [],
		echoes = [],
		signals = [],
		whale,
		interference = 0
	}: RadarView
): void {
	const { highlight, muted, line, ink, radarObject } = palette;
	const radius = size / 2 - EDGE;
	const placing = radarPlacing(me, radius, reach);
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
	if (course) {
		ctx.strokeStyle = highlight;
		drawJumpEdge(ctx, course.blockers, placing, (radius / reach) * 1.5, 2, 3);
	}
	if (ping) {
		ctx.strokeStyle = highlight;
		ctx.globalAlpha = Math.max(0, 1 - ping.radius / ping.reach);
		ctx.beginPath();
		traceRing(ctx, placing, ping, ping.radius, ping.radius * PING_SQUASH);
		ctx.stroke();
		ctx.globalAlpha = 1;
	}
	ctx.fillStyle = palette.fuel;
	for (const lode of lodes) {
		const [x, y] = placing(lode);
		ctx.fillRect(x - 0.5, y - 0.5, 1, 1);
	}
	ctx.fillStyle = muted;
	for (const one of crates) {
		const [x, y] = placing(one);
		ctx.fillRect(x - 0.75, y - 0.75, 1.5, 1.5);
	}
	ctx.strokeStyle = highlight;
	if (crate) drawBrackets(ctx, ...placing(crate), 5, 3);
	for (const one of wrecks) drawWreck(ctx, ...placing(one), 2, muted);
	ctx.strokeStyle = highlight;
	if (wreck) drawBrackets(ctx, ...placing(wreck), 5, 3);
	for (const beacon of beacons) {
		const [x, y] = placing(beacon);
		ctx.beginPath();
		ctx.moveTo(x - 2.5, y);
		ctx.lineTo(x + 2.5, y);
		ctx.moveTo(x, y - 2.5);
		ctx.lineTo(x, y + 2.5);
		ctx.stroke();
	}
	drawEchoes(ctx, echoes, placing, highlight);
	for (const signal of signals) drawSignalMark(ctx, ...placing(signal), 4);
	const flicker = calm ? 0 : interference;
	const noise = staticNoise();
	const wander = () => (noise() * 2 - 1) * flicker * WANDER;
	const seen = (place: { x: number; y: number }): [number, number] => {
		const [x, y] = placing(place);
		return [x + wander(), y + wander()];
	};
	ctx.fillStyle = radarObject;
	ctx.strokeStyle = highlight;
	for (const object of objects) {
		const [x, y] = seen(object);
		const lost = noise() < flicker * 0.4;
		const half = object.kind === 'planet' ? 3.5 : 2;
		const wanted = jobPorts?.has(object.id);
		if (wanted) ctx.strokeStyle = palette.job;
		if (object === target || wanted) drawBrackets(ctx, x, y, object === target ? 7 : 5, 3);
		ctx.strokeStyle = highlight;
		if (lost && object !== target) continue;
		const star = starColor(object);
		if (star) drawStar(ctx, x, y, toHex(star));
		else ctx.fillRect(x - half, y - half, half * 2, half * 2);
	}
	if (whale) {
		ctx.save();
		ctx.translate(...seen(whale));
		ctx.rotate(whale.heading);
		ctx.globalAlpha = whale.shown;
		ctx.beginPath();
		ctx.ellipse(0, 0, 2.5, 7, 0, 0, Math.PI * 2);
		ctx.stroke();
		ctx.restore();
	}
	for (const contact of ships) {
		const { ship, targeted, disabled, job } = contact;
		const [x, y] = seen(ship);
		if (noise() < flicker * 0.5 && !targeted && contact.trader) continue;
		const { color, half } = contactLook(contact, { scanMass, scanFaction }, palette);
		ctx.fillStyle = color;
		const away = Math.hypot(ship.x - me.x, ship.y - me.y);
		if (away > reach) {
			const matters = (contact.hostile || targeted) && away <= RADAR_REACH;
			if (!contact.trader || matters) drawArrow(ctx, me, ship, radius);
			continue;
		}
		drawTail(ctx, ship, placing, [x, y], color);
		ctx.fillRect(x - half, y - half, half * 2, half * 2);
		if (!targeted && !job) continue;
		const usual = disabled ? palette.disabled : highlight;
		ctx.strokeStyle = job ? palette.job : usual;
		drawBrackets(ctx, x, y, half + (targeted ? 4 : 2), targeted ? 3 : 2);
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
		ctx.fillStyle = palette.course;
		ctx.beginPath();
		ctx.moveTo(0, -radius - 4);
		ctx.lineTo(5, -radius + 6);
		ctx.lineTo(-5, -radius + 6);
		ctx.fill();
	}
	ctx.restore();
}

/** An arrow inside the radar's circle that points from the pilot's ship to one out of its reach. */
function drawArrow(
	ctx: CanvasRenderingContext2D,
	me: { x: number; y: number },
	ship: { x: number; y: number },
	radius: number
): void {
	ctx.save();
	ctx.rotate(Math.atan2(ship.y - me.y, ship.x - me.x));
	ctx.beginPath();
	ctx.moveTo(radius - 1, 0);
	ctx.lineTo(radius - 1 - ARROW, ARROW * 0.6);
	ctx.lineTo(radius - 1 - ARROW, -ARROW * 0.6);
	ctx.fill();
	ctx.restore();
}

/** A line behind a ship at (`x`, `y`) on the radar, back to where it was a moment ago. */
function drawTail(
	ctx: CanvasRenderingContext2D,
	ship: ShipState,
	placing: Placing,
	[x, y]: [number, number],
	color: string
): void {
	const [toX, toY] = placing(ship);
	const [fromX, fromY] = placing({
		x: ship.x - ship.vx * TAIL.seconds,
		y: ship.y - ship.vy * TAIL.seconds
	});
	const long = Math.hypot(fromX - toX, fromY - toY);
	if (long < TAIL.least) return;
	const share = Math.min(1, TAIL.most / long);
	ctx.save();
	ctx.strokeStyle = color;
	ctx.globalAlpha = 0.55;
	ctx.beginPath();
	ctx.moveTo(x, y);
	ctx.lineTo(x + (fromX - toX) * share, y + (fromY - toY) * share);
	ctx.stroke();
	ctx.restore();
}

/** What a knocked-out radar shows: snow, and what's wrong. */
export function drawStatic(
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
