import type { BarDrink, BarPalette } from '$lib/types/ovBars';
import { box, css, INK, mix, rgb, stamp, thread, threshold, WHITE, type Rgb } from './barPixels';
import { STEEL } from './barFittings';

/** How large the robot behind the bar is up close, and how far down the counter hides it. */
export const KEEPER = { width: 164, height: 118, table: 110 };
/** Where the pilot's drink stands, and how much room it takes. */
export const DRINK = { x: 112, y: 88, width: 22, height: 22 };
/** Where the tip jar stands, and how much room it takes. */
export const JAR = { x: 142, y: 89, width: 17, height: 21 };
/** How many ticks making a drink takes, at ten a second. */
export const MIXING = 22;
/** How many sips there are in a drink. */
export const SIPS_IN = 3;

export type Mood = 'plain' | 'happy' | 'aside';

const MIDDLE = 62;
const HEART = ['##..##', '######', '######', '.####.', '..##..'];

/** Draws a glass with this much still in it, from 0 to 1. */
function drawDrink(
	ctx: CanvasRenderingContext2D,
	{ glass, color }: BarDrink,
	full: number,
	tick: number
): void {
	const { x, y, height } = DRINK;
	const drink = rgb(color);
	const [clear, edge, bright] = [css(WHITE, 0.16), css(WHITE, 0.62), mix(drink, WHITE, 0.55)];
	const fill = (left: number, top: number, wide: number, high: number) => {
		const level = Math.round(high * full);
		if (!level) return;
		const from = top + high - level;
		box(ctx, drink, left, from, wide, level);
		box(ctx, mix(drink, INK, 0.3), left + wide - 2, from, 2, level);
		box(ctx, bright, left, from, wide, 1);
		for (let bubble = 0; bubble < 3; bubble++) {
			const up = (tick * 0.7 + bubble * 5) % high;
			if (up < level - 1)
				box(ctx, bright, left + 2 + ((bubble * 4) % (wide - 3)), top + high - 1 - Math.floor(up));
		}
	};
	const foot = y + height;
	if (glass === 'cocktail') {
		for (let row = 0; row < 10; row++) {
			const wide = 20 - row * 2;
			box(ctx, clear, x + 1 + row, y + 2 + row, wide, 1);
			if (row >= 2 + Math.round((1 - full) * 8))
				box(ctx, row === 2 ? bright : drink, x + 2 + row, y + 2 + row, wide - 2, 1);
			box(ctx, edge, x + 1 + row, y + 2 + row);
			box(ctx, edge, x + row + wide, y + 2 + row);
		}
		box(ctx, edge, x + 10, y + 12, 2, 8);
		box(ctx, edge, x + 5, foot - 2, 12, 2);
		box(ctx, [255, 226, 90], x + 15, y - 1, 5, 5);
		box(ctx, [255, 250, 200], x + 16, y, 3, 3);
	} else if (glass === 'tumbler') {
		box(ctx, clear, x + 3, y + 6, 15, 16);
		fill(x + 4, y + 9, 13, 11);
		box(ctx, css(WHITE, 0.45), x + 6, y + 17 - Math.round(8 * full), 4, 4);
		box(ctx, css(WHITE, 0.3), x + 11, y + 18 - Math.round(7 * full), 4, 4);
		for (const side of [x + 3, x + 17]) box(ctx, edge, side, y + 6, 1, 16);
		box(ctx, edge, x + 3, foot - 2, 15, 2);
	} else if (glass === 'mug') {
		box(ctx, edge, x + 15, y + 8, 6, 2);
		box(ctx, edge, x + 19, y + 9, 2, 8);
		box(ctx, edge, x + 15, y + 16, 6, 2);
		box(ctx, clear, x + 1, y + 4, 15, 18);
		fill(x + 2, y + 6, 13, 14);
		if (full > 0) {
			const foam = y + 20 - Math.round(14 * full);
			box(ctx, [255, 248, 226], x + 2, foam - 3, 13, 4);
			if (full === 1) box(ctx, [255, 248, 226], x, foam - 2, 4, 6);
		}
		for (const side of [x + 1, x + 15]) box(ctx, edge, side, y + 4, 1, 18);
		box(ctx, edge, x + 1, foot - 2, 15, 2);
		box(ctx, css(WHITE, 0.4), x + 4, y + 8, 1, 9);
	} else {
		const cup: Rgb = [226, 230, 240];
		box(ctx, cup, x + 15, y + 11, 5, 2);
		box(ctx, cup, x + 18, y + 12, 2, 5);
		box(ctx, cup, x + 15, y + 16, 5, 2);
		box(ctx, cup, x + 2, y + 9, 14, 11);
		box(ctx, mix(cup, INK, 0.35), x + 12, y + 9, 4, 11);
		box(ctx, full > 0 ? drink : mix(cup, INK, 0.5), x + 3, y + 9, 12, 2);
		box(ctx, mix(cup, INK, 0.2), x, foot - 2, 19, 2);
		for (let wisp = 0; full > 0 && wisp < 2; wisp++)
			for (let up = 0; up < 8; up++) {
				const sway = Math.round(Math.sin((tick * 0.5 + up) * 0.8 + wisp * 2) * 1.2);
				if (threshold(up, tick) < 0.8 - up * 0.08)
					box(ctx, css(WHITE, 0.5 - up * 0.05), x + 6 + wisp * 5 + sway, y + 7 - up);
			}
	}
}

