import { SIGN_LETTERS } from '$lib/data/orbitalVelocity/barSprites';
import type { Random } from '$lib/orbitalVelocity/random';
import type { BarLook } from '$lib/types/ovBars';
import {
	box,
	css,
	INK,
	mix,
	rgb,
	sheet,
	threshold,
	WHITE,
	type BarLight,
	type Rgb
} from './barPixels';

/** Something in the room that moves, drawn over the picture on every tick. */
export type Mover = (ctx: CanvasRenderingContext2D, tick: number) => void;

interface Colors {
	neon: Rgb;
	second: Rgb;
	lamp: Rgb;
	/** The wall from dark to light. */
	wall: Rgb[];
	wood: Rgb;
}

export interface Area {
	x: number;
	y: number;
	width: number;
	height: number;
}

export interface Room {
	paint: CanvasRenderingContext2D;
	glow: CanvasRenderingContext2D;
	lights: BarLight[];
	movers: Mover[];
	colors: Colors;
	random: Random;
	width: number;
	height: number;
	/** Where the ceiling ends, the counter starts, and the floor starts. */
	ceiling: number;
	counter: number;
	floor: number;
}

const BOTTLES: Rgb[] = [
	[92, 190, 120],
	[214, 130, 60],
	[90, 150, 230],
	[220, 80, 110],
	[230, 210, 150],
	[170, 110, 220]
];
export const STEEL: Rgb = [128, 134, 156];

export const pick = <T>(random: Random, list: readonly T[]): T =>
	list[Math.floor(random() * list.length)];
export const chance = (random: Random, part: number) => random() < part;
export const whole = (random: Random, least: number, most: number) =>
	least + Math.floor(random() * (most - least + 1));

export function lamp(
	{ lights }: Room,
	x: number,
	y: number,
	reach: number,
	color: Rgb,
	power: number,
	haze?: number
) {
	lights.push({ x, y, reach, color, power, haze });
}

/** Covers what's behind it, lights too. */
export function cover(
	{ paint, glow }: Room,
	color: Rgb,
	x: number,
	y: number,
	width: number,
	height: number
) {
	box(paint, color, x, y, width, height);
	glow.clearRect(Math.round(x), Math.round(y), Math.round(width), Math.round(height));
}

/** A lit tube with a white core, and the light it throws. */
export function tube(room: Room, color: Rgb, { x, y, width, height }: Area, power = 0.7): void {
	const { glow } = room;
	box(glow, css(color, 0.35), x - 1, y - 1, width + 2, height + 2);
	box(glow, color, x, y, width, height);
	if (width > 4) box(glow, mix(color, WHITE, 0.6), x + 1, y, width - 2, 1);
	else if (height > 4) box(glow, mix(color, WHITE, 0.6), x, y + 1, 1, height - 2);
	const long = Math.max(width, height);
	const lit = Math.max(1, Math.round(long / 26));
	for (let part = 0; part < lit; part++) {
		const along = (part + 0.5) / lit;
		const middle = width > height ? [x + width * along, y] : [x, y + height * along];
		lamp(room, middle[0], middle[1], 34, color, power);
	}
}

