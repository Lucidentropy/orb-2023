import { toHex } from '$lib/orbitalVelocity/colors';
import { hashText, seededRandom } from '$lib/orbitalVelocity/random';
import { DARK_NEBULA, MAP_NEBULAE, ROCK_ZONES } from '$lib/data/orbitalVelocity/regions';
import type { NebulaPicture } from './mapNebulae';

/** Where the map is looking: its size on screen, the map's place in the middle and screen pixels to a map unit. */
export interface MapView {
	width: number;
	height: number;
	x: number;
	y: number;
	zoom: number;
}

export type MapMark = 'black-hole' | 'neutron-star' | 'remnant' | 'cloud' | 'comet';

/** A system as it's drawn. Its button, and anything that comes and goes there, are on top of the canvas. */
export interface MapDot {
	id: string;
	name: string;
	x: number;
	y: number;
	color: string;
	/** Has nowhere to land, so it's drawn small. */
	empty: boolean;
	/** Whether the pilot knows what's there, or only that there's something. */
	seen: boolean;
	marks: MapMark[];
	/** Colors of the gates and wormholes there. */
	rings: string[];
	/** Colors the ground around it, for whose space it is. */
	ground: { id: string; color: string } | null;
	/** Lower goes first when names compete for room. */
	rank: number;
	fogged: boolean;
	/** Where a mission wants the pilot next. */
	wanted: boolean;
}

export interface MapLane {
	from: MapDot;
	to: MapDot;
	/** Its color if it's a gate or wormhole, which is dotted. */
	gate?: string;
	/** A gate the pilot can't use, or whose far end changes. */
	dim?: boolean;
	course?: boolean;
	/** The color of a travelling pilot who's on the way along it. */
	roaming?: string;
	grown?: number;
}

export interface MapLabel {
	text: string;
	x: number;
	y: number;
	color: string;
}

export interface MapPicture {
	dots: MapDot[];
	lanes: MapLane[];
	regions: MapLabel[];
	nebulae: NebulaPicture[];
	/** Darkens everything but what the pilot knows. */
	fog: boolean;
	colors: { course: string; mission: string };
	font: string;
}

/** Below this zoom systems with nowhere to land are only named if they matter. */
const EMPTY_NAMES_FROM = 0.62;
/** Below this zoom ports aren't either, and what's going on in systems isn't spelled out. */
export const PORT_NAMES_FROM = 0.33;
/** Below this zoom regions, nebulae and rock zones are named. */
const PLACE_NAMES_TO = 0.9;
/** How much slower than the map the stars move, so they seem further away. */
const STAR_DEPTH = 0.75;
const FULL_TURN = Math.PI * 2;
const MARK_COLORS = {
	hole: '#ffb96b',
	neutron: '#bfe9ff',
	remnant: '#e58bb8',
	cloud: '#7fe3c4',
	comet: '#a8ecff'
};

const starRandom = seededRandom(2000);
const STARS = Array.from({ length: 3200 }, () => ({
	x: (starRandom() - 0.5) * 9000,
	y: (starRandom() - 0.5) * 7000,
	r: 0.4 + starRandom() ** 3 * 1.2,
	alpha: 0.15 + starRandom() * 0.5
})).filter(
	({ x, y }) => Math.hypot((x - DARK_NEBULA.x) / 1.3, y - DARK_NEBULA.y) > DARK_NEBULA.radius
);

const ROCKS = ROCK_ZONES.flatMap(({ id, x, y, radius, stretch, angle, color }) => {
	const random = seededRandom(hashText(`map-rocks:${id}`));
	const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
	const hex = toHex(color);
	return Array.from({ length: Math.round(radius * stretch * 0.95) }, () => {
		const way = random() * FULL_TURN;
		const out = Math.sqrt(random()) * (0.7 + random() * 0.38);
		const along = Math.cos(way) * out * radius * stretch;
		const across = Math.sin(way) * out * radius;
		const corners = 5 + Math.floor(random() * 3);
		return {
			x: x + along * cos - across * sin,
			y: y + along * sin + across * cos,
			size: 2.2 + random() ** 4 * 9,
			color: hex,
			alpha: 0.28 + random() * 0.4,
			shape: Array.from({ length: corners }, (_, i) => {
				const turn = ((i + random() * 0.6) / corners) * FULL_TURN;
				const reach = 0.6 + random() * 0.5;
				return [Math.cos(turn) * reach, Math.sin(turn) * reach];
			})
		};
	});
});

