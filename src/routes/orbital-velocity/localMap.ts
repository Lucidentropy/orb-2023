import { RADAR_REACH } from '$lib/data/orbitalVelocity/space';
import { garbleText, writeApart, type Garbling } from './garble';
import type { HudPalette } from './hud';
import { distort } from './hudDistortion';
import {
	contactLook,
	drawContact,
	drawJumpEdge,
	drawMissiles,
	drawPlace,
	drawSnow,
	drawStatic,
	drawWreck,
	staticNoise,
	WANDER,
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
const LETTERS = { usual: 14, small: 12 };
const LINE_HEIGHT = 16;
/** How far over the own ship its label is, and how wide that is at most. */
const OWN_NAME = 17;
const OWN_WIDTH = 32;
/** Half of how wide a place is drawn, at least and at most. */
const HALVES = { planet: [5, 60], station: [4, 5], phenomenon: [4, 5] };
/** How much larger than on the radar ships are drawn. */
const SHIP_SCALE = 1.5;
/** How many pixels from its mark a click on a name counts as, so that only a mark right under it comes first. */
const NAME_AWAY = 5;
/** How many times closer than the whole system the map gets. */
const CLOSEST = 16;

type Side = 'right' | 'left' | 'below' | 'above';
const SIDES: Side[] = ['right', 'left', 'below', 'above'];

/** Which side of its mark each name is on, by key, so that names only move when they have to. */
export type NameSides = Map<unknown, Side>;

/** Something with a mark on the map. The key is the one it has in the target list, if it's on that. */
interface Marked {
	x: number;
	y: number;
	key?: string | object;
	name?: string;
}

export interface LocalMapView
	extends Omit<RadarView, 'ships' | 'crates' | 'wrecks' | 'beacons' | 'signals'> {
	ships: (RadarShip & { key?: string; name?: string })[];
	crates?: Marked[];
	wrecks?: Marked[];
	beacons?: Marked[];
	signals?: Marked[];
	/** How far the system's edge is from its middle. */
	systemRadius: number;
	/** The next system on the course. */
	next?: string;
	/** The next system's name can't be made out just now. */
	garbling?: Garbling | null;
	/** How badly something nearby bends the picture, 0 to 1. */
	distortion?: number;
}

/** What the map shows: the place in its middle, and how many times closer than the whole system it is. */
export interface MapCamera {
	x: number;
	y: number;
	zoom: number;
}

export const WHOLE_SYSTEM: MapCamera = { x: 0, y: 0, zoom: 1 };

interface Area {
	left: number;
	top: number;
	right: number;
	bottom: number;
}

/** Where something that can be targeted was drawn, in pixels from the middle of the map. */
export interface MapMark {
	key: string | object;
	x: number;
	y: number;
	half: number;
	place: boolean;
	targeted: boolean;
	/** Where its name is, if there was room for it. */
	name?: Area;
}

const mapScale = (size: number, systemRadius: number) => (size / 2 - EDGE) / systemRadius;

/** The place in the system at a point of the map, in pixels from its middle. */
export function placeOnMap(
	[dx, dy]: [number, number],
	size: number,
	systemRadius: number,
	{ x, y, zoom }: MapCamera = WHOLE_SYSTEM
) {
	const scale = mapScale(size, systemRadius) * zoom;
	return { x: x + dx / scale, y: y + dy / scale };
}

/** Keeps the map inside the system. */
function hold({ x, y, zoom }: MapCamera, size: number, systemRadius: number): MapCamera {
	const most = (size / 2 / mapScale(size, systemRadius)) * (1 - 1 / zoom);
	const inside = (middle: number) => Math.max(-most, Math.min(most, middle)) || 0;
	return { x: inside(x), y: inside(y), zoom };
}

/** Moves what's on the map by some pixels, as far as the system goes. */
export function dragMap(
	camera: MapCamera,
	[dx, dy]: [number, number],
	size: number,
	systemRadius: number
): MapCamera {
	const middle = placeOnMap([-dx, -dy], size, systemRadius, camera);
	return hold({ ...middle, zoom: camera.zoom }, size, systemRadius);
}

/** Zooms by a factor, keeping what's at a point of the map where it is, and the map inside the system. */
export function zoomMap(
	camera: MapCamera,
	from: [number, number],
	size: number,
	systemRadius: number,
	factor: number
): MapCamera {
	const zoom = Math.max(1, Math.min(CLOSEST, camera.zoom * factor));
	const at = placeOnMap(from, size, systemRadius, camera);
	const scale = mapScale(size, systemRadius) * zoom;
	const middle = { x: at.x - from[0] / scale, y: at.y - from[1] / scale };
	return hold({ ...middle, zoom }, size, systemRadius);
}

/**
 * The mark at a point of the map, going by how far outside it still counts. Ships and cargo come
 * before the places they're in front of. When that one is the target already, it's what's behind it.
 * A name counts as its mark, before anything that's only near the point.
 */
export function markAt(
	marks: MapMark[],
	[dx, dy]: [number, number],
	reach: number
): MapMark | undefined {
	const onName = ({ name }: MapMark) =>
		!!name && dx >= name.left && dx <= name.right && dy >= name.top && dy <= name.bottom;
	const away = (mark: MapMark) =>
		Math.min(Math.hypot(mark.x - dx, mark.y - dy), onName(mark) ? NAME_AWAY : Infinity);
	const behind = (mark: MapMark) => Number(mark.place && !onName(mark));
	const hits = marks
		.filter((mark) => away(mark) - mark.half <= reach)
		.sort((a, b) => behind(a) - behind(b) || away(a) - away(b));
	if (hits[0] && onName(hits[0])) return hits[0];
	const targeted = hits.findIndex((mark) => mark.targeted);
	return hits[(targeted + 1) % hits.length];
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
	ctx.lineJoin = 'round';
	ctx.strokeStyle = outline;
	ctx.lineWidth = 3;
	ctx.strokeText(text, left, top + LINE_HEIGHT / 2);
	ctx.fillStyle = color;
	ctx.fillText(text, left, top + LINE_HEIGHT / 2);
	ctx.lineWidth = 1;
}

/**
 * Draws the system in a square of `size` pixels, as far as `camera` shows it. Places are always on
 * it, and so are other players, at the edge if need be. Everything else is only there while the
 * radar has it, and looks the way it does there. Names of what matters less only show where there's
 * room for them. Returns where everything that can be targeted is.
 */
export function drawLocalMap(
	ctx: CanvasRenderingContext2D,
	size: number,
	palette: HudPalette,
	view: LocalMapView,
	sides: NameSides,
	camera: MapCamera = WHOLE_SYSTEM
): MapMark[] {
	const { objects, target, jobPorts, me, ships, course, crates = [], crate, beacons = [] } = view;
	const { highlight, line, ink, muted, outline } = palette;
	const scale = mapScale(size, view.systemRadius) * camera.zoom;
	const placing: Placing = ({ x, y }) => [(x - camera.x) * scale, (y - camera.y) * scale];
	const radius = size / 2 - EDGE;
	const flicker = view.calm ? 0 : (view.interference ?? 0);
	const noise = staticNoise();
	const wander = () => (noise() * 2 - 1) * flicker * WANDER;
	const seen = (place: { x: number; y: number }): [number, number] => {
		const [x, y] = placing(place);
		return [x + wander(), y + wander()];
	};
	const far = view.far ?? RADAR_REACH;
	const inReach = ({ x, y }: { x: number; y: number }) => Math.hypot(x - me.x, y - me.y) <= far;
	const marks: MapMark[] = [];
	const names: {
		key: unknown;
		text: string;
		x: number;
		y: number;
		away: number;
		color: string;
		/** It's left out where there's no room for it. */
		small?: boolean;
	}[] = [];

	ctx.clearRect(0, 0, size, size);
	ctx.save();
	ctx.translate(size / 2, size / 2);
	ctx.lineWidth = 1;
	ctx.strokeStyle = line;
	ctx.globalAlpha = 0.5;
	ctx.beginPath();
	const step = (size / LINES) * (camera.zoom / 2 ** Math.floor(Math.log2(camera.zoom)));
	const [middleX, middleY] = placing({ x: 0, y: 0 });
	const first = (middle: number) => middle - Math.floor((middle + size / 2) / step) * step;
	for (let at = first(middleX); at < size / 2; at += step) {
		ctx.moveTo(Math.round(at) + 0.5, -size / 2);
		ctx.lineTo(Math.round(at) + 0.5, size / 2);
	}
	for (let at = first(middleY); at < size / 2; at += step) {
		ctx.moveTo(-size / 2, Math.round(at) + 0.5);
		ctx.lineTo(size / 2, Math.round(at) + 0.5);
	}
	ctx.stroke();
	ctx.globalAlpha = 1;
	if (view.jammed) {
		drawStatic(ctx, size / 2, palette, view.calm);
		ctx.restore();
		return marks;
	}
	ctx.strokeStyle = muted;
	ctx.beginPath();
	ctx.arc(middleX, middleY, view.systemRadius * scale, 0, Math.PI * 2);
	ctx.stroke();
	ctx.textBaseline = 'middle';
	ctx.textAlign = 'left';
	ctx.strokeStyle = highlight;
	drawJumpEdge(ctx, course?.blockers ?? view.fields ?? [], placing, scale, 3, 5);
	if (course) {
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
		ctx.ellipse(...placing(view.ping), out, out * PING_SQUASH, 0, 0, Math.PI * 2);
		ctx.stroke();
		ctx.globalAlpha = 1;
	}
	ctx.fillStyle = palette.fuel;
	for (const lode of (view.lodes ?? []).filter(inReach)) {
		const [x, y] = placing(lode);
		ctx.fillRect(x - 1, y - 1, 2, 2);
	}
	/** Notes where something small is, for its name and for clicks. */
	const note = ({ key, name }: Marked, [x, y]: [number, number], targeted: boolean) => {
		if (key) marks.push({ key, x, y, half: 0, place: false, targeted });
		const color = targeted ? ink : muted;
		if (name) names.push({ key: key ?? name, text: name, x, y, away: 8, color, small: !targeted });
	};
	const { wrecks = [], wreck } = view;
	for (const one of crates.filter(inReach)) {
		const [x, y] = placing(one);
		ctx.fillStyle = muted;
		ctx.fillRect(x - 2, y - 2, 4, 4);
		note(one, [x, y], one.key === crate);
	}
	ctx.strokeStyle = highlight;
	if (crate) drawBrackets(ctx, ...placing(crate), 7, 3);
	for (const one of wrecks.filter(inReach)) {
		drawWreck(ctx, ...placing(one), 3, muted);
		note(one, placing(one), !!wreck && one.x === wreck.x && one.y === wreck.y);
	}
	ctx.strokeStyle = highlight;
	if (wreck) drawBrackets(ctx, ...placing(wreck), 7, 3);
	for (const beacon of beacons.filter(inReach)) {
		const [x, y] = placing(beacon);
		ctx.beginPath();
		ctx.moveTo(x - 4, y);
		ctx.lineTo(x + 4, y);
		ctx.moveTo(x, y - 4);
		ctx.lineTo(x, y + 4);
		ctx.stroke();
		note(beacon, [x, y], false);
	}

	ctx.save();
	ctx.beginPath();
	ctx.arc(middleX, middleY, view.systemRadius * scale, 0, Math.PI * 2);
	ctx.clip();
	drawEchoes(ctx, view.echoes ?? [], placing, highlight);
	ctx.restore();
	ctx.lineWidth = 2;
	for (const signal of view.signals ?? []) {
		drawSignalMark(ctx, ...placing(signal), 7);
		note(signal, placing(signal), false);
	}
	ctx.lineWidth = 1;

	const taken: Area[] = [];
	const cover = (x: number, y: number, half: number) =>
		taken.push({ left: x - half, top: y - half, right: x + half, bottom: y + half });
	for (const object of objects) {
		const targeted = object === target;
		const wanted = !!jobPorts?.has(object.id);
		const [least, most] = HALVES[object.kind];
		const largest = object.kind === 'planet' ? most * camera.zoom : most;
		const half = Math.min(largest, Math.max(least, object.radius * scale));
		const [x, y] = placing(object);
		const [shownX, shownY] = seen(object);
		if (noise() >= flicker * 0.4 || targeted)
			drawPlace(ctx, object, shownX, shownY, half, palette.radarObject);
		cover(x, y, half);
		if (targeted || wanted) {
			ctx.strokeStyle = wanted ? palette.job : highlight;
			drawBrackets(ctx, shownX, shownY, half + 5, 5);
		}
		if (object.untargetable) continue;
		marks.push({ key: object, x, y, half, place: true, targeted });
		const color = wanted ? palette.job : targeted ? ink : highlight;
		const away = half + (targeted || wanted ? 9 : 6);
		names.push({ key: object, text: object.name, x, y, away, color });
	}
	if (view.whale && inReach(view.whale)) {
		ctx.save();
		ctx.translate(...seen(view.whale));
		ctx.rotate(view.whale.heading);
		ctx.globalAlpha = view.whale.shown;
		ctx.strokeStyle = highlight;
		ctx.beginPath();
		ctx.ellipse(0, 0, 4, 11, 0, 0, Math.PI * 2);
		ctx.stroke();
		ctx.restore();
	}

	const inside = (at: number) => Math.max(-radius, Math.min(radius, at));
	for (const contact of ships) {
		const { ship, trader, targeted, job, key, name } = contact;
		if (trader && !inReach(ship)) continue;
		const [atX, atY] = seen(ship);
		if (noise() < flicker * 0.5 && !targeted && trader) continue;
		// Only other players stay on the map's edge when they're past it.
		const at: [number, number] = trader ? [atX, atY] : [inside(atX), inside(atY)];
		const [x, y] = at;
		const out = drawContact(ctx, contact, at, placing, view, palette, SHIP_SCALE);
		if (key) marks.push({ key, x, y, half: 0, place: false, targeted });
		if (!name) continue;
		const color = job ? palette.job : contactLook(contact, view, palette).color;
		const small = trader && !targeted && !job;
		names.push({ key: key ?? name, text: name, x, y, away: out + 7, color, small });
	}
	drawMissiles(ctx, (view.missiles ?? []).filter(inReach), placing, palette.low, 2.6);

	const fits = (area: Area) =>
		Math.max(-area.left, area.right, -area.top, area.bottom) < size / 2 - 4 &&
		!taken.some((other) => overlap(area, other));
	const [ownX, ownY] = placing(me).map(inside);
	cover(ownX, ownY, 16);
	taken.push(nameArea('above', ownX, ownY, OWN_NAME, OWN_WIDTH));
	const important = names.filter(({ small }) => !small);
	for (const name of [...important, ...names.filter(({ small }) => small)]) {
		const { key, text, x, y, away, color, small } = name;
		if (Math.max(Math.abs(x), Math.abs(y)) - away > size / 2) continue;
		ctx.font = `${small ? LETTERS.small : LETTERS.usual}px ${palette.letters}`;
		const width = ctx.measureText(text).width;
		const before = sides.get(key);
		const free = [...(before ? [before] : []), ...SIDES].find((one) =>
			fits(nameArea(one, x, y, away, width))
		);
		if (!free && small) continue;
		const side = free ?? before ?? 'right';
		sides.set(key, side);
		const area = nameArea(side, x, y, away, width);
		taken.push(area);
		const mark = marks.find((one) => one.key === key);
		if (mark) mark.name = area;
		drawName(ctx, text, area, color, outline);
	}
	if (flicker > 0) {
		ctx.fillStyle = muted;
		drawSnow(ctx, size / 2, flicker, noise);
	}
	if (course && view.next) {
		ctx.font = `${LETTERS.usual}px ${palette.letters}`;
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
	drawSelf(ctx, ownX, ownY, me.angle, palette);
	ctx.restore();
	if (view.distortion && !view.calm) {
		const all = { x: 0, y: 0, width: size, height: size };
		distort(ctx, all, view.distortion, performance.now() / 1000, muted);
	}
	return marks;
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
	ctx.lineJoin = 'round';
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
	ctx.font = `bold ${LETTERS.usual + 2}px ${letters}`;
	const width = ctx.measureText('You').width;
	drawName(ctx, 'You', nameArea('above', 0, 0, OWN_NAME, width), ink, outline);
	ctx.restore();
}
