import { seededRandom } from '$lib/orbitalVelocity/random';
import {
	ball,
	box,
	cutout,
	drum,
	floor,
	hoop,
	join,
	lathe,
	put,
	rod,
	sheet,
	tube,
	type Paint,
	type Point,
	type Shape
} from '$lib/orbitalVelocity/radioShapes';
import type { ShipClassId, StationClassId } from '$lib/types/orbitalVelocity';

/** One of the game's own ships, with its nose along z. It's about 2 long. */
export interface SceneShip {
	ship: ShipClassId;
	accent: Point;
	/** How bright its own colors are. */
	dim?: number;
}

/** One of the game's own stations. It's about 2 tall. */
export interface SceneStation {
	station: StationClassId;
}

export interface ScenePiece {
	shape: Shape | SceneShip | SceneStation;
	/** Where it is after some seconds, for what moves or is a ship. */
	move?: (time: number) => { at?: Point; turn?: Point; size?: number };
}

/** A soft round light, `size` across. */
export interface Glow {
	at: Point;
	size: number;
	color: Point;
}

export interface RadioScene {
	eye: Point;
	look: Point;
	/** Half of what's in view from top to bottom, for each unit away from the eye. */
	tall: number;
	/** How far the camera swings to each side, in radians. */
	drift: number;
	back: { top: Point; low: Point; gas?: Point };
	/** The light from above and from below. */
	sky: Point;
	ground: Point;
	/** Three at most. `reach` is how far away one still lights things well. */
	lamps: { at: Point; color: Point; reach: number; beat?: 1 | 2 | 3 }[];
	/** How bright things that follow beats 1 to 3 are. */
	beats?: (time: number) => number[];
	pieces: () => ScenePiece[];
	/** Lights behind everything. */
	stars?: (time: number) => Glow[];
	glows?: (time: number) => Glow[];
}

const TAU = Math.PI * 2;
const QUARTER = Math.PI / 2;

const METAL: Paint = { color: [0.3, 0.32, 0.35], gloss: 0.7 };
const STEEL: Paint = { color: [0.12, 0.13, 0.15], gloss: 0.6 };
const BLACK: Paint = { color: [0.015, 0.016, 0.02], gloss: 0.5 };
const WOOD: Paint = { color: [0.2, 0.09, 0.035], gloss: 0.3 };
const DARK_WOOD: Paint = { color: [0.075, 0.03, 0.014], gloss: 0.5 };
const PAPER: Paint = { color: [0.75, 0.7, 0.58], gloss: 0.05 };

const range = (count: number) => Array.from({ length: count }, (_, i) => i);
const scaled = (color: Point, by: number): Point => [color[0] * by, color[1] * by, color[2] * by];

/** A sky of stars far behind the scene, which `pass` moves to the left. */
function starfield(count: number, seed: number, pass = 0) {
	const random = seededRandom(seed);
	const stars = range(count).map(() => ({
		x: random() * 80 - 40,
		y: random() * 34 - 17,
		size: 0.09 + random() ** 4 * 0.3,
		color: scaled([0.7 + random() * 0.3, 0.8, 0.75 + random() * 0.25], 0.3 + random() * 0.7),
		pace: 0.6 + random() * 0.8
	}));
	return (time: number): Glow[] =>
		stars.map(({ x, y, size, color, pace }) => ({
			at: [((((x + 40 - time * pass * pace) % 80) + 80) % 80) - 40, y, -30],
			size,
			color
		}));
}

/** Goes from 1 to 0 after every beat. */
const beatOf = (time: number, every: number, fade = 4) =>
	Math.exp((-(((time % every) + every) % every) / every) * fade);

/** An ellipsoid. */
const egg = (w: number, h: number, d: number, paint: Paint, detail = 20): Shape =>
	sheet(
		(u, v) => [
			Math.cos(u * TAU) * Math.sin(v * Math.PI) * w,
			Math.cos(v * Math.PI) * h,
			Math.sin(u * TAU) * Math.sin(v * Math.PI) * d
		],
		detail,
		Math.ceil(detail / 2),
		paint
	);

const mug = (paint: Paint, drink: Point): Shape =>
	join(
		lathe(
			[
				[0, 0],
				[0.085, 0],
				[0.095, 0.02],
				[0.095, 0.2],
				[0.08, 0.2],
				[0.08, 0.16],
				[0, 0.16]
			],
			paint,
			24
		),
		put(drum(0.08, 0.01, { color: drink, gloss: 0.9 }, 20), [0, 0.165, 0]),
		put(hoop(0.055, 0.014, paint), [0.115, 0.1, 0])
	);

/** Steam that rises from a point and thins out. */
const steam = ([x, y, z]: Point, time: number): Glow[] =>
	range(9).map((i) => {
		const age = (time * 0.16 + i / 9) % 1;
		return {
			at: [x + Math.sin(age * 7 + i * 2) * 0.05 * age, y + age * 0.55, z],
			size: 0.09 + age * 0.2,
			color: scaled([0.16, 0.14, 0.15], Math.sin(age * Math.PI) * 0.6)
		};
	});

/** A chrome microphone on a stand, 1.4 high. */
const microphone = (): Shape =>
	join(
		put(
			lathe(
				[
					[0, 0],
					[0.2, 0],
					[0.2, 0.02],
					[0.05, 0.05],
					[0, 0.05]
				],
				STEEL
			),
			[0, 0, 0]
		),
		rod([0, 0.03, 0], [0, 1.18, 0], 0.016, METAL),
		put(
			join(
				lathe(
					[
						[0, -0.13],
						[0.06, -0.12],
						[0.08, -0.05],
						[0.08, 0.06],
						[0.055, 0.12],
						[0, 0.135]
					],
					{ color: [0.6, 0.6, 0.62], gloss: 1 },
					24
				),
				...range(5).map((i) =>
					put(hoop(0.083, 0.007, STEEL), [0, i * 0.03 - 0.03, 0], [QUARTER, 0, 0])
				),
				put(hoop(0.115, 0.01, METAL), [0, 0, 0])
			),
			[0, 1.3, 0],
			[0.2, 0, 0]
		)
	);

const scan: RadioScene = {
	eye: [0.9, 1.5, 5.2],
	look: [0, 0.85, 0],
	tall: 0.26,
	drift: 0.2,
	back: { top: [0.006, 0.014, 0.022], low: [0.02, 0.05, 0.065] },
	sky: [0.1, 0.17, 0.22],
	ground: [0.05, 0.035, 0.02],
	lamps: [
		{ at: [2.5, 3.2, 3], color: [1.1, 0.9, 0.7], reach: 5 },
		{ at: [0.4, 0.9, 1.3], color: [1.5, 0.75, 0.2], reach: 1 },
		{ at: [-3, 2, -1.5], color: [0.3, 1.1, 1.6], reach: 4 }
	],
	pieces: () => {
		const shell: Paint = { color: [0.03, 0.2, 0.2], gloss: 0.6 };
		const trim: Paint = { color: [0.65, 0.55, 0.38], gloss: 0.6 };
		const lit: Paint = { color: [1, 0.55, 0.14], glow: 1.1, gloss: 0.3 };
		const mark: Paint = { color: [0.12, 0.04, 0.01], glow: 0.2 };
		const knob = put(
			join(
				drum(0.17, 0.14, trim),
				drum(0.13, 0.2, STEEL),
				put(box(0.025, 0.02, 0.12, trim, 0.004), [0, 0.105, -0.05])
			),
			[0, 0, 0],
			[QUARTER, 0, 0]
		);
		return [
			{
				shape: join(
					floor(26, 9, { color: [0.13, 0.07, 0.035], gloss: 0.12 }, [[0, 0, 1.7]], 0.9),
					put(box(2.7, 1.45, 0.85, shell, 0.12), [0, 0.86, 0]),
					put(box(2.5, 1.25, 0.08, trim, 0.05), [0, 0.86, 0.42]),
					put(box(2.42, 1.17, 0.09, shell, 0.05), [0, 0.86, 0.43]),
					...[-1, 1].map((side) => put(box(0.35, 0.16, 0.7, BLACK), [side * 0.95, 0.08, 0])),
					put(drum(0.5, 0.06, trim, 40), [-0.65, 0.86, 0.48], [QUARTER, 0, 0]),
					put(drum(0.44, 0.08, BLACK, 40), [-0.65, 0.86, 0.485], [QUARTER, 0, 0]),
					...range(7).map((i) => {
						const y = (i - 3) * 0.12;
						const across = Math.sqrt(0.43 ** 2 - y ** 2) * 2;
						return put(box(across, 0.045, 0.05, METAL, 0.012), [-0.65, 0.86 + y, 0.53]);
					})
				)
			},
			{
				shape: join(
					put(box(1.22, 0.5, 0.05, trim, 0.03), [0.56, 1.1, 0.47]),
					put(box(1.12, 0.4, 0.04, lit, 0.02), [0.56, 1.1, 0.49]),
					...range(23).map((i) => {
						const long = i % 5 === 1 ? 0.12 : 0.06;
						return put(box(0.012, long, 0.01, mark, 0.002), [
							0.07 + i * 0.045,
							1.24 - long / 2,
							0.515
						]);
					}),
					put(box(1, 0.012, 0.01, mark, 0.002), [0.56, 1.02, 0.515]),
					put(knob, [0.25, 0.56, 0.52], [0, 0, 0.7]),
					put(knob, [0.88, 0.56, 0.52], [0, 0, -0.9]),
					put(ball(0.035, { color: [1, 0.1, 0.05], glow: 2.5, beat: 1 }, 12), [0.565, 0.56, 0.5]),
					tube(
						(at) => [Math.cos((1 - at) * Math.PI), 1.5 + Math.sin(at * Math.PI) ** 0.5 * 0.42, 0],
						0.05,
						trim,
						40
					),
					rod([1.15, 1.55, -0.3], [1.85, 3, -0.5], 0.016, METAL),
					put(ball(0.04, METAL, 12), [1.85, 3, -0.5])
				)
			},
			{
				shape: box(0.022, 0.38, 0.02, { color: [1, 0.05, 0.02], glow: 1.4 }, 0.004),
				move: (time) => ({ at: [0.56 + Math.sin(time * 0.55) * 0.49, 1.1, 0.525] })
			}
		];
	},
	beats: (time) => [0.4 + 0.6 * beatOf(time, 1.4)],
	glows: (time) => [
		{ at: [0.56, 1.1, 0.7], size: 2.4, color: [0.13, 0.06, 0.012] },
		{
			at: [0.56 + Math.sin(time * 0.55) * 0.49, 1.1, 0.56],
			size: 0.5,
			color: [0.35, 0.06, 0.02]
		}
	]
};

