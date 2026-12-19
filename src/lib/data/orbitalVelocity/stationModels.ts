import type {
	LinearColor,
	StationClassId,
	StationColors,
	StationCount,
	StationModel,
	StationPaint,
	StationPart
} from '$lib/types/orbitalVelocity';

type Vec3 = [number, number, number];
type Profile = [number, number][];
type Part<K extends StationPart['kind']> = Extract<StationPart, { kind: K }>;

const TAU = Math.PI * 2;
const QUARTER = Math.PI / 2;

const HULL: StationPaint = 'hull';
const WHITE: StationPaint = 'plating';
const PANEL: StationPaint = 'frame';
const DARK: LinearColor = [0.07, 0.075, 0.085];
const SOLAR: LinearColor = [0.015, 0.035, 0.12];
const RUST: LinearColor = [0.24, 0.1, 0.05];
const YELLOW: LinearColor = [0.5, 0.3, 0.03];
const GREEN: LinearColor = [0.04, 0.14, 0.05];
const RED_LIGHT: LinearColor = [1, 0.07, 0.04];
const BLUE_LIGHT: StationPaint = 'lights';
const WARM_LIGHT: LinearColor = [1, 0.75, 0.4];
const WARM_WINDOWS: LinearColor = [1, 0.72, 0.36];
const COOL_WINDOWS: LinearColor = [0.6, 0.85, 1];

const colors = (accent: LinearColor, windows: LinearColor): StationColors => ({
	hull: [0.34, 0.34, 0.33],
	plating: [0.52, 0.52, 0.5],
	frame: [0.15, 0.16, 0.18],
	accent,
	windows,
	lights: [0.35, 0.75, 1]
});

const count = (label: string, min: number, start: number, max: number): StationCount => ({
	label,
	min,
	max,
	start
});

/** Checks that a model's parts only use counts that it has. */
const model = <Key extends string>(
	made: Omit<StationModel, 'counts' | 'parts'> & {
		counts: Record<Key, StationCount>;
		parts: (counts: Record<NoInfer<Key>, number>) => StationPart[];
	}
) => made as StationModel;

/** `count` numbers `gap` apart, with 0 in the middle. */
const spread = (count: number, gap: number): number[] =>
	Array.from({ length: count }, (_, i) => (i - (count - 1) / 2) * gap);

/** A closed cylinder with beveled ends. */
const tube = (r: number, from: number, to: number, bevel = 0.03): Profile => [
	[0, from],
	[r - bevel, from],
	[r, from + bevel],
	[r, to - bevel],
	[r - bevel, to],
	[0, to]
];

/** Part of a ball, from one angle above its middle to another. Flatter or taller with `stretch`. */
function ball(r: number, y = 0, from = -QUARTER, to = QUARTER, stretch = 1): Profile {
	const steps = Math.ceil(((to - from) / Math.PI) * 18);
	return Array.from({ length: steps + 1 }, (_, i) => {
		const angle = from + ((to - from) * i) / steps;
		return [Math.max(0, r * Math.cos(angle)), y + r * stretch * Math.sin(angle)];
	});
}

/** A hoop with a nearly square section. */
const hoop = (outer: number, width: number, height: number, y = 0, bevel = 0.05): Profile => {
	const [inner, half] = [outer - width, height / 2];
	return [
		[inner + bevel, y - half],
		[outer - bevel, y - half],
		[outer, y - half + bevel],
		[outer, y + half - bevel],
		[outer - bevel, y + half],
		[inner + bevel, y + half],
		[inner, y + half - bevel],
		[inner, y - half + bevel],
		[inner + bevel, y - half]
	];
};

const BOWL: Profile = [
	[0, 0],
	[0.3, 0.03],
	[0.6, 0.13],
	[0.85, 0.29],
	[1, 0.45],
	[0.97, 0.45],
	[0.83, 0.32],
	[0.58, 0.17],
	[0.3, 0.07],
	[0, 0.04]
];
const scaled = (profile: Profile, by: number): Profile => profile.map(([r, y]) => [r * by, y * by]);

const lathe = (profile: Profile, rest: Omit<Part<'lathe'>, 'kind' | 'profile'>): Part<'lathe'> => ({
	kind: 'lathe',
	profile,
	...rest
});
const block = (
	at: Vec3,
	size: Vec3,
	rest: Omit<Part<'block'>, 'kind' | 'at' | 'size'>
): Part<'block'> => ({ kind: 'block', at, size, ...rest });
const truss = (
	at: Vec3,
	[length, width, bays]: Vec3,
	color: StationPart['color'],
	turn?: Vec3
): StationPart => ({ kind: 'truss', at, length, width, bays, color, turn });
const beacon = (at: Vec3, extra: Pick<StationPart, 'around' | 'mirror' | 'spins'> = {}) =>
	block(at, [0.045, 0.045, 0.045], { color: RED_LIGHT, light: 'blink', ...extra });