export function paintWall(room: Room, kind: BarLook['wall']): void {
	const { paint, glow, random, width, ceiling, counter, colors } = room;
	const [dark, low, base, high] = colors.wall;
	const bottom = room.floor;
	box(paint, base, 0, 0, width, bottom);
	if (kind === 'cargo') {
		for (let x = 0; x < width; x += 5) {
			box(paint, low, x, ceiling, 2, bottom);
			box(paint, high, x + 3, ceiling, 1, bottom);
		}
		for (let x = whole(random, 10, 30); x < width; x += 74) {
			box(paint, dark, x, ceiling, 7, bottom);
			box(paint, high, x + 1, ceiling, 1, bottom);
			for (let y = ceiling + 4; y < counter; y += 9) box(paint, STEEL, x + 3, y, 2, 2);
		}
		for (let label = 0; label < width / 60; label++) {
			const [x, y] = [whole(random, 6, width - 34), whole(random, ceiling + 6, counter - 20)];
			box(paint, mix(colors.lamp, high, 0.3), x, y, 24, 12);
			for (let bar = 2; bar < 21; bar += whole(random, 2, 3))
				box(paint, dark, x + bar, y + 2, 1, 5);
			box(paint, dark, x + 2, y + 9, whole(random, 8, 18), 1);
		}
	} else if (kind === 'planks') {
		for (let y = ceiling; y < bottom; y += 7) {
			const board = mix(base, colors.wood, 0.45 + random() * 0.25);
			box(paint, board, 0, y, width, 7);
			box(paint, mix(board, WHITE, 0.14), 0, y, width, 1);
			box(paint, dark, 0, y + 6, width, 1);
			for (let x = whole(random, 0, 60); x < width; x += whole(random, 40, 90)) {
				box(paint, dark, x, y, 1, 6);
				box(paint, STEEL, x + 2, y + 2);
				box(paint, STEEL, x - 2, y + 2);
			}
			for (let grain = 0; grain < width / 14; grain++)
				box(
					paint,
					mix(board, dark, 0.45),
					random() * width,
					y + whole(random, 2, 4),
					whole(random, 3, 12),
					1
				);
		}
	} else if (kind === 'tiles') {
		for (let y = ceiling; y < bottom; y += 6)
			for (let x = (y / 6) % 2 ? -4 : 0; x < width; x += 9) {
				const tile = mix(base, high, random() * 0.7);
				box(paint, tile, x, y, 8, 5);
				box(paint, mix(tile, WHITE, 0.25), x, y, 8, 1);
				if (chance(random, 0.04)) box(paint, low, x + 2, y + 1, 4, 3);
			}
		for (let x = 0; x < width; x++) box(paint, x % 6 < 3 ? WHITE : INK, x, counter - 9, 1, 3);
		for (let x = 0; x < width; x++) box(paint, x % 6 < 3 ? INK : WHITE, x, counter - 6, 1, 3);
	} else {
		for (let x = 0; x < width; x += 26) {
			const split = whole(random, ceiling + 16, counter - 16);
			for (const [y, tall] of [
				[ceiling, split - ceiling],
				[split, bottom - split]
			]) {
				const plate = mix(low, high, 0.2 + random() * 0.55);
				box(paint, plate, x, y, 26, tall);
				box(paint, mix(plate, WHITE, 0.16), x, y, 26, 1);
				box(paint, mix(plate, WHITE, 0.1), x, y, 1, tall);
				box(paint, dark, x + 25, y, 1, tall);
				box(paint, dark, x, y + tall - 1, 26, 1);
				for (const corner of [3, 21]) box(paint, dark, x + corner, y + 3, 1, 1);
				const kindOf = random();
				if (kindOf < 0.25 && tall > 22)
					for (let slot = 0; slot < 5; slot++) box(paint, dark, x + 5, y + 7 + slot * 3, 15, 1);
				else if (kindOf < 0.45 && tall > 22) {
					box(paint, dark, x + 5, y + 7, 14, 10);
					for (let row = 0; row < 3; row++)
						for (let led = 0; led < 5; led++)
							if (chance(random, 0.55))
								box(
									glow,
									pick(random, [colors.neon, colors.second, colors.lamp]),
									x + 7 + led * 2,
									y + 9 + row * 3
								);
				} else if (kindOf < 0.55) {
					for (let stripe = 0; stripe < 18; stripe++)
						for (let down = 0; down < 4; down++)
							box(
								paint,
								(stripe + down) % 6 < 3 ? colors.lamp : INK,
								x + 4 + stripe,
								y + tall - 8 + down
							);
				}
			}
		}
	}
	for (let streak = 0; streak < width / 9; streak++) {
		const x = whole(random, 0, width);
		const y = whole(random, ceiling, counter - 10);
		const long = whole(random, 4, 22);
		for (let down = 0; down < long; down++)
			if (threshold(x, y + down) > down / long) box(paint, css(dark, 0.6), x, y + down);
	}
}

