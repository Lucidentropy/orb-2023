import { RADAR_REACH } from '$lib/data/orbitalVelocity/space';
import { starColor } from '$lib/data/orbitalVelocity/stars';
import { toHex } from '$lib/orbitalVelocity/colors';
import { garbleText, writeApart, type Garbling } from './garble';
import type { HudPalette } from './hud';
import { distort } from './hudDistortion';
import {
	contactLook,
	drawJumpEdge,
	drawSnow,
	drawStar,
	drawStatic,
	drawWreck,
	staticNoise,
	type RadarShip,
	type RadarView
} from './radar';
import { PING_SQUASH } from './pings';
import type { Placing } from './radarScale';
import { drawEchoes, drawSignalMark } from './signals';
import { drawBrackets } from './targeting';

/** Between the edge of the map and the edge of the system. */
const EDGE = 18;
const LINES = 8;
const LETTERS = 14;
const LINE_HEIGHT = 16;
/** Half of how wide a place is drawn, at least and at most. */
const HALVES = { planet: [5, 60], station: [4, 5], phenomenon: [4, 5] };

type Side = 'right' | 'left' | 'below' | 'above';
const SIDES: Side[] = ['right', 'left', 'below', 'above'];

/** Which side of its place each name is on, by ID, so that names only move when they have to. */
export type NameSides = Map<string, Side>;

export interface LocalMapView extends Omit<RadarView, 'ships'> {
	ships: (RadarShip & { name?: string })[];
	/** How far the system's edge is from its middle. */
	systemRadius: number;
	/** The next system on the course. */
	next?: string;
	/** The next system's name can't be made out just now. */
	garbling?: Garbling | null;
	/** How badly something nearby bends the picture, 0 to 1. */
	distortion?: number;
}

interface Area {
	left: number;
	top: number;
	right: number;
	bottom: number;
}

const mapScale = (size: number, systemRadius: number) => (size / 2 - EDGE) / systemRadius;

/** The place in the system at a point of the map, in pixels from its middle, and how far `reach` pixels go there. */
export function placeOnMap(
	[dx, dy]: [number, number],
	size: number,
	systemRadius: number,
	reach: number
) {
	const scale = mapScale(size, systemRadius);
	return { x: dx / scale, y: dy / scale, reach: reach / scale };
}

const overlap = (a: Area, b: Area) =>
	a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;

function nameArea(side: Side, x: number, y: number, away: number, width: number): Area {
	const left = side === 'right' ? x + away : side === 'left' ? x - away - width : x - width / 2;
	const top =
		side === 'below' ? y + away : side === 'above' ? y - away - LINE_HEIGHT : y - LINE_HEIGHT / 2;
	return { left, top, right: left + width, bottom: top + LINE_HEIGHT };
}

function drawName(
	ctx: CanvasRenderingContext2D,
	text: string,
	{ left, top }: Area,
	color: string,
	outline: string
): void {
	ctx.strokeStyle = outline;
	ctx.lineWidth = 3;
	ctx.strokeText(text, left, top + LINE_HEIGHT / 2);
	ctx.fillStyle = color;
	ctx.fillText(text, left, top + LINE_HEIGHT / 2);
	ctx.lineWidth = 1;
}

/**
 * Draws the whole system in a square of `size` pixels, with its middle in the middle. Places are
 * always on it, and so are other players. Everything else is only there while the radar has it, and
 * looks the way it does there.
 */