/** A spot `angle` around the axis. Turning a part by the same angle faces it outward. */
const around = (angle: number, r: number, y: number): Vec3 => [
	Math.cos(angle) * r,
	y,
	-Math.sin(angle) * r
];

/** Evenly spread numbers from 0 to 1 that look random. */
const scatter = (i: number, step = 0.618034) => (i * step + 0.37) % 1;

/** A cylinder with a turning ring around it. */
const RING = model({
	colors: colors([0.03, 0.17, 0.5], WARM_WINDOWS),
	detail: 11.5,
	counts: {
		rings: count('Rings', 0, 1, 5),
		spokes: count('Spokes', 2, 4, 12),
		panels: count('Solar panels', 0, 2, 6)
	},
	parts: ({ rings, spokes, panels }) => [
		lathe(
			[
				[0, -0.75],
				[0.2, -0.75],
				[0.26, -0.65],
				[0.26, 0.55],
				[0.2, 0.68],
				[0, 0.68]
			],
			{ color: HULL, windows: 0.5 }
		),
		lathe(
			[
				[0.2, 0.4],
				[0.27, 0.4],
				[0.27, 0.48],
				[0.2, 0.48]
			],
			{ color: 'accent' }
		),
		lathe(
			[
				[0.1, 0.88],
				[0, 0.88]
			],
			{ color: BLUE_LIGHT, light: 'steady' }
		),
		lathe(
			[
				[0.15, 0.66],
				[0.15, 0.86],
				[0.12, 0.9],
				[0.1, 0.9],
				[0.1, 0.86]
			],
			{ color: PANEL }
		),
		lathe(
			[
				[0, -1.02],
				[0.12, -1.02],
				[0.16, -0.96],
				[0.16, -0.74]
			],
			{ color: DARK }
		),
		block([0.55, -0.87, 0], [0.8, 0.03, 0.03], { color: PANEL, around: panels }),
		block([0.6, -0.87, 0], [0.62, 0.3, 0.015], { color: SOLAR, gloss: 0.7, around: panels }),
		block([0.14, 0.86, 0], [0.02, 0.4, 0.02], { color: PANEL }),
		beacon([0.14, 1.08, 0]),
		...spread(rings, rings > 4 ? 0.26 : 0.32).flatMap((y) => [
			lathe(
				[
					[0.2, y - 0.14],
					[0.31, y - 0.14],
					[0.34, y - 0.09],
					[0.34, y + 0.09],
					[0.31, y + 0.14],
					[0.2, y + 0.14]
				],
				{ color: PANEL }
			),
			lathe(hoop(1, 0.17, 0.2, y, 0.045), { color: HULL, windows: 0.7, spins: true }),
			block([0.575, y, 0], [0.55, 0.07, 0.07], { color: PANEL, around: spokes, spins: true })
		])
	]
});

/** A few modules on a girder. */
const OUTPOST = model({
	colors: colors([0.55, 0.16, 0.02], WARM_WINDOWS),
	detail: 10,
	counts: { panels: count('Solar panel pairs', 0, 2, 4), bands: count('Bands', 0, 1, 4) },
	parts: ({ panels, bands }) => [
		truss([0, 0, 0], [1.7, 0.15, 10], HULL),
		lathe(tube(0.23, -0.38, 0.32, 0.05), { color: WHITE, windows: 0.5 }),
		...[0.2, -0.26, 0.28, -0.18]
			.slice(0, bands)
			.map((y) => lathe(hoop(0.245, 0.06, bands > 2 ? 0.05 : 0.07, y, 0.01), { color: 'accent' })),
		lathe(tube(0.17, -0.62, 0.62, 0.05), {
			color: HULL,
			windows: 0.45,
			at: [0, 0.02, 0.05],
			turn: [0, 0, QUARTER]
		}),
		lathe(tube(0.185, -0.04, 0.04, 0.01), {
			color: 'accent',
			at: [0.46, 0.02, 0.05],
			turn: [0, 0, QUARTER],
			mirror: true
		}),
		lathe(tube(0.1, 0, 0.16, 0.02), {
			color: PANEL,
			at: [0, 0.02, 0.18],
			turn: [QUARTER, 0, 0]
		}),
		lathe(tube(0.065, 0, 0.17, 0.005), {
			color: BLUE_LIGHT,
			light: 'steady',
			at: [0, 0.02, 0.18],
			turn: [QUARTER, 0, 0]
		}),
		...(panels
			? [
					block([0.06 + panels * 0.24, -0.68, 0], [0.02 + panels * 0.48, 0.03, 0.03], {
						color: PANEL,
						mirror: true
					})
				]
			: []),
		...Array.from({ length: panels }, (_, i) =>
			block([0.38 + i * 0.48, -0.68, 0], [0.4, 0.5, 0.015], {
				color: SOLAR,
				gloss: 0.7,
				windows: 0,
				mirror: true
			})
		),
		lathe(scaled(BOWL, 0.36), {
			color: WHITE,
			smooth: true,
			at: [0.02, 0.84, 0],
			turn: [0.75, 0, -0.45]
		}),
		block([0.02, 0.84, 0], [0.03, 0.12, 0.03], { color: PANEL }),
		beacon([0, -0.9, 0]),
		beacon([0.64, 0.2, 0.05], { mirror: true })
	]
});