const broadside: RadioScene = {
	eye: [2.25, 0.95, 3],
	look: [0, 0.22, 0],
	tall: 0.26,
	drift: 0.24,
	back: { top: [0.035, 0.004, 0.006], low: [0.07, 0.012, 0.006], gas: [0.3, 0.025, 0.01] },
	sky: [0.4, 0.12, 0.09],
	ground: [0.16, 0.02, 0.02],
	lamps: [
		{ at: [4, 3, 3], color: [5, 3, 2], reach: 6 },
		{ at: [-4, 0.5, -3], color: [2.6, 0.25, 0.08], reach: 5 },
		{ at: [0, 1.15, -0.25], color: [2, 0.1, 0.05], reach: 0.6, beat: 1 }
	],
	stars: starfield(90, 11),
	pieces: () => {
		const bob = (time: number): Point => [0, Math.sin(time * 0.5) * 0.05, 0];
		const roll = (time: number): Point => [0, 0.35, Math.sin(time * 0.4) * 0.05];
		const wing = (x: number, y: number, z: number, own: number) => (time: number) => ({
			at: [
				x + Math.sin(time * 0.3 + own) * 0.08,
				y + Math.sin(time * 0.6 + own) * 0.06,
				z + Math.cos(time * 0.25 + own) * 0.12
			] as Point,
			turn: [0, 0.35, Math.sin(time * 0.5 + own) * 0.18] as Point,
			size: 0.34
		});
		const accent: Point = [0.4, 0.02, 0.015];
		const mast = join(
			rod([0, 0, 0], [0, 1.1, 0], 0.014, METAL),
			rod([-0.16, 0.75, 0], [0.16, 0.75, 0], 0.01, METAL),
			rod([-0.1, 0.92, 0], [0.1, 0.92, 0], 0.008, METAL),
			...[-1, 1].map((side) => rod([side * 0.16, 0.75, 0], [0, 0.1, side * 0.3], 0.004, STEEL)),
			put(ball(0.03, { color: [1, 0.06, 0.03], glow: 4, beat: 1 }, 12), [0, 1.12, 0]),
			put(
				sheet(
					(u, v) => [0, 0.62 - v * 0.24 + u * 0.02, -u * 0.42 + Math.sin(u * 9) * 0.004],
					12,
					4,
					{ color: [0.02, 0.02, 0.022], gloss: 0.1 }
				),
				[0, 0.42, 0]
			),
			// The skull on the flag, seen from both sides.
			...[-1, 1].map((side) =>
				join(
					put(
						ball(0.052, { color: [0.8, 0.76, 0.66], glow: 0.25 }, 12),
						[side * 0.004, 0.94, -0.2],
						[0, 0, 0]
					),
					put(
						box(0.05, 0.035, 0.05, { color: [0.8, 0.76, 0.66], glow: 0.25 }, 0.01),
						[0, 0.885, -0.2]
					),
					...[-0.022, 0.022].map((z) => put(ball(0.016, BLACK, 8), [side * 0.05, 0.94, z - 0.2]))
				)
			)
		);
		return [
			{
				shape: { station: 'relay' },
				move: () => ({ at: [-0.7, 0.35, -2.6], turn: [0, 0.6, 0], size: 1.5 })
			},
			{ shape: rod([0, 0, -0.1], [-0.65, 0.05, -2.6], 0.035, STEEL) },
			{
				shape: { ship: 'blockade-runner', accent, dim: 0.75 },
				move: (time) => ({ at: bob(time), turn: roll(time), size: 1.15 })
			},
			{
				shape: mast,
				move: (time) => ({ at: bob(time), turn: roll(time) })
			},
			{ shape: { ship: 'fighter', accent, dim: 0.75 }, move: wing(1, -0.12, 0.35, 1) },
			{ shape: { ship: 'heavy-fighter', accent, dim: 0.75 }, move: wing(-1.35, 0.5, -0.5, 3) }
		];
	},
	beats: (time) => [beatOf(time, 1.6, 6)],
	glows: (time) => [
		{
			at: [0, 1.12 + Math.sin(time * 0.5) * 0.05, 0],
			size: 0.9,
			color: scaled([1, 0.08, 0.03], beatOf(time, 1.6, 6))
		}
	]
};

const orbRebel: RadioScene = {
	eye: [1.1, 1.9, 5.4],
	look: [0, 0.95, 0],
	tall: 0.27,
	drift: 0.14,
	back: { top: [0.004, 0.003, 0.003], low: [0.012, 0.008, 0.006] },
	sky: [0.075, 0.065, 0.065],
	ground: [0.035, 0.022, 0.014],
	lamps: [
		{ at: [1.6, 1.8, 0.8], color: [3.2, 1.8, 0.75], reach: 1.9, beat: 1 },
		{ at: [-4, 1.6, 1.5], color: [0.25, 0.4, 0.75], reach: 3 },
		{ at: [0.35, 2.4, 0.1], color: [1.3, 0.85, 0.45], reach: 1.6 }
	],
	pieces: () => {
		const pine: Paint = { color: [0.36, 0.19, 0.08], gloss: 0.1 };
		const nail: Paint = { color: [0.2, 0.2, 0.2], gloss: 0.6 };
		const cartridge = (label: Point): Shape =>
			join(
				box(0.36, 0.34, 0.07, { color: [0.24, 0.24, 0.27], gloss: 0.3 }, 0.015),
				put(box(0.26, 0.2, 0.012, { color: label, gloss: 0.5 }, 0.004), [0, 0.03, 0.036]),
				put(box(0.18, 0.05, 0.014, PAPER, 0.004), [0, 0.07, 0.038]),
				put(box(0.24, 0.04, 0.05, { color: [0.5, 0.36, 0.1], gloss: 0.8 }, 0.004), [0, -0.18, 0]),
				...[-1, 1].map((side) => put(box(0.02, 0.24, 0.08, STEEL, 0.004), [side * 0.155, 0.02, 0]))
			);
		const [red, blue, green, yellow, purple]: Point[] = [
			[0.65, 0.06, 0.04],
			[0.05, 0.2, 0.62],
			[0.07, 0.42, 0.14],
			[0.75, 0.48, 0.05],
			[0.35, 0.08, 0.5]
		];
		const wall = (w: number, turn: number, at: Point) =>
			put(
				join(
					...range(4).map((i) =>
						put(box(w, 0.21, 0.05, pine, 0.012), [0, 0.13 + i * 0.235, i % 2 ? 0.006 : -0.004])
					),
					...[-1, 1].flatMap((side) => [
						put(box(0.12, 0.98, 0.05, pine, 0.012), [side * (w / 2 - 0.08), 0.49, 0.05]),
						...range(4).map((i) =>
							put(ball(0.014, nail, 6), [side * (w / 2 - 0.08), 0.13 + i * 0.235, 0.078])
						)
					])
				),
				at,
				[0, turn, 0]
			);
		const crate = join(
			wall(1.6, 0, [0, 0, 0.5]),
			wall(1.6, Math.PI, [0, 0, -0.5]),
			wall(1, QUARTER, [0.77, 0, 0]),
			wall(1, -QUARTER, [-0.77, 0, 0]),
			put(box(1.55, 0.1, 1, { color: [0.05, 0.03, 0.02] }), [0, 0.55, 0]),
			// A label without a word on it that anyone could read from here.
			put(box(0.6, 0.27, 0.01, PAPER, 0.003), [0.05, 0.6, 0.535], [0, 0, -0.05]),
			...range(3).map((i) =>
				put(
					box([0.42, 0.46, 0.3][i], 0.035, 0.01, BLACK, 0.002),
					[0.05, 0.67 - i * 0.07, 0.543],
					[0, 0, -0.05]
				)
			),
			put(
				join(
					...range(4).map((i) => put(box(1.66, 0.05, 0.23, pine, 0.012), [0, 0, i * 0.25 - 0.375])),
					...[-0.55, 0.55].map((x) => put(box(0.1, 0.05, 1, pine, 0.012), [x, 0.05, 0]))
				),
				[-1.2, 0.5, 0.05],
				[0, 0.12, 1.12]
			)
		);
		const pad = join(
			box(0.42, 0.07, 0.2, { color: [0.5, 0.5, 0.48], gloss: 0.3 }, 0.03),
			put(box(0.12, 0.03, 0.035, BLACK, 0.006), [-0.12, 0.045, 0]),
			put(box(0.035, 0.03, 0.12, BLACK, 0.006), [-0.12, 0.045, 0]),
			...[0.08, 0.15].map((x) =>
				put(drum(0.027, 0.03, { color: red, gloss: 0.6 }, 12), [x, 0.045, 0.02])
			)
		);
		const machine = join(
			box(0.95, 0.18, 0.66, { color: [0.45, 0.44, 0.41], gloss: 0.3 }, 0.03),
			put(box(0.95, 0.06, 0.67, STEEL, 0.015), [0, -0.03, 0]),
			put(box(0.5, 0.05, 0.16, BLACK, 0.01), [0, 0.085, -0.06]),
			put(cartridge(yellow), [0, 0.24, -0.06]),
			...[-0.32, -0.2].map((x) =>
				put(box(0.09, 0.035, 0.05, { color: red, gloss: 0.4 }, 0.01), [x, 0.1, 0.24])
			),
			...[0.18, 0.33].map((x) => put(box(0.1, 0.06, 0.02, BLACK, 0.005), [x, 0.03, 0.335]))
		);
		const heap = join(
			...[red, green, blue, purple, yellow, red].map((label, i) =>
				put(
					cartridge(label),
					[-0.55 + i * 0.21, 0.86 + (i % 3) * 0.07, -0.1 + (i % 2) * 0.22],
					[-0.35 + (i % 3) * 0.25, i * 0.5 - 1.2, (i % 4) * 0.3 - 0.4]
				)
			),
			put(cartridge(blue), [-0.45, 0.05, 1], [-1.5, 0, 0.5]),
			put(cartridge(green), [-0.02, 0.06, 1.25], [-1.5, 0, -0.35]),
			put(cartridge(red), [-0.22, 0.13, 1.08], [-1.35, 0.1, 1.1]),
			put(cartridge(purple), [1.75, 0.05, 1.25], [-1.52, 0, 0.8]),
			put(machine, [1.35, 0.1, 0.55], [0, -0.3, 0]),
			put(pad, [0.65, 0.05, 1.3], [0, 0.4, 0]),
			tube(
				(at) => [0.8 + at * 0.6, 0.03, 1.2 - at * 0.38 + Math.sin(at * 9) * 0.12],
				0.014,
				BLACK,
				30,
				6
			)
		);
		const canvas: Paint = { color: [0.42, 0.38, 0.3], gloss: 0.03 };
		const ink: Paint = { color: [0.03, 0.22, 0.62], glow: 0.12, gloss: 0.1 };
		const pale: Paint = { color: [0.3, 0.62, 0.85], glow: 0.12, gloss: 0.1 };
		const daub = (radius: number, wobble: number, paint: Paint) =>
			cutout(
				range(28).map((i): [number, number] => {
					const angle = (i / 28) * TAU;
					const out =
						radius * (1 + Math.sin(angle * 5 + wobble) * 0.025 + Math.sin(angle * 9) * 0.015);
					return [Math.cos(angle) * out, Math.sin(angle) * out];
				}),
				0.012,
				paint
			);
		const banner = join(
			sheet(
				(u, v) => [
					(u - 0.5) * 2.3,
					(0.5 - v) * 1.15 - Math.sin(u * Math.PI) * 0.07 * (1 - v * 0.6),
					Math.sin(u * 17) * 0.012 * v
				],
				60,
				6,
				canvas
			),
			put(daub(0.36, 1, ink), [0, -0.05, 0.03]),
			put(daub(0.14, 3, pale), [-0.12, 0.08, 0.045]),
			...[-1, 1].map((side) =>
				put(box(0.3, 0.075, 0.012, ink, 0.004), [side * 0.66, -0.04, 0.03], [0, 0, side * 0.05])
			)
		);
		const backWall = join(
			put(box(26, 4, 0.1, { color: [0.075, 0.082, 0.095], gloss: 0.4 }), [0, 2, -1.5]),
			...range(12).map((i) => put(box(0.09, 4, 0.08, STEEL, 0.02), [i * 1.9 - 11.3, 2, -1.42])),
			...[0.62, 0.74].map((y) => rod([-13, y, -1.36], [13, y, -1.36], 0.035, METAL)),
			...[-1, 1].map((side) =>
				rod([side * 1.12, 2.3, -1.34], [side * 1.2, 2.75, -1.42], 0.008, PAPER)
			)
		);
		return [
			{
				shape: join(
					floor(
						26,
						9,
						{ color: [0.17, 0.09, 0.045], gloss: 0.15 },
						[
							[0, 0, 1.1],
							[1.35, 0.55, 0.6],
							[-1.3, 0, 0.6],
							[-0.2, 1.1, 0.4]
						],
						0.32
					),
					backWall,
					put(banner, [0, 1.76, -1.33], [0, 0, -0.025])
				)
			},
			{ shape: join(crate, heap) },
			{
				shape: join(
					put(microphone(), [0.86, 0.05, 0.95], [0, -0.3, 0]),
					rod([1.72, 4, 0.55], [1.72, 1.96, 0.55], 0.012, BLACK),
					put(drum(0.055, 0.14, { color: [0.4, 0.28, 0.1], gloss: 0.8 }, 16), [1.72, 1.94, 0.55]),
					put(ball(0.1, { color: [1, 0.72, 0.35], glow: 4, beat: 1 }, 16), [1.72, 1.8, 0.55])
				)
			}
		];
	},
	beats: (time) => [0.93 + 0.07 * Math.sin(time * 9) * Math.sin(time * 2.3)],
	glows: (() => {
		const random = seededRandom(5);
		const dust = range(46).map(() => [
			random() * 4 - 1.7,
			random() * 2,
			random() * 2,
			random() * 9
		]);
		return (time: number): Glow[] => [
			{ at: [1.72, 1.8, 0.6], size: 2.6, color: [0.5, 0.26, 0.08] },
			...dust.map(
				([x, y, z, own]): Glow => ({
					at: [x + Math.sin(time * 0.2 + own) * 0.3, (y + time * 0.02 + own) % 2.2, z],
					size: 0.026,
					color: [0.4, 0.27, 0.13]
				})
			)
		];
	})()
};