/** Rows of windows on a dark block, some of them lit. */
function tower(
	{ glow, random, colors }: Room,
	{ x, y, width, height }: Area,
	body: Rgb,
	lit: number
): void {
	box(glow, body, x, y, width, height);
	box(glow, mix(body, WHITE, 0.12), x, y, 1, height);
	for (let v = y + 2; v < y + height - 1; v += 3)
		for (let u = x + 2; u < x + width - 1; u += 2)
			if (chance(random, lit))
				box(
					glow,
					css(pick(random, [colors.lamp, colors.lamp, colors.second, colors.neon]), 0.9),
					u,
					v
				);
}

function paintOutside(room: Room, area: Area, view: 'stars' | 'field'): void {
	const { glow, random, colors, movers } = room;
	const { x, y, width, height } = area;
	glow.save();
	glow.beginPath();
	glow.rect(x, y, width, height);
	glow.clip();
	const top: Rgb = view === 'stars' ? [6, 7, 22] : mix([14, 10, 36], colors.neon, 0.08);
	const bottom: Rgb =
		view === 'stars' ? mix([12, 14, 40], colors.neon, 0.2) : mix([50, 24, 74], colors.neon, 0.5);
	for (let v = 0; v < height; v++)
		for (let u = 0; u < width; u++) {
			const drift = view === 'stars' ? Math.sin(u * 0.05 + v * 0.03) * 0.3 + (u / width) * 0.4 : 0;
			const part = Math.max(0, Math.min(1, v / height + drift));
			const step = Math.floor(part * 6 + threshold(u, v)) / 6;
			box(glow, mix(top, bottom, Math.min(1, step)), x + u, y + v);
		}
	for (let star = 0; star < (width * height) / (view === 'stars' ? 45 : 160); star++) {
		const at = [x + random() * width, y + random() * height * (view === 'stars' ? 1 : 0.5)];
		box(
			glow,
			css(pick(random, [WHITE, WHITE, colors.second, colors.lamp]), 0.4 + random() * 0.6),
			at[0],
			at[1]
		);
	}
	if (view === 'stars') {
		const size = Math.round(height * 0.36);
		const [px, py] = [x + width * 0.66, y + height * 0.62];
		const sea = mix(colors.second, [40, 60, 120], 0.4);
		for (let v = -size; v <= size; v++)
			for (let u = -size; u <= size; u++) {
				if (u * u + v * v > size * size) continue;
				const shade =
					0.5 - (u + v) / (size * 2.4) + Math.sin(v * 0.7 + Math.sin(u * 0.2) * 2) * 0.12;
				const step = Math.max(0, Math.floor(shade * 5 + threshold(u + 64, v + 64)) / 5);
				box(glow, mix([10, 8, 30], sea, Math.min(1.1, step)), px + u, py + v);
			}
		for (let turn = 0; turn < 260; turn++) {
			const angle = (turn / 260) * Math.PI * 2;
			for (const ring of [1.45, 1.62]) {
				const [u, v] = [Math.cos(angle) * size * ring, Math.sin(angle) * size * 0.3 * ring];
				if (v < 0 && u * u + v * v < size * size) continue;
				box(glow, mix(colors.lamp, colors.neon, 0.4), px + u, py + v + u * 0.18);
			}
		}
	} else {
		const haze = mix(bottom, top, 0.45);
		for (const [depth, part] of [0.3, 0.62, 0.95].entries()) {
			for (let u = -4; u < width;) {
				const wide = whole(random, 6, 15);
				const tall = Math.round(height * (0.72 - depth * 0.17) * (0.45 + random() * 0.6));
				const body = mix(haze, [10, 8, 24], part);
				tower(
					room,
					{ x: x + u, y: y + height - tall, width: wide, height: tall },
					body,
					0.12 + depth * 0.16
				);
				if (chance(random, 0.3)) box(glow, body, x + u + wide / 2, y + height - tall - 6, 1, 6);
				if (depth === 2 && chance(random, 0.4) && tall > 16) {
					const sign = pick(random, [colors.neon, colors.second]);
					box(glow, sign, x + u + 2, y + height - tall + 4, 3, 10);
					for (let v = 0; v < 9; v += 2) box(glow, INK, x + u + 3, y + height - tall + 5 + v);
				}
				u += wide + whole(random, 0, 3);
			}
		}
	}
	glow.restore();
	lamp(
		room,
		x + width / 2,
		y + height / 2,
		Math.max(width, height) * 0.9,
		mix(bottom, colors.second, 0.4),
		0.7
	);
	const flights = [0, 1, 2].map((index) => ({
		down: Math.round(height * (0.16 + index * 0.13)),
		speed: 0.5 + random() * 0.8,
		way: chance(random, 0.5) ? 1 : -1,
		after: random() * 200,
		tail: pick(random, [colors.neon, colors.lamp, colors.second])
	}));
	movers.push((ctx, tick) => {
		ctx.save();
		ctx.beginPath();
		ctx.rect(x, y, width, height);
		ctx.clip();
		for (const { down, speed, way, after, tail } of flights) {
			const along = (tick * speed + after) % (width * 2.4);
			const at = way > 0 ? x + along - 8 : x + width + 8 - along;
			box(ctx, INK, at, y + down, 6, 2);
			box(ctx, WHITE, at + (way > 0 ? 6 : -1), y + down);
			for (let fade = 0; fade < 6; fade++)
				box(
					ctx,
					css(tail, 0.9 - fade * 0.15),
					at - way * (fade + 1) + (way > 0 ? 0 : 5),
					y + down + 1
				);
		}
		ctx.restore();
	});
}

