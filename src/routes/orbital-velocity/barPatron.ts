import { TABLE_THINGS } from '$lib/data/orbitalVelocity/barSprites';
import type { PilotHelmet } from '$lib/types/orbitalVelocity';
import type { BarFigure, BarPalette } from '$lib/types/ovBars';
import {
	box,
	css,
	INK,
	mix,
	rgb,
	sheet,
	stamp,
	threshold,
	WHITE,
	type Rgb,
	type Sheet
} from './barPixels';
import { PORTRAIT, type HelmetStudio } from './helmetRenderer';

/** Someone at the long table, in pixels, and how far down them the table's edge is. */
export const PATRON = { width: 80, height: 76, table: 69 };
/** How much further they lean back while someone at the table is being talked to. */
export const LEAN = 18;
/** Their head and shoulders alone, which is square. */
export const BUST = 68;
/** Another player in the room, from their helmet down to their boots. */
export const GUEST = { width: 26, height: 36, bust: 26 };
/** Each pixel is made from this many across, so thin parts of a helmet aren't lost. */
const FINER = 4;
/** Which ways a head can be turned: ahead, and to either side. */
const TURNS = [0, -0.55, 0.5];
const IDLE_TURNS = [0, 0, 1, 0, 0, 2, 0];
export const BAR_IDLE_MS = 250;
export const idleTurn = (tick: number) => IDLE_TURNS[Math.floor(tick / 9) % IDLE_TURNS.length];
export const idleBreath = (tick: number) => (tick % 12 < 5 ? 1 : 0);
/** How far down a bust its shoulders start, which are out of the lamp's light. */
const SHOULDERS = 46 / BUST;
const SHADOW: Rgb = [26, 12, 52];

/** The few colors one person is drawn with. */
function inks({ colors }: PilotHelmet): Rgb[] {
	const ramps = Object.values(colors).flatMap((hex) => {
		const color = rgb(hex);
		return [
			mix(SHADOW, color, 0.16),
			mix(SHADOW, color, 0.4),
			mix(SHADOW, color, 0.7),
			color,
			mix(color, WHITE, 0.45)
		];
	});
	return [...ramps, INK, WHITE, [52, 48, 70], [104, 104, 132]];
}

const nearest = (list: Rgb[], r: number, g: number, b: number): Rgb => {
	let best = list[0];
	let least = Infinity;
	for (const ink of list) {
		const off = (ink[0] - r) ** 2 * 0.3 + (ink[1] - g) ** 2 * 0.59 + (ink[2] - b) ** 2 * 0.2;
		if (off < least) [best, least] = [ink, off];
	}
	return best;
};

/** Turns the game's own picture of a helmet into pixel art, lit by the bar's neon from both sides. */
function pixelate(
	large: HTMLCanvasElement,
	helmet: PilotHelmet,
	palette: BarPalette,
	size: number
): Sheet {
	const small = sheet(size, size);
	small.ctx.imageSmoothingQuality = 'high';
	small.ctx.drawImage(large, 0, 0, size, size);
	const image = small.ctx.getImageData(0, 0, size, size);
	const { data } = image;
	const solid = (x: number, y: number) =>
		y >= size || (x >= 0 && x < size && y >= 0 && from[(y * size + x) * 4 + 3] > 110);
	const from = data.slice();
	const thick = size > 40;
	const list = inks(helmet);
	const [neon, second, lamp] = [palette.neon, palette.second, palette.lamp].map(rgb);
	for (let y = 0; y < size; y++)
		for (let x = 0; x < size; x++) {
			const at = (y * size + x) * 4;
			let color: Rgb | null = null;
			if (solid(x, y)) {
				const jitter = (threshold(x, y) - 0.5) * 26;
				const shade = y > SHOULDERS * size ? 0.62 : 0.95;
				const [r, g, b] = [0, 1, 2].map(
					(part) => 255 * (from[at + part] / 255) ** 1.2 * shade + jitter
				);
				color = nearest(list, r, g, b);
				if (!solid(x - 1, y) || (thick && !solid(x - 2, y))) color = mix(color, neon, 0.72);
				else if (!solid(x + 1, y) || (thick && !solid(x + 2, y))) color = mix(color, second, 0.72);
				else if (!solid(x, y - 1)) color = mix(color, lamp, 0.6);
				else if (thick && !solid(x - 4, y) && threshold(x, y) < 0.5) color = mix(color, neon, 0.4);
				else if (thick && !solid(x + 4, y) && threshold(x, y) < 0.5)
					color = mix(color, second, 0.4);
			} else if (solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1) || solid(x, y + 1))
				color = INK;
			if (color) data.set(color, at);
			data[at + 3] = color ? 255 : 0;
		}
	small.ctx.putImageData(image, 0, 0);
	return small;
}

