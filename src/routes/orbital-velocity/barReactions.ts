import type { BarThing } from '$lib/types/ovBars';
import type { Mover, Room } from './barFittings';
import { STEEL } from './barFittings';
import { box, css, INK, mix, stamp, thread, WHITE, type Rgb } from './barPixels';
import { CAT, catInks, COPPER, CORAL, GOLD, HEAD, headInks, LEAF, PAPER, WATER } from './barThings';

interface Reaction {
	/** How many ticks it takes, at ten a second. */
	length: number;
	/** What moves about the thing by itself stops for it. */
	alone?: boolean;
	/** Draws it over the thing, `tick` ticks after the click. It can reach `REACH` pixels past the edges. */
	draw: (...drawn: [...Parameters<Mover>, colors: Room['colors']]) => void;
}

/** How far past a thing's edges its reaction can be drawn. */
export const REACH = 16;

type Ctx = CanvasRenderingContext2D;

const HEART = ['#.#', '###', '.#.'];
const NOTE = ['..##', '..#.', '..#.', '###.', '##..'];
const FACE = ['.####.', '######', '#w##w#', '######', '.####.'];
const WIN = ['#.#.#.#..#', '#.#.#.##.#', '###.#.#.##', '#.#.#.#..#'];
const FISH_AWAY = ['.##.#', '#####', '.##.#'];
/** The fish on the wall, in the parts that move by themselves. */
const CATCH_FRAMES = {
	head: ['...sssss', '.sswksss', 'sssskkss', 'ssssssss', '.wkwksss', '..wwwwss'],
	body: [
		'...aaaaa..',
		'.ssssssss.',
		'ssssssssss',
		'ssssssssss',
		'ssssssssss',
		'wwssssssa.',
		'.wwwaaa...'
	],
	tail: ['...a', '..aa', 'aaaa', 'aaa.', 'aaaa', '..aa']
};
const JAWS = {
	open: ['#.....#', '##...##', 'w##.##w', '.#####.', '..###..'],
	shut: ['..w.w..', '.#####.', '#######', '.#####.', '..###..']
};
const CAT_UP = [
	'...........k.k..k',
	'...........ooo.kk',
	'..ooooooo.ooooook',
	'.ooodoodoookokoo.',
	'oooodoodoooooooo.',
	'ooooooooooooww...',
	'oo.ooooooooow....',
	'o..oo.oo.oo.oo...',
	'...oo.oo.oo.oo...',
	'...ww.ww.ww.ww...'
];

/** Something that comes and goes: 0 to 1 over the first `rise` ticks, and back over the last. */
const swell = (tick: number, length: number, rise: number) =>
	Math.max(0, Math.min(1, tick / rise, (length - tick) / rise));
/** How high something is that was dropped from `height`, with one small bounce. */
function dropped(tick: number, height: number): number {
	const fall = Math.sqrt(height) * 1.4;
	if (tick < fall) return height * (1 - (tick / fall) ** 2);
	const after = (tick - fall) / 4;
	return after < 1 ? 3 * 4 * after * (1 - after) : 0;
}

function puffs(ctx: Ctx, color: Rgb, x: number, y: number, tick: number, count = 5): void {
	for (let puff = 0; puff < count; puff++) {
		const age = tick - puff * 2;
		if (age < 0 || age > 12) continue;
		const size = 1 + Math.floor(age / 3);
		box(
			ctx,
			css(color, 0.7 - age * 0.05),
			x + Math.sin(puff * 2.4) * age * 0.5 - size / 2,
			y - age,
			size,
			size
		);
	}
}

function sparks(ctx: Ctx, color: Rgb, x: number, y: number, age: number, count = 8): void {
	if (age < 0 || age > 7) return;
	for (let spark = 0; spark < count; spark++) {
		const turn = (spark / count) * Math.PI * 2;
		box(
			ctx,
			spark % 2 ? WHITE : color,
			x + Math.cos(turn) * age * 1.5,
			y + Math.sin(turn) * age * 1.3 + age * age * 0.08
		);
	}
}

const floating = (ctx: Ctx, rows: string[], color: Rgb, x: number, y: number, age: number) => {
	if (age >= 0 && age < 14)
		stamp(ctx, rows, { '#': color }, x + Math.sin(age * 0.6) * 1.5, y - age * 0.9);
};