function frame(room: Room, { x, y, width, height }: Area, thick = 3): void {
	const { paint, colors } = room;
	const metal = mix(STEEL, colors.wall[3], 0.5);
	cover(room, INK, x - thick - 1, y - thick - 1, width + thick * 2 + 2, height + thick * 2 + 2);
	box(paint, metal, x - thick, y - thick, width + thick * 2, height + thick * 2);
	box(paint, mix(metal, WHITE, 0.4), x - thick, y - thick, width + thick * 2, 1);
	box(paint, INK, x - 1, y - 1, width + 2, height + 2);
}

/** Lines of made-up writing, as on a board that's too far away to read. */
function scribble({ glow, random }: Room, color: Rgb, area: Area, line = 5): void {
	for (let y = area.y; y + 3 <= area.y + area.height; y += line)
		for (let x = area.x; x < area.x + area.width - 3; x += 4) {
			if (chance(random, 0.18)) continue;
			for (let v = 0; v < 3; v++)
				for (let u = 0; u < 3; u++)
					if (chance(random, 0.6)) box(glow, css(color, 0.85), x + u, y + v);
		}
}

export function paintView(room: Room, view: BarLook['view'], area: Area): void {
	const { paint, glow, random, colors, movers } = room;
	const { x, y, width, height } = area;
	if (view === 'stars' || view === 'field') {
		frame(room, area);
		paintOutside(room, area, view);
		const bars = Math.max(1, Math.round(width / 48));
		for (let bar = 1; bar < bars; bar++) {
			const at = x + (width * bar) / bars;
			box(glow, INK, at - 1, y, 3, height);
			box(glow, mix(STEEL, INK, 0.5), at, y, 1, height);
		}
		return;
	}
	if (view === 'taped') {
		frame(room, area);
		box(glow, [12, 12, 26], x, y, width, height);
		for (let v = 0; v < height; v++)
			for (let u = 0; u < width; u++)
				if (threshold(u, v) < 0.3 * (1 - v / height))
					box(glow, mix(colors.second, INK, 0.5), x + u, y + v);
		const tape: Rgb = [150, 140, 116];
		for (let strip = 0; strip < 5; strip++) {
			const from = whole(random, 0, height - 6);
			const to = whole(random, 0, height - 6);
			for (let u = 0; u < width; u++) {
				const v = Math.round(from + ((to - from) * u) / width);
				box(glow, mix(tape, INK, 0.42), x + u, y + v, 1, 5);
				box(glow, mix(tape, INK, 0.25), x + u, y + v, 1, 1);
				if (u % 7 === 0) box(glow, mix(tape, INK, 0.6), x + u, y + v + 2, 2, 1);
			}
		}
		lamp(room, x + width / 2, y + height / 2, width * 0.8, colors.second, 0.35);
		const leak = { x: x + width * 0.7, y: y + height };
		movers.push((ctx, tick) => steam(ctx, leak.x, leak.y, tick, colors.second, -1));
		return;
	}
	if (view === 'board') {
		frame(room, area);
		box(glow, [10, 10, 16], x, y, width, height);
		box(glow, mix(colors.second, INK, 0.35), x, y, width, 7);
		scribble(room, INK, { x: x + 3, y: y + 2, width: width * 0.6, height: 4 });
		scribble(
			room,
			[255, 186, 84],
			{ x: x + 3, y: y + 11, width: width * 0.62, height: height - 13 },
			6
		);
		scribble(
			room,
			colors.neon,
			{ x: x + width * 0.74, y: y + 11, width: width * 0.24, height: height - 13 },
			6
		);
		lamp(room, x + width / 2, y + height / 2, width * 0.8, [255, 176, 84], 0.7);
		const rows = Math.floor((height - 13) / 6);
		movers.push((ctx, tick) => {
			const row = Math.floor(tick / 14) % rows;
			if (tick % 14 < 7)
				box(ctx, [10, 10, 16], x + width * 0.74, y + 11 + row * 6, width * 0.24, 4);
		});
		return;
	}
	const posters = Math.max(1, Math.floor(width / 34));
	for (let index = 0; index < posters; index++) {
		const [wide, tall] = [whole(random, 18, 24), whole(random, 26, 34)];
		const at = { x: x + 4 + index * 34, y: y + whole(random, 0, Math.max(0, height - tall)) };
		const ink = pick(random, [colors.neon, colors.second, colors.lamp]);
		cover(room, INK, at.x, at.y, wide + 1, tall + 1);
		box(paint, mix(ink, INK, 0.55), at.x, at.y, wide, tall);
		box(paint, mix(ink, WHITE, 0.5), at.x + 2, at.y + 2, wide - 4, 3);
		const size = Math.floor(wide / 3);
		for (let v = -size; v <= size; v++)
			for (let u = -size; u <= size; u++)
				if (u * u + v * v <= size * size)
					box(
						paint,
						mix(ink, u + v < 0 ? WHITE : INK, 0.35),
						at.x + wide / 2 + u,
						at.y + tall / 2 + 1 + v
					);
		box(paint, INK, at.x + wide / 2 - size * 0.7, at.y + tall / 2 - 1, size * 1.5, 4);
		for (let line = 0; line < 2; line++)
			box(
				paint,
				mix(ink, WHITE, 0.4),
				at.x + 3,
				at.y + tall - 6 + line * 2,
				whole(random, 6, wide - 6),
				1
			);
	}
}