/** How large a system's dot is on screen. */
export const dotSize = (zoom: number, empty: boolean): number =>
	(empty ? 2.8 : 5.2) * Math.max(0.55, Math.min(1.5, zoom * 1.5));

interface Area {
	left: number;
	top: number;
	width: number;
	height: number;
}

interface PlacedName {
	text: string;
	x: number;
	y: number;
	half: number;
	size: number;
	color: string;
	alpha: number;
	spaced: boolean;
}

/** Device pixels across a tile. */
const TILE = 768;
const TILES_A_FRAME = 2;

let scratch: HTMLCanvasElement | null = null;

const spots = new Map<string, HTMLCanvasElement>();
/** A round spot of a color that fades out, made once for each color. */
function softSpot(color: string): HTMLCanvasElement {
	const known = spots.get(color);
	if (known) return known;
	const spot = document.createElement('canvas');
	spot.width = spot.height = 64;
	const ctx = spot.getContext('2d')!;
	const fade = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
	fade.addColorStop(0, `${color}b0`);
	fade.addColorStop(0.5, `${color}80`);
	fade.addColorStop(1, `${color}00`);
	ctx.fillStyle = fade;
	ctx.fillRect(0, 0, 64, 64);
	spots.set(color, spot);
	return spot;
}

const beads = new Map<string, HTMLCanvasElement>();
/** A round dot, made once for each color and size. Dotted lines made of them are much faster to draw than dashed ones. */
function beadOf(color: string, across: number): HTMLCanvasElement {
	const key = `${color}:${across}`;
	const known = beads.get(key);
	if (known) return known;
	const bead = document.createElement('canvas');
	bead.width = bead.height = Math.ceil(across) + 2;
	const ctx = bead.getContext('2d')!;
	ctx.fillStyle = color;
	ctx.beginPath();
	ctx.arc(bead.width / 2, bead.width / 2, across / 2, 0, FULL_TURN);
	ctx.fill();
	beads.set(key, bead);
	return bead;
}

export const cornerOf = ({ width, height, x, y, zoom }: MapView, sharp: number) => ({
	left: Math.round((x * zoom - width / 2) * sharp) / sharp,
	top: Math.round((y * zoom - height / 2) * sharp) / sharp
});

/** Draws the map, and keeps all but its sky in tiles until the picture or the zoom changes, so dragging only moves them. */
export class MapPainter {
	private tiles = new Map<string, HTMLCanvasElement>();
	private spare: HTMLCanvasElement[] = [];
	private names: PlacedName[] = [];
	private picture: MapPicture | null = null;
	private zoom = 0;
	private sharp = 0;

	draw(ctx: CanvasRenderingContext2D, view: MapView, picture: MapPicture, sharp: number): void {
		if (picture !== this.picture || view.zoom !== this.zoom || sharp !== this.sharp) {
			this.spare.push(...this.tiles.values());
			this.tiles.clear();
			[this.picture, this.zoom, this.sharp] = [picture, view.zoom, sharp];
			this.names = placeNames(ctx, view.zoom, picture);
		}
		const area = { ...cornerOf(view, sharp), width: view.width, height: view.height };
		paintSky(ctx, view, area, picture.nebulae, sharp);
		const missing = this.missing(area);
		if (missing.length > TILES_A_FRAME) {
			paintLayer(ctx, area, view.zoom, sharp, picture, this.names);
			return;
		}
		for (const tile of missing) this.paint(...tile);
		ctx.setTransform(1, 0, 0, 1, 0, 0);
		const [left, top] = [Math.round(area.left * sharp), Math.round(area.top * sharp)];
		for (const [column, row] of this.under(area))
			ctx.drawImage(this.tiles.get(`${column},${row}`)!, column * TILE - left, row * TILE - top);
	}

	prepare(view: MapView): boolean {
		if (!this.picture) return false;
		const { sharp } = this;
		const { left, top } = cornerOf(view, sharp);
		const { width, height } = view;
		const missing = this.missing({ left, top, width, height });
		const reach = TILE / sharp / 2;
		const around = {
			left: left - reach,
			top: top - reach,
			width: width + reach * 2,
			height: height + reach * 2
		};
		const near = new Set(this.under(around, 1).map(String));
		for (const [key, tile] of this.tiles)
			if (!near.has(key)) {
				this.spare.push(tile);
				this.tiles.delete(key);
			}
		if (!missing.length) missing.push(...this.missing(around));
		for (const tile of missing.slice(0, TILES_A_FRAME)) this.paint(...tile);
		return missing.length > TILES_A_FRAME || !!this.missing(around).length;
	}