/** Round tanks around a pumping tower. */
const DEPOT = model({
	colors: colors([0.55, 0.28, 0.02], WARM_WINDOWS),
	detail: 15,
	counts: { tanks: count('Tanks in a layer', 2, 3, 6), layers: count('Layers', 1, 2, 3) },
	parts: ({ tanks, layers }) => [
		truss([0, -0.1, 0], [1.9, 0.2, 10], PANEL),
		...[[-0.05], [-0.45, 0.36], [-0.62, -0.05, 0.52]][layers - 1].flatMap((y, tier) => {
			const at: Vec3 = [0.55, y, 0];
			// As big as fits beside and above each other.
			const size = Math.min(layers > 2 ? 0.26 : 0.35, 0.405 * Math.sin(Math.PI / tanks));
			const tall = Math.min(0.4, size * 1.15);
			return [
				lathe(ball(size), { color: WHITE, windows: 0, smooth: true, at, around: tanks }),
				lathe(hoop(size + 0.015, 0.05, 0.07, 0, 0.01), {
					color: tier ? 'accent' : RUST,
					at,
					around: tanks
				}),
				lathe(tube(size * 0.29, -tall, tall, 0.02), { color: PANEL, at, around: tanks }),
				block([0.22, y, 0], [0.4, 0.06, 0.06], { color: YELLOW, around: tanks })
			];
		}),
		block([0.55, -0.05, 0], [0.04, 1.2, 0.04], { color: HULL, around: tanks }),
		lathe(hoop(0.62, 0.07, 0.05, -0.045, 0.015), { color: PANEL }),
		lathe(tube(0.24, 0.72, 0.98, 0.05), { color: HULL, windows: 0.7 }),
		lathe(tube(0.3, 0.84, 0.9, 0.02), { color: 'accent' }),
		lathe(tube(0.09, 0.96, 1.1, 0.02), { color: BLUE_LIGHT, light: 'steady' }),
		lathe(
			[
				[0, -0.95],
				[0.07, -0.95],
				[0.14, -1.15],
				[0, -1.15]
			],
			{ color: DARK }
		),
		lathe(tube(0.1, -1.17, -1.1, 0.01), { color: [1, 0.35, 0.06], light: 'steady' }),
		beacon([0.55, [0.57, 0.78, 0.84][layers - 1], 0], { around: tanks })
	]
});

const CONTAINERS: StationPart['color'][] = [
	'accent',
	[0.42, 0.1, 0.05],
	[0.45, 0.28, 0.04],
	[0.36, 0.37, 0.37],
	[0.05, 0.22, 0.2],
	[0.2, 0.08, 0.06]
];

/** Arms full of containers under a round concourse. */
const MARKET = model({
	colors: colors([0.03, 0.2, 0.42], WARM_WINDOWS),
	detail: 20,
	counts: { arms: count('Arms', 3, 10, 14), racks: count('Containers along an arm', 0, 3, 3) },
	parts: ({ arms, racks }) => [
		lathe(tube(0.24, -0.62, 0.62, 0.05), { color: HULL, windows: 0.6, spins: true }),
		lathe(
			[
				[0.2, 0.2],
				[0.5, 0.24],
				[0.62, 0.3],
				[0.62, 0.42],
				[0.5, 0.5],
				[0.2, 0.54]
			],
			{ color: WHITE, windows: 0.75, spins: true }
		),
		lathe(hoop(0.635, 0.05, 0.03, 0.36, 0.005), { color: 'accent', spins: true }),
		lathe(ball(0.2, 0.6, 0), {
			color: [0.05, 0.12, 0.16],
			gloss: 0.9,
			windows: 0.3,
			smooth: true,
			spins: true
		}),
		lathe(hoop(0.98, 0.04, 0.04, -0.1, 0.01), { color: PANEL, spins: true }),
		...Array.from({ length: arms }, (_, arm) => {
			const angle = (arm / arms) * TAU;
			const turn: Vec3 = [0, angle, 0];
			const pieces = [
				block(around(angle, 0.6, -0.1), [0.78, 0.035, 0.05], { color: PANEL, turn, spins: true })
			];
			for (let i = 0; i < 12; i++) {
				const [slot, level, side] = [i % 3, i % 2 ? -1 : 1, i < 6 ? -1 : 1];
				const pick = scatter(arm * 12 + i);
				// Some of the racks are empty.
				if (pick < 0.16 || slot >= racks) continue;
				const [x, , z] = around(angle, 0.46 + slot * 0.205, 0);
				const out: Vec3 = [
					x + Math.sin(angle) * side * 0.052,
					0,
					z + Math.cos(angle) * side * 0.052
				];
				pieces.push(
					block([out[0], -0.1 + level * 0.075, out[2]], [0.185, 0.1, 0.092], {
						color: CONTAINERS[Math.floor(scatter(arm * 12 + i, 0.7548777) * CONTAINERS.length)],
						windows: 0,
						turn,
						spins: true
					})
				);
			}
			return pieces;
		}).flat(),
		lathe(hoop(0.4, 0.2, 0.12, -0.48, 0.03), { color: HULL, windows: 0.5, spins: true }),
		block([0.41, -0.48, 0], [0.03, 0.06, 0.12], {
			color: BLUE_LIGHT,
			light: 'steady',
			around: 6,
			spins: true
		}),
		lathe(tube(0.1, -0.85, -0.6, 0.03), { color: PANEL }),
		block([0, 0.9, 0], [0.02, 0.36, 0.02], { color: PANEL }),
		beacon([0, 1.08, 0]),
		beacon([1, -0.1, 0], { around: 5, spins: true })
	]
});

