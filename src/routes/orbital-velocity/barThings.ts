import type { BarThing } from '$lib/types/ovBars';
import { chance, cover, lamp, pick, STEEL, tube, whole, type Room } from './barFittings';
import { box, css, INK, mix, stamp, thread, threshold, WHITE, type Rgb } from './barPixels';

export const COPPER: Rgb = [206, 122, 74];
export const PAPER: Rgb = [226, 214, 186];
export const LEAF: Rgb = [70, 214, 120];
export const GOLD: Rgb = [244, 196, 84];
export const CORAL: Rgb = [255, 134, 84];
export const WATER: Rgb = [40, 130, 200];

/** How large each thing is, seen from the front, and how far it sticks out. The flat ones hang on a wall. */
export const THING_SIZES: Record<BarThing, { width: number; height: number; deep: number }> = {
	still: { width: 22, height: 44, deep: 12 },
	cooler: { width: 22, height: 44, deep: 12 },
	printer: { width: 22, height: 38, deep: 12 },
	lockers: { width: 24, height: 44, deep: 12 },
	tank: { width: 34, height: 24, deep: 0 },
	darts: { width: 24, height: 24, deep: 0 },
	trophy: { width: 34, height: 22, deep: 0 },
	posters: { width: 32, height: 28, deep: 0 },
	screen: { width: 34, height: 24, deep: 0 },
	clocks: { width: 34, height: 16, deep: 0 },
	arcade: { width: 20, height: 42, deep: 16 },
	vending: { width: 22, height: 46, deep: 14 },
	plant: { width: 18, height: 44, deep: 16 },
	claw: { width: 22, height: 44, deep: 18 },
	pod: { width: 22, height: 48, deep: 16 },
	crates: { width: 24, height: 26, deep: 20 },
	cat: { width: 17, height: 10, deep: 0 },
	tips: { width: 9, height: 12, deep: 0 },
	head: { width: 12, height: 12, deep: 0 }
};

const FISH = ['.##.#', '#####', '.##.#'];
const CATCH = [
	'..........aaaaa...........',
	'.......aaaaaaaaaa......a..',
	'.....sssssssssssssa...aa..',
	'...sswkssssssssssssaaaaa..',
	'..ssskkssssssssssssssaaa..',
	'.ssssssssssssssssssssaaa..',
	'.wkwkwkssssssssssssaaaaaa.',
	'..wwwwwwwssssssssa...aaa..',
	'....wwwwwwwwaaaa......aa..',
	'.......aaaa...............'
];
export const CAT = [
	'.k.k.............',
	'.ooo.....ooooo...',
	'ooooo..ooooooooo.',
	'okoko.ooodoodoooo',
	'ooooooooodoodoooo',
	'.oooooooooooooooo',
	'..oowwoooooooooo.',
	'...wwwwooooooo...'
];
export const HEAD = [
	'.....a......',
	'.....m......',
	'..mmmmmmmm..',
	'.mMMMMMMMMm.',
	'.mMkkkkkkMm.',
	'.mMkkkkkkMm.',
	'.mMkkkkkkMm.',
	'.mMMMMMMMMm.',
	'..mMwwwwMm..',
	'...mmmmmm...',
	'....kmmk....',
	'...kkkkkk...'
];

export const catInks = ({ lamp }: Room['colors']) => {
	const fur = mix([224, 134, 66], lamp, 0.2);
	return { o: fur, d: mix(fur, INK, 0.45), w: PAPER, k: INK };
};
export const headInks = ({ second }: Room['colors']) => {
	const metal = mix(STEEL, COPPER, 0.35);
	return { m: mix(metal, INK, 0.4), M: metal, k: INK, w: WHITE, a: second };
};

const speckled = (
	{ glow }: Room,
	color: Rgb,
	x: number,
	y: number,
	width: number,
	height: number,
	part: (u: number, v: number) => number
) => {
	for (let v = 0; v < height; v++)
		for (let u = 0; u < width; u++)
			if (threshold(u, v) < part(u / width, v / height)) box(glow, color, x + u, y + v);
};