	private under({ left, top, width, height }: Area, more = 0): [number, number][] {
		const size = TILE / this.sharp;
		const [first, last] = [Math.floor(left / size) - more, Math.ceil((left + width) / size) + more];
		const [high, low] = [Math.floor(top / size) - more, Math.ceil((top + height) / size) + more];
		const found: [number, number][] = [];
		for (let row = high; row < low; row++)
			for (let column = first; column < last; column++) found.push([column, row]);
		return found;
	}

	private missing(area: Area): [number, number][] {
		return this.under(area).filter((tile) => !this.tiles.has(String(tile)));
	}

	private paint(column: number, row: number): void {
		const { sharp, zoom, picture, names } = this;
		const tile = this.spare.pop() ?? document.createElement('canvas');
		if (tile.width !== TILE) tile.width = tile.height = TILE;
		const ctx = tile.getContext('2d')!;
		ctx.setTransform(1, 0, 0, 1, 0, 0);
		ctx.clearRect(0, 0, TILE, TILE);
		const size = TILE / sharp;
		const area = { left: column * size, top: row * size, width: size, height: size };
		paintLayer(ctx, area, zoom, sharp, picture!, names);
		this.tiles.set(`${column},${row}`, tile);
	}
}

function paintSky(
	ctx: CanvasRenderingContext2D,
	view: MapView,
	{ left: cornerX, top: cornerY, width, height }: Area,
	nebulae: NebulaPicture[],
	sharp: number
): void {
	const { zoom } = view;
	ctx.setTransform(sharp, 0, 0, sharp, 0, 0);
	ctx.globalAlpha = 1;
	ctx.fillStyle = 'black';
	ctx.fillRect(0, 0, width + 1, height + 1);
	ctx.fillStyle = 'white';
	const spread = Math.max(zoom, 0.27) * STAR_DEPTH;
	for (const star of STARS) {
		const x = width / 2 + (star.x - view.x) * spread;
		const y = height / 2 + (star.y - view.y) * spread;
		if (x < -2 || y < -2 || x > width + 2 || y > height + 2) continue;
		ctx.globalAlpha = star.alpha;
		ctx.beginPath();
		ctx.arc(x, y, star.r, 0, FULL_TURN);
		ctx.fill();
	}
	ctx.globalAlpha = 1;
	ctx.globalCompositeOperation = 'lighter';
	for (const { canvas, left, top, size } of nebulae) {
		const [x, y] = [left * zoom - cornerX, top * zoom - cornerY];
		const across = size * zoom;
		if (x < width && y < height && x + across > 0 && y + across > 0)
			ctx.drawImage(canvas, x, y, across, across);
	}
	ctx.globalCompositeOperation = 'source-over';
}