/** Someone's head and shoulders in pixels, with their head turned this far. */
export function bustOf(
	studio: HelmetStudio,
	helmet: PilotHelmet,
	palette: BarPalette,
	size: number,
	turn = 0,
	side = 1
): HTMLCanvasElement {
	const large = document.createElement('canvas');
	const pose = {
		...PORTRAIT,
		turn: PORTRAIT.turn * side,
		headTurn: (PORTRAIT.headTurn + turn) * side
	};
	studio.draw(large, helmet, pose, size * FINER);
	return pixelate(large, helmet, palette, size).canvas;
}

/** The same head turned each way, in pixels. */
export const bustsOf = (
	studio: HelmetStudio,
	helmet: PilotHelmet,
	palette: BarPalette,
	flipped: boolean,
	size = BUST
): HTMLCanvasElement[] =>
	TURNS.map((turn) => bustOf(studio, helmet, palette, size, turn, flipped ? -1 : 1));

/** Stands in for a helmet until it's drawn, and where it can't be. */
export function plainBust(
	{ colors }: PilotHelmet,
	palette: BarPalette,
	size = BUST
): HTMLCanvasElement {
	const { canvas, ctx } = sheet(size, size);
	const [shell, visor, suit, neon] = [colors.shell, colors.visor, colors.suit, palette.neon].map(
		rgb
	);
	const middle = BUST / 2;
	for (let v = 0; v < size; v++)
		for (let u = 0; u < size; u++) {
			const [x, y] = [u, v].map((at) => (at * BUST) / size);
			const head = Math.hypot(x - middle, y - 28) / 18;
			const body = y > 44 ? Math.abs(x - middle) / (14 + Math.sqrt(y - 44) * 4) : 2;
			const pane = Math.max(Math.abs(x - middle) / 12, Math.abs(y - 29) / 6);
			if (head < 1 && pane < 1) box(ctx, mix(SHADOW, visor, y < 28 ? 0.9 : 0.6), u, v);
			else if (head < 1) box(ctx, mix(SHADOW, shell, x < middle ? 0.8 : 0.45), u, v);
			else if (body < 1) box(ctx, mix(SHADOW, suit, x < middle ? 0.8 : 0.5), u, v);
			else if (head < 1.06 || body < 1.05) box(ctx, x < middle ? neon : INK, u, v);
		}
	return canvas;
}

/** A hand in a glove, resting on the table. */
const GLOVE = ['..kkkkkk..', '.kGGGGGgk.', 'kGggggggsk', 'kgkgkgkgsk', 'kgkgkgkgsk', '.k.k.k.kk.'];

const DRINK_COLORS: Rgb[] = [
	[255, 176, 72],
	[110, 230, 170],
	[255, 110, 150],
	[120, 200, 255]
];