export function steam(
	ctx: CanvasRenderingContext2D,
	x: number,
	y: number,
	tick: number,
	color: Rgb,
	way = 1
): void {
	for (let puff = 0; puff < 14; puff++) {
		const age = (tick + puff * 3) % 42;
		const wide = 1 + age / 7;
		const at = x + Math.sin(puff * 2.1 + age * 0.12) * (1 + age / 9);
		ctx.fillStyle = css(mix(color, WHITE, 0.5), 0.2 * (1 - age / 42));
		ctx.fillRect(Math.round(at - wide / 2), Math.round(y - age * 0.8 * way), Math.round(wide), 2);
	}
}

export function paintShelves(room: Room, { x, y, width, height }: Area): void {
	const { paint, glow, random, colors } = room;
	const [dark, low, base] = colors.wall;
	cover(room, INK, x - 2, y - 2, width + 4, height + 2);
	box(paint, mix(base, colors.wood, 0.5), x - 1, y - 1, width + 2, height + 1);
	box(paint, dark, x + 2, y + 2, width - 4, height);
	const rows = Math.max(2, Math.floor((height - 4) / 15));
	const tall = Math.floor((height - 2) / rows);
	const bays = Math.max(2, Math.round(width / 46));
	for (let row = 0; row < rows; row++) {
		const shelf = y + (row + 1) * tall;
		const tone = row % 2 ? colors.second : colors.neon;
		for (let v = 0; v < tall - 5; v++)
			for (let u = x + 2; u < x + width - 2; u++)
				if (threshold(u, v) < (v / tall) * 0.75)
					box(glow, css(tone, 0.34), u, shelf - tall + 3 + v);
		for (let u = x + 4; u < x + width - 7;) {
			const wide = whole(random, 3, 5);
			const high = whole(random, 7, Math.min(15, tall - 6));
			if (chance(random, 0.88)) {
				const glass = mix(pick(random, BOTTLES), tone, 0.25);
				const body = Math.round(high * 0.62);
				box(glow, mix(glass, INK, 0.5), u, shelf - body, wide, body);
				box(glow, glass, u + 1, shelf - body + 1, wide - 2, body - 1);
				box(glow, mix(glass, WHITE, 0.7), u + 1, shelf - body + 1, 1, Math.max(1, body - 3));
				box(glow, mix(glass, INK, 0.35), u + Math.floor(wide / 2), shelf - high, 1, high - body);
				box(
					glow,
					pick(random, [WHITE, colors.lamp, INK]),
					u + Math.floor(wide / 2),
					shelf - high,
					1,
					1
				);
				if (chance(random, 0.5))
					box(glow, mix(WHITE, glass, 0.35), u, shelf - Math.round(body * 0.6), wide, 2);
			}
			u += wide + 1;
		}
		box(paint, low, x, shelf, width, 3);
		tube(room, tone, { x: x + 2, y: shelf, width: width - 4, height: 1 }, 0.42);
	}
	for (let bay = 1; bay < bays; bay++) {
		const at = x + (width * bay) / bays;
		box(glow, INK, at - 1, y + 1, 3, height);
		box(glow, mix(base, colors.neon, 0.3), at - 1, y + 1, 1, height);
	}
}