/** The colors of what's in the jar, from the bottom up. */
const TIPS: Rgb[] = [
	[255, 206, 84],
	[214, 222, 236],
	[236, 150, 70],
	[255, 226, 130],
	[120, 220, 200]
];

/** Draws the tip jar, nearly empty or filled up by a round. */
function drawJar(ctx: CanvasRenderingContext2D, full: boolean, tick: number): void {
	const { x, y, width, height } = JAR;
	const edge = css(WHITE, 0.62);
	box(ctx, css(WHITE, 0.14), x + 1, y + 4, width - 2, height - 5);
	const rows = full ? 6 : 2;
	for (let row = 0; row < rows; row++)
		for (let coin = 0; coin < 4; coin++) {
			const color = TIPS[(row * 3 + coin * 2) % TIPS.length];
			const [left, top] = [x + 2 + coin * 3 + (row % 2), y + height - 4 - row * 2];
			box(ctx, color, left, top, 3, 2);
			box(ctx, mix(color, INK, 0.4), left, top + 1, 3, 1);
		}
	if (full && tick % 24 < 3) box(ctx, WHITE, x + 4 + (Math.floor(tick / 24) % 3) * 4, y + 8);
	for (const side of [x, x + width - 1]) box(ctx, edge, side, y + 4, 1, height - 5);
	box(ctx, edge, x + 1, y + height - 1, width - 2, 1);
	box(ctx, edge, x + 1, y + 2, width - 2, 2);
	box(ctx, css(WHITE, 0.4), x + 3, y + 6, 1, 7);
	box(ctx, [244, 236, 214], x + 5, y + 8, 9, 5);
	box(ctx, [90, 70, 90], x + 6, y + 9, 7, 1);
	box(ctx, [90, 70, 90], x + 7, y + 11, 5, 1);
}

interface Scene {
	palette: BarPalette;
	mood: Mood;
	/** It's saying something. */
	talking: boolean;
	/** The drink it's making or has made, how many ticks ago it started, and how many sips are left. */
	order: { drink: BarDrink; since: number; left: number } | null;
	/** The tip jar is full. */
	full: boolean;
	tick: number;
}