/** A square frame of beams around the axis. */
const frame = (
	y: number,
	wide: number,
	deep: number,
	beam: number,
	look: Pick<StationPart, 'color'>
): StationPart[] => [
	block([0, y, deep / 2], [wide + beam, beam, beam], look),
	block([0, y, -deep / 2], [wide + beam, beam, beam], look),
	block([wide / 2, y, 0], [beam, beam, deep], { ...look, mirror: true })
];

/** An open dock around a ship that's plated at the back and still ribs at the front. */
const SHIPYARD = model({
	colors: colors([0.5, 0.3, 0.02], WARM_WINDOWS),
	detail: 22,
	counts: {
		frames: count('Frames', 2, 5, 9),
		ribs: count('Ribs on the ship', 0, 7, 9),
		cranes: count('Cranes', 0, 2, 4)
	},
	parts: ({ frames, ribs, cranes }) => [
		...[-0.42, 0.42].flatMap((x) =>
			[-0.34, 0.34].map((z) => truss([x, 0, z], [2.1, 0.09, 22], HULL))
		),
		...spread(frames, 1.92 / (frames - 1)).flatMap((y) =>
			frame(y, 0.84, 0.68, 0.055, { color: PANEL })
		),
		...spread(frames, 1.92 / (frames - 1)).map((y) =>
			block([0.42, y, 0.39], [0.05, 0.05, 0.03], {
				color: WARM_LIGHT,
				light: 'steady',
				mirror: true
			})
		),

		block([0, -0.42, 0], [0.36, 0.7, 0.24], { color: WHITE, windows: 0.25 }),
		block([0, -0.45, 0.15], [0.16, 0.36, 0.08], { color: HULL, windows: 0.6, front: [0.8, 0.5] }),
		block([0.22, -0.55, 0], [0.12, 0.45, 0.14], {
			color: RUST,
			windows: 0,
			front: [0.5, 0.8],
			mirror: true
		}),
		lathe(tube(0.075, -0.95, -0.76, 0.01), { color: DARK, at: [0.1, 0, 0], mirror: true }),
		block([0, 0.3, -0.02], [0.05, 0.86, 0.05], { color: RUST }),
		...Array.from({ length: ribs }, (_, i) => 0.03 + i * 0.12).flatMap((y, i) =>
			frame(y, 0.34 - i * 0.036, 0.22 - i * 0.02, 0.022, { color: RUST })
		),
		block([0.1, 0.06, 0.11], [0.12, 0.2, 0.012], { color: WHITE, windows: 0 }),
		block([-0.16, 0.2, 0.02], [0.012, 0.24, 0.12], { color: WHITE, windows: 0 }),

		...[0.14, 0.62, -0.34, -0.8]
			.slice(0, cranes)
			.flatMap((y) => [
				block([0, y, 0.4], [0.9, 0.06, 0.06], { color: 'accent' }),
				block([y / 2 - 0.1, y, 0.3], [0.04, 0.04, 0.2], { color: 'accent' }),
				block([y / 2 - 0.1, y, 0.19], [0.03, 0.03, 0.03], { color: [0.7, 0.9, 1], light: 'blink' })
			]),

		lathe(tube(0.15, -0.5, 0.3, 0.04), { color: HULL, windows: 0.65, at: [0.64, -0.2, 0] }),
		lathe(tube(0.16, -0.04, 0.04, 0.01), { color: 'accent', at: [0.64, -0.05, 0] }),
		block([0.5, -0.2, 0], [0.16, 0.1, 0.1], { color: PANEL }),
		block([-0.62, -0.1, 0], [0.34, 0.03, 0.03], { color: PANEL }),
		block([-0.72, -0.1, 0], [0.32, 0.9, 0.015], { color: SOLAR, gloss: 0.7, windows: 0 }),
		beacon([0.42, 1.07, 0.34], { mirror: true }),
		beacon([0.42, -1.07, 0.34], { mirror: true })
	]
});