const slowFi: RadioScene = {
	eye: [0.5, 1.95, 5.1],
	look: [0, 1.25, 0],
	tall: 0.26,
	drift: 0.14,
	back: { top: [0.006, 0.003, 0.018], low: [0.02, 0.008, 0.04], gas: [0.05, 0.015, 0.09] },
	sky: [0.1, 0.06, 0.15],
	ground: [0.045, 0.02, 0.04],
	lamps: [
		{ at: [1.15, 1.35, 1], color: [2.1, 1.05, 0.35], reach: 1.3, beat: 3 },
		{ at: [-1.5, 2.6, 1.2], color: [0.75, 0.35, 1.5], reach: 2.4 },
		{ at: [1.75, 1.5, 0.1], color: [0.9, 0.2, 0.55], reach: 1, beat: 1 }
	],
	stars: starfield(420, 27, 0.35),
	pieces: () => {
		const arch = (w: number, high: number): [number, number][] => [
			[-w, 0],
			[w, 0],
			...range(21).map((i): [number, number] => [
				Math.cos((i / 20) * Math.PI) * w,
				high + Math.sin((i / 20) * Math.PI) * w
			])
		];
		const neon = (w: number, high: number, thick: number, paint: Paint) =>
			tube(
				(at) => {
					const side = high / (high * 2 + Math.PI * w);
					if (at < side) return [w, 0.12 + (high - 0.12) * (at / side), 0];
					if (at > 1 - side) return [-w, 0.12 + (high - 0.12) * ((1 - at) / side), 0];
					const turn = ((at - side) / (1 - side * 2)) * Math.PI;
					return [Math.cos(turn) * w, high + Math.sin(turn) * w, 0];
				},
				thick,
				paint,
				56
			);
		const amber: Point = [1, 0.45, 0.08];
		const pink: Point = [1, 0.08, 0.3];
		const jukebox = join(
			put(cutout(arch(0.82, 1.3), 0.6, DARK_WOOD), [0, 0, 0]),
			put(cutout(arch(0.72, 1.3), 0.06, { color: [0.4, 0.3, 0.16], gloss: 0.8 }), [0, 0.03, 0.31]),
			put(neon(0.76, 1.3, 0.06, { color: pink, glow: 0.42, beat: 1 }), [0, 0, 0.33]),
			put(neon(0.63, 1.3, 0.045, { color: amber, glow: 0.42, beat: 2 }), [0, 0, 0.36]),
			put(neon(0.52, 1.3, 0.025, { color: [0.35, 0.2, 1], glow: 0.4, beat: 1 }), [0, 0, 0.36]),
			put(
				cutout(arch(0.48, 0.5), 0.03, { color: [0.7, 0.3, 0.16], glow: 0.22, gloss: 0.6 }),
				[0, 0.82, 0.34]
			),
			put(drum(0.29, 0.02, BLACK, 32), [0, 1.42, 0.375], [QUARTER, 0, 0]),
			put(drum(0.1, 0.03, { color: pink, glow: 0.6 }, 20), [0, 1.42, 0.38], [QUARTER, 0, 0]),
			rod([0.38, 1.62, 0.39], [0.14, 1.44, 0.39], 0.014, METAL),
			...range(8).map((i) =>
				put(box(0.19, 0.05, 0.02, { ...PAPER, glow: 0.2 }, 0.005), [
					((i % 4) - 1.5) * 0.225,
					1.02 - Math.floor(i / 4) * 0.08,
					0.37
				])
			),
			put(box(0.96, 0.1, 0.12, METAL, 0.03), [0, 0.8, 0.38]),
			...range(7).map((i) =>
				put(box(0.05, 0.03, 0.03, { color: i % 2 ? amber : pink, glow: 0.5 }, 0.008), [
					(i - 3) * 0.12,
					0.81,
					0.45
				])
			),
			put(box(0.9, 0.56, 0.03, { color: [0.18, 0.03, 0.03], gloss: 0.2 }), [0, 0.42, 0.34]),
			...range(9).map((i) => put(box(0.03, 0.54, 0.04, METAL, 0.008), [(i - 4) * 0.1, 0.42, 0.36])),
			put(box(1.76, 0.12, 0.68, STEEL, 0.03), [0, 0.06, 0])
		);
		const plum: Paint = { color: [0.13, 0.03, 0.15], gloss: 0.3 };
		const trim: Paint = { color: [0.5, 0.33, 0.14], gloss: 0.8 };
		const wallpaper: Paint = { color: [0.06, 0.03, 0.085], gloss: 0.12 };
		const [left, right, low, high] = [-1.45, 0.95, 1.4, 2.42];
		const across = (left + right) / 2;
		const room = join(
			floor(26, 7, { color: [0.05, 0.028, 0.045], gloss: 0.4 }, [[0, 0.4, 1.8]], 0.4),
			put(box(12, 4, 0.14, wallpaper), [left - 6, 2, -1.3]),
			put(box(12, 4, 0.14, wallpaper), [right + 6, 2, -1.3]),
			put(box(right - left + 0.1, low, 0.14, wallpaper), [across, low / 2, -1.3]),
			put(box(right - left + 0.1, 1.6, 0.14, wallpaper), [across, high + 0.8, -1.3]),
			...[low, high].map((y) =>
				put(box(right - left + 0.16, 0.07, 0.2, WOOD, 0.02), [across, y, -1.24])
			),
			...[left, right].map((x) =>
				put(box(0.07, high - low, 0.2, WOOD, 0.02), [x, (low + high) / 2, -1.24])
			),
			put(box(0.035, high - low, 0.08, WOOD, 0.01), [across, (low + high) / 2, -1.24]),
			// The padded back of the booth.
			...range(15).map((i) =>
				put(egg(0.13, 0.42, 0.1, plum, 14), [left - 0.3 + i * 0.21, 0.98, -0.62])
			),
			put(box(3.3, 0.07, 0.2, WOOD, 0.03), [across + 0.05, 1.36, -0.66])
		);
		const table = join(
			put(box(3.1, 0.07, 1.15, { ...WOOD, gloss: 0.75 }, 0.035), [-0.1, 0.86, 0.55]),
			put(box(3.12, 0.03, 1.17, trim, 0.012), [-0.1, 0.83, 0.55]),
			put(drum(0.12, 0.8, STEEL), [-0.1, 0.42, 0.5])
		);
		const deck = join(
			box(1.15, 0.13, 0.82, { ...DARK_WOOD, gloss: 0.7 }, 0.025),
			put(box(1.11, 0.015, 0.78, METAL, 0.005), [0, 0.068, 0]),
			put(drum(0.36, 0.04, STEEL, 40), [-0.13, 0.095, 0]),
			put(drum(0.05, 0.07, METAL, 20), [0.43, 0.11, -0.26]),
			tube(
				(at) => [0.43 - at * 0.3 + Math.sin(at * 3) * 0.05, 0.16, -0.26 + at * 0.42],
				0.012,
				METAL,
				16
			),
			put(box(0.05, 0.03, 0.09, BLACK, 0.008), [0.135, 0.145, 0.16], [0, -0.5, 0]),
			...[0.36, 0.46].map((x) => put(drum(0.03, 0.03, trim, 14), [x, 0.09, 0.3]))
		);
		const record = join(
			put(drum(0.345, 0.012, BLACK, 44), [0, 0, 0]),
			...[0.15, 0.2, 0.25, 0.3].map((radius) =>
				put(
					hoop(radius, 0.003, { color: [0.07, 0.07, 0.09], gloss: 1 }),
					[0, 0.006, 0],
					[QUARTER, 0, 0]
				)
			),
			put(drum(0.11, 0.014, { color: [0.75, 0.32, 0.08], glow: 0.15 }, 28), [0, 0.002, 0]),
			put(box(0.1, 0.004, 0.03, { color: [0.3, 0.05, 0.3] }, 0.001), [0.045, 0.01, 0]),
			put(drum(0.008, 0.04, METAL, 8), [0, 0.02, 0])
		);
		const candle = join(
			lathe(
				[
					[0, 0],
					[0.08, 0],
					[0.09, 0.03],
					[0.09, 0.16],
					[0.08, 0.16]
				],
				{ color: [0.7, 0.3, 0.06], glow: 0.55, gloss: 0.8, beat: 3 },
				20
			),
			put(ball(0.022, { color: [1, 0.6, 0.2], glow: 4, beat: 3 }, 8), [0, 0.13, 0])
		);
		return [
			{ shape: join(room, table) },
			{ shape: put(jukebox, [1.66, 0, -0.75], [0, -0.2, 0], 0.88) },
			{
				shape: join(
					put(deck, [0.3, 0.965, 0.45], [0, -0.12, 0]),
					put(
						mug({ color: [0.42, 0.2, 0.5], gloss: 0.6 }, [0.12, 0.05, 0.02]),
						[-0.52, 0.895, 0.85],
						[0, 2.6, 0]
					),
					put(candle, [1.12, 0.895, 0.72])
				)
			},
			{
				shape: record,
				move: (time) => ({ at: [0.17, 1.087, 0.43], turn: [0, -time * 1.6, 0] })
			}
		];
	},
	beats: (time) => [
		0.7 + 0.3 * Math.sin(time * 0.6),
		0.75 + 0.25 * Math.sin(time * 0.6 + 2),
		0.88 + 0.12 * Math.sin(time * 6) * Math.sin(time * 2.7)
	],
	glows: (time) => [
		{ at: [1.12, 1.05, 0.8], size: 1, color: [0.26, 0.11, 0.025] },
		{ at: [1.75, 1.35, -0.3], size: 2.2, color: [0.07, 0.02, 0.07] },
		...steam([-0.52, 1.1, 0.85], time)
	]
};