/** Draws the robot behind the bar up close, and what it has poured. */
export function drawKeeper(
	ctx: CanvasRenderingContext2D,
	{ palette, mood, talking, order, full, tick }: Scene
): void {
	const { width, height, table } = KEEPER;
	const [neon, second, lamp] = [palette.neon, palette.second, palette.lamp].map(rgb);
	const metal = mix(STEEL, WHITE, 0.34);
	ctx.clearRect(0, 0, width, height);
	const mixing = !!order && order.since < MIXING;
	const shaking = mixing && order.since < 14;
	const sway = mood === 'aside' ? 3 : 0;
	const bob = (tick % 16 < 7 ? 1 : 0) + (shaking ? tick % 2 : 0);

	for (let y = 0; y < table; y++) {
		const wide = 20 + y * 0.45;
		for (let x = Math.ceil(MIDDLE - wide); x < MIDDLE + wide; x++) {
			const edge = Math.min(1, (wide - Math.abs(x - MIDDLE)) / 14);
			const step = Math.floor(edge * (1 - y / 170) * 6 + threshold(x, y)) / 6;
			if (step > 0) box(ctx, css(lamp, step * 0.3), x, y);
		}
	}

	/** A part with rounded corners, lit from the top left, with the bar's neon along its sides. */
	const part = (x: number, y: number, w: number, h: number, round: number, color: Rgb) => {
		const tones = [mix(color, WHITE, 0.4), color, mix(color, INK, 0.34), mix(color, INK, 0.62)];
		for (let row = 0; row < h; row++) {
			const near = Math.min(row, h - 1 - row);
			const cut =
				near < round ? round - Math.round(Math.sqrt(round ** 2 - (round - near - 0.5) ** 2)) : 0;
			const [from, to] = [x + cut, x + w - cut];
			box(ctx, INK, from - 1, y + row, to - from + 2, 1);
			for (let at = from; at < to; at++) {
				const shade = ((at - x) / w) * 1.9 + (row / h) * 1.4 - 0.3;
				const tone = Math.max(0, Math.min(3, Math.floor(shade + threshold(at, y + row) * 0.8)));
				box(ctx, tones[tone], at, y + row);
			}
			box(ctx, mix(neon, WHITE, 0.2), from, y + row);
			box(ctx, second, to - 1, y + row);
		}
		box(ctx, INK, x + round, y - 1, w - round * 2, 1);
		box(ctx, INK, x + round, y + h, w - round * 2, 1);
	};
	const limb = (from: [number, number], to: [number, number]) => {
		for (let off = -3; off <= 3; off++) {
			const color = Math.abs(off) === 3 ? INK : off < 0 ? metal : mix(metal, INK, 0.45);
			thread(ctx, color, [from[0] + off, from[1]], [to[0] + off, to[1]]);
		}
	};

	ctx.save();
	ctx.beginPath();
	ctx.rect(0, 0, width, table);
	ctx.clip();

	const body = MIDDLE - 27;
	part(body, 66 + bob, 54, 50, 9, metal);
	const vest = mix(neon, INK, 0.55);
	box(ctx, INK, body + 13, 67 + bob, 28, 50);
	box(ctx, vest, body + 14, 67 + bob, 26, 50);
	for (let row = 0; row < 16; row++) {
		const wide = 16 - row;
		box(ctx, [232, 234, 244], MIDDLE - wide / 2, 67 + bob + row, wide, 1);
	}
	box(ctx, mix(vest, WHITE, 0.25), body + 14, 67 + bob, 1, 50);
	for (const button of [88, 96, 104]) box(ctx, lamp, MIDDLE - 1, button + bob, 2, 2);
	box(ctx, INK, MIDDLE - 7, 57 + bob, 14, 10);
	for (let ring = 0; ring < 3; ring++)
		box(ctx, mix(metal, INK, 0.35), MIDDLE - 6, 58 + bob + ring * 3, 12, 2);
	for (const side of [-1, 1])
		for (let step = 0; step < 6; step++)
			box(
				ctx,
				second,
				MIDDLE + side * (step + 1) - (side < 0 ? 1 : 0),
				70 + bob - step / 2,
				1,
				2 + step
			);
	box(ctx, WHITE, MIDDLE - 1, 70 + bob, 2, 3);

	const head = MIDDLE - 23 + sway;
	const top = 14 + bob;
	box(ctx, INK, head + 21, top - 11, 4, 12);
	box(ctx, mix(metal, INK, 0.3), head + 22, top - 10, 2, 11);
	const lit = talking && tick % 4 < 2;
	box(ctx, INK, head + 19, top - 14, 8, 6);
	box(ctx, lit ? WHITE : neon, head + 20, top - 13, 6, 4);
	for (const ear of [head - 6, head + 44]) part(ear, top + 14, 8, 17, 3, mix(metal, INK, 0.2));
	part(head, top, 46, 45, 11, metal);
	part(head + 4, top + 9, 38, 26, 6, [22, 20, 40]);
	for (let row = top + 11; row < top + 34; row += 2)
		box(ctx, css(second, 0.12), head + 6, row, 34, 1);
	box(ctx, css(WHITE, 0.16), head + 8, top + 11, 12, 1);
	box(ctx, css(WHITE, 0.16), head + 7, top + 12, 5, 1);

	const glow = mix(second, WHITE, 0.55);
	const blinking = tick % 43 < 2;
	const look = mood === 'aside' ? 4 : [0, 0, 0, 2, 0, 0, -2, 0][Math.floor(tick / 14) % 8];
	for (const eye of [head + 11, head + 28]) {
		const [x, y] = [eye + look, top + 14];
		box(ctx, css(second, 0.25), x - 1, y - 1, 9, 10);
		if (mood === 'happy' && mixing) stamp(ctx, HEART, { '#': neon }, x, y + 1);
		else if (mood === 'happy') {
			box(ctx, glow, x + 1, y + 1, 5, 2);
			box(ctx, glow, x, y + 3, 2, 3);
			box(ctx, glow, x + 5, y + 3, 2, 3);
		} else if (blinking) box(ctx, glow, x, y + 4, 7, 2);
		else {
			const squint = mood === 'aside' ? 3 : 0;
			box(ctx, glow, x, y + squint, 7, 8 - squint);
			box(ctx, WHITE, x + 1, y + squint + 1, 2, 2);
		}
	}
	for (let bar = 0; bar < 9; bar++) {
		const loud = talking ? Math.abs(Math.sin(tick * 1.3 + bar * 1.9)) * 5 : 0;
		const high = 1 + Math.round(loud);
		box(ctx, talking ? neon : css(neon, 0.7), head + 14 + bar * 2, top + 29 - high / 2, 1, high);
	}
	part(head + 12, top + 38, 22, 4, 1, mix(metal, INK, 0.3));

	const glove: Rgb = [236, 238, 246];
	const shoulders: [number, number][] = [
		[body - 1, 76 + bob],
		[body + 55, 76 + bob]
	];
	for (const [x, y] of shoulders) part(x - 8, y - 9, 16, 16, 7, mix(metal, neon, 0.12));
	if (shaking) {
		const lift = tick % 2 ? 0 : 4;
		const shaker = { x: body + 60, y: 44 - lift };
		limb([shoulders[0][0], 82], [body - 12, 104]);
		limb([body - 12, 104], [body - 6, 112]);
		limb([shoulders[1][0], 80], [body + 71, 74 - lift]);
		limb([body + 71, 74 - lift], [shaker.x + 6, shaker.y + 14]);
		part(shaker.x, shaker.y, 12, 20, 3, [196, 202, 220]);
		part(shaker.x + 2, shaker.y - 6, 8, 6, 2, [226, 230, 242]);
		box(ctx, rgb(order.drink.color), shaker.x + 2, shaker.y + 10, 8, 2);
		part(shaker.x - 2, shaker.y + 12, 9, 8, 3, glove);
	} else {
		const wipe = mixing ? 0 : Math.round(Math.sin(tick * 0.28) * 5);
		const cloth = body - 14 + wipe;
		limb([shoulders[0][0], 82], [body - 13, 96]);
		limb([body - 13, 96], [cloth + 6, 108]);
		part(cloth - 3, 104, 18, 8, 2, mix(second, WHITE, 0.6));
		part(cloth + 1, 100, 10, 8, 3, glove);
		const give = mixing ? (order.since - 14) / (MIXING - 14) : 0;
		const hand = Math.round(body + 58 + Math.sin(give * Math.PI) * 14);
		limb([shoulders[1][0], 82], [body + 66, 96]);
		limb([body + 66, 96], [hand + 5, 108]);
		part(hand, 101, 11, 9, 3, glove);
	}
	ctx.restore();

	drawJar(ctx, full, tick);
	if (order && !shaking) {
		const slide = mixing ? Math.round((1 - (order.since - 14) / (MIXING - 14)) * 18) : 0;
		ctx.save();
		ctx.translate(-slide, 0);
		drawDrink(ctx, order.drink, order.left / SIPS_IN, tick);
		ctx.restore();
	}
}