function write(
	ctx: CanvasRenderingContext2D,
	text: string,
	color: Rgb | string,
	x: number,
	y: number,
	size: number,
	grow = 0
): void {
	[...text].forEach((letter, index) =>
		SIGN_LETTERS[letter]?.forEach((bits, down) => {
			for (let across = 0; across < 5; across++)
				if (bits & (16 >> across))
					box(
						ctx,
						color,
						x + (index * 6 + across) * size - grow,
						y + down * size - grow,
						size + grow * 2,
						size + grow * 2
					);
		})
	);
}

/** A tall sign in letters nobody here reads. */
export function paintBanner(room: Room, { x, y, height }: Area): void {
	const { glow, random, colors } = room;
	const signs = Math.max(2, Math.floor((height - 4) / 10));
	cover(room, INK, x, y, 13, signs * 10 + 4);
	box(glow, mix(colors.second, INK, 0.75), x + 1, y + 1, 11, signs * 10 + 2);
	for (let index = 0; index < signs; index++) {
		const top = y + 3 + index * 10;
		const color = mix(colors.second, WHITE, 0.3);
		box(glow, color, x + 3, top + whole(random, 0, 2), 7, 1);
		box(glow, color, x + whole(random, 3, 8), top, 1, 8);
		box(glow, color, x + 3, top + whole(random, 4, 7), whole(random, 3, 7), 1);
		if (chance(random, 0.6)) box(glow, color, x + 9, top + 3, 1, whole(random, 2, 5));
		if (chance(random, 0.6)) box(glow, color, x + 3, top + 3, 1, whole(random, 2, 5));
	}
	lamp(room, x + 6, y + height / 2, 46, colors.second, 0.8, 0.12);
}