/** Stands a part up `r` from the middle of a rock, `lean` down from its top and `angle` around it. */
const onRock = (lean: number, angle: number, r: number) => ({
	at: around(angle, Math.sin(lean) * r, Math.cos(lean) * r),
	turn: [lean, angle + QUARTER, 0] as Vec3
});

/** A dug-out asteroid with domes, a headframe and a dock. */
const MINE = model({
	colors: colors([0.5, 0.26, 0.02], WARM_WINDOWS),
	detail: 18,
	counts: {
		domes: count('Domes', 0, 3, 3),
		huts: count('Huts', 0, 5, 5),
		tunnels: count('Tunnels', 0, 5, 5)
	},
	parts: ({ domes, huts, tunnels }) =>
		(
			[
				{ kind: 'rock', seed: 12, size: 1, color: [0.2, 0.15, 0.115], spins: true },
				lathe(tube(0.2, 0.2, 0.86, 0.04), { color: HULL, windows: 0.6, spins: true }),
				lathe(tube(0.26, 0.74, 0.8, 0.02), { color: 'accent', spins: true }),
				truss([0, 1.02, 0], [0.4, 0.1, 4], YELLOW),
				beacon([0, 1.25, 0]),
				lathe(tube(0.17, 0.3, 0.98, 0.03), { color: PANEL, turn: [QUARTER, 0, 0], windows: 0 }),
				lathe(hoop(0.2, 0.06, 0.07, 0.95, 0.01), { color: 'accent', turn: [QUARTER, 0, 0] }),
				lathe(tube(0.13, 0.9, 0.99, 0.005), {
					color: BLUE_LIGHT,
					light: 'steady',
					turn: [QUARTER, 0, 0]
				}),
				// Each is given where it stands and how far down the rock's surface is there.
				...[
					{ angle: 0.4, surface: 0.69 },
					{ angle: 2.3, surface: 0.58 },
					{ angle: 4.1, surface: 0.72 }
				]
					.slice(0, domes)
					.map(({ angle, surface }, i) =>
						lathe(ball(0.17 + i * 0.02, 0, 0), {
							color: [0.06, 0.13, 0.15],
							gloss: 0.8,
							windows: 0.5,
							smooth: true,
							...onRock(0.75, angle, surface - 0.03)
						})
					),
				...[
					{ angle: 5.76, surface: 0.59 },
					{ angle: 1.05, surface: 0.47 },
					{ angle: 3.14, surface: 0.92 },
					{ angle: 4.71, surface: 0.58 },
					{ angle: 2.09, surface: 0.52 }
				]
					.slice(0, huts)
					.map(({ angle, surface }, i) =>
						block([0, 0, 0], [0.15, 0.2, 0.12], {
							color: i % 2 ? WHITE : RUST,
							windows: 0.6,
							...onRock(1.2, angle, surface)
						})
					),
				// Tunnel mouths.
				...[
					{ lean: 1.57, angle: 0.52, surface: 0.58 },
					{ lean: 1.9, angle: 2.62, surface: 0.79 },
					{ lean: 1.57, angle: 4.71, surface: 0.57 },
					{ lean: 2.3, angle: 1.57, surface: 0.64 },
					{ lean: 1.9, angle: 5.76, surface: 0.73 }
				]
					.slice(0, tunnels)
					.flatMap(({ lean, angle, surface }) => [
						lathe(tube(0.055, -0.1, 0.065, 0.004), {
							color: WARM_LIGHT,
							light: 'steady',
							...onRock(lean, angle, surface)
						}),
						lathe(tube(0.085, -0.15, 0.05, 0.01), { color: PANEL, ...onRock(lean, angle, surface) })
					])
			] satisfies StationPart[]
		).map((part) => ({ ...part, spins: true }))
});

const PETAL_LEAN = 0.5;
const PETAL = 1.45;