/** The glass dome's radius, and how high its ground is at a point in x and z. */
const DOME = 1.2;
const streamAt = (z: number) => 0.42 + Math.sin(z * 2.6) * 0.2;
const groundAt = (x: number, z: number) => {
	const bank = Math.exp(-(((x - streamAt(z)) / 0.13) ** 2));
	return 0.05 + Math.exp(-((x + 0.4) ** 2 + (z + 0.1) ** 2) * 3) * 0.2 - bank * 0.06;
};

const earthSounds: RadioScene = {
	eye: [0.4, 1.35, 5.2],
	look: [0, 0.48, 0],
	tall: 0.26,
	drift: 0.16,
	back: { top: [0.003, 0.009, 0.02], low: [0.006, 0.026, 0.035], gas: [0.006, 0.03, 0.04] },
	sky: [0.16, 0.2, 0.22],
	ground: [0.03, 0.05, 0.04],
	lamps: [
		{ at: [2.6, 3.4, 3], color: [2.3, 2.1, 1.6], reach: 5 },
		{ at: [-3.5, 0.5, 1], color: [0.1, 0.8, 1], reach: 3.4 },
		{ at: [0, 1.15, 0.2], color: [0.5, 0.75, 0.7], reach: 0.9 }
	],
	stars: starfield(180, 3),
	pieces: () => {
		const glass: Paint = { color: [0.22, 0.4, 0.45], glow: 0.1, gloss: 1 };
		const bark: Paint = { color: [0.16, 0.085, 0.04], gloss: 0.1 };
		const random = seededRandom(12);
		const ground = sheet(
			(u, v) => {
				const [x, z] = [Math.cos(u * TAU) * v * 1.17, Math.sin(u * TAU) * v * 1.17];
				return [x, groundAt(x, z), z];
			},
			64,
			28,
			(u, v) => {
				const [x, z] = [Math.cos(u * TAU) * v * 1.17, Math.sin(u * TAU) * v * 1.17];
				const away = Math.abs(x - streamAt(z));
				if (away < 0.085) return { color: [0.05, 0.27, 0.42], glow: 0.12, gloss: 1 };
				if (away < 0.12) return { color: [0.3, 0.25, 0.15], gloss: 0.2 };
				const shade = 0.85 + 0.25 * Math.sin(x * 11 + z * 4) * Math.sin(z * 9);
				return { color: scaled([0.075, 0.27, 0.05], shade), gloss: 0.1 };
			}
		);
		const tufts = range(70).flatMap(() => {
			const [angle, out] = [random() * TAU, Math.sqrt(random()) * 1.08];
			const [x, z] = [Math.cos(angle) * out, Math.sin(angle) * out];
			if (Math.abs(x - streamAt(z)) < 0.15) return [];
			const y = groundAt(x, z);
			return [-0.03, 0.03].map((lean) =>
				rod([x, y, z], [x + lean, y + 0.07 + random() * 0.05, z], 0.006, {
					color: [0.12, 0.36 + random() * 0.12, 0.06]
				})
			);
		});
		const tree = join(
			tube((at) => [Math.sin(at * 2) * 0.05, at * 0.5, 0], 0.045, bark, 8),
			rod([0.03, 0.32, 0], [0.24, 0.56, 0.05], 0.022, bark),
			rod([0.03, 0.36, 0], [-0.2, 0.6, 0.04], 0.022, bark),
			...(
				[
					[0.02, 0.76, 0, 0.27],
					[-0.23, 0.62, 0.06, 0.2],
					[0.27, 0.62, 0.05, 0.19],
					[0.05, 0.6, 0.18, 0.2],
					[-0.05, 0.62, -0.17, 0.2]
				] as const
			).map(([x, y, z, radius], i) =>
				put(
					sheet(
						(u, v) => {
							const out = radius * (1 + 0.07 * Math.sin(u * TAU * 5 + i) * Math.sin(v * 13));
							return [
								Math.cos(u * TAU) * Math.sin(v * Math.PI) * out,
								Math.cos(v * Math.PI) * out,
								Math.sin(u * TAU) * Math.sin(v * Math.PI) * out
							];
						},
						22,
						12,
						{ color: [0.055 + i * 0.012, 0.27 + (i % 2) * 0.07, 0.05], gloss: 0.12 }
					),
					[x, y, z]
				)
			)
		);
		const dome = join(
			...range(4).map((i) => {
				const turn = (i / 4) * Math.PI + 0.3;
				return tube(
					(at) => {
						const out = Math.cos(at * Math.PI) * DOME;
						return [
							Math.cos(turn) * out,
							Math.sin(at * Math.PI) * DOME * 1.08,
							Math.sin(turn) * out
						];
					},
					0.009,
					glass,
					40,
					6
				);
			}),
			put(hoop(DOME * 0.8, 0.007, glass), [0, DOME * 0.65, 0], [QUARTER, 0, 0]),
			put(drum(0.09, 0.05, METAL), [0, DOME * 1.09, 0]),
			put(ball(0.045, METAL, 12), [0, DOME * 1.15, 0])
		);
		const base = lathe(
			[
				[0, -0.5],
				[0.95, -0.5],
				[1.22, -0.3],
				[1.34, -0.1],
				[1.34, 0.03],
				[1.2, 0.05],
				[1.15, 0.02]
			],
			{ color: [0.2, 0.22, 0.25], gloss: 0.6 },
			56
		);
		const cloud = join(
			...range(6).map((i) =>
				put(egg(0.17, 0.085, 0.13, { color: [0.4, 0.45, 0.5], glow: 0.1, gloss: 0 }, 14), [
					(i - 2.5) * 0.12,
					Math.sin(i * 2.1) * 0.035,
					Math.cos(i * 1.7) * 0.07
				])
			)
		);
		return [
			{
				shape: { station: 'relay' },
				move: (time) => ({
					at: [1.75, 1.2, -4.6],
					turn: [0.12, time * 0.03 + 0.5, 0.06],
					size: 1.15
				})
			},
			{
				shape: join(
					base,
					ground,
					...tufts,
					put(tree, [-0.4, groundAt(-0.4, -0.1) - 0.02, -0.1]),
					...[
						[0.16, 0.55, 0.06],
						[0.72, 0.1, 0.075],
						[0.62, -0.35, 0.05]
					].map(([x, z, size]) =>
						put(egg(size, size * 0.6, size * 0.8, { color: [0.24, 0.24, 0.25] }, 10), [
							x,
							groundAt(x, z),
							z
						])
					),
					dome
				)
			},
			{
				shape: cloud,
				move: (time) => ({ at: [0.32 + Math.sin(time * 0.12) * 0.14, 1.02, 0] })
			}
		];
	},
	glows: (() => {
		const random = seededRandom(8);
		const rain = range(46).map(() => [random() * 0.8 - 0.4, random() * 0.5 - 0.25, random()]);
		return (time: number): Glow[] => {
			const over = 0.32 + Math.sin(time * 0.12) * 0.14;
			return [
				{ at: [-0.52, 0.98, 0.75], size: 0.55, color: [0.08, 0.12, 0.13] },
				{ at: [-0.6, 0.9, 0.78], size: 0.14, color: [0.3, 0.36, 0.38] },
				...rain.flatMap(([x, z, own]) => {
					const y = 0.96 - ((time * 0.75 + own) % 1) * 0.92;
					return range(3).map(
						(i): Glow => ({
							at: [over + x, y + i * 0.018, z],
							size: 0.024,
							color: scaled([0.35, 0.55, 0.7], 0.8 - i * 0.25)
						})
					);
				})
			];
		};
	})()
};