/** How many letters fit on one line of the sign, at its larger size. */
const LINE = 11;

/** Breaks a bar's name into at most two lines, as even as they get. */
function linesOf(name: string): string[] {
	const words = name
		.toUpperCase()
		.replace(/[^A-Z0-9 ]/g, '')
		.replace(/^THE /, '')
		.split(' ');
	if (words.join(' ').length < LINE) return [words.join(' ')];
	const breaks = words.map((_, at) => [words.slice(0, at).join(' '), words.slice(at).join(' ')]);
	const longest = (lines: string[]) => Math.max(...lines.map(({ length }) => length));
	return breaks.sort((a, b) => longest(a) - longest(b))[0].filter((line) => line.length);
}

/** The bar's own name in neon, with a letter that doesn't always work. Its bottom is at `bottom`, and it's centered on `middle`. */
export function paintSign(room: Room, name: string, middle: number, bottom: number): void {
	const { glow, random, colors, movers } = room;
	const lines = linesOf(name);
	const longest = Math.max(...lines.map(({ length }) => length));
	const size = longest > LINE ? 1 : longest > 8 ? 2 : 3;
	const wide = longest * 6 * size;
	const tall = lines.length * 7 * size - size;
	const left = Math.round(middle - wide / 2);
	/** A tall sign hangs lower, so it stays in the picture. */
	const top = bottom - tall - (tall > 30 ? -8 : 4);
	const board = mix(colors.wall[0], INK, 0.4);
	cover(room, INK, left - 5, top - 2, wide + 9, tall + 7);
	box(room.paint, board, left - 4, top - 1, wide + 7, tall + 5);
	for (const y of [top - 1, top + tall + 3])
		tube(room, colors.second, { x: left - 3, y, width: wide + 5, height: 1 }, 0.35);
	const letters = lines.flatMap((line, row) => {
		const x = left + Math.round((wide - line.length * 6 * size) / 2) + Math.ceil(size / 2);
		const y = top + 2 + row * 7 * size;
		const color = row ? colors.second : colors.neon;
		write(glow, line, css(color, 0.16), x, y, size, 1);
		write(glow, line, mix(color, WHITE, 0.35), x, y, size);
		lamp(room, x + line.length * 3 * size, y + 3 * size, 62, color, 1.2, 0.14);
		return [...line].map((letter, at) => ({ letter, x: x + at * 6 * size, y, color }));
	});
	const broken = pick(
		random,
		letters.filter(({ letter }) => letter !== ' ')
	);
	movers.push((ctx, tick) => {
		const beat = tick % 71;
		if (beat < 3 || (beat > 5 && beat < 8) || (beat > 40 && beat < 52)) {
			write(ctx, broken.letter, board, broken.x, broken.y, size, 1);
			write(ctx, broken.letter, mix(broken.color, INK, 0.6), broken.x, broken.y, size);
		}
	});
}