/** A long turning cylinder with strips of land inside and mirrors to light them. */
const HABITAT = model({
	colors: colors([0.03, 0.22, 0.3], WARM_WINDOWS),
	detail: 24,
	counts: {
		rings: count('Rings', 0, 5, 12),
		strips: count('Strips of land', 2, 3, 6),
		mirrors: count('Mirrors', 0, 3, 6)
	},
	parts: ({ rings, strips, mirrors }) => [
		lathe(
			[
				[0.34, -0.85],
				[0.34, 0.85]
			],
			{ color: WHITE, windows: 0.22, around: strips, arc: [0, 0.5 / strips], spins: true }
		),
		lathe(
			[
				[0.325, -0.85],
				[0.325, 0.85]
			],
			{
				color: GREEN,
				gloss: 0.9,
				windows: 0.3,
				around: strips,
				arc: [0.5 / strips, 1 / strips],
				spins: true
			}
		),
		...spread(rings, Math.min(0.3, 1.5 / rings)).map((y) =>
			lathe(hoop(0.35, 0.03, 0.03, y, 0.005), { color: HULL, spins: true })
		),
		lathe(hoop(0.37, 0.1, 0.1, 0.85, 0.02), { color: PANEL, spins: true }),
		lathe(hoop(0.37, 0.1, 0.1, -0.85, 0.02), { color: PANEL, spins: true }),
		lathe(ball(0.34, 0.85, 0, QUARTER, 0.5), {
			color: HULL,
			windows: 0.3,
			smooth: true,
			spins: true
		}),
		lathe(ball(0.34, -0.85, -QUARTER, 0, 0.5), {
			color: HULL,
			windows: 0.3,
			smooth: true,
			spins: true
		}),
		block(
			[0.36 + (Math.sin(PETAL_LEAN) * PETAL) / 2, -0.85 + (Math.cos(PETAL_LEAN) * PETAL) / 2, 0],
			[0.015, PETAL, 0.32],
			{
				color: [0.16, 0.24, 0.32],
				gloss: 1,
				windows: 0,
				turn: [0, 0, -PETAL_LEAN],
				around: mirrors,
				spins: true
			}
		),
		lathe(tube(0.12, 0.95, 1.2, 0.03), { color: PANEL }),
		lathe(tube(0.08, 1.15, 1.21, 0.005), { color: BLUE_LIGHT, light: 'steady' }),
		lathe(tube(0.13, 1.06, 1.11, 0.01), { color: 'accent' }),
		lathe(tube(0.1, -1.15, -0.95, 0.03), { color: DARK }),
		beacon([0.12, 1.21, 0], { mirror: true })
	]
});

/** Two stubby barrels on a round base. */
const turret = (r: number, y: number, flip: number, count: number): StationPart[] => [
	lathe(tube(0.1, -0.05, 0.05, 0.02), { color: HULL, at: [r, y, 0], around: count, spins: true }),
	block([r + 0.12, y + flip * 0.02, 0.03], [0.22, 0.022, 0.022], {
		color: DARK,
		around: count,
		spins: true
	}),
	block([r + 0.12, y + flip * 0.02, -0.03], [0.22, 0.022, 0.022], {
		color: DARK,
		around: count,
		spins: true
	})
];

/** An armored eight-sided fort. */
const FORTRESS = model({
	colors: colors([0.4, 0.02, 0.015], [1, 0.45, 0.25]),
	detail: 18,
	counts: {
		sides: count('Sides', 5, 8, 12),
		turrets: count('Turrets on each face', 0, 4, 8),
		masts: count('Buttresses', 0, 4, 8)
	},
	parts: ({ sides, turrets, masts }) => [
		lathe(
			[
				[0, -0.36],
				[0.45, -0.34],
				[0.9, -0.1],
				[0.9, 0.1],
				[0.45, 0.34],
				[0, 0.36]
			],
			{ color: PANEL, windows: 0, sides, spins: true }
		),
		lathe(
			[
				[0.5, 0.3],
				[0.52, 0.36],
				[0.44, 0.4],
				[0.3, 0.4]
			],
			{ color: HULL, windows: 0, sides, spins: true }
		),
		lathe(
			[
				[0.3, 0.34],
				[0.27, 0.62],
				[0.2, 0.7],
				[0, 0.7]
			],
			{ color: HULL, windows: 0.5, sides, spins: true }
		),
		lathe(
			[
				[0.29, 0.5],
				[0.29, 0.54]
			],
			{ color: [1, 0.2, 0.08], light: 'steady', sides, spins: true }
		),
		lathe(
			[
				[0.91, -0.02],
				[0.91, 0.02]
			],
			{ color: [1, 0.1, 0.05], light: 'steady', sides, spins: true }
		),
		// Armored wedges over the corners, with a gap for the dock lights.
		...Array.from({ length: sides }, (_, i) => {
			const angle = (i / sides) * TAU - QUARTER;
			return block(around(angle, 0.88, 0), [0.3, 0.26, 0.2], {
				color: HULL,
				windows: 0,
				front: [0.7, 0.6],
				turn: [0, angle, 0],
				spins: true
			});
		}),
		...turret(0.66, 0.29, 1, turrets),
		...turret(0.66, -0.29, -1, turrets),
		block([0.36, 0.48, 0], [0.04, 0.3, 0.04], { color: PANEL, around: masts, spins: true }),
		lathe(tube(0.2, -0.75, -0.3, 0.06), { color: PANEL, windows: 0.3, spins: true }),
		lathe(tube(0.12, -0.78, -0.7, 0.005), { color: BLUE_LIGHT, light: 'steady' }),
		block([0, 0.85, 0], [0.03, 0.34, 0.03], { color: 'accent' }),
		beacon([0, 1.03, 0])
	]
});