/** Draws someone at the long table. `near` is while they're pointed at or talked to, when a lamp lights them. */
export function drawPatron(
	ctx: CanvasRenderingContext2D,
	busts: HTMLCanvasElement[],
	{ helmets, thing, flipped }: BarFigure,
	palette: BarPalette,
	{ near, low, breath }: { near: boolean; low: boolean; breath: number }
): void {
	const { width, height, table } = PATRON;
	const [second, lamp] = [palette.second, palette.lamp].map(rgb);
	const middle = width / 2;
	ctx.clearRect(0, 0, width, height);
	ctx.save();
	ctx.beginPath();
	ctx.rect(0, 0, width, table);
	ctx.clip();
	for (let y = 0; near && y < table; y++) {
		const wide = 9 + y * 0.42;
		const strong = 0.7 * (1 - y / (table + 30));
		for (let x = Math.ceil(middle - wide); x < middle + wide; x++) {
			const edge = Math.min(1, (wide - Math.abs(x - middle)) / 6);
			const step = Math.floor(strong * edge * 8 + threshold(x, y)) / 8;
			if (step > 0) box(ctx, css(lamp, step * 0.5), x, y);
		}
	}
	const left = (width - BUST) / 2;
	const top = table - BUST + 5 + (low ? LEAN : 0) - (near ? 2 : 0);
	const apart = busts.length > 1 ? (flipped ? 7 : -7) : 0;
	if (apart) ctx.drawImage(busts[1], left - apart * 1.3, top - 3 - breath);
	ctx.drawImage(busts[0], left + apart, top + breath);
	ctx.restore();

	const rows = TABLE_THINGS[thing];
	const wide = rows[0].length;
	const drink = DRINK_COLORS[(helmets[0].colors.shell.charCodeAt(2) + helmets[0].id.length) % 4];
	const suit = rgb(helmets[0].colors.suit);
	const glove = rgb(helmets[0].colors.trim);
	const both = thing === 'coffees' || thing === 'papers';
	for (const hand of both ? [15, width - 25] : [flipped ? width - 26 : 16])
		stamp(
			ctx,
			GLOVE,
			{ k: INK, g: mix(SHADOW, glove, 0.8), G: mix(glove, WHITE, 0.3), s: mix(SHADOW, suit, 0.75) },
			hand,
			table - 3
		);
	stamp(
		ctx,
		rows,
		{
			w: [236, 240, 250],
			l: mix(drink, WHITE, 0.4),
			L: drink,
			y: [255, 226, 90],
			f: [255, 248, 226],
			g: mix(second, WHITE, 0.35),
			k: INK,
			r: [214, 62, 62],
			R: [156, 38, 52],
			d: [96, 58, 40],
			c: [44, 92, 140],
			C: [70, 138, 196]
		},
		flipped ? 12 : width - 12 - wide,
		table + 5 - rows.length
	);
}

/** Draws another player standing in the room, or sitting in the booth. */
export function drawGuest(
	ctx: CanvasRenderingContext2D,
	bust: HTMLCanvasElement,
	{ colors }: PilotHelmet,
	palette: BarPalette,
	sitting: boolean,
	breath = 0
): void {
	const { width, height, bust: size } = GUEST;
	const middle = width / 2;
	const [suit, neon] = [colors.suit, palette.neon].map(rgb);
	ctx.clearRect(0, 0, width, height);
	if (!sitting) {
		box(ctx, INK, middle - 6, size - 2, 12, height - size + 2);
		for (const [x, part] of [
			[middle - 5, 0.75],
			[middle + 1, 0.45]
		]) {
			box(ctx, mix(SHADOW, suit, part), x, size - 2, 4, height - size + 1);
			box(ctx, INK, x, height - 3, 4, 2);
		}
		box(ctx, neon, middle - 5, size - 2, 1, height - size);
	}
	ctx.drawImage(bust, 0, 0, size, size, 0, sitting ? height - size - breath : 0, size, size);
}

/** How deep the top of the long table looks. */
export const TABLE_TOP = 9;