function paintLayer(
	ctx: CanvasRenderingContext2D,
	area: Area,
	zoom: number,
	sharp: number,
	picture: MapPicture,
	names: PlacedName[]
): void {
	const { left, top, width, height } = area;
	const [right, bottom] = [left + width, top + height];
	const at = ({ x, y }: { x: number; y: number }): [number, number] => [x * zoom, y * zoom];
	const onScreen = (x: number, y: number, room: number) =>
		x > left - room && y > top - room && x < right + room && y < bottom + room;
	const circle = (x: number, y: number, r: number) => {
		ctx.beginPath();
		ctx.arc(x, y, r, 0, FULL_TURN);
	};

	ctx.setTransform(sharp, 0, 0, sharp, -left * sharp, -top * sharp);
	ctx.globalAlpha = 1;
	paintRocks();
	paintGround();
	if (zoom >= PORT_NAMES_FROM && zoom < PLACE_NAMES_TO) paintRegions(0.5);
	for (const lane of picture.lanes) paintLane(lane);
	for (const dot of picture.dots) {
		const [x, y] = at(dot);
		if (onScreen(x, y, 40)) paintDot(dot, x, y);
	}
	if (picture.fog) paintFog();
	paintNames();
	ctx.globalAlpha = 1;

	function paintRocks() {
		const [darkX, darkY] = at(DARK_NEBULA);
		const reach = DARK_NEBULA.radius * zoom;
		if (onScreen(darkX, darkY, reach * 1.3)) {
			ctx.save();
			ctx.translate(darkX, darkY);
			ctx.scale(1.3, 1);
			const shade = ctx.createRadialGradient(0, 0, 0, 0, 0, reach);
			shade.addColorStop(0, '#0b0603');
			shade.addColorStop(0.6, '#080403');
			shade.addColorStop(1, '#00000000');
			ctx.fillStyle = shade;
			circle(0, 0, reach);
			ctx.fill();
			ctx.restore();
		}
		for (const rock of ROCKS) {
			const [x, y] = at(rock);
			if (!onScreen(x, y, 20)) continue;
			const size = Math.max(1, rock.size * Math.max(zoom, 0.3));
			ctx.globalAlpha = rock.alpha;
			ctx.fillStyle = rock.color;
			ctx.beginPath();
			for (const [i, j] of rock.shape) ctx.lineTo(x + i * size, y + j * size);
			ctx.fill();
		}
		ctx.globalAlpha = 1;
	}

	function clearScratch(): CanvasRenderingContext2D {
		scratch ??= document.createElement('canvas');
		const [across, down] = [Math.ceil(width / 2) + 8, Math.ceil(height / 2) + 8];
		if (scratch.width !== across || scratch.height !== down)
			[scratch.width, scratch.height] = [across, down];
		const half = scratch.getContext('2d')!;
		half.setTransform(0.5, 0, 0, 0.5, 4 - left / 2, 4 - top / 2);
		half.clearRect(left - 8, top - 8, width + 18, height + 18);
		return half;
	}

	function putScratch() {
		ctx.drawImage(scratch!, left - 8, top - 8, scratch!.width * 2, scratch!.height * 2);
	}

	/** Tints the ground around each region's systems, and along the lanes between them. */
	function paintGround() {
		const ground = clearScratch();
		const spot = (color: string, x: number, y: number, reach: number) => {
			if (onScreen(x, y, reach + 8))
				ground.drawImage(softSpot(color), x - reach, y - reach, reach * 2, reach * 2);
		};
		for (const { from, to, gate, grown = 1 } of picture.lanes) {
			if (gate || !from.ground || from.ground.id !== to.ground?.id) continue;
			const [ax, ay] = at(from);
			const [bx, by] = at(to);
			const steps = Math.ceil(Math.hypot(to.x - from.x, to.y - from.y) / 34);
			for (let i = 1; i < steps * grown; i++)
				spot(
					from.ground.color,
					ax + ((bx - ax) * i) / steps,
					ay + ((by - ay) * i) / steps,
					62 * zoom
				);
		}
		for (const dot of picture.dots) if (dot.ground) spot(dot.ground.color, ...at(dot), 104 * zoom);
		ctx.globalAlpha = 0.24;
		putScratch();
		ctx.globalAlpha = 1;
	}

	function paintLane({ from, to, gate, dim, course, roaming, grown = 1 }: MapLane) {
		const [ax, ay] = at(from);
		const [endX, endY] = at(to);
		const [bx, by] = [ax + (endX - ax) * grown, ay + (endY - ay) * grown];
		const room = gate ? 10 + Math.hypot(bx - ax, by - ay) / 20 : 10;
		if (
			Math.max(ax, bx) < left - room ||
			Math.min(ax, bx) > right + room ||
			Math.max(ay, by) < top - room ||
			Math.min(ay, by) > bottom + room
		)
			return;
		const stroke = (color: string, wide: number, alpha: number) => {
			ctx.strokeStyle = color;
			ctx.lineWidth = wide;
			ctx.globalAlpha = alpha;
			ctx.beginPath();
			ctx.moveTo(ax, ay);
			ctx.lineTo(bx, by);
			ctx.stroke();
		};
		if (gate) {
			const [bendX, bendY] = [(ax + bx) / 2 - (by - ay) * 0.1, (ay + by) / 2 + (bx - ax) * 0.1];
			const bead = beadOf(gate, (dim ? 1.8 : 2.6) * sharp);
			const size = bead.width / sharp;
			const step = (dim ? 8.5 : 6.5) / Math.hypot(bx - ax, by - ay);
			ctx.globalAlpha = dim ? 0.4 : 0.95;
			for (let t = 0; t <= 1; t += step) {
				const [start, bend, end] = [(1 - t) ** 2, 2 * t * (1 - t), t * t];
				const x = start * ax + bend * bendX + end * bx;
				const y = start * ay + bend * bendY + end * by;
				if (onScreen(x, y, size)) ctx.drawImage(bead, x - size / 2, y - size / 2, size, size);
			}
		} else if (course || roaming) {
			const color = (!course && roaming) || picture.colors.course;
			stroke(color, 8, 0.2);
			stroke(color, 2.5, 1);
		} else if (!from.seen && !to.seen) stroke('#5f8fb0', 1, 0.3);
		else if (from.empty || to.empty) stroke('#5f8fb0', 1, 0.5);
		else stroke('#66ccff', 1.4, 0.6);
		ctx.globalAlpha = 1;
	}

	function paintDot({ color, empty, seen, marks, rings }: MapDot, x: number, y: number) {
		const r = dotSize(zoom, empty && seen);
		ctx.lineWidth = 1.3;
		rings.forEach((ring, i) => {
			ctx.strokeStyle = ring;
			ctx.globalAlpha = 0.8;
			circle(x, y, r + 4 + i * 3);
			ctx.stroke();
		});
		ctx.globalAlpha = 1;
		if (!seen) {
			ctx.strokeStyle = '#8fa3b5';
			ctx.lineWidth = 1.5;
			circle(x, y, r * 0.8);
			ctx.stroke();
			return;
		}
		for (const mark of marks) paintMark(mark, x, y, r);
		if (marks.includes('black-hole')) return;
		ctx.shadowColor = color;
		ctx.shadowBlur = empty ? 0 : 10 * sharp;
		ctx.fillStyle = color;
		circle(x, y, r);
		ctx.fill();
		ctx.shadowBlur = 0;
	}

	function paintMark(mark: MapMark, x: number, y: number, r: number) {
		if (mark === 'black-hole') {
			ctx.fillStyle = 'black';
			ctx.strokeStyle = MARK_COLORS.hole;
			ctx.lineWidth = 2;
			ctx.beginPath();
			ctx.ellipse(x, y, r + 6, (r + 6) * 0.4, -0.4, 0, FULL_TURN);
			ctx.stroke();
			circle(x, y, r + 1);
			ctx.fill();
			ctx.stroke();
		} else if (mark === 'neutron-star' || mark === 'comet') {
			const comet = mark === 'comet';
			ctx.strokeStyle = comet ? MARK_COLORS.comet : MARK_COLORS.neutron;
			ctx.lineWidth = 1.5;
			ctx.beginPath();
			if (comet) {
				ctx.moveTo(x + r, y - r);
				ctx.lineTo(x + r + 11, y - r - 7);
			} else {
				ctx.moveTo(x - r * 1.6 - 4, y + r * 2 + 4);
				ctx.lineTo(x + r * 1.6 + 4, y - r * 2 - 4);
			}
			ctx.stroke();
		} else {
			ctx.strokeStyle = mark === 'remnant' ? MARK_COLORS.remnant : MARK_COLORS.cloud;
			ctx.lineWidth = 1.7;
			ctx.setLineDash(mark === 'remnant' ? [3, 2] : []);
			circle(x, y, r + 5);
			ctx.stroke();
			ctx.setLineDash([]);
		}
	}

	function paintFog() {
		const fog = clearScratch();
		fog.fillStyle = 'rgb(0 0 0 / 0.75)';
		fog.fillRect(left - 8, top - 8, width + 18, height + 18);
		fog.globalCompositeOperation = 'destination-out';
		for (const dot of picture.dots) {
			if (dot.fogged) continue;
			const [x, y] = at(dot);
			const reach = 110 * zoom;
			if (!onScreen(x, y, reach + 8)) continue;
			const hole = fog.createRadialGradient(x, y, reach * 0.35, x, y, reach);
			hole.addColorStop(0, 'black');
			hole.addColorStop(1, 'transparent');
			fog.fillStyle = hole;
			fog.fillRect(x - reach, y - reach, reach * 2, reach * 2);
		}
		fog.globalCompositeOperation = 'source-over';
		putScratch();
	}

	/** Region names lie on the ground behind their systems, so they don't take room from other names. */
	function paintRegions(alpha: number) {
		ctx.font = `600 ${Math.max(16, 50 * zoom)}px ${picture.font}`;
		ctx.letterSpacing = '6px';
		ctx.textAlign = 'center';
		ctx.globalAlpha = alpha;
		for (const { text, color, ...place } of picture.regions) {
			ctx.fillStyle = color;
			ctx.fillText(text.toUpperCase(), ...at(place));
		}
		ctx.globalAlpha = 1;
		ctx.letterSpacing = '0px';
	}

	function paintNames() {
		ctx.textAlign = 'center';
		ctx.lineJoin = 'round';
		ctx.lineWidth = 4;
		ctx.strokeStyle = 'rgb(0 0 0 / 0.8)';
		for (const { text, x, y, half, size, color, alpha, spaced } of names) {
			if (x + half < left || x - half > right || y + size < top || y - size * 1.5 > bottom)
				continue;
			ctx.font = `600 ${size}px ${picture.font}`;
			ctx.letterSpacing = spaced ? '3px' : '0.5px';
			ctx.globalAlpha = alpha;
			ctx.strokeText(text, x, y);
			ctx.fillStyle = color;
			ctx.fillText(text, x, y);
		}
		ctx.letterSpacing = '0px';
	}
}