export const REACTIONS: Record<BarThing, Reaction> = {
	still: {
		length: 34,
		draw(ctx, tick, { second }) {
			const drink = mix(second, WHITE, 0.2);
			const hot = tick < 22;
			box(ctx, PAPER, 5, 22, 6, 5);
			box(ctx, [214, 48, 48], 9, 22, 2, 5);
			const swing = hot ? Math.min(3, tick / 3) + (tick % 2) : Math.max(-2, 3 - (tick - 22));
			thread(ctx, [130, 20, 20], [8, 26], [8 + swing, 23]);
			for (let bubble = 0; bubble < 9; bubble++)
				box(ctx, WHITE, 16 + ((bubble * 3) % 5), 37 - ((tick * 1.6 + bubble * 5) % 25));
			if (hot) box(ctx, drink, 16, 20 - Math.min(8, tick / 2), 5, Math.min(8, tick / 2));
			if (tick > 7 && tick < 26) {
				const rattle = tick % 2;
				box(ctx, INK, 4, 5, 6, 3);
				box(ctx, mix(COPPER, WHITE, 0.4), 4 + rattle, 2 - rattle * 2, 6, 3);
				for (const x of [3, 7, 11]) puffs(ctx, WHITE, x, 3, (tick - 7 + x) % 14, 6);
			}
			if (tick > 21) puffs(ctx, drink, 18, 6, tick - 21, 6);
		}
	},
	cooler: {
		length: 32,
		draw(ctx, tick, { neon, second }) {
			const open = swell(tick, 32, 5);
			const gap = Math.round(open * 12);
			box(ctx, mix(neon, WHITE, 0.75), 4, 6, gap, 32);
			box(ctx, mix(neon, INK, 0.3), 4 + gap, 6, 2, 32);
			if (open === 1)
				for (let shelf = 0; shelf < 4; shelf++)
					for (let can = 0; can < 3; can++)
						box(
							ctx,
							[second, GOLD, CORAL, LEAF][(shelf + can) % 4],
							6 + can * 3,
							9 + shelf * 8,
							2,
							4
						);
			puffs(ctx, mix(neon, WHITE, 0.6), 8, 36, tick - 4, 7);
			const age = tick - 7;
			if (age < 0 || age > 20) return;
			const [x, y] = [9 - Math.min(age, 9) * 0.9, 37 - dropped(age, 22)];
			if (age % 4 < 2) box(ctx, second, x, y, 3, 5);
			else box(ctx, second, x - 1, y + 2, 5, 3);
			box(ctx, WHITE, x, y + 2, 3, 1);
			if (age > 9) puffs(ctx, WHITE, x + 1, y, age - 9, 5);
		}
	},
	printer: {
		length: 36,
		draw(ctx, tick, { neon, lamp }) {
			const done = tick > 24;
			box(ctx, mix(lamp, INK, 0.45), 4, 14, 14, 11);
			const pile = Math.min(15, tick * 0.7);
			for (let row = 0; row < pile; row++)
				for (let u = 0; u < 12; u += 1)
					if ((u + row + Math.floor(u / 3)) % 4)
						box(ctx, row % 2 ? GOLD : mix(GOLD, WHITE, 0.4), 5 + u + (row % 2), 26 - row);
			for (let strand = 0; strand < 5; strand++) {
				const long = Math.max(0, Math.min(12, tick * 0.9 - 8 - strand));
				for (let down = 0; down < long; down++)
					box(ctx, GOLD, 6 + strand * 2 + (down % 4 < 2 ? 0 : 1), 27 + down);
			}
			if (!done) {
				const x = 6 + Math.abs(((tick * 3) % 16) - 8);
				box(ctx, STEEL, x, 14, 3, 3);
			}
			for (let part = 0; part < 4; part++)
				box(
					ctx,
					done ? (tick % 4 < 2 ? LEAF : INK) : part <= tick / 6 ? neon : INK,
					4 + part * 3,
					7,
					2,
					2
				);
			if (done) puffs(ctx, WHITE, 11, 12, tick - 24, 6);
		}
	},
	lockers: {
		length: 34,
		draw(ctx, tick, { neon, lamp }) {
			const [x, y] = [13, 2];
			const rattle = tick < 8;
			if (rattle) {
				box(ctx, mix(STEEL, neon, 0.3), x + (tick % 2), y, 10, 13);
				for (const v of [2, 4, 6]) box(ctx, INK, x + 2 + (tick % 2), y + v, 6, 1);
				return;
			}
			const open = swell(tick - 8, 26, 3);
			box(ctx, INK, x, y, 10, 13);
			box(ctx, mix(lamp, INK, 0.6), x + 1, y + 1, 8, 11);
			const peek = Math.round(open * 8);
			box(ctx, LEAF, x + 2, y + 12 - peek, 6, peek);
			box(ctx, mix(LEAF, WHITE, 0.5), x + 3, y + 11 - peek, 4, 1);
			if (peek > 6) {
				box(ctx, INK, x + 2, y + 6, 6, 3);
				const look = tick % 14 < 7 ? 0 : 1;
				if (tick % 11 > 1)
					for (const eye of [3, 6]) box(ctx, WHITE, x + eye + look - 1, y + 7, 1, 1);
			}
			const door = Math.round((1 - open) * 9) + 1;
			box(ctx, mix(STEEL, neon, 0.2), x + 10, y, 5 - Math.ceil(door / 2), 13);
			if (open < 1) box(ctx, mix(STEEL, neon, 0.2), x, y, door, 13);
			sparks(ctx, GOLD, x + 5, y + 6, tick - 8);
		}
	},
	tank: {
		length: 34,
		alone: true,
		draw(ctx, tick) {
			const close = swell(tick, 34, 7);
			[CORAL, GOLD, mix(WATER, WHITE, 0.7)].forEach((color, fish) => {
				const x = 4 + fish * 10;
				const y = 8 + Math.sin(tick * 0.5 + fish) * 0.8;
				if (close < 0.6) {
					const from = [2, 25, 12][fish];
					stamp(ctx, FISH_AWAY, { '#': color }, from + (x - from) * (close / 0.6), y);
					return;
				}
				stamp(ctx, FACE, { '#': color, w: WHITE }, x, y);
				if (tick % 13 > 1) for (const eye of [1, 4]) box(ctx, INK, x + eye, y + 2);
				else box(ctx, color, x, y + 2, 6, 1);
				if (tick % 6 < 3) box(ctx, INK, x + 2, y + 4, 2, 1);
				if (tick > 12) box(ctx, WHITE, x + 3, y - ((tick - 12 + fish * 3) % 8));
			});
			if (tick > 12 && tick < 24) {
				box(ctx, WHITE, 16, -8, 2, 5);
				box(ctx, WHITE, 16, -2, 2, 2);
			}
		}
	},
	darts: {
		length: 26,
		draw(ctx, tick) {
			const throws: [number, number, Rgb][] = [
				[6, 15, CORAL],
				[11, 11, GOLD]
			];
			throws.forEach(([x, y, color], dart) => {
				const age = tick - dart * 8;
				if (age < 0) return;
				const way = Math.max(0, 4 - age) / 4;
				const wobble = age > 4 && age < 9 ? (age % 2 ? 1 : -1) : 0;
				const [u, v] = [x + way * 24, y + way * 14 - Math.sin(way * Math.PI) * 8];
				thread(ctx, WHITE, [u, v], [u + 4, v - 2 + wobble]);
				box(ctx, color, u + 4, v - 4 + wobble, 3, 3);
			});
			sparks(ctx, GOLD, 11, 11, tick - 12, 12);
			if (tick > 13 && tick % 4 < 2) {
				box(ctx, GOLD, 7, 7, 9, 1);
				box(ctx, GOLD, 7, 15, 9, 1);
				box(ctx, GOLD, 7, 7, 1, 9);
				box(ctx, GOLD, 15, 7, 1, 9);
			}
		}
	},
	trophy: {
		length: 40,
		alone: true,
		draw(ctx, tick, { neon, second, wood }) {
			box(ctx, mix(wood, INK, 0.3), 2, 2, 30, 15);
			const beat = Math.floor(tick / 4) % 2;
			const scale = mix(neon, [120, 150, 190], 0.6);
			const inks = { s: mix(scale, INK, 0.1), a: second, w: PAPER, k: INK };
			stamp(ctx, CATCH_FRAMES.body, inks, 11, 4);
			stamp(ctx, CATCH_FRAMES.tail, inks, 20, beat ? 3 : 6);
			stamp(ctx, CATCH_FRAMES.head, inks, 4, beat ? 2 : 4);
			if (beat) box(ctx, [150, 40, 60], 6, 8, 5, 3);
			floating(ctx, NOTE, second, 0, -2, tick % 14);
			floating(ctx, NOTE, neon, 10, 0, (tick + 7) % 14);
			floating(ctx, NOTE, GOLD, 27, -1, (tick + 3) % 14);
		}
	},
	posters: {
		length: 30,
		draw(ctx, tick, { lamp }) {
			const lift = swell(tick, 30, 5);
			const up = Math.round(lift * 14);
			box(ctx, INK, 0, 2, 14, 18);
			if (lift > 0.5) {
				for (let u = 1; u < 13; u++)
					box(ctx, mix(INK, lamp, 0.25), u, 6 + ((u * 5) % 3), 1, 11 - ((u * 7) % 4));
				const look = tick % 12 < 6 ? 0 : 1;
				if (tick % 10 > 1)
					for (const eye of [3, 8]) {
						box(ctx, WHITE, eye, 10, 3, 3);
						box(ctx, INK, eye + 1 + look, 11, 1, 2);
					}
			}
			const sway = Math.round(Math.sin(tick * 0.9));
			box(ctx, mix(PAPER, INK, 0.2), sway * Math.ceil(lift), 2 - up / 2, 14, 18 - up);
			box(ctx, WHITE, sway * Math.ceil(lift), 19 - up * 1.5, 14, 1);
			box(ctx, INK, 3, 4 - up / 2, 8, Math.max(1, 4 - up / 4));
		}
	},
	screen: {
		length: 34,
		alone: true,
		draw(ctx, tick, { neon, second }) {
			box(ctx, [16, 20, 44], 2, 2, 30, 19);
			if (tick < 5 || tick > 30) {
				for (let v = 2; v < 21; v++)
					for (let u = 2; u < 32; u++)
						if ((u * 13 + v * 31 + tick * 17) % 7 < 3)
							box(ctx, mix(INK, WHITE, ((u * 7 + v * 3 + tick * 5) % 10) / 10), u, v);
				return;
			}
			const age = tick - 5;
			const crash = age - 10;
			for (let u = 0; u < 30; u += 2)
				for (let v = 0; v < 2; v++) box(ctx, (u / 2 + v) % 2 ? WHITE : INK, 2 + u, 2 + v * 2, 2, 2);
			for (let u = 0; u < 15; u++)
				box(ctx, [CORAL, neon, GOLD, second][u % 4], 2 + u * 2, 18 - ((u * 5 + age) % 4), 2, 4);
			if (crash < 0) {
				box(ctx, neon, 3 + age * 2, 8, 6, 3);
				box(ctx, GOLD, age * 2, 9, 3, 1);
				box(ctx, CORAL, 29 - age, 9, 5, 3);
			} else {
				const size = Math.min(7, crash);
				for (let v = -size; v <= size; v++)
					for (let u = -size; u <= size; u++) {
						const far = Math.hypot(u, v);
						if (far < size && far > crash - 9)
							box(ctx, far < size * 0.4 ? WHITE : far < size * 0.7 ? GOLD : CORAL, 20 + u, 10 + v);
					}
				sparks(ctx, GOLD, 20, 10, crash - 3, 12);
			}
			for (let star = 0; star < 4 && crash > 4; star++)
				sparks(ctx, second, 3 + star * 9, -4, (tick + star * 3) % 9, 6);
		}
	},
	clocks: {
		length: 34,
		alone: true,
		draw(ctx, tick, { neon, second, lamp }) {
			for (let clock = 0; clock < 3; clock++) {
				const x = 5 + clock * 12;
				const turn = tick * tick * 0.04 * (clock === 1 ? -1 : 1) + clock;
				thread(ctx, WHITE, [x, 5], [x + Math.sin(turn) * 3.6, 5 - Math.cos(turn) * 3.6]);
				thread(ctx, lamp, [x, 5], [x + Math.sin(turn / 6) * 2.4, 5 - Math.cos(turn / 6) * 2.4]);
			}
			const out = swell(tick - 8, 22, 3);
			if (!out) return;
			const call = tick % 6 < 3 ? 1 : 0;
			const y = 5 - Math.round(out * 11) - call;
			for (let coil = 0; coil < 5 - y; coil++)
				box(ctx, STEEL, 16 + (coil % 2) * 2, y + 5 + coil, 2, 1);
			box(ctx, GOLD, 13, y, 8, 5);
			box(ctx, mix(GOLD, INK, 0.3), 17, y + 2, 5, 2);
			box(ctx, INK, 14, y + 1);
			box(ctx, second, 10, y + 2, 3, 1);
			if (call) box(ctx, second, 10, y + 4, 3, 1);
			if (call) for (const side of [6, 26]) box(ctx, neon, side, y, 2, 1);
		}
	},
	arcade: {
		length: 36,
		alone: true,
		draw(ctx, tick, { neon, second }) {
			box(ctx, [12, 16, 40], 3, 12, 14, 12);
			box(ctx, [230, 50, 60], 4 + (Math.floor(tick / 2) % 3), 25, 2, 2);
			for (const [x, color] of [
				[10, neon],
				[13, GOLD]
			] as [number, Rgb][])
				if ((tick + x) % 4 < 2) box(ctx, WHITE, x, 28, 2, 1);
				else box(ctx, color, x, 27, 2, 2);
			if (tick < 18) {
				const ship = 9 + Math.round(Math.sin(tick * 0.9) * 5);
				box(ctx, WHITE, ship, 22, 3, 1);
				for (let shot = 0; shot < 3; shot++)
					box(ctx, GOLD, ship + 1, 21 - ((tick * 2 + shot * 3) % 9));
				for (let foe = 0; foe < 8; foe++) {
					const age = tick - 2 - foe * 2;
					const [x, y] = [4 + (foe % 4) * 3, 13 + Math.floor(foe / 4) * 3];
					if (age < 0) box(ctx, foe < 4 ? LEAF : second, x, y, 2, 1);
					else if (age < 3) box(ctx, age % 2 ? WHITE : CORAL, x - 1, y - 1, 4, 3);
				}
				return;
			}
			const color = [neon, second, GOLD, WHITE][Math.floor(tick / 2) % 4];
			stamp(ctx, WIN, { '#': color }, 4, 14);
			for (let u = 0; u < 7; u++) box(ctx, u % 2 === tick % 2 ? color : INK, 3 + u * 2, 21, 2, 2);
			box(ctx, tick % 4 < 2 ? WHITE : second, 3, 4, 14, 5);
			for (let burst = 0; burst < 3; burst++)
				sparks(ctx, color, 2 + burst * 8, -3, (tick - 18 + burst * 3) % 9, 8);
		}
	},
	vending: {
		length: 38,
		alone: true,
		draw(ctx, tick, { lamp }) {
			const back = mix(lamp, INK, 0.62);
			const shake = tick < 14 ? (tick % 2 ? 1 : -1) : 0;
			if (tick < 14) {
				box(ctx, CORAL, 7 + shake * 2, 23, 3, 4);
				box(ctx, WHITE, 1, 6 + (tick % 5), 1, 4);
				box(ctx, WHITE, 20, 12 + (tick % 5), 1, 4);
				return;
			}
			box(ctx, back, 6, 23, 5, 5);
			const age = tick - 14;
			const y = 34 - dropped(age, 11);
			if (age < 12) box(ctx, CORAL, 7, Math.min(y, 30), 3, 4);
			if (age > 5) {
				box(ctx, INK, 4, 36, 10, 5);
				const out = Math.min(5, age - 5);
				box(ctx, CORAL, 6, 41 - out, 6, out);
				box(ctx, GOLD, 7, 42 - out, 4, 1);
				if (age < 12) box(ctx, STEEL, 4, 34, 10, 1);
			}
			sparks(ctx, GOLD, 9, 37, age - 8, 10);
			box(ctx, tick % 4 < 2 ? LEAF : INK, 16, 8, 4, 6);
		}
	},
	plant: {
		length: 40,
		draw(ctx, tick, { second }) {
			const up = swell(tick, 40, 9);
			const top = 6 - Math.round(up * 14);
			for (let y = 32; y > top + 4; y--) {
				const x = 9 + Math.sin(y * 0.28 + tick * 0.25) * 2 * up;
				box(ctx, mix(LEAF, INK, 0.1), x, y, 2, 1);
				if (y % 6 === 0) box(ctx, mix(LEAF, WHITE, 0.3), x + (y % 12 ? 2 : -3), y, 3, 1);
			}
			const fly = tick - 6;
			const bite = tick > 19;
			const x = 6 + Math.round(Math.sin(tick * 0.3) * 2 * up);
			if (fly > 0 && !bite) {
				const near = Math.max(0, 1 - fly / 13);
				const [u, v] = [
					x + 3 + Math.sin(fly * 1.1) * (2 + near * 9),
					top - 1 + Math.cos(fly * 1.7) * 3 * near
				];
				box(ctx, INK, u, v, 2, 1);
				box(ctx, WHITE, u + (tick % 2), v - 1);
			}
			const chew = bite && tick < 32 ? tick % 4 < 2 : bite;
			stamp(ctx, bite && chew ? JAWS.shut : JAWS.open, { '#': second, w: WHITE }, x, top);
			sparks(ctx, second, x + 3, top + 1, tick - 20, 8);
			if (tick > 31) box(ctx, LEAF, x + 7, top - 2 - (tick - 31) / 2, 2, 1);
		}
	},
	claw: {
		length: 42,
		alone: true,
		draw(ctx, tick) {
			const down = Math.min(9, tick);
			const lift = Math.max(0, Math.min(9, tick - 14));
			const across = Math.max(0, Math.min(8, tick - 24));
			const slipped = tick > 31;
			const [x, y] = [5 + across, 10 + down - lift];
			box(ctx, STEEL, x + 2, 5, 1, y - 4);
			box(ctx, WHITE, x - (tick < 12 || slipped ? 1 : 0), y, tick < 12 || slipped ? 7 : 5, 1);
			for (const u of tick < 12 || slipped ? [-1, 5] : [0, 4]) box(ctx, WHITE, x + u, y + 1, 1, 3);
			const toy = (u: number, v: number) => {
				box(ctx, GOLD, u, v, 4, 4);
				box(ctx, INK, u + 1, v + 1, 2, 1);
				box(ctx, [230, 50, 60], u, v - 1, 4, 1);
			};
			if (tick >= 12) {
				if (!slipped) toy(x + 1, y + 2 + (tick > 27 ? tick % 2 : 0));
				else toy(14, 23 - dropped(tick - 31, 10));
			}
			if (tick % 4 < 2) box(ctx, slipped ? [230, 50, 60] : LEAF, 12, 32, 3, 1);
			box(ctx, [230, 50, 60], 4 + (Math.floor(tick / 3) % 3), 30, 2, 2);
		}
	},
	pod: {
		length: 36,
		alone: true,
		draw(ctx, tick, { neon }) {
			const awake = tick > 5 && tick < 28;
			const alarm = awake && tick % 6 < 3;
			if (alarm) box(ctx, [235, 60, 60], 4, 1, 14, 2);
			for (let u = 0; u < 11; u++)
				box(ctx, awake ? CORAL : LEAF, 5 + u, 40 + (awake ? [0, -2, 2, 1][(u + tick) % 4] : 0));
			if (!awake) return;
			box(ctx, INK, 8, 10, 6, 4);
			const look = Math.round(Math.sin((tick - 6) * 0.5));
			if (tick % 9 > 0)
				for (const eye of [9, 12]) {
					box(ctx, WHITE, eye, 11, 2, 2);
					box(ctx, neon, eye + (look > 0 ? 1 : 0), 11 + (look < 0 ? 1 : 0));
				}
			box(ctx, PAPER, 15, 17 - (tick % 4 < 2 ? 2 : 0), 3, 4);
			for (const x of [2, 20]) puffs(ctx, WHITE, x, 34, (tick - 6) % 16, 5);
			box(ctx, WHITE, 10, -8, 2, 5);
			box(ctx, WHITE, 10, -2, 2, 2);
		}
	},
	crates: {
		length: 40,
		alone: true,
		draw(ctx, tick, { second }) {
			box(ctx, INK, 14, 4, 7, 4);
			for (let digit = 0; digit < 3; digit++)
				if (tick < 10 || tick % 4 < 2)
					box(ctx, [255, 70, 70], 15 + digit * 2, 5, 1, tick < 10 ? 1 + (tick % 2) : 2);
			if (tick < 10) return;
			const up = swell(tick - 10, 30, 4);
			const rise = Math.round(up * 13);
			for (const [x, bend] of [
				[4, 0],
				[17, 2]
			])
				for (let y = 0; y < rise; y++) {
					const u = x + Math.sin(y * 0.4 + tick * 0.5 + bend) * 2;
					box(ctx, mix(second, INK, 0.15), u, -y, y > rise - 4 ? 2 : 3, 1);
					if (y % 3 === 0) box(ctx, mix(second, WHITE, 0.6), u, -y);
				}
			box(ctx, INK, 7, -rise / 2, 9, rise / 2);
			if (up > 0.7 && tick % 12 > 1)
				for (const eye of [8, 12]) {
					box(ctx, GOLD, eye, -5, 3, 3);
					box(ctx, INK, eye + 1, -5, 1, 3);
				}
			box(ctx, mix(PAPER, INK, 0.45), 0, -rise / 2 - 2, 24, 2);
			sparks(ctx, GOLD, 12, -2, tick - 10, 10);
		}
	},
	cat: {
		length: 36,
		alone: true,
		draw(ctx, tick, colors) {
			const inks = catInks(colors);
			if (tick < 4 || tick > 32) {
				stamp(ctx, CAT, inks, 0, 2);
				box(ctx, LEAF, 1, 5);
				box(ctx, LEAF, 3, 5);
				return;
			}
			const hop = tick < 9 ? Math.round(Math.sin(((tick - 4) / 5) * Math.PI) * 6) : 0;
			stamp(ctx, CAT_UP, inks, 0, -hop);
			const wag = Math.round(Math.sin(tick * 0.8) * 2);
			thread(ctx, inks.o, [0, 4 - hop], [-2 + wag, -3 - hop]);
			if (tick % 9 > 1) for (const eye of [11, 13]) box(ctx, LEAF, eye, 3 - hop);
			floating(ctx, HEART, [255, 90, 120], 11, -5, tick - 12);
			floating(ctx, HEART, [255, 90, 120], 16, -3, tick - 19);
		}
	},
	tips: {
		length: 26,
		alone: true,
		draw(ctx, tick) {
			for (let coin = 0; coin < 3; coin++) {
				const age = tick - coin * 5;
				if (age < 0 || age > 5) continue;
				const y = -14 + age * 3.4;
				box(ctx, GOLD, 3 + (age % 2), y, age % 2 ? 1 : 3, 3);
				box(ctx, WHITE, 4, y);
			}
			if (tick > 5) box(ctx, GOLD, 1, 3, 7, 2);
			if (tick > 4 && tick < 18 && tick % 5 < 2)
				for (const side of [-2, 10]) box(ctx, WHITE, side, 3 + (tick % 3), 1, 4);
			sparks(ctx, GOLD, 4, 1, tick - 15, 12);
		}
	},
	head: {
		length: 34,
		alone: true,
		draw(ctx, tick, colors) {
			const inks = headInks(colors);
			const up = swell(tick, 34, 5);
			const bob = Math.round(up * 9 + Math.sin(tick * 0.8) * 2 * up);
			box(ctx, INK, 3, 10, 6, 2);
			for (let coil = 0; coil < bob; coil++) box(ctx, STEEL, 4 + (coil % 2) * 2, 10 - coil, 3, 1);
			const turned = up === 1 && tick % 12 < 5;
			const lean = Math.round(Math.sin(tick * 0.6) * 2 * up);
			stamp(ctx, HEAD.slice(0, 10), inks, lean, -bob);
			if (turned) box(ctx, inks.M, 3 + lean, 4 - bob, 6, 3);
			else for (const eye of [3, 6]) stamp(ctx, HEART, { '#': colors.second }, eye + lean, 4 - bob);
			if (tick % 4 < 2) box(ctx, INK, 4 + lean, 8 - bob, 4, 1);
		}
	}
};