/** Draws the long table from its front, up to `end`. */
export function drawTable(
	ctx: CanvasRenderingContext2D,
	palette: BarPalette,
	width: number,
	height: number,
	end: number
): void {
	const [neon, second, lamp, wall] = [palette.neon, palette.second, palette.lamp, palette.wall].map(
		rgb
	);
	const metal = mix(mix(wall, [128, 134, 156], 0.4), lamp, 0.12);
	const reach = (y: number) => Math.min(width, end + Math.min(y, TABLE_TOP) * 2);
	ctx.clearRect(0, 0, width, height);
	for (let y = 0; y < height; y++) {
		box(ctx, INK, 0, y, reach(y) + 2, 1);
		box(ctx, y < TABLE_TOP ? metal : mix(mix(wall, INK, 0.45), neon, 0.05), 0, y, reach(y), 1);
	}
	for (let y = 1; y < TABLE_TOP; y++)
		for (let x = 0; x < reach(y); x++) {
			const glare = 0.5 + 0.5 * Math.sin((x + y * 2) * 0.09);
			if (threshold(x, y) < glare * 0.35) box(ctx, mix(metal, second, 0.35), x, y);
		}
	box(ctx, mix(metal, WHITE, 0.55), 0, 0, reach(0), 1);
	box(ctx, mix(neon, WHITE, 0.35), 0, TABLE_TOP, reach(TABLE_TOP), 1);
	for (let y = TABLE_TOP + 1; y < height; y++)
		for (let x = 0; x < reach(y); x++)
			if (threshold(x, y) < 0.42 - (y - TABLE_TOP) * 0.07) box(ctx, css(neon, 0.45), x, y);
}

/** The part of a picture that has something on it. */
function filled(picture: HTMLImageElement) {
	const { naturalWidth: width, naturalHeight: height } = picture;
	const { ctx } = sheet(width, height);
	ctx.drawImage(picture, 0, 0);
	const { data } = ctx.getImageData(0, 0, width, height);
	let [left, top, right, bottom] = [width, height, 0, 0];
	for (let y = 0; y < height; y++)
		for (let x = 0; x < width; x++)
			if (data[(y * width + x) * 4 + 3] > 40) {
				left = Math.min(left, x);
				right = Math.max(right, x + 1);
				top = Math.min(top, y);
				bottom = Math.max(bottom, y + 1);
			}
	return right > left
		? { left, top, across: right - left, down: bottom - top }
		: { left: 0, top: 0, across: width, down: height };
}

/** Turns a picture of a ship into a hologram of it, as large as fits. */
export function hologram(
	picture: HTMLImageElement,
	palette: BarPalette,
	width: number,
	height: number
): HTMLCanvasElement {
	const { canvas, ctx } = sheet(width, height);
	const [neon, second, wall] = [palette.neon, palette.second, palette.wall].map(rgb);
	const { left, top, across, down } = filled(picture);
	const fit = Math.min(width / across, height / down) * 0.94;
	const [wide, tall] = [across * fit, down * fit];
	ctx.imageSmoothingQuality = 'high';
	ctx.drawImage(
		picture,
		left,
		top,
		across,
		down,
		(width - wide) / 2,
		(height - tall) / 2,
		wide,
		tall
	);
	const image = ctx.getImageData(0, 0, width, height);
	const { data } = image;
	const from = data.slice();
	const solid = (x: number, y: number) =>
		x >= 0 && y >= 0 && x < width && y < height && from[(y * width + x) * 4 + 3] > 110;
	for (let y = 0; y < height; y++)
		for (let x = 0; x < width; x++) {
			const at = (y * width + x) * 4;
			if (!solid(x, y)) {
				data[at + 3] = 0;
				continue;
			}
			const bright = (from[at] * 0.3 + from[at + 1] * 0.59 + from[at + 2] * 0.11) / 255;
			const step = Math.min(1, Math.floor(bright ** 1.25 * 8 + threshold(x, y)) / 7);
			let color =
				step < 0.5
					? mix(mix(wall, INK, 0.5), neon, step * 1.8)
					: mix(neon, WHITE, (step - 0.5) * 1.3);
			if (from[at + 2] > from[at] + 45) color = mix(color, second, 0.6);
			if (!solid(x - 1, y) || !solid(x, y - 1)) color = mix(neon, WHITE, 0.5);
			data.set([...(y % 3 ? color : mix(color, INK, 0.22)), 255], at);
		}
	ctx.putImageData(image, 0, 0);
	return canvas;
}