export function drawLocalMap(
	ctx: CanvasRenderingContext2D,
	size: number,
	palette: HudPalette,
	view: LocalMapView,
	sides: NameSides
): void {
	const { objects, target, jobPorts, me, ships, course, crates = [], crate, beacons = [] } = view;
	const { highlight, line, ink, muted, outline } = palette;
	const scale = mapScale(size, view.systemRadius);
	const placing: Placing = ({ x, y }) => [x * scale, y * scale];
	const radius = size / 2 - EDGE;
	const flicker = view.calm ? 0 : (view.interference ?? 0);
	const noise = staticNoise();
	const inReach = ({ x, y }: { x: number; y: number }) =>
		Math.hypot(x - me.x, y - me.y) <= RADAR_REACH;

	ctx.clearRect(0, 0, size, size);
	ctx.save();
	ctx.translate(size / 2, size / 2);
	ctx.lineWidth = 1;
	ctx.strokeStyle = line;
	ctx.globalAlpha = 0.5;
	ctx.beginPath();
	for (let i = 1; i < LINES; i++) {
		const at = Math.round((i / LINES - 0.5) * size) + 0.5;
		ctx.moveTo(at, -size / 2);
		ctx.lineTo(at, size / 2);
		ctx.moveTo(-size / 2, at);
		ctx.lineTo(size / 2, at);
	}
	ctx.stroke();
	ctx.globalAlpha = 1;
	if (view.jammed) {
		drawStatic(ctx, size / 2, palette, view.calm);
		ctx.restore();
		return;
	}
	ctx.strokeStyle = muted;
	ctx.beginPath();
	ctx.arc(0, 0, radius, 0, Math.PI * 2);
	ctx.stroke();
	ctx.font = `${LETTERS}px ${palette.letters}`;
	ctx.textBaseline = 'middle';
	ctx.textAlign = 'left';
	ctx.lineJoin = 'round';

	if (course) {
		ctx.strokeStyle = highlight;
		drawJumpEdge(ctx, course.blockers, placing, scale, 3, 5);
		ctx.save();
		ctx.rotate(course.bearing);
		ctx.fillStyle = palette.course;
		ctx.beginPath();
		ctx.moveTo(0, -radius - 9);
		ctx.lineTo(8, -radius + 6);
		ctx.lineTo(-8, -radius + 6);
		ctx.fill();
		ctx.restore();
	}
	if (view.ping) {
		const out = view.ping.radius * scale;
		ctx.strokeStyle = highlight;
		ctx.globalAlpha = Math.max(0, 1 - view.ping.radius / view.ping.reach);
		ctx.beginPath();
		ctx.ellipse(
			view.ping.x * scale,
			view.ping.y * scale,
			out,
			out * PING_SQUASH,
			0,
			0,
			Math.PI * 2
		);
		ctx.stroke();
		ctx.globalAlpha = 1;
	}
	ctx.fillStyle = palette.fuel;
	for (const { x, y } of (view.lodes ?? []).filter(inReach))
		ctx.fillRect(x * scale - 1, y * scale - 1, 2, 2);
	ctx.fillStyle = muted;
	for (const { x, y } of crates.filter(inReach))
		ctx.fillRect(x * scale - 1.5, y * scale - 1.5, 3, 3);
	ctx.strokeStyle = highlight;
	if (crate) drawBrackets(ctx, crate.x * scale, crate.y * scale, 7, 3);
	const { wrecks = [], wreck } = view;
	for (const { x, y } of wrecks.filter(inReach))
		drawWreck(ctx, x * scale, y * scale, 3, muted);
	ctx.strokeStyle = highlight;
	if (wreck) drawBrackets(ctx, wreck.x * scale, wreck.y * scale, 7, 3);
	for (const { x, y } of beacons.filter(inReach)) {
		ctx.beginPath();
		ctx.moveTo(x * scale - 4, y * scale);
		ctx.lineTo(x * scale + 4, y * scale);
		ctx.moveTo(x * scale, y * scale - 4);
		ctx.lineTo(x * scale, y * scale + 4);
		ctx.stroke();
	}

	ctx.save();
	ctx.beginPath();
	ctx.arc(0, 0, radius, 0, Math.PI * 2);
	ctx.clip();
	drawEchoes(ctx, view.echoes ?? [], placing, highlight);
	ctx.restore();
	ctx.lineWidth = 2;
	for (const { x, y } of view.signals ?? []) drawSignalMark(ctx, x * scale, y * scale, 7);
	ctx.lineWidth = 1;

	const places = objects.map((object) => {
		const wanted = !!jobPorts?.has(object.id);
		const [least, most] = HALVES[object.kind];
		const half = Math.min(most, Math.max(least, object.radius * scale));
		return {
			object,
			x: object.x * scale,
			y: object.y * scale,
			half,
			wanted,
			color: wanted ? palette.job : object === target ? ink : highlight,
			away: half + (object === target || wanted ? 9 : 6)
		};
	});
	for (const { object, x, y, half, wanted } of places) {
		const star = starColor(object);
		if (star) {
			drawStar(ctx, x, y, toHex(star), half);
		} else {
			ctx.fillStyle = palette.radarObject;
			ctx.beginPath();
			if (object.kind === 'planet') ctx.arc(x, y, half, 0, Math.PI * 2);
			else ctx.rect(x - half, y - half, half * 2, half * 2);
			ctx.fill();
		}
		if (object !== target && !wanted) continue;
		ctx.strokeStyle = wanted ? palette.job : highlight;
		drawBrackets(ctx, x, y, half + 5, 5);
	}
	if (view.whale && inReach(view.whale)) {
		ctx.save();
		ctx.translate(view.whale.x * scale, view.whale.y * scale);
		ctx.rotate(view.whale.heading);
		ctx.globalAlpha = view.whale.shown;
		ctx.strokeStyle = highlight;
		ctx.beginPath();
		ctx.ellipse(0, 0, 4, 11, 0, 0, Math.PI * 2);
		ctx.stroke();
		ctx.restore();
	}

	const taken: Area[] = places.map(({ x, y, half }) => ({
		left: x - half,
		top: y - half,
		right: x + half,
		bottom: y + half
	}));
	const fits = (area: Area) =>
		Math.max(-area.left, area.right, -area.top, area.bottom) < size / 2 - 4 &&
		!taken.some((other) => overlap(area, other));
	for (const { object, x, y, away, color } of places) {
		if (object.untargetable) continue;
		const width = ctx.measureText(object.name).width;
		const before = sides.get(object.id);
		const side =
			[...(before ? [before] : []), ...SIDES].find((one) =>
				fits(nameArea(one, x, y, away, width))
			) ??
			before ??
			'right';
		sides.set(object.id, side);
		const area = nameArea(side, x, y, away, width);
		taken.push(area);
		drawName(ctx, object.name, area, color, outline);
	}

	for (const contact of ships) {
		if (contact.trader && !inReach(contact.ship)) continue;
		if (noise() < flicker * 0.5 && !contact.targeted && contact.trader) continue;
		const inside = (at: number) => Math.max(EDGE - size / 2, Math.min(size / 2 - EDGE, at * scale));
		const [x, y] = [inside(contact.ship.x), inside(contact.ship.y)];
		const { color, half } = contactLook(contact, view, palette);
		const dot = half * 1.3;
		ctx.fillStyle = color;
		ctx.fillRect(x - dot, y - dot, dot * 2, dot * 2);
		if (contact.targeted || contact.job) {
			const usual = contact.disabled ? palette.disabled : highlight;
			ctx.strokeStyle = contact.job ? palette.job : usual;
			drawBrackets(ctx, x, y, dot + (contact.targeted ? 5 : 3), contact.targeted ? 3 : 2);
		}
		if (!contact.name) continue;
		const width = ctx.measureText(contact.name).width;
		const areas = SIDES.map((side) => nameArea(side, x, y, dot + 8, width));
		const letters = contact.job ? palette.job : color;
		drawName(ctx, contact.name, areas.find(fits) ?? areas[0], letters, outline);
	}
	if (flicker > 0) {
		ctx.fillStyle = muted;
		drawSnow(ctx, size / 2, flicker, noise);
	}
	if (course && view.next) {
		const width = ctx.measureText(view.next).width;
		const out = radius - 16;
		const [x, y] = [Math.sin(course.bearing) * out, -Math.cos(course.bearing) * out];
		const left = Math.max(-size / 2 + 8, Math.min(size / 2 - 8 - width, x - width / 2));
		const area = nameArea('right', left, y, 0, width);
		if (view.garbling) {
			const shown = garbleText(view.next, view.garbling);
			writeApart(ctx, shown, area.left, area.top + LINE_HEIGHT / 2, 1.5, palette.course);
		} else drawName(ctx, view.next, area, palette.course, outline);
	}
	drawSelf(ctx, me.x * scale, me.y * scale, me.angle, palette);
	ctx.restore();
	if (view.distortion && !view.calm) {
		const all = { x: 0, y: 0, width: size, height: size };
		distort(ctx, all, view.distortion, performance.now() / 1000, muted);
	}
}

/** The pilot's own ship: an arrow the way it points, in a ring, with a label that no name covers. */
function drawSelf(
	ctx: CanvasRenderingContext2D,
	x: number,
	y: number,
	angle: number,
	{ ink, outline, letters }: HudPalette
): void {
	ctx.save();
	ctx.translate(x, y);
	for (const [color, width] of [
		[outline, 5],
		[ink, 2]
	] as const) {
		ctx.strokeStyle = color;
		ctx.lineWidth = width;
		ctx.beginPath();
		ctx.arc(0, 0, 14, 0, Math.PI * 2);
		ctx.stroke();
	}
	ctx.save();
	ctx.rotate(angle);
	ctx.beginPath();
	ctx.moveTo(0, -9);
	ctx.lineTo(6, 7);
	ctx.lineTo(0, 4);
	ctx.lineTo(-6, 7);
	ctx.closePath();
	ctx.fillStyle = ink;
	ctx.strokeStyle = outline;
	ctx.stroke();
	ctx.fill();
	ctx.restore();
	ctx.font = `bold ${LETTERS + 2}px ${letters}`;
	const width = ctx.measureText('You').width;
	drawName(ctx, 'You', nameArea('above', 0, 0, 17, width), ink, outline);
	ctx.restore();
}