/** A large dish on a round lab, inside thin tilted rings. */
const OBSERVATORY = model({
	colors: colors([0.12, 0.06, 0.45], COOL_WINDOWS),
	detail: 15,
	counts: { rings: count('Rings', 0, 2, 3), panels: count('Solar panels', 0, 4, 8) },
	parts: ({ rings, panels }) => [
		lathe(ball(0.3, -0.25), { color: WHITE, windows: 0.45, smooth: true }),
		lathe(hoop(0.33, 0.06, 0.07, -0.25, 0.015), { color: 'accent' }),
		lathe(tube(0.1, -0.02, 0.2, 0.02), { color: PANEL }),
		lathe(
			scaled(BOWL, 0.62).map(([r, y]) => [r, y + 0.16]),
			{ color: WHITE, smooth: true }
		),
		block([0.28, 0.6, 0], [0.02, 0.66, 0.02], { color: PANEL, turn: [0, 0, 0.93], around: 3 }),
		lathe(tube(0.06, 0.74, 0.86, 0.01), { color: PANEL }),
		lathe(ball(0.05, 0.72), { color: BLUE_LIGHT, light: 'steady' }),
		lathe(tube(0.09, -0.85, -0.5, 0.02), { color: PANEL }),
		block([0.3, -0.72, 0], [0.4, 0.2, 0.012], {
			color: SOLAR,
			gloss: 0.7,
			windows: 0,
			around: panels
		}),
		...[
			lathe(hoop(1, 0.05, 0.06, 0, 0.012), {
				color: HULL,
				windows: 0,
				turn: [0.42, 0, 0],
				spins: true
			}),
			lathe(hoop(0.9, 0.04, 0.05, 0, 0.01), { color: 'accent', turn: [-0.3, 0, 0.3], spins: true }),
			lathe(hoop(0.81, 0.035, 0.045, 0, 0.01), { color: HULL, turn: [0.1, 0, -0.45], spins: true })
		].slice(0, rings),
		...(rings ? [beacon([0.98, 0, 0], { spins: true, mirror: true })] : [])
	]
});

/** City blocks on a plate, taller toward the middle. */
const city = (count: number): StationPart[] =>
	Array.from({ length: count }, (_, i) => {
		const r = 0.1 + Math.sqrt(i / count) * 0.5;
		const angle = i * 2.399963;
		const tall = (0.1 + 0.42 * (1 - r / 0.62) ** 1.3) * (0.65 + 0.7 * scatter(i));
		const wide = 0.055 + 0.04 * scatter(i, 0.7548777);
		return block(
			around(angle, r, 0.09 + tall / 2),
			[wide, tall, wide * (0.8 + 0.5 * scatter(i, 0.43))],
			{
				color: i % 5 === 0 ? PANEL : i % 3 ? HULL : WHITE,
				windows: 0.65,
				turn: [0, angle, 0],
				spins: true
			}
		);
	});

const SPACEPORT = model({
	colors: colors([0.02, 0.2, 0.32], WARM_WINDOWS),
	detail: 34,
	counts: {
		towers: count('Towers', 0, 46, 80),
		pads: count('Landing pads', 0, 8, 12),
		gardens: count('Gardens', 0, 4, 8)
	},
	parts: ({ towers, pads, gardens }) => [
		lathe(
			[
				[0, -0.34],
				[0.2, -0.3],
				[0.34, -0.2],
				[0.92, -0.06],
				[1, -0.02],
				[1, 0.06],
				[0.96, 0.09],
				[0.66, 0.09]
			],
			{ color: HULL, windows: 0.6, spins: true }
		),
		lathe(
			[
				[0.68, 0.09],
				[0.66, 0.11],
				[0, 0.11]
			],
			{ color: PANEL, windows: 0, spins: true }
		),
		lathe(hoop(1.01, 0.04, 0.02, 0.02, 0.004), { color: BLUE_LIGHT, light: 'steady', spins: true }),
		lathe(tube(0.11, 0.06, 0.76, 0.03), { color: WHITE, windows: 0.75, spins: true }),
		lathe(hoop(0.17, 0.09, 0.05, 0.64, 0.015), { color: 'accent', windows: 0.8, spins: true }),
		block([0, 0.92, 0], [0.02, 0.34, 0.02], { color: PANEL, spins: true }),
		beacon([0, 1.1, 0]),
		...city(towers),
		lathe(tube(0.115, 0.08, 0.115, 0.01), {
			color: PANEL,
			at: [0.82, 0, 0],
			around: pads,
			spins: true
		}),
		lathe(hoop(0.1, 0.018, 0.012, 0.118, 0.003), {
			color: WARM_LIGHT,
			light: 'steady',
			at: [0.82, 0, 0],
			around: pads,
			spins: true
		}),
		lathe(ball(0.1, 0.1, 0, QUARTER, 0.8), {
			color: GREEN,
			gloss: 1,
			windows: 0,
			smooth: true,
			at: [0.6, 0, 0.1],
			around: gardens,
			spins: true
		}),
		lathe(tube(0.12, -0.6, -0.28, 0.05), { color: PANEL, windows: 0.4, spins: true }),
		block([0, -0.75, 0], [0.03, 0.36, 0.03], { color: PANEL }),
		beacon([0, -0.94, 0])
	]
});