/** How long the night shift's beat is, in seconds, and where they weld on it. */
const WELD = 0.5;
const WELDS: Point[] = [
	[0.62, 0.32, 0.7],
	[-0.5, 0.5, 0.35],
	[0.15, 0.42, 0.95]
];
const weldAt = (time: number) => WELDS[Math.floor(time / (WELD * 4)) % WELDS.length];
/** They weld for three beats and stop for one. */
const welding = (time: number) =>
	Math.floor(time / WELD) % 4 === 3 ? 0 : beatOf(time, WELD, 3) * (0.8 + 0.2 * Math.sin(time * 70));

const nightShift: RadioScene = {
	eye: [2.9, 1.3, 4.1],
	look: [0, 0.05, 0],
	tall: 0.265,
	drift: 0.16,
	back: { top: [0.004, 0.006, 0.012], low: [0.02, 0.014, 0.012], gas: [0.012, 0.009, 0.008] },
	sky: [0.07, 0.09, 0.14],
	ground: [0.05, 0.03, 0.015],
	lamps: [
		{ at: [1.9, 1.7, 1.6], color: [3.2, 1.35, 0.3], reach: 1.8 },
		{ at: [-2, 1.4, -1], color: [2.6, 1, 0.2], reach: 1.7 },
		{ at: [0.2, 0.8, 1.2], color: [1.6, 2.2, 3], reach: 0.8, beat: 1 }
	],
	stars: starfield(80, 8),
	pieces: () => {
		const orange: Paint = { color: [0.62, 0.2, 0.025], gloss: 0.35 };
		const lit: Paint = { color: [1, 0.55, 0.16], glow: 3.5 };
		const spots = [-1.5, -0.5, 0.5, 1.5];
		const frames = join(
			...spots.flatMap((z) => [
				...[-1, 1].map((side) => put(box(0.07, 2.3, 0.07, orange, 0.012), [side * 1.15, 0.05, z])),
				put(box(2.4, 0.08, 0.08, orange, 0.012), [0, 1.2, z]),
				put(box(2.4, 0.08, 0.08, orange, 0.012), [0, -1.1, z]),
				...[-1, 1].map((side) => rod([side * 1.13, 0.75, z], [side * 0.72, 1.18, z], 0.022, orange))
			]),
			...[-1, 1].flatMap((side) => [
				...[1.2, -0.45, -1.1].map((y) =>
					put(box(0.06, 0.06, 3.1, orange, 0.012), [side * 1.15, y, 0])
				),
				put(box(0.32, 0.03, 3.1, STEEL, 0.008), [side * 1.02, -0.42, 0]),
				...spots
					.slice(1)
					.map((z) => rod([side * 1.15, -0.42, z - 1], [side * 1.15, 1.18, z], 0.014, METAL))
			]),
			...[-1, 1].flatMap((side) =>
				[-1, 0, 1].map((z) =>
					join(
						put(box(0.2, 0.1, 0.24, STEEL, 0.02), [side * 0.8, 1.12, z]),
						put(box(0.16, 0.02, 0.2, lit, 0.005), [side * 0.8, 1.06, z])
					)
				)
			),
			// Two of the shift, on the walkway.
			...[
				[1.02, 0.55],
				[1.02, -0.8]
			].map(([x, z]) =>
				put(
					join(
						put(box(0.07, 0.12, 0.05, { color: [0.7, 0.3, 0.03] }, 0.015), [0, 0.15, 0]),
						put(box(0.06, 0.1, 0.045, STEEL, 0.01), [0, 0.05, 0]),
						put(ball(0.032, { color: [0.75, 0.6, 0.1], gloss: 0.6 }, 10), [0, 0.245, 0]),
						rod([-0.02, 0.18, 0.02], [-0.13, 0.19, 0.04], 0.012, { color: [0.7, 0.3, 0.03] })
					),
					[x, -0.4, z],
					[0, 0, 0],
					1.25
				)
			)
		);
		return [
			{
				shape: { ship: 'light-freighter', accent: [0.35, 0.3, 0.22], dim: 0.9 },
				move: () => ({ at: [0, -0.02, 0], size: 1.35 })
			},
			{ shape: frames }
		];
	},
	beats: (time) => [welding(time)],
	glows: (() => {
		const random = seededRandom(21);
		const sparks = range(44).map(() => [
			random() * TAU,
			0.4 + random() * 1.1,
			random() * 1.3,
			random()
		]);
		const lights = [-1, 1].flatMap((side) =>
			[-1, 0, 1].map(
				(z): Glow => ({ at: [side * 0.8, 1.03, z], size: 0.8, color: [0.5, 0.2, 0.045] })
			)
		);
		return (time: number): Glow[] => {
			const out = [...lights];
			const [x, y, z] = weldAt(time);
			const light = welding(time);
			out.push(
				{ at: [x, y + 0.03, z], size: 1.3, color: scaled([0.35, 0.55, 0.9], light) },
				{ at: [x, y + 0.03, z], size: 0.2, color: scaled([2, 2.2, 2.5], light) }
			);
			if (Math.floor(time / WELD) % 4 === 3) return out;
			for (const [angle, speed, up, own] of sparks) {
				const age = (time + own * 0.12) % WELD;
				const left = 1 - age / WELD;
				out.push({
					at: [
						x + Math.cos(angle) * speed * age,
						y + 0.03 + up * age - 2.6 * age * age,
						z + Math.sin(angle) * speed * age
					],
					size: 0.045,
					color: scaled([1.6, 0.8, 0.25], left)
				});
			}
			return out;
		};
	})()
};

/** The tops of the Nostalginator's coils, which sparks jump between. */
const COILS: Point[] = [
	[-1.08, 0.86, -0.05],
	[-0.7, 0.86, -0.6]
];

/** What the Nostalginator shows, one row to a line. */
const PIXELS = [
	['.##.##.', '#######', '#######', '.#####.', '..###..', '...#...'],
	['...#...', '..###..', '.#####.', '#######', '.#...#.'],
	['..###..', '.#...#.', '#..#..#', '.#...#.', '..###..']
];