/** A doorway full of light, with two dice in neon over it. */
export function paintDoorway(room: Room, { x, y, width, height }: Area): void {
	const { glow, colors, movers } = room;
	const { neon, second } = colors;
	cover(room, INK, x - 3, y - 3, width + 6, height + 3);
	box(glow, mix(second, INK, 0.72), x, y, width, height);
	for (let v = 0; v < height; v++)
		for (let u = 0; u < width; u++) {
			const off = Math.abs(u - width / 2) / width + (1 - v / height) * 0.35;
			if (threshold(u, v) > off * 1.7) box(glow, mix(second, WHITE, 0.12), x + u, y + v);
		}
	for (const at of [x - 2, x + width + 1]) tube(room, second, { x: at, y, width: 1, height }, 0.9);
	tube(room, second, { x: x - 2, y: y - 2, width: width + 4, height: 1 }, 0.9);
	movers.push((ctx, tick) => {
		for (let beam = 0; beam < 6; beam++) {
			const at = Math.round(((beam + 0.5) * width) / 6 + Math.sin(tick * 0.09 + beam * 2) * 1.6);
			box(ctx, css(neon, 0.4 + 0.3 * Math.sin(tick * 0.2 + beam)), x + at, y, 1, height);
		}
	});
	const spots = [
		[0, 4, 8],
		[0, 2, 6, 8]
	];
	spots.forEach((dots, index) => {
		const color = index ? neon : second;
		const [left, top] = [x + index * 18 + 1, y - 19 + index * 2];
		box(glow, css(color, 0.3), left - 1, top - 1, 15, 15);
		box(glow, mix(color, WHITE, 0.2), left, top, 13, 13);
		box(glow, INK, left + 1, top + 1, 11, 11);
		for (const dot of dots)
			box(
				glow,
				mix(color, WHITE, 0.5),
				left + 2 + (dot % 3) * 3.5,
				top + 2 + Math.floor(dot / 3) * 3.5,
				2,
				2
			);
		lamp(room, left + 6, top + 6, 34, color, 0.8, 0.14);
	});
}

/** Neon along the top and bottom of a wall, and pipes and cables across it. */
export function paintTrim(room: Room, ceiling: number): void {
	const { paint, random, colors, width, floor } = room;
	box(paint, mix(colors.wall[3], WHITE, 0.25), 0, ceiling, width, 2);
	tube(room, colors.neon, { x: 0, y: ceiling + 3, width, height: 1 }, 0.4);
	box(paint, INK, 0, floor - 4, width, 4);
	tube(room, colors.second, { x: 0, y: floor - 3, width, height: 1 }, 0.42);
	const pipe = mix(STEEL, colors.neon, 0.2);
	for (const y of [ceiling + 6, ceiling + 9]) {
		box(paint, pipe, 0, y, width, 2);
		box(paint, mix(pipe, WHITE, 0.4), 0, y, width, 1);
		for (let x = whole(random, 4, 30); x < width; x += whole(random, 24, 50))
			box(paint, mix(pipe, WHITE, 0.2), x, y - 1, 3, 4);
	}
	for (let x = -10; x < width; x += whole(random, 22, 40)) {
		const long = whole(random, 26, 54);
		const color = mix(pick(random, [colors.neon, colors.second, INK]), INK, 0.55);
		for (let u = 0; u < long; u++)
			box(paint, color, x + u, ceiling + 9 + 4 * 7 * (u / long) * (1 - u / long));
	}
}

/** Starts a sheet in a bar's colors, to paint on. */
export function openRoom(
	{ palette }: BarLook,
	random: Random,
	{ width, height, ceiling }: Pick<Room, 'width' | 'height' | 'ceiling'>
): Room {
	const { neon, second, lamp: lamps, wall } = palette;
	const tint = rgb(wall);
	return {
		paint: sheet(width, height).ctx,
		glow: sheet(width, height).ctx,
		lights: [],
		movers: [],
		colors: {
			neon: rgb(neon),
			second: rgb(second),
			lamp: rgb(lamps),
			wall: [0.5, 0.14, 0.3, 0.46].map((part, index) =>
				mix(tint, index ? [168, 160, 190] : INK, part)
			),
			wood: [122, 78, 52]
		},
		random,
		width,
		height,
		ceiling,
		counter: height,
		floor: height
	};
}