/** An old cargo ship that's been moored and built onto. Its nose points along the axis. */
const HULK = model({
	colors: colors([0.5, 0.05, 0.25], WARM_WINDOWS),
	detail: 20,
	counts: { cargo: count('Cargo containers', 0, 12, 12), modules: count('Added modules', 0, 3, 3) },
	parts: ({ cargo, modules }) => [
		block([0, 0.86, 0], [0.3, 0.36, 0.26], { color: RUST, windows: 0.15, front: [0.5, 0.45] }),
		block([0, 0.55, 0], [0.34, 0.28, 0.3], { color: PANEL, windows: 0.5 }),
		block([0, 0.56, 0.19], [0.2, 0.2, 0.1], { color: HULL, windows: 0.8, front: [0.8, 0.6] }),
		truss([0, 0, 0], [1.1, 0.16, 8], HULL),
		...[0.28, 0.02, -0.24]
			.flatMap((y, row) =>
				[-1, 1].flatMap((x) =>
					[-1, 1].map((z, i) =>
						block([x * 0.16, y, z * 0.12], [0.17, 0.23, 0.2], {
							color: [RUST, HULL, PANEL, YELLOW][(row * 3 + i + (x > 0 ? 2 : 0)) % 4],
							windows: (row + i + (x > 0 ? 1 : 0)) % 2 ? 0.55 : 0
						})
					)
				)
			)
			.slice(0, cargo),
		block([0, -0.62, 0], [0.44, 0.42, 0.34], { color: PANEL, windows: 0.12 }),
		block([0.3, -0.64, 0], [0.16, 0.46, 0.16], {
			color: RUST,
			windows: 0,
			front: [0.7, 0.7],
			mirror: true
		}),
		...[-0.12, 0.12].map((x) =>
			lathe(
				[
					[0, -0.84],
					[0.07, -0.84],
					[0.1, -1.02],
					[0.08, -1.02],
					[0.05, -0.88],
					[0, -0.88]
				],
				{ color: DARK, at: [x, 0, 0] }
			)
		),
		// What's been added since it was moored.
		...[
			[lathe(tube(0.13, -0.16, 0.16, 0.04), { color: WHITE, windows: 0.7, at: [0.1, -0.5, 0.26] })],
			[
				lathe(ball(0.15, 0, 0), {
					color: [0.07, 0.13, 0.16],
					gloss: 0.9,
					windows: 0.5,
					smooth: true,
					at: [-0.1, 0.02, 0.21],
					turn: [QUARTER, 0, 0]
				})
			],
			[
				block([0.46, 0.02, 0], [0.44, 0.06, 0.06], { color: HULL }),
				lathe(tube(0.1, -0.12, 0.12, 0.03), { color: HULL, windows: 0.6, at: [0.7, 0.02, 0] }),
				lathe(tube(0.06, 0.1, 0.135, 0.004), {
					color: BLUE_LIGHT,
					light: 'steady',
					at: [0.7, 0.02, 0]
				})
			]
		]
			.slice(0, modules)
			.flat(),
		block([-0.33, 0.42, 0.1], [0.025, 0.34, 0.12], { color: [1, 0.12, 0.5], light: 'steady' }),
		block([-0.26, 0.42, 0.1], [0.14, 0.03, 0.03], { color: PANEL }),
		block([-0.5, -0.42, 0], [0.5, 0.03, 0.03], { color: PANEL }),
		block([-0.56, -0.42, 0], [0.34, 0.5, 0.015], { color: SOLAR, gloss: 0.7, windows: 0 }),
		beacon([0, 1.06, 0]),
		beacon([0.38, -0.86, 0], { mirror: true })
	]
});

export const STATION_MODELS: Record<StationClassId, StationModel> = {
	ring: RING,
	outpost: OUTPOST,
	depot: DEPOT,
	market: MARKET,
	shipyard: SHIPYARD,
	mine: MINE,
	habitat: HABITAT,
	fortress: FORTRESS,
	observatory: OBSERVATORY,
	spaceport: SPACEPORT,
	hulk: HULK
};