const nostalginator: RadioScene = {
	eye: [0.8, 1.7, 4.8],
	look: [0, 0.7, 0],
	tall: 0.265,
	drift: 0.2,
	back: { top: [0.008, 0.005, 0.02], low: [0.018, 0.012, 0.045], gas: [0.03, 0.012, 0.06] },
	sky: [0.13, 0.12, 0.24],
	ground: [0.04, 0.03, 0.07],
	lamps: [
		{ at: [3, 3.5, 3], color: [1.7, 1.4, 1.1], reach: 5 },
		{ at: [0.1, 0.95, 0.4], color: [0.15, 1.5, 0.4], reach: 0.55, beat: 1 },
		{ at: [-3, 1, -2], color: [0.7, 0.4, 2], reach: 4 }
	],
	stars: starfield(170, 14),
	pieces: () => {
		const rock = (u: number, v: number): Point => {
			const way: Point = [
				Math.cos(u * TAU) * Math.sin(v * Math.PI),
				Math.cos(v * Math.PI),
				Math.sin(u * TAU) * Math.sin(v * Math.PI)
			];
			const [x, y, z] = way;
			const bumps =
				Math.sin(x * 5 + z * 3) * 0.05 +
				Math.sin(z * 9 - x * 4 + y * 6) * 0.03 +
				Math.sin(x * 17 + y * 5) * Math.sin(z * 15) * 0.02;
			// Flatter on top, where the lunchbox stands.
			const size = 1 + bumps * (1 - Math.max(0, y) ** 8 * 0.8);
			return [x * 3.6 * size, y * 2.2 * size - 2.2, z * 2.6 * size];
		};
		const tin: Paint = { color: [0.62, 0.07, 0.05], gloss: 0.6 };
		const inside: Paint = { color: [0.38, 0.37, 0.34], gloss: 0.5 };
		const lunchbox = join(
			put(box(1.7, 0.06, 1, tin), [0, 0.03, 0]),
			...[-1, 1].flatMap((side) => [
				put(box(1.7, 0.5, 0.05, tin), [0, 0.27, side * 0.48]),
				put(box(0.05, 0.5, 1, tin), [side * 0.83, 0.27, 0]),
				put(box(0.14, 0.12, 0.04, METAL, 0.01), [side * 0.45, 0.46, 0.52])
			]),
			put(box(1.62, 0.02, 0.93, inside, 0.004), [0, 0.2, 0]),
			put(
				tube(
					(at) => [0.2 * Math.cos(at * Math.PI), 0.1 * Math.sin(at * Math.PI), 0],
					0.022,
					BLACK,
					16
				),
				[0, 0.27, 0.51],
				[QUARTER + 0.7, 0, 0]
			),
			// The lid stands open behind it, with a planet painted inside.
			put(
				join(
					box(1.7, 0.9, 0.05, tin),
					put(box(1.58, 0.78, 0.02, inside, 0.02), [0, 0, 0.03]),
					put(
						drum(0.22, 0.02, { color: [0.85, 0.5, 0.08], gloss: 0.5 }, 28),
						[-0.35, 0.02, 0.045],
						[QUARTER, 0, 0]
					),
					put(
						hoop(0.34, 0.018, { color: [0.05, 0.3, 0.5], gloss: 0.5 }),
						[-0.35, 0.02, 0.06],
						[1.2, 0.35, 0]
					),
					...[
						[0.2, 0.2],
						[0.5, -0.1],
						[0.35, -0.24],
						[0.6, 0.23]
					].map(([x, y]) => put(ball(0.03, { color: [0.85, 0.7, 0.2] }, 8), [x, y, 0.045]))
				),
				[0, 0.9, -0.62],
				[-0.3, 0, 0]
			)
		);
		const chip = (w: number, d: number) =>
			join(
				box(w, 0.05, d, BLACK, 0.008),
				...range(5).flatMap((i) =>
					[-1, 1].map((side) =>
						put(box(w * 0.08, 0.02, 0.03, METAL, 0.003), [
							(i - 2) * w * 0.2,
							-0.02,
							side * (d / 2 + 0.01)
						])
					)
				)
			);
		const light = (color: Point, beat: 1 | 2 | 3): Paint => ({ color, glow: 3, beat });
		const board = join(
			box(1.35, 0.03, 0.72, { color: [0.02, 0.24, 0.08], gloss: 0.6 }, 0.006),
			put(chip(0.42, 0.2), [-0.1, 0.045, 0.02]),
			put(chip(0.24, 0.14), [0.38, 0.045, -0.18]),
			put(chip(0.2, 0.12), [-0.48, 0.045, 0.2]),
			...range(7).map((i) =>
				put(
					box(0.5 + (i % 3) * 0.12, 0.006, 0.012, { color: [0.6, 0.45, 0.12], gloss: 0.8 }, 0.002),
					[((i * 5) % 7) * 0.1 - 0.3, 0.018, i * 0.1 - 0.3]
				)
			),
			...range(4).map((i) =>
				put(
					drum(
						0.045,
						0.14,
						{ color: i % 2 ? [0.05, 0.12, 0.4] : [0.5, 0.28, 0.03], gloss: 0.7 },
						14
					),
					[-0.55 + i * 0.13, 0.085, -0.23]
				)
			),
			put(ball(0.035, light([0.15, 1, 0.3], 1), 10), [0.3, 0.05, 0.22]),
			put(ball(0.035, light([1, 0.7, 0.1], 2), 10), [0.42, 0.05, 0.22]),
			put(ball(0.035, light([1, 0.12, 0.08], 3), 10), [0.54, 0.05, 0.22])
		);
		const cream: Paint = { color: [0.42, 0.38, 0.29], gloss: 0.35 };
		const copper: Paint = { color: [0.6, 0.24, 0.08], gloss: 0.9 };
		const television = join(
			put(box(0.98, 0.8, 0.55, cream, 0.06), [0, 0.45, 0]),
			put(box(0.72, 0.6, 0.03, STEEL, 0.05), [-0.09, 0.47, 0.275]),
			put(
				box(0.64, 0.52, 0.03, { color: [0.008, 0.035, 0.03], glow: 0.5, gloss: 1 }, 0.04),
				[-0.09, 0.47, 0.285]
			),
			...[0.6, 0.42].map((y) =>
				put(drum(0.045, 0.05, BLACK, 16), [0.38, y, 0.29], [QUARTER, 0, 0])
			),
			...range(4).map((i) =>
				put(box(0.1, 0.012, 0.02, BLACK, 0.003), [0.38, 0.28 - i * 0.03, 0.275])
			),
			put(drum(0.1, 0.04, STEEL), [0, 0.86, -0.05]),
			...[-1, 1].map((side) => rod([0, 0.88, -0.05], [side * 0.34, 1.32, -0.1], 0.01, METAL)),
			...[-1, 1].map((side) => put(ball(0.022, METAL, 8), [side * 0.34, 1.32, -0.1])),
			...[-0.3, 0.3].map((x) => put(box(0.12, 0.08, 0.4, BLACK, 0.02), [x, 0.04, 0]))
		);
		const pixels = (rows: string[], color: Point): Shape =>
			join(
				...rows.flatMap((row, y) =>
					[...row].flatMap((dot, x) =>
						dot === '#'
							? [
									put(box(0.03, 0.03, 0.004, { color, glow: 1.6 }, 0.001), [
										(x - 3) * 0.034,
										(2.5 - y) * 0.034,
										0
									])
								]
							: []
					)
				)
			);
		const coil = join(
			put(drum(0.17, 0.1, BLACK), [0, 0.05, 0]),
			put(drum(0.07, 0.75, cream), [0, 0.45, 0]),
			tube(
				(at) => [Math.cos(at * TAU * 9) * 0.11, 0.13 + at * 0.62, Math.sin(at * TAU * 9) * 0.11],
				0.016,
				copper,
				150,
				6
			),
			put(ball(0.11, copper, 20), [0, 0.9, 0])
		);
		const lights = join(
			box(0.9, 0.13, 0.1, STEEL, 0.02),
			...range(6).map((i) =>
				put(
					ball(
						0.038,
						light(
							(
								[
									[0.15, 1, 0.3],
									[1, 0.7, 0.1],
									[1, 0.12, 0.08]
								] as Point[]
							)[i % 3],
							((i % 3) + 1) as 1 | 2 | 3
						),
						10
					),
					[(i - 2.5) * 0.14, 0, 0.055]
				)
			)
		);
		const lever = join(
			rod([0, 0, 0], [0, 0.42, 0], 0.024, METAL),
			put(ball(0.065, { color: [0.75, 0.05, 0.03], gloss: 0.8 }, 14), [0, 0.45, 0])
		);
		const cabinet = join(
			put(box(0.34, 0.34, 0.3, { color: [0.05, 0.2, 0.24], gloss: 0.5 }, 0.03), [0, 0.17, 0]),
			put(box(0.07, 0.03, 0.24, BLACK, 0.008), [0, 0.345, 0])
		);
		const bends: Point[] = [
			[0.62, 0.35, -0.2],
			[0.66, 0.95, -0.24],
			[0.52, 1.25, -0.22],
			[0.8, 1.62, -0.28],
			[0.74, 1.98, -0.24]
		];
		const wire = (color: Point, out: number) =>
			tube(
				(at) => [
					-0.4 + out * 0.1 - at * (1.05 + out * 0.25),
					0.5 + Math.sin(Math.min(1, at * 1.15) * Math.PI) * (0.55 - out * 0.12) - at * 0.46,
					0.3 + out * 0.1 + Math.sin(at * 5 + out) * 0.14
				],
				0.022,
				{ color, gloss: 0.5 },
				40
			);
		return [
			{ shape: sheet(rock, 72, 48, { color: [0.17, 0.15, 0.17], gloss: 0.05 }) },
			{
				shape: put(
					join(
						lunchbox,
						put(board, [0, 0.5, 0], [0.16, 0.06, 0.02]),
						...bends.slice(1).map((to, i) => rod(bends[i], to, 0.016, METAL)),
						...bends.slice(1, -1).map((at) => put(ball(0.02, METAL, 8), at)),
						put(ball(0.05, { color: [0.7, 0.1, 0.05], gloss: 0.7 }, 14), bends[4]),
						wire([0.75, 0.05, 0.03], 0),
						wire([0.03, 0.16, 0.75], 1),
						put(
							box(0.34, 0.24, 0.24, { color: [0.7, 0.55, 0.08], gloss: 0.4 }, 0.03),
							[-1.62, 0.1, 0.25],
							[0, 0.3, 0]
						),
						...[-0.07, 0.07].map((x) => put(drum(0.03, 0.06, METAL, 12), [-1.6 + x, 0.25, 0.25]))
					),
					[0, 0, 0.2],
					[0, -0.12, 0],
					0.82
				)
			},
			{
				shape: join(
					put(television, [1.2, -0.12, -0.15], [0, -0.3, 0]),
					...COILS.map(([x, , z]) => put(coil, [x, -0.04, z])),
					put(lights, [0, 0.2, 0.7], [0, -0.12, 0]),
					put(cabinet, [0.72, -0.1, 0.95], [0, -0.3, 0]),
					tube(
						(at) => [0.45 + at * 0.4, 0.3 + Math.sin(at * Math.PI) * 0.12, 0.05 - at * 0.2],
						0.026,
						{ color: [0.65, 0.42, 0.04], gloss: 0.5 },
						20
					)
				)
			},
			{
				shape: lever,
				move: (time) => ({
					at: [0.72, 0.22, 0.95],
					turn: [-0.75 + 1.5 * Math.min(1, Math.max(0, Math.sin(time * 0.5) * 6 + 0.5)), -0.3, 0]
				})
			},
			...PIXELS.map((rows, i): ScenePiece => {
				const [x, y] = [-0.28 + i * 0.19, [0.53, 0.44, 0.56][i]];
				return {
					shape: pixels(
						rows,
						(
							[
								[1, 0.16, 0.25],
								[0.25, 1, 0.45],
								[1, 0.72, 0.12]
							] as Point[]
						)[i]
					),
					move: (time) => {
						const hop = Math.floor(time * 2 + i * 0.6) % 2;
						return {
							at: [
								1.2 + Math.cos(0.3) * x - Math.sin(0.3) * 0.31,
								y - 0.13 + hop * 0.034,
								-0.15 + Math.sin(0.3) * x + Math.cos(0.3) * 0.31
							],
							turn: [0, -0.3, 0],
							size: 0.78
						};
					}
				};
			})
		];
	},
	beats: (time) => {
		const step = Math.floor(time * 4);
		return [3, 5, 7].map((every, i) => ((step * (i + 2)) % every < every / 2 ? 1 : 0.08));
	},
	glows: (time) => {
		const [from, to] = COILS;
		const on = Math.sin(time * 3.1) + Math.sin(time * 7.7) > 0.2;
		const jump = Math.floor(time * 14);
		return [
			{ at: [1.05, 0.38, 0.35], size: 1.2, color: [0.03, 0.09, 0.07] },
			...COILS.map((at): Glow => ({ at, size: 0.55, color: [0.14, 0.09, 0.3] })),
			...(on ? range(17) : []).map((i): Glow => {
				const along = i / 16;
				const off = Math.sin(along * Math.PI) * 0.09;
				return {
					at: [
						from[0] + (to[0] - from[0]) * along,
						from[1] + Math.sin(i * 2.7 + jump * 5.3) * off + off,
						from[2] + (to[2] - from[2]) * along + Math.cos(i * 3.9 + jump * 2.1) * off
					],
					size: 0.09,
					color: [0.5, 0.45, 1.2]
				};
			})
		];
	}
};