/** A case with a lit rim, for the machines. */
function shell(room: Room, color: Rgb, rim: Rgb): void {
	const { paint, width, height } = room;
	box(paint, mix(color, INK, 0.35), 0, 0, width, height);
	box(paint, mix(color, WHITE, 0.2), 0, 0, width, 1);
	box(paint, color, 1, 1, 1, height - 2);
	tube(room, rim, { x: 2, y: 1, width: width - 4, height: 1 }, 0.4);
	box(paint, INK, 1, height - 3, width - 2, 2);
}

/** The front of each thing, painted flat. */
export const PAINT_THING: Record<BarThing, (room: Room) => void> = {
	still(room) {
		const { paint, glow, colors, movers } = room;
		const drink = mix(colors.second, WHITE, 0.2);
		box(paint, mix(COPPER, INK, 0.75), 0, 0, 22, 44);
		for (let u = 0; u < 14; u++) {
			const lit = 1 - Math.abs(u - 4) / 10;
			box(paint, mix(mix(COPPER, INK, 0.6), mix(COPPER, WHITE, 0.45), lit), 1 + u, 14, 1, 27);
			box(
				paint,
				mix(mix(COPPER, INK, 0.5), mix(COPPER, WHITE, 0.6), lit),
				1 + u,
				14 - Math.round(Math.sqrt(Math.max(0, 49 - (u - 6.5) ** 2))),
				1,
				8
			);
		}
		for (const y of [18, 30, 38]) box(paint, mix(COPPER, INK, 0.7), 1, y, 14, 1);
		box(glow, INK, 4, 21, 8, 7);
		box(glow, PAPER, 5, 22, 6, 5);
		box(paint, COPPER, 7, 2, 11, 2);
		box(paint, COPPER, 17, 2, 2, 9);
		cover(room, INK, 15, 11, 7, 28);
		box(glow, mix(drink, INK, 0.55), 16, 12, 5, 26);
		box(glow, drink, 16, 20, 5, 18);
		box(glow, mix(drink, WHITE, 0.6), 16, 20, 1, 17);
		lamp(room, 18, 28, 34, drink, 1, 0.1);
		movers.push((ctx, tick) => {
			for (let bubble = 0; bubble < 4; bubble++) {
				const up = (tick * (0.5 + bubble * 0.13) + bubble * 5) % 17;
				box(ctx, WHITE, 17 + ((bubble * 2 + Math.floor(up / 4)) % 3), 36 - up);
			}
			const needle = Math.round(Math.sin(tick * 0.31) + Math.sin(tick * 0.13));
			thread(ctx, [190, 40, 40], [8, 26], [8 + needle, 23]);
		});
	},
	cooler(room) {
		const { glow, random, colors, movers } = room;
		shell(room, mix(STEEL, colors.neon, 0.25), colors.neon);
		cover(room, INK, 3, 5, 16, 34);
		box(glow, mix(colors.neon, INK, 0.62), 4, 6, 14, 32);
		speckled(room, mix(colors.neon, WHITE, 0.25), 4, 6, 14, 32, (u) => 0.5 - u * 0.6);
		for (let shelf = 0; shelf < 4; shelf++) {
			const bottom = 13 + shelf * 8;
			box(glow, mix(STEEL, WHITE, 0.4), 4, bottom, 14, 1);
			for (let u = 5; u < 17; u += 3) {
				if (chance(random, 0.12)) continue;
				const can = pick(random, [colors.second, CORAL, GOLD, WATER, LEAF]);
				box(glow, can, u, bottom - 5, 2, 5);
				box(glow, mix(can, WHITE, 0.7), u, bottom - 4);
			}
		}
		box(room.paint, WHITE, 19, 18, 1, 8);
		lamp(room, 11, 22, 40, colors.neon, 1, 0.12);
		movers.push((ctx, tick) => {
			if (tick % 83 < 3) box(ctx, css(INK, 0.5), 4, 6, 14, 32);
		});
	},
	printer(room) {
		const { paint, glow, colors, movers } = room;
		shell(room, mix(STEEL, WHITE, 0.15), colors.second);
		cover(room, INK, 3, 5, 16, 6);
		for (let part = 0; part < 4; part++)
			box(glow, part < 3 ? colors.neon : mix(colors.neon, INK, 0.7), 4 + part * 3, 7, 2, 2);
		cover(room, INK, 3, 13, 16, 15);
		box(glow, mix(colors.lamp, INK, 0.6), 4, 14, 14, 13);
		box(glow, mix(STEEL, WHITE, 0.4), 5, 25, 12, 2);
		box(glow, PAPER, 7, 23, 8, 2);
		for (const x of [4, 9, 14]) box(paint, INK, x, 31, 4, 2);
		lamp(room, 11, 20, 30, colors.lamp, 1, 0.12);
		movers.push((ctx, tick) => {
			const x = 7 + Math.abs(((tick * 0.6) % 14) - 7);
			box(ctx, STEEL, x, 14, 2, 5);
			box(ctx, GOLD, x, 19, 1, 4);
			for (let u = 7; u < 15; u++)
				box(ctx, GOLD, u, 22 - Math.round(Math.abs(Math.sin(u * 1.4 + Math.floor(tick / 9)))));
		});
	},
	lockers(room) {
		const { paint, glow, random, colors } = room;
		box(paint, mix(STEEL, INK, 0.55), 0, 0, 24, 44);
		for (let row = 0; row < 3; row++)
			for (let side = 0; side < 2; side++) {
				const [x, y] = [1 + side * 11, 2 + row * 14];
				const open = (row + side) % 2 === 0;
				if (!open) {
					box(paint, mix(STEEL, colors.neon, 0.2), x + 1, y, 10, 13);
					for (const v of [2, 4, 6]) box(paint, INK, x + 3, y + v, 6, 1);
					box(glow, chance(random, 0.5) ? LEAF : colors.second, x + 8, y + 9, 2, 1);
					continue;
				}
				cover(room, INK, x + 1, y, 10, 13);
				box(glow, mix(colors.lamp, INK, 0.72), x + 2, y + 1, 8, 11);
				const helmet = pick(random, [CORAL, LEAF, GOLD, WATER, PAPER]);
				box(glow, mix(helmet, INK, 0.2), x + 3, y + 5, 6, 6);
				box(glow, helmet, x + 4, y + 4, 4, 1);
				box(glow, mix(helmet, WHITE, 0.6), x + 3, y + 5, 2, 1);
				box(glow, INK, x + 4, y + 7, 5, 2);
				box(glow, mix(colors.neon, WHITE, 0.3), x + 5, y + 7, 2, 1);
			}
		lamp(room, 12, 20, 28, colors.lamp, 0.8, 0.08);
	},
	tank(room) {
		const { glow, random, movers } = room;
		cover(room, INK, 0, 0, 34, 24);
		box(room.paint, STEEL, 0, 0, 34, 2);
		box(room.paint, STEEL, 0, 22, 34, 2);
		box(glow, mix(WATER, INK, 0.45), 1, 2, 32, 20);
		speckled(room, mix(WATER, WHITE, 0.3), 1, 2, 32, 12, (_, v) => 0.7 - v);
		box(glow, mix(GOLD, INK, 0.4), 1, 20, 32, 2);
		for (let weed = 0; weed < 5; weed++) {
			const x = 3 + weed * 6 + whole(random, 0, 2);
			for (let up = 0; up < whole(random, 5, 11); up++)
				box(glow, mix(LEAF, INK, 0.25), x + (up % 4 < 2 ? 0 : 1), 19 - up);
		}
		lamp(room, 17, 12, 46, WATER, 1.3, 0.16);
		const school = [CORAL, GOLD, mix(WATER, WHITE, 0.7)].map((color, index) => ({
			color,
			y: 5 + index * 5,
			pace: 0.22 + random() * 0.2,
			from: random() * 50
		}));
		movers.push((ctx, tick) => {
			for (const { color, y, pace, from } of school) {
				const along = (tick * pace + from) % 52;
				const back = along > 26;
				const x = 2 + (back ? 52 - along : along);
				stamp(
					ctx,
					back ? FISH : FISH.map((row) => [...row].reverse().join('')),
					{ '#': color },
					x,
					y + Math.sin(tick * 0.1 + from)
				);
			}
			const up = (tick * 0.7) % 18;
			box(ctx, WHITE, 28, 19 - up);
			box(ctx, WHITE, 29, 19 - ((up + 7) % 18));
		});
	},
	darts(room) {
		const { glow, colors } = room;
		cover(room, mix(colors.wood, INK, 0.4), 0, 0, 24, 24);
		for (let v = 0; v < 22; v++)
			for (let u = 0; u < 22; u++) {
				const [x, y] = [u - 10.5, v - 10.5];
				const far = Math.hypot(x, y);
				if (far > 10.8) continue;
				const slice = Math.floor(((Math.atan2(y, x) + Math.PI) / Math.PI) * 6) % 2;
				let color: Rgb = slice ? PAPER : INK;
				if (far > 9.8) color = STEEL;
				else if (far > 8.4 || (far > 4.6 && far < 5.8)) color = slice ? colors.second : colors.neon;
				else if (far < 2) color = colors.second;
				box(glow, mix(color, INK, 0.18), u + 1, v + 1);
			}
		for (const [x, y, color] of [
			[8, 7, GOLD],
			[15, 14, CORAL],
			[13, 11, GOLD]
		] as [number, number, Rgb][]) {
			thread(glow, WHITE, [x, y], [x + 3, y - 2]);
			box(glow, color, x + 3, y - 4, 2, 2);
		}
		lamp(room, 12, 10, 26, colors.lamp, 1, 0.08);
	},
	trophy(room) {
		const { paint, glow, colors, movers } = room;
		box(paint, mix(colors.wood, INK, 0.3), 1, 1, 32, 17);
		box(paint, mix(colors.wood, WHITE, 0.2), 1, 1, 32, 1);
		box(paint, INK, 1, 17, 32, 1);
		const scale = mix(colors.neon, [120, 150, 190], 0.6);
		stamp(glow, CATCH, { s: mix(scale, INK, 0.2), a: colors.second, w: PAPER, k: INK }, 4, 4);
		box(glow, GOLD, 11, 19, 12, 3);
		box(glow, mix(GOLD, INK, 0.6), 13, 20, 8, 1);
		lamp(room, 17, 6, 34, colors.lamp, 1.2, 0.1);
		movers.push((ctx, tick) => {
			if (tick % 97 < 4) box(ctx, scale, 9, 7, 2, 2);
		});
	},
	posters(room) {
		const { glow, random, colors } = room;
		for (const [x, y, width, height] of [
			[0, 2, 14, 18],
			[15, 0, 11, 13],
			[17, 14, 14, 13],
			[5, 20, 10, 8]
		]) {
			const sheet = mix(
				x ? pick(random, [PAPER, colors.lamp, colors.neon, colors.second]) : PAPER,
				INK,
				0.2
			);
			box(glow, INK, x, y, width + 1, height + 1);
			box(glow, sheet, x, y, width, height);
			box(glow, mix(sheet, WHITE, 0.6), x + Math.floor(width / 2), y, 2, 1);
			const ink = mix(sheet, INK, 0.75);
			if (height > 12) {
				box(glow, ink, x + 3, y + 3, width - 6, 4);
				box(glow, sheet, x + 4, y + 4, 2, 1);
			}
			for (let v = height > 12 ? 9 : 3; v < height - 1; v += 2)
				box(glow, ink, x + 2, y + v, whole(random, 3, width - 4), 1);
		}
		lamp(room, 15, 12, 28, colors.lamp, 0.9, 0.08);
	},
	screen(room) {
		const { colors, movers } = room;
		cover(room, INK, 0, 0, 34, 24);
		box(room.paint, STEEL, 0, 0, 34, 1);
		box(room.glow, [16, 20, 44], 2, 2, 30, 19);
		lamp(room, 17, 12, 54, colors.neon, 1.2, 0.16);
		movers.push((ctx, tick) => {
			for (let star = 0; star < 12; star++)
				box(ctx, WHITE, 31 - ((tick * (1 + (star % 3)) + star * 11) % 29), 3 + ((star * 5) % 14));
			for (let gate = 0; gate < 2; gate++) {
				const x = 31 - ((tick * 1.2 + gate * 15) % 30);
				box(ctx, colors.second, x, 4, 1, 13);
			}
			const lead = Math.round(Math.sin(tick * 0.05) * 5);
			for (const [x, y, color] of [
				[15 + lead, 7, colors.neon],
				[14 - lead, 12, CORAL]
			] as [number, number, Rgb][]) {
				box(ctx, color, x, y, 5, 2);
				box(ctx, WHITE, x + 4, y);
				box(ctx, GOLD, x - 2 - (tick % 2), y, 2, 1);
			}
			box(ctx, colors.second, 3, 18, 28, 3);
			for (let u = 0; u < 9; u++)
				if ((u * 7 + Math.floor(tick / 6)) % 4) box(ctx, WHITE, 4 + u * 3, 19, 2, 1);
		});
	},
	clocks(room) {
		const { colors, movers } = room;
		for (let clock = 0; clock < 3; clock++) {
			const x = 5 + clock * 12;
			for (let v = -5; v <= 5; v++)
				for (let u = -5; u <= 5; u++) {
					const far = Math.hypot(u, v);
					if (far < 5.4)
						box(
							room.glow,
							far > 4.2 ? (clock % 2 ? colors.second : colors.neon) : INK,
							x + u,
							5 + v
						);
				}
			box(room.glow, mix(colors.lamp, INK, 0.3), x - 4, 13, 9, 2);
			lamp(room, x, 6, 20, clock % 2 ? colors.second : colors.neon, 0.7, 0.1);
		}
		movers.push((ctx, tick) => {
			for (let clock = 0; clock < 3; clock++) {
				const x = 5 + clock * 12;
				const turn = tick * (clock === 2 ? -0.09 : 0.004) + clock * 2;
				const hand = (angle: number, long: number, color: Rgb) =>
					thread(ctx, color, [x, 5], [x + Math.sin(angle) * long, 5 - Math.cos(angle) * long]);
				hand(turn, 2.4, colors.lamp);
				hand(turn * 12, 3.6, WHITE);
			}
		});
	},
	arcade(room) {
		const { paint, glow, colors, movers } = room;
		shell(room, mix(colors.second, INK, 0.45), colors.second);
		box(glow, colors.second, 3, 4, 14, 5);
		for (const x of [4, 7, 10, 13]) box(glow, WHITE, x, 5, 2, 3);
		cover(room, INK, 2, 11, 16, 14);
		box(glow, [12, 16, 40], 3, 12, 14, 12);
		box(paint, STEEL, 1, 27, 18, 4);
		box(glow, [230, 50, 60], 5, 25, 2, 2);
		box(paint, INK, 5, 27, 1, 2);
		for (const [x, color] of [
			[10, colors.neon],
			[13, GOLD]
		] as [number, Rgb][])
			box(glow, color, x, 28, 2, 1);
		box(glow, GOLD, 9, 35, 2, 2);
		lamp(room, 10, 17, 40, colors.neon, 1.2, 0.14);
		movers.push((ctx, tick) => {
			const x = 9 + Math.round(Math.sin(tick * 0.17) * 5);
			for (let row = 0; row < 2; row++)
				for (let foe = 0; foe < 4; foe++) {
					const step = Math.floor(tick / 8) % 3;
					if ((tick + foe * 31 + row * 17) % 120 > 20)
						box(ctx, row ? colors.second : LEAF, 4 + foe * 3 + step, 13 + row * 3, 2, 1);
				}
			box(ctx, WHITE, x, 22, 3, 1);
			box(ctx, WHITE, x + 1, 21);
			box(ctx, GOLD, x + 1, 20 - (tick % 7), 1, 1);
		});
	},
	vending(room) {
		const { glow, random, colors, movers } = room;
		shell(room, mix(colors.neon, INK, 0.5), colors.neon);
		cover(room, INK, 2, 4, 13, 30);
		box(glow, mix(colors.lamp, INK, 0.62), 3, 5, 11, 28);
		for (let row = 0; row < 5; row++) {
			box(glow, STEEL, 3, 10 + row * 6 - 1, 11, 1);
			for (let slot = 0; slot < 3; slot++) {
				const snack = pick(random, [CORAL, GOLD, LEAF, colors.second, colors.neon]);
				box(glow, snack, 4 + slot * 3.5, 6 + row * 6 - 1, 3, 4);
				box(glow, mix(snack, WHITE, 0.7), 4 + slot * 3.5, 6 + row * 6, 2, 1);
			}
		}
		box(glow, INK, 16, 8, 4, 6);
		box(glow, LEAF, 17, 9, 2, 1);
		for (let key = 0; key < 6; key++)
			box(glow, PAPER, 16 + (key % 2) * 2, 17 + Math.floor(key / 2) * 2, 1, 1);
		cover(room, INK, 4, 37, 10, 4);
		lamp(room, 9, 18, 44, mix(colors.lamp, colors.neon, 0.4), 1.3, 0.14);
		movers.push((ctx, tick) => {
			const swing = Math.round(Math.sin(tick * 0.12));
			box(ctx, CORAL, 7 + swing, 23, 3, 4);
			if (tick % 61 < 4) box(ctx, css(INK, 0.45), 3, 5, 11, 28);
		});
	},
	plant(room) {
		const { paint, glow, colors, movers } = room;
		cover(room, mix(LEAF, INK, 0.86), 0, 0, 18, 44);
		box(paint, STEEL, 0, 0, 18, 5);
		box(paint, mix(STEEL, INK, 0.3), 0, 35, 18, 9);
		box(paint, WHITE, 0, 35, 18, 1);
		box(glow, mix(LEAF, INK, 0.72), 1, 5, 16, 30);
		speckled(
			room,
			mix(LEAF, INK, 0.45),
			1,
			5,
			16,
			30,
			(u, v) => 0.75 - Math.abs(u - 0.5) - v * 0.4
		);
		box(glow, [70, 46, 40], 1, 32, 16, 3);
		tube(room, LEAF, { x: 2, y: 4, width: 14, height: 1 }, 0.9);
		box(glow, colors.second, 7, 39, 4, 2);
		lamp(room, 9, 20, 48, LEAF, 1.3, 0.18);
		movers.push((ctx, tick) => {
			for (let stem = 0; stem < 4; stem++) {
				const long = [20, 14, 23, 12][stem];
				let x = 5 + stem * 2.4;
				for (let up = 0; up < long; up++) {
					x += (stem - 1.4) * 0.09 + Math.sin(tick * 0.05 + up * 0.25 + stem) * 0.12;
					const at = Math.max(2, Math.min(15, x));
					box(ctx, mix(LEAF, INK, 0.2), at, 31 - up);
					if (up % 4 === 2)
						box(ctx, mix(LEAF, WHITE, 0.3), at + (up % 8 > 4 ? 1 : -2), 30 - up, 2, 1);
				}
				const top = Math.max(2, Math.min(14, x - 1));
				box(ctx, colors.second, top, 30 - long, 3, 2);
				box(ctx, WHITE, top + 1, 30 - long);
			}
		});
	},
	claw(room) {
		const { glow, random, colors, movers } = room;
		shell(room, mix(CORAL, INK, 0.3), GOLD);
		cover(room, INK, 2, 4, 18, 25);
		box(glow, mix(colors.second, INK, 0.7), 3, 5, 16, 23);
		speckled(room, mix(colors.second, WHITE, 0.2), 3, 5, 16, 10, (_, v) => 0.6 - v);
		for (let toy = 0; toy < 11; toy++) {
			const [x, y] = [3 + whole(random, 0, 12), 21 + (toy % 3) * 2];
			const color = pick(random, [LEAF, GOLD, WATER, colors.neon, PAPER]);
			box(glow, color, x, y, 4, 4);
			box(glow, INK, x + 1, y + 1, 2, 1);
		}
		box(room.paint, STEEL, 2, 31, 18, 3);
		box(glow, [230, 50, 60], 5, 30, 2, 2);
		box(glow, LEAF, 12, 32, 3, 1);
		cover(room, INK, 12, 36, 7, 5);
		lamp(room, 11, 14, 42, colors.second, 1.2, 0.14);
		movers.push((ctx, tick) => {
			const step = tick % 90;
			const x = 5 + Math.round(Math.abs(((tick * 0.13) % 20) - 10));
			const down = step < 60 ? 0 : Math.round((1 - Math.abs(step - 75) / 15) * 9);
			box(ctx, STEEL, x + 2, 5, 1, 4 + down);
			box(ctx, WHITE, x, 9 + down, 5, 1);
			for (const u of [0, 4]) box(ctx, WHITE, x + u, 10 + down, 1, 3);
		});
	},
	pod(room) {
		const { paint, glow, colors, movers } = room;
		shell(room, mix(STEEL, WHITE, 0.25), colors.neon);
		cover(room, INK, 3, 4, 16, 31);
		box(glow, mix(colors.neon, INK, 0.7), 4, 5, 14, 29);
		speckled(room, mix(colors.neon, INK, 0.2), 4, 5, 14, 29, (u) => 0.65 - u);
		box(glow, mix(PAPER, INK, 0.2), 8, 9, 6, 6);
		box(glow, PAPER, 9, 8, 4, 1);
		box(glow, INK, 8, 11, 6, 2);
		box(glow, mix(STEEL, INK, 0.3), 6, 16, 10, 13);
		box(glow, mix(STEEL, WHITE, 0.2), 7, 16, 3, 12);
		box(paint, INK, 4, 38, 13, 5);
		lamp(room, 11, 18, 44, colors.neon, 1.2, 0.18);
		movers.push((ctx, tick) => {
			for (let u = 0; u < 11; u++) {
				const beat = (u + tick) % 22;
				box(ctx, LEAF, 5 + u, 40 - (beat === 4 ? 2 : beat === 5 ? -1 : 0));
			}
			const sleep = tick % 40;
			box(ctx, css(WHITE, 1 - sleep / 40), 14 + Math.sin(sleep * 0.2) * 1.5, 12 - sleep / 6, 2, 1);
		});
	},
	crates(room) {
		const { paint, glow, colors, movers } = room;
		const wood = mix(colors.lamp, [120, 90, 60], 0.65);
		box(paint, mix(wood, INK, 0.3), 0, 0, 24, 26);
		for (const y of [0, 12, 25]) box(paint, mix(wood, WHITE, 0.2), 0, y, 24, 1);
		for (const x of [0, 11, 23]) box(paint, mix(wood, INK, 0.65), x, 0, 1, 26);
		box(paint, INK, 0, 13, 24, 1);
		box(glow, PAPER, 3, 3, 6, 5);
		thread(glow, [200, 40, 40], [5, 4], [5, 6]);
		thread(glow, [200, 40, 40], [7, 4], [7, 6]);
		box(glow, GOLD, 14, 17, 7, 4);
		for (const x of [14, 17, 20]) box(glow, INK, x, 17, 1, 4);
		box(glow, INK, 14, 4, 7, 4);
		lamp(room, 17, 6, 16, [255, 60, 60], 0.7, 0.1);
		movers.push((ctx, tick) => {
			for (let digit = 0; digit < 3; digit++)
				box(ctx, [255, 70, 70], 15 + digit * 2, 5 + ((Math.floor(tick / 10) + digit) % 2), 1, 2);
		});
	},
	cat({ colors, movers }) {
		const inks = catInks(colors);
		movers.push((ctx, tick) => {
			stamp(ctx, CAT, inks, 0, 2);
			const flick = tick % 50 < 8 ? tick % 4 < 2 : false;
			box(ctx, inks.o, 16, flick ? 3 : 5, 1, 4);
			if (tick % 70 > 60) box(ctx, LEAF, 3, 5);
			if (Math.floor(tick / 12) % 2) box(ctx, inks.o, 9, 2, 5, 1);
		});
	},
	tips(room) {
		const { glow, colors, movers } = room;
		box(glow, mix(WHITE, colors.neon, 0.5), 0, 0, 9, 1);
		box(glow, mix(colors.neon, INK, 0.55), 1, 1, 7, 11);
		box(glow, mix(WHITE, colors.neon, 0.4), 0, 2, 1, 9);
		box(glow, GOLD, 1, 5, 7, 6);
		for (const [x, y] of [
			[2, 5],
			[5, 7],
			[3, 9],
			[6, 9]
		])
			box(glow, mix(GOLD, WHITE, 0.7), x, y);
		box(glow, PAPER, 2, 7, 5, 2);
		lamp(room, 4, 6, 14, GOLD, 0.6, 0.1);
		movers.push((ctx, tick) => {
			const drop = tick % 80;
			if (drop < 5) box(ctx, GOLD, 4, drop, 1, 1);
			if (tick % 23 < 2) box(ctx, WHITE, 5, 5);
		});
	},
	head({ colors, movers }) {
		const inks = headInks(colors);
		movers.push((ctx, tick) => {
			stamp(ctx, HEAD, inks, 0, 0);
			const wink = tick % 60 < 7;
			box(ctx, colors.second, 4, 5, 1, 1);
			if (wink) box(ctx, colors.second, 7, 5, 2, 1);
			else box(ctx, colors.second, 7, 4, 1, 2);
		});
	}
};