/** Names that would cover one that matters more move around their system, or aren't drawn. */
function placeNames(
	ctx: CanvasRenderingContext2D,
	zoom: number,
	picture: MapPicture
): PlacedName[] {
	const at = ({ x, y }: { x: number; y: number }): [number, number] => [x * zoom, y * zoom];
	const placed: PlacedName[] = [];
	const taken: [number, number, number, number][] = [];
	const write = (
		text: string,
		x: number,
		y: number,
		size: number,
		color: string,
		{ alpha = 1, spaced = false } = {}
	): boolean => {
		ctx.font = `600 ${size}px ${picture.font}`;
		ctx.letterSpacing = spaced ? '3px' : '0.5px';
		const half = ctx.measureText(text).width / 2 + 3;
		const box: (typeof taken)[number] = [x - half, y - size * 0.8, x + half, y + size * 0.3];
		if (
			taken.some(
				([left, top, right, bottom]) =>
					left < box[2] && right > box[0] && top < box[3] && bottom > box[1]
			)
		)
			return false;
		taken.push(box);
		placed.push({ text, x, y, half, size, color, alpha, spaced });
		return true;
	};
	/** An arrow that's always drawn, and that later names keep clear of. */
	const pointAt = (x: number, y: number, color: string) => {
		const [size, half] = [13, 7];
		taken.push([x - half, y - size, x + half, y + 2]);
		placed.push({ text: '▼', x, y, half, size, color, alpha: 1, spaced: false });
	};
	const large = Math.max(0.75, Math.min(1.5, zoom * 1.5));
	const named = picture.dots
		.filter(
			({ empty, rank, marks }) =>
				rank < 3 ||
				zoom >= EMPTY_NAMES_FROM ||
				(zoom >= PORT_NAMES_FROM && (!empty || marks.length > 0))
		)
		.sort((a, b) => a.rank - b.rank);
	const [first, rest] = [
		named.filter(({ rank }) => rank < 3),
		named.filter(({ rank }) => rank >= 3)
	];
	const nameSystem = (dot: MapDot) => {
		const [x, y] = at(dot);
		const size = dot.empty ? 13 : Math.max(13, Math.min(17, 13 * large));
		const known = dot.seen && !dot.empty ? '#eaf6ff' : '#93a9bd';
		const color = dot.wanted ? picture.colors.mission : dot.rank === 0 ? 'white' : known;
		const off =
			dot.rank === 0 ? Math.max(24, 13 * large + 6) : 13 * large + (dot.rank === 1 ? 6 : 0);
		const alpha = dot.fogged && picture.fog ? 0.45 : 1;
		ctx.font = `600 ${size}px ${picture.font}`;
		const beside = ctx.measureText(dot.name).width / 2 + 12 * large;
		const spotsFor: [number, number][] = [
			[x, y - off],
			[x, y + off + 9],
			[x + beside, y + 5],
			[x - beside, y + 5]
		];
		const spot = spotsFor.findIndex((one) => write(dot.name, ...one, size, color, { alpha }));
		if (dot.wanted) pointAt(x, spot === 0 ? y - off - size * 0.8 - 3 : y - 22, color);
	};
	first.forEach(nameSystem);
	if (zoom < PLACE_NAMES_TO) {
		if (zoom < PORT_NAMES_FROM)
			for (const { text, color, ...place } of picture.regions)
				write(text.toUpperCase(), ...at(place), 14, color, { spaced: true });
		for (const nebula of [...MAP_NEBULAE, DARK_NEBULA]) {
			const [x, y] = at({ x: nebula.x, y: nebula.y + nebula.radius * 0.85 });
			write(nebula.name.toUpperCase(), x, y, 13, '#8fbbd6', { alpha: 0.75, spaced: true });
		}
		for (const zone of ROCK_ZONES) {
			const [x, y] = at(zone);
			write(zone.name.toUpperCase(), x, y, 13, toHex(zone.color), { alpha: 0.9, spaced: true });
		}
	}
	rest.forEach(nameSystem);
	ctx.letterSpacing = '0px';
	return placed;
}