const nprAncients: RadioScene = {
	eye: [0.5, 1.85, 5.3],
	look: [0, 1.25, 0],
	tall: 0.265,
	drift: 0.12,
	back: { top: [0.008, 0.006, 0.005], low: [0.02, 0.014, 0.01] },
	sky: [0.14, 0.11, 0.09],
	ground: [0.05, 0.03, 0.02],
	lamps: [
		{ at: [-0.63, 1.42, 0.75], color: [2.1, 1.35, 0.6], reach: 1.2 },
		{ at: [1.35, 2.9, 0], color: [2.1, 1.7, 1.2], reach: 1.6 },
		{ at: [-3, 2.4, 2.5], color: [0.45, 0.6, 0.8], reach: 3 }
	],
	pieces: () => {
		const oak: Paint = { color: [0.27, 0.14, 0.06], gloss: 0.35 };
		const brass: Paint = { color: [0.65, 0.42, 0.13], gloss: 0.9 };
		const cloth: Paint = { color: [0.62, 0.57, 0.45], gloss: 0.03 };
		const teal: Paint = { color: [0.04, 0.25, 0.25], gloss: 0.1 };
		const room = join(
			floor(26, 8, { color: [0.09, 0.075, 0.065], gloss: 0.05 }, [[0, 0.6, 1.8]]),
			put(box(26, 4, 0.1, { color: [0.11, 0.075, 0.05], gloss: 0.1 }), [0, 2, -1.6]),
			...range(70).map((i) => put(box(0.075, 1.5, 0.07, oak, 0.012), [i * 0.15 - 6, 2, -1.52])),
			put(box(11, 0.08, 0.14, DARK_WOOD), [-0.8, 1.22, -1.5]),
			put(box(11, 0.08, 0.14, DARK_WOOD), [-0.8, 2.78, -1.5])
		);
		const desk = join(
			put(box(2.7, 0.08, 0.95, { ...oak, gloss: 0.6 }, 0.035), [-0.35, 0.9, 0.6]),
			put(box(2.4, 0.86, 0.7, DARK_WOOD), [-0.35, 0.43, 0.55])
		);
		const capsule = join(
			lathe(
				[
					[0, -0.24],
					[0.1, -0.235],
					[0.125, -0.2],
					[0.125, 0.02],
					[0, 0.02]
				],
				{ color: [0.08, 0.085, 0.09], gloss: 0.7 },
				28
			),
			lathe(
				[
					[0, 0.02],
					[0.13, 0.02],
					[0.13, 0.2],
					[0.1, 0.26],
					[0, 0.28]
				],
				{ color: [0.45, 0.45, 0.46], gloss: 0.9 },
				28
			),
			...range(8).map((i) =>
				put(hoop(0.132, 0.005, STEEL), [0, 0.04 + i * 0.022, 0], [QUARTER, 0, 0])
			),
			put(hoop(0.132, 0.012, brass), [0, 0.02, 0], [QUARTER, 0, 0]),
			put(hoop(0.21, 0.012, STEEL), [0, 0, 0]),
			...[-1, 1].map((side) => rod([side * 0.12, 0, 0], [side * 0.21, 0, 0], 0.012, METAL))
		);
		const boom = join(
			put(drum(0.09, 0.06, STEEL), [0.72, 0.96, 0.35]),
			rod([0.72, 0.96, 0.35], [0.95, 1.75, 0.2], 0.02, METAL),
			rod([0.95, 1.75, 0.2], [0.18, 1.95, 0.62], 0.02, METAL),
			put(ball(0.038, STEEL, 12), [0.95, 1.75, 0.2]),
			rod([0.18, 1.95, 0.62], [0.12, 1.76, 0.66], 0.014, METAL),
			put(capsule, [0.12, 1.55, 0.66], [0.15, 0.2, 0.12])
		);
		const lamp = join(
			put(drum(0.12, 0.03, brass), [0, 0.015, 0]),
			rod([0, 0, 0], [0, 0.42, 0], 0.014, brass),
			put(
				sheet(
					(u, v) => [(u - 0.5) * 0.5, Math.sin(v * Math.PI) * 0.12, Math.cos(v * Math.PI) * 0.11],
					10,
					12,
					{ color: [0.03, 0.3, 0.14], glow: 0.5, gloss: 0.9 }
				),
				[0, 0.4, 0]
			),
			put(box(0.42, 0.025, 0.05, { color: [1, 0.75, 0.4], glow: 2.6 }, 0.01), [0, 0.4, 0])
		);
		const tote = join(
			sheet(
				(u, v) => {
					const [w, d] = [0.23 + v * 0.02, 0.05 + v * 0.05];
					const round = (by: number) => Math.sign(by) * Math.abs(by) ** 0.45;
					return [round(Math.cos(u * TAU)) * w, 0.46 - v * 0.46, round(Math.sin(u * TAU)) * d];
				},
				40,
				6,
				cloth
			),
			...[-1, 1].map((side) =>
				tube(
					(at) => [Math.cos(at * Math.PI) * 0.11, 0.44 + Math.sin(at * Math.PI) * 0.2, side * 0.05],
					0.012,
					teal,
					20
				)
			),
			// A piano on the front, with one leg too few.
			put(box(0.24, 0.05, 0.01, teal, 0.003), [0, 0.27, 0.095]),
			put(box(0.13, 0.05, 0.01, teal, 0.003), [-0.055, 0.31, 0.092]),
			put(box(0.02, 0.1, 0.01, teal, 0.003), [-0.1, 0.2, 0.098]),
			put(box(0.02, 0.1, 0.01, teal, 0.003), [0.03, 0.2, 0.098])
		);
		const leaf = (angle: number, long: number, rise: number) =>
			put(
				sheet(
					(u, v) => {
						const wide = Math.sin(Math.min(1, v * 1.02) * Math.PI) ** 0.7 * 0.08;
						return [
							(u - 0.5) * 2 * wide,
							Math.sin(v * 2) * rise + Math.abs(u - 0.5) * 0.04,
							v * long
						];
					},
					4,
					10,
					{ color: [0.04, 0.25 + (angle % 1) * 0.1, 0.06], gloss: 0.4 }
				),
				[0, 0.3, 0],
				[0, angle, 0]
			);
		const plant = join(
			lathe(
				[
					[0, 0],
					[0.12, 0],
					[0.17, 0.27],
					[0.19, 0.28],
					[0.19, 0.33],
					[0.15, 0.33],
					[0.15, 0.28],
					[0, 0.28]
				],
				{
					color: [0.42, 0.14, 0.07],
					gloss: 0.4
				}
			),
			...range(13).map((i) => leaf(i * 2.4, 0.28 + (i % 4) * 0.06, 0.5 - (i % 5) * 0.075))
		);
		// The stage is still roped off for the piano.
		const stage = join(
			put(drum(0.85, 0.9, { ...DARK_WOOD, gloss: 0.6 }, 48), [0, 0.45, 0]),
			put(drum(0.87, 0.04, brass, 48), [0, 0.9, 0]),
			put(drum(0.8, 0.01, { color: [0.2, 0.03, 0.035], gloss: 0.05 }, 48), [0, 0.925, 0]),
			...[
				[-0.4, 0.25],
				[0.4, 0.25],
				[0, -0.5]
			].map(([x, z]) => put(drum(0.055, 0.012, brass, 16), [x, 0.935, z])),
			...[-0.62, 0, 0.62].map((x) => {
				const z = 0.72 - Math.abs(x) * 0.45;
				return join(
					put(drum(0.075, 0.02, brass, 20), [x, 0.94, z]),
					rod([x, 0.94, z], [x, 1.35, z], 0.014, brass),
					put(ball(0.03, brass, 12), [x, 1.37, z])
				);
			}),
			...[-1, 1].map((side) =>
				tube(
					(at) => [side * at * 0.62, 1.31 - Math.sin(at * Math.PI) * 0.13, 0.72 - at * 0.28],
					0.022,
					{ color: [0.35, 0.02, 0.035], gloss: 0.2 },
					16
				)
			)
		);
		return [
			{ shape: join(room, put(stage, [1.4, 0, -0.7], [0, 0, 0], 0.86)) },
			{
				shape: join(
					desk,
					boom,
					put(lamp, [-0.66, 0.94, 0.5], [0, 0.35, 0]),
					put(tote, [-0.2, 0.94, 0.42], [0, 0.25, 0]),
					put(
						mug({ color: [0.5, 0.46, 0.38], gloss: 0.7 }, [0.1, 0.045, 0.02]),
						[0.42, 0.94, 0.86],
						[0, -0.5, 0]
					),
					put(box(0.32, 0.012, 0.24, PAPER, 0.002), [-0.02, 0.947, 0.9], [0, 0.12, 0]),
					put(plant, [0.62, 1.26, -1.38], [0, 0, 0], 0.72)
				)
			}
		];
	},
	glows: (time) => [
		{ at: [-0.66, 1.32, 0.6], size: 1.1, color: [0.22, 0.14, 0.05] },
		{ at: [1.4, 1.5, -0.6], size: 2, color: [0.05, 0.04, 0.025] },
		...steam([0.42, 1.14, 0.86], time)
	]
};

/** The planets above the stage: how far out, how far down, their size and color. */
const HUNG: [number, number, number, Point][] = [
	[0.42, 0.42, 0.07, [0.5, 0.42, 0.35]],
	[0.72, 0.62, 0.11, [0.75, 0.5, 0.2]],
	[1.02, 0.36, 0.12, [0.08, 0.28, 0.6]],
	[1.3, 0.66, 0.085, [0.6, 0.12, 0.05]],
	[1.62, 0.5, 0.21, [0.6, 0.36, 0.2]],
	[1.98, 0.42, 0.16, [0.68, 0.55, 0.3]]
];

/** How far out the transmitter's rings are, from 0 to 1, one after the other. */
const ringAt = (time: number, ring: number) => (time / 4.2 + ring / 3) % 1;

/** The top of the transmitter, which rings go out from. */
const MAST: Point = [1.35, 2.42, -0.7];

const galaxywide: RadioScene = {
	eye: [0.5, 1.5, 6.4],
	look: [0, 1.25, 0],
	tall: 0.265,
	drift: 0.13,
	back: { top: [0.003, 0.003, 0.012], low: [0.012, 0.007, 0.03], gas: [0.03, 0.012, 0.06] },
	stars: starfield(200, 41),
	sky: [0.09, 0.065, 0.085],
	ground: [0.035, 0.018, 0.015],
	lamps: [
		{ at: [0.1, 3.3, 2.2], color: [3.4, 2.6, 1.6], reach: 2 },
		{ at: [-3, 2.6, 1.5], color: [0.45, 0.35, 1], reach: 2.6 },
		{ at: [3, 1, 1.8], color: [0.9, 0.3, 0.12], reach: 2.2 }
	],
	pieces: () => {
		const velvet: Paint = { color: [0.27, 0.014, 0.025], gloss: 0.12 };
		const stand = join(
			...range(3).map((i) => {
				const angle = (i / 3) * TAU + 0.4;
				return rod(
					[0, 0.16, 0],
					[Math.cos(angle) * 0.2, 0.01, Math.sin(angle) * 0.2],
					0.012,
					METAL
				);
			}),
			rod([0, 0.1, 0], [0, 0.92, 0], 0.014, METAL),
			put(
				join(
					box(0.44, 0.3, 0.015, STEEL, 0.005),
					put(box(0.44, 0.02, 0.06, STEEL, 0.005), [0, -0.15, 0.03]),
					...[-1, 1].map((side) =>
						put(
							box(0.19, 0.26, 0.008, { ...PAPER, glow: 0.12 }, 0.002),
							[side * 0.1, 0.005, 0.015],
							[0, side * -0.09, 0]
						)
					),
					...[-1, 1].flatMap((side) =>
						range(4).map((i) =>
							put(
								box(0.15, 0.008, 0.004, BLACK, 0.001),
								[side * 0.1, 0.09 - i * 0.055, 0.024],
								[0, side * -0.09, 0]
							)
						)
					)
				),
				[0, 0.98, 0],
				[-0.35, 0, 0]
			)
		);
		const curtain = (from: number, to: number, z: number) =>
			sheet(
				(u, v) => [
					from + (to - from) * u,
					4 - v * 3.7,
					z + Math.sin(u * (to - from) * 13) * 0.11 + Math.sin(u * (to - from) * 5) * 0.05
				],
				Math.round((to - from) * 34),
				2,
				velvet
			);
		const stands: [number, number, number][] = [
			[-1.75, 0.1, 0.5],
			[-1.05, -0.45, 0.3],
			[0.95, -0.45, -0.3],
			[1.65, 0.1, -0.5],
			[-0.32, -0.75, 0.08]
		];
		const transmitter = join(
			...range(4).map((i) => {
				const [x, z] = [i % 2 ? 1 : -1, i < 2 ? 1 : -1];
				return rod(
					[MAST[0] + x * 0.26, 0, MAST[2] + z * 0.2],
					[MAST[0] + x * 0.03, MAST[1] - 0.12, MAST[2] + z * 0.03],
					0.016,
					METAL
				);
			}),
			...range(8).flatMap((i) => {
				const wide = (at: number) => 0.26 - (at / 8) * 0.22;
				const high = (at: number) => (at / 8) * (MAST[1] - 0.12);
				return [-1, 1].map((side) =>
					rod(
						[MAST[0] - side * wide(i), high(i), MAST[2] + wide(i) * 0.77],
						[MAST[0] + side * wide(i + 1), high(i + 1), MAST[2] + wide(i + 1) * 0.77],
						0.008,
						METAL
					)
				);
			}),
			rod([MAST[0], MAST[1] - 0.15, MAST[2]], MAST, 0.012, METAL),
			put(ball(0.045, { color: [0.6, 0.85, 1], glow: 3 }, 14), MAST)
		);
		const mobile = join(
			rod([0, 0.1, 0], [0, 1.5, 0], 0.008, METAL),
			put(ball(0.16, { color: [1, 0.6, 0.15], glow: 1.3 }, 24), [0, -0.12, 0]),
			...HUNG.flatMap(([out, down, size, color], i) => {
				const angle = i * 2.25 + 0.4;
				const [x, z] = [Math.cos(angle) * out, Math.sin(angle) * out];
				return [
					rod([0, 0.1 + i * 0.02, 0], [x, 0.1 + i * 0.02, z], 0.007, {
						color: [0.6, 0.4, 0.15],
						gloss: 0.9
					}),
					rod([x, 0.1 + i * 0.02, z], [x, 0.1 - down, z], 0.003, METAL),
					put(
						ball(
							size,
							(_, v) => ({
								color: scaled(color, 0.75 + 0.4 * Math.abs(Math.sin(v * 14 + i))),
								glow: 0.12,
								gloss: 0.35
							}),
							24
						),
						[x, 0.1 - down, z]
					)
				];
			}),
			(() => {
				const angle = 5 * 2.25 + 0.4;
				return put(
					hoop(0.26, 0.014, { color: [0.7, 0.6, 0.4], glow: 0.12 }),
					[Math.cos(angle) * 1.98, -0.32, Math.sin(angle) * 1.98],
					[1.25, 0.2, 0]
				);
			})()
		);
		return [
			{
				shape: join(
					put(
						floor(
							26,
							4.4,
							{ color: [0.26, 0.13, 0.055], gloss: 0.55 },
							stands.map(([x, z]) => [x, z, 0.35]),
							0.22
						),
						[0, 0, 0]
					),
					put(box(26, 0.5, 0.12, DARK_WOOD), [0, -0.26, 2.2]),
					curtain(-10, -1.55, -1.6),
					curtain(2.5, 6, -1.6),
					curtain(2.45, 5, 0.6),
					curtain(-9, -2.9, 0.6)
				)
			},
			{
				shape: join(
					...stands.map(([x, z, turn]) => put(stand, [x, 0, z], [0, turn, 0])),
					put(microphone(), [0.35, 0, 1.1])
				)
			},
			{
				shape: mobile,
				move: (time) => ({ at: [-0.35, 2.35, 0.1], turn: [0, time * 0.09, 0], size: 0.52 })
			},
			{ shape: transmitter },
			...range(3).map(
				(i): ScenePiece => ({
					shape: hoop(1, 0.007, {
						color: [0.4, 0.75, 1],
						glow: 1.8,
						beat: (i + 1) as 1 | 2 | 3
					}),
					move: (time) => ({ at: MAST, turn: [0, 0.1, 0], size: 0.08 + ringAt(time, i) * 1.5 })
				})
			)
		];
	},
	beats: (time) => range(3).map((i) => Math.max(0, 1 - ringAt(time, i)) ** 1.5),
	glows: (() => {
		const random = seededRandom(33);
		const galaxy = range(260).map((i) => {
			const out = random() ** 0.8;
			const spread = (random() - 0.5) * (0.35 + (1 - out) * 1.2);
			return {
				out: out * 3.1,
				angle: (i % 2) * Math.PI + out * 4.6 + spread,
				size: 0.06 + random() ** 3 * 0.12,
				color: scaled(
					out < 0.25 ? [1, 0.75, 0.45] : out < 0.6 ? [0.65, 0.6, 1] : [0.35, 0.6, 1],
					0.25 + random() * 0.5
				)
			};
		});
		return (time: number): Glow[] => [
			{ at: [0.35, 1.72, -5], size: 1.5, color: [0.4, 0.27, 0.14] },
			{ at: [0.35, 1.72, -5], size: 4.6, color: [0.07, 0.05, 0.14] },
			...galaxy.map(({ out, angle, size, color }): Glow => {
				const turn = angle - time * 0.03;
				const [x, y] = [Math.cos(turn) * out, Math.sin(turn) * out * 0.42];
				return {
					at: [0.35 + x, 1.72 + y + x * 0.16, -5 + Math.sin(turn) * out * 0.5],
					size,
					color
				};
			}),
			{ at: MAST, size: 0.7, color: scaled([0.25, 0.45, 0.7], 0.6 + 0.4 * beatOf(time, 1.4)) },
			{ at: [-0.35, 2.29, 0.1], size: 0.7, color: [0.2, 0.1, 0.025] },
			{ at: [0.35, 1.3, 1.2], size: 0.9, color: [0.14, 0.11, 0.07] }
		];
	})()
};

/** The scene for each station, by the station's ID. */
export const RADIO_SCENES: Record<string, RadioScene> = {
	scan,
	broadside,
	'orb-rebel': orbRebel,
	'slow-fi': slowFi,
	'earth-sounds': earthSounds,
	'night-shift': nightShift,
	nostalginator,
	'npr-ancients': nprAncients,
	galaxywide
};
