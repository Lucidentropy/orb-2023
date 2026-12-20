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

interface Fittings {
	color?: StationPart['color'];
	/** How far they stand out. */
	deep?: number;
	/** The size of the biggest, along the axis and around it. */
	size?: [number, number];
	spins?: boolean;
	/** The middle of what they're on, if it's beside the axis. */
	at?: Vec3;
	seed?: number;
}

/** Boxes, hatches and tanks scattered over a cylinder around the axis. */
function fittings(
	count: number,
	r: number,
	[from, to]: [number, number],
	{ color, deep = 0.03, size = [0.09, 0.07], spins, at = [0, 0, 0], seed = 0 }: Fittings = {}
): StationPart[] {
	return Array.from({ length: count }, (_, i) => {
		const pick = (step: number) => scatter(i + seed * 13, step);
		const angle = (i / count + pick(0.43) * 0.06) * TAU;
		const [x, y, z] = around(angle, r, from + (to - from) * pick(0.7548777));
		return block(
			[x + at[0], y + at[1], z + at[2]],
			[
				deep * (1 + pick(0.618034)),
				size[0] * (0.35 + 0.65 * pick(0.5698403)),
				size[1] * (0.35 + 0.65 * pick(0.3819))
			],
			{
				color: color ?? [HULL, PANEL, WHITE, PANEL][i % 4],
				front: i % 3 ? undefined : [0.6, 0.8],
				turn: [0, angle, 0],
				spins
			}
		);
	});
}

/** Pipes running along a cylinder around the axis. */
const piping = (
	count: number,
	r: number,
	[from, to]: [number, number],
	rest: Pick<StationPart, 'spins'> & { color?: StationPart['color']; thick?: number } = {}
): StationPart =>
	lathe(tube((rest.thick ?? 0.024) / 2, from, to, 0.002), {
		color: rest.color ?? PANEL,
		sides: 8,
		at: [r, 0, 0],
		around: count,
		spins: rest.spins
	});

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
		...fittings(14, 0.265, [-0.6, -0.2]),
		...fittings(8, 0.265, [0.2, 0.36], { seed: 2 }),
		piping(6, 0.27, [-0.62, 0.36]),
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
			lathe(hoop(1.012, 0.03, 0.05, y + 0.055, 0.006), { color: 'accent', spins: true }),
			...fittings(22, 1, [y - 0.07, y + 0.01], { spins: true, deep: 0.018, seed: 3 }),
			...[0.1, -0.1].flatMap((side) =>
				fittings(14, 0.915, [y + side, y + side], {
					spins: true,
					deep: 0.05,
					size: [0.05, 0.11],
					seed: side > 0 ? 5 : 8
				})
			),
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
		beacon([0.64, 0.2, 0.05], { mirror: true }),
		...fittings(12, 0.235, [-0.3, 0.26], { size: [0.12, 0.08] }),
		piping(4, 0.24, [-0.36, 0.3]),
		...[-0.5, 0.52].map((y) => block([0, y, 0.04], [0.2, 0.14, 0.2], { color: PANEL })),
		block([0.11, 0.52, 0.12], [0.1, 0.1, 0.12], { color: WHITE, windows: 0.3 })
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
		piping(tanks * 2, 0.13, [-0.9, 0.74], { color: WHITE, thick: 0.03 }),
		piping(tanks, 0.17, [-0.7, 0.5], { color: YELLOW, thick: 0.022 }),
		...fittings(14, 0.15, [-0.85, 0.6], { deep: 0.06, size: [0.1, 0.1] }),
		...fittings(10, 0.24, [0.76, 0.82], { size: [0.05, 0.06] }),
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
						container: true,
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
		...fittings(18, 0.245, [-0.36, 0.14], { spins: true, deep: 0.02 }),
		...fittings(20, 0.4, [-0.42, -0.41], { spins: true, size: [0.04, 0.06] }),
		...fittings(16, 0.5, [0.47, 0.48], { spins: true, deep: 0.05, size: [0.05, 0.07], seed: 4 }),
		piping(8, 0.245, [-0.58, 0.2], { spins: true, thick: 0.016 }),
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
		...fittings(14, 0.152, [-0.64, 0.02], { at: [0.64, 0, 0], deep: 0.02, size: [0.08, 0.05] }),
		...[0.16, 0.28].map((y) =>
			block([0.62, y, 0], [0.2, 0.06, 0.16], { color: PANEL, windows: 0.8 })
		),
		...Array.from({ length: 10 }, (_, i) =>
			block([i % 2 ? 0.42 : -0.42, -0.9 + i * 0.19, 0.4], [0.07 + 0.03 * scatter(i), 0.1, 0.06], {
				color: i % 3 ? HULL : 'accent'
			})
		),
		// Parts waiting to be fitted.
		...Array.from({ length: 5 }, (_, i) =>
			block([-0.52, -0.5 + i * 0.13, 0.3], [0.1, 0.11, 0.08], {
				color: CONTAINERS[i],
				container: true
			})
		),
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
		beacon([0.12, 1.21, 0], { mirror: true }),
		...[0.85, -0.85].flatMap((y, end) =>
			fittings(24, 0.37, [y - 0.03, y + 0.03], {
				spins: true,
				deep: 0.02,
				size: [0.05, 0.06],
				seed: end
			})
		),
		...fittings(14, 0.12, [0.97, 1.04], { deep: 0.03, size: [0.05, 0.04] }),
		...fittings(12, 0.1, [-1.12, -1], { deep: 0.04, size: [0.07, 0.05], seed: 3 })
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
	finish: 1,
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
		...[0.24, 0.29, 0.34].flatMap((y, row) =>
			fittings(sides * 2, 0.64 - row * 0.1, [y - 0.01, y], {
				spins: true,
				deep: 0.06,
				size: [0.05, 0.09],
				seed: row
			})
		),
		...fittings(14, 0.2, [-0.66, -0.4], { spins: true }),
		lathe(tube(0.12, -0.78, -0.7, 0.005), { color: BLUE_LIGHT, light: 'steady' }),
		block([0, 0.85, 0], [0.03, 0.34, 0.03], { color: 'accent' }),
		beacon([0, 1.03, 0])
	]
});

/** A large dish on a round lab, inside thin tilted rings. */
const OBSERVATORY = model({
	colors: colors([0.12, 0.06, 0.45], COOL_WINDOWS),
	finish: 2,
	detail: 15,
	counts: { rings: count('Rings', 0, 2, 3), panels: count('Solar panels', 0, 4, 8) },
	parts: ({ rings, panels }) => [
		lathe(ball(0.3, -0.25), { color: WHITE, windows: 0.45, smooth: true }),
		lathe(hoop(0.33, 0.06, 0.07, -0.25, 0.015), { color: 'accent' }),
		lathe(tube(0.1, -0.02, 0.2, 0.02), { color: PANEL }),
		...fittings(12, 0.1, [0, 0.14], { deep: 0.05, size: [0.06, 0.05] }),
		...fittings(10, 0.09, [-0.8, -0.56], { deep: 0.04, size: [0.09, 0.06], seed: 2 }),
		lathe(hoop(0.46, 0.012, 0.012, 0.31, 0.002), { color: PANEL }),
		block([0.31, 0.262, 0], [0.5, 0.012, 0.012], { color: PANEL, turn: [0, 0, 0.42], around: 8 }),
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
		...fittings(30, 0.62, [-0.14, -0.08], { spins: true, deep: 0.07, size: [0.05, 0.1] }),
		...fittings(36, 1, [-0.005, 0.045], { spins: true, deep: 0.016, size: [0.05, 0.06], seed: 5 }),
		piping(12, 0.125, [-0.56, -0.26], { spins: true, thick: 0.02 }),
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
	finish: 3,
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
							// People live in every other one.
							...((row + i + (x > 0 ? 1 : 0)) % 2 ? { windows: 0.55 } : { container: true })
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
		...Array.from({ length: 12 }, (_, i) =>
			block(
				[(scatter(i) - 0.5) * 0.36, -0.8 + scatter(i, 0.7548777) * 0.36, 0.18],
				[0.03 + 0.05 * scatter(i, 0.43), 0.04 + 0.06 * scatter(i, 0.57), 0.03],
				{ color: [PANEL, RUST, HULL][i % 3] }
			)
		),
		block([-0.33, 0.42, 0.1], [0.025, 0.34, 0.12], { color: [1, 0.12, 0.5], light: 'steady' }),
		block([-0.26, 0.42, 0.1], [0.14, 0.03, 0.03], { color: PANEL }),
		block([-0.5, -0.42, 0], [0.5, 0.03, 0.03], { color: PANEL }),
		block([-0.56, -0.42, 0], [0.34, 0.5, 0.015], { color: SOLAR, gloss: 0.7, windows: 0 }),
		beacon([0, 1.06, 0]),
		beacon([0.38, -0.86, 0], { mirror: true })
	]
});

/** A fat tube bent around the axis. */
const tire = (r: number, thick: number, y = 0, tall = thick): Profile =>
	Array.from({ length: 19 }, (_, i) => {
		const angle = (i / 18) * TAU - Math.PI;
		return [r + Math.cos(angle) * thick, y + Math.sin(angle) * tall];
	});

/** A round turning wheel with a glass roof on the inside, and docks at both ends of its hub. */
const WHEEL = model({
	colors: colors([0.45, 0.06, 0.03], WARM_WINDOWS),
	finish: 2,
	detail: 20,
	counts: {
		wheels: count('Wheels', 1, 1, 3),
		spokes: count('Spokes', 2, 4, 8),
		panels: count('Solar panels', 0, 4, 8)
	},
	parts: ({ wheels, spokes, panels }) => [
		...spread(wheels, 0.36).flatMap((y, i): StationPart[] => [
			lathe(tire(0.86, 0.135, y), { color: WHITE, windows: 0.6, smooth: true, spins: true }),
			lathe(hoop(1.004, 0.03, 0.05, y, 0.008), { color: 'accent', spins: true }),
			...[0.084, -0.084].map((side) =>
				lathe(hoop(0.974, 0.02, 0.03, y + side, 0.005), { color: PANEL, spins: true })
			),
			lathe(
				[
					[0.755, y + 0.085],
					[0.715, y + 0.05],
					[0.715, y - 0.05],
					[0.755, y - 0.085]
				],
				{ color: [0.05, 0.12, 0.15], gloss: 0.9, windows: 0.4, spins: true }
			),
			...Array.from({ length: 16 }, (_, j) =>
				lathe(tire(0.86, 0.143, y), {
					color: j % 4 ? HULL : 'accent',
					smooth: true,
					arc: [(j + 0.46) / 16, (j + 0.54) / 16],
					spins: true
				})
			),
			lathe(tube(0.045, 0.12, 0.74, 0.004), {
				color: HULL,
				windows: 0.4,
				turn: [0, 0, -QUARTER],
				at: [0, y, 0],
				around: spokes,
				spins: true
			}),
			lathe(tube(0.065, 0.3, 0.36, 0.01), {
				color: PANEL,
				turn: [0, 0, -QUARTER],
				at: [0, y, 0],
				around: spokes,
				spins: true
			}),
			lathe(tube(0.2, y - 0.1, y + 0.1, 0.03), { color: HULL, windows: 0.6, spins: true }),
			...fittings(14, 0.2, [y - 0.06, y + 0.06], { spins: true, seed: i })
		]),
		lathe(tube(0.13, -0.18 * wheels - 0.28, 0.18 * wheels + 0.3, 0.03), {
			color: WHITE,
			windows: 0.4
		}),
		lathe(
			[
				[0.13, 0.18 * wheels + 0.16],
				[0.22, 0.18 * wheels + 0.3],
				[0.22, 0.18 * wheels + 0.4],
				[0.17, 0.18 * wheels + 0.4],
				[0.14, 0.18 * wheels + 0.3]
			],
			{ color: HULL, windows: 0.3 }
		),
		lathe(tube(0.14, 0.18 * wheels + 0.28, 0.18 * wheels + 0.33, 0.004), {
			color: BLUE_LIGHT,
			light: 'steady'
		}),
		block([0.21, 0.18 * wheels + 0.4, 0], [0.02, 0.03, 0.03], {
			color: BLUE_LIGHT,
			light: 'blink',
			around: 6
		}),
		truss([0, -0.18 * wheels - 0.42, 0], [0.4, 0.09, 4], PANEL),
		block([0.36, -0.18 * wheels - 0.5, 0], [0.5, 0.2, 0.012], {
			color: SOLAR,
			gloss: 0.7,
			windows: 0,
			around: panels
		}),
		beacon([0, -0.18 * wheels - 0.65, 0])
	]
});

/** Dishes of all sizes on a tall mast, all listening to something else. */
const RELAY = model({
	colors: colors([0.5, 0.2, 0.02], COOL_WINDOWS),
	detail: 13,
	counts: {
		dishes: count('Dishes', 1, 6, 9),
		panels: count('Solar panel pairs', 0, 2, 3),
		whips: count('Antennas', 0, 5, 10)
	},
	parts: ({ dishes, panels, whips }) => [
		truss([0, 0.1, 0], [1.9, 0.13, 14], HULL),
		lathe(tube(0.17, -0.62, -0.2, 0.04), { color: WHITE, windows: 0.55 }),
		lathe(hoop(0.185, 0.04, 0.05, -0.3, 0.01), { color: 'accent' }),
		lathe(tube(0.13, -0.78, -0.6, 0.03), { color: PANEL, windows: 0.3 }),
		lathe(tube(0.08, -0.82, -0.77, 0.004), { color: BLUE_LIGHT, light: 'steady' }),
		...fittings(14, 0.17, [-0.56, -0.36], { deep: 0.04, size: [0.1, 0.07] }),
		...Array.from({ length: dishes }, (_, i): StationPart[] => {
			const angle = i * 2.2 + 0.7;
			const y = 0.98 - i * (1.1 / Math.max(5, dishes));
			const size = i === 1 ? 0.46 : 0.17 + 0.16 * scatter(i, 0.7548777);
			const out = around(angle, 0.12 + size * 0.36, y);
			const turn: Vec3 = [1.05 + 0.5 * scatter(i, 0.43), angle + QUARTER, 0];
			return [
				lathe(scaled(BOWL, size), { color: i % 3 ? WHITE : HULL, smooth: true, at: out, turn }),
				lathe(hoop(size, 0.02, 0.02, size * 0.45, 0.004), { color: PANEL, at: out, turn }),
				lathe(tube(0.012, 0, size * 0.62, 0.002), { color: PANEL, sides: 6, at: out, turn }),
				lathe(tube(0.03, size * 0.58, size * 0.7, 0.006), { color: 'accent', at: out, turn }),
				block(around(angle, 0.08 + size * 0.16, y), [0.1 + size * 0.4, 0.05, 0.05], {
					color: PANEL,
					turn: [0, angle, 0]
				})
			];
		}).flat(),
		...(panels
			? [
					block([0.1 + panels * 0.18, -0.46, 0], [0.1 + panels * 0.36, 0.025, 0.025], {
						color: PANEL,
						mirror: true
					})
				]
			: []),
		...Array.from({ length: panels }, (_, i) =>
			block([0.36 + i * 0.34, -0.46, 0], [0.3, 0.42, 0.012], {
				color: SOLAR,
				gloss: 0.7,
				windows: 0,
				mirror: true
			})
		),
		...Array.from({ length: whips }, (_, i) => {
			const long = 0.25 + 0.3 * scatter(i);
			return block(around(i * 2.4, 0.1, 0.7 + scatter(i, 0.43) * 0.3), [0.01, long, 0.01], {
				color: WHITE,
				turn: [0, 0, 0]
			});
		}),
		beacon([0, 1.08, 0]),
		beacon([0, -0.86, 0])
	]
});

/** Tanks, towers and a lot of pipes, with waste gas burning off. */
const REFINERY = model({
	colors: colors([0.5, 0.27, 0.02], WARM_WINDOWS),
	finish: 3,
	detail: 18,
	counts: {
		towers: count('Towers', 2, 7, 10),
		tanks: count('Tanks', 0, 6, 8),
		flares: count('Flares', 0, 3, 5)
	},
	parts: ({ towers, tanks, flares }) => [
		lathe(tube(0.62, -0.14, -0.02, 0.03), { color: PANEL, windows: 0.35, sides: 8 }),
		lathe(hoop(0.64, 0.05, 0.03, -0.08, 0.006), { color: 'accent', sides: 8 }),
		...fittings(34, 0.4, [0, 0.02], { deep: 0.09, size: [0.08, 0.11] }),
		...fittings(22, 0.62, [-0.11, -0.05], { deep: 0.03, size: [0.07, 0.09], seed: 3 }),
		...Array.from({ length: towers }, (_, i): StationPart[] => {
			const r = i ? 0.16 + 0.32 * scatter(i, 0.43) : 0;
			const [x, , z] = around(i * 2.399963, r, 0);
			const tall = i ? 0.3 + 0.42 * scatter(i) : 0.92;
			const wide = i ? 0.05 + 0.04 * scatter(i, 0.7548777) : 0.1;
			const at: Vec3 = [x, -0.02, z];
			return [
				lathe(tube(wide, 0, tall, wide * 0.4), {
					color: [WHITE, HULL, RUST][i % 3],
					windows: 0.12,
					at
				}),
				...[0.3, 0.55, 0.8].map((share) =>
					lathe(hoop(wide + 0.022, 0.03, 0.014, tall * share, 0.003), { color: YELLOW, at })
				),
				lathe(tube(0.011, 0, tall * 0.94, 0.002), {
					color: PANEL,
					sides: 8,
					at: [x + wide + 0.02, -0.02, z]
				}),
				lathe(tube(0.016, 0, r || 0.01, 0.002), {
					color: i % 2 ? YELLOW : WHITE,
					sides: 8,
					at: [0, tall * 0.5, 0],
					turn: [0, i * 2.399963, 0].map((turn, axis) => (axis === 2 ? -QUARTER : turn)) as Vec3
				})
			];
		}).flat(),
		lathe(ball(0.17), {
			color: WHITE,
			smooth: true,
			windows: 0,
			at: [0.8, -0.1, 0],
			around: tanks
		}),
		lathe(hoop(0.18, 0.03, 0.04, 0, 0.008), { color: 'accent', at: [0.8, -0.1, 0], around: tanks }),
		block([0.63, -0.1, 0], [0.2, 0.06, 0.06], { color: PANEL, around: tanks }),
		truss([0, -0.5, 0], [0.75, 0.16, 5], HULL),
		piping(6, 0.12, [-0.86, -0.1], { color: YELLOW, thick: 0.03 }),
		lathe(tube(0.22, -0.98, -0.82, 0.04), { color: HULL, windows: 0.7 }),
		lathe(tube(0.1, -1.03, -0.96, 0.004), { color: BLUE_LIGHT, light: 'steady' }),
		...Array.from({ length: flares }, (_, i): StationPart[] => {
			const [x, , z] = around(i * 2.1 + 0.4, 0.52, 0);
			const tall = 0.5 + 0.12 * (i % 3);
			return [
				lathe(tube(0.016, 0, tall, 0.002), { color: PANEL, sides: 8, at: [x, 0, z] }),
				lathe(tube(0.03, tall - 0.03, tall, 0.004), { color: DARK, at: [x, 0, z] }),
				lathe(
					[
						[0, tall],
						[0.032, tall + 0.05],
						[0.02, tall + 0.11],
						[0, tall + 0.2]
					],
					{ color: [1, 0.42, 0.08], light: 'steady', smooth: true, at: [x, 0, z] }
				)
			];
		}).flat(),
		beacon([0, 0.93, 0])
	]
});

/** A wide domed dock on a long stem, big enough to park a fleet in. */
const STARBASE = model({
	colors: colors([0.03, 0.16, 0.42], COOL_WINDOWS),
	detail: 40,
	counts: {
		doors: count('Dock doors', 2, 5, 8),
		decks: count('Lower decks', 1, 3, 5),
		towers: count('Towers on top', 0, 14, 24)
	},
	parts: ({ doors, decks, towers }) => [
		lathe(
			[
				[0.3, 0.12],
				[0.86, 0.17],
				[0.94, 0.22],
				[0.94, 0.4],
				[0.9, 0.46],
				[0.72, 0.6],
				[0.46, 0.7],
				[0.2, 0.75],
				[0, 0.76]
			],
			{ color: WHITE, windows: 0.55, spins: true }
		),
		lathe(hoop(0.955, 0.04, 0.03, 0.43, 0.006), { color: 'accent', spins: true }),
		lathe(hoop(0.955, 0.04, 0.02, 0.2, 0.004), { color: PANEL, spins: true }),
		lathe(hoop(0.75, 0.05, 0.03, 0.6, 0.008), { color: PANEL, spins: true }),
		// Doors with light behind them.
		block([0.935, 0.31, 0], [0.03, 0.15, 0.26], { color: PANEL, around: doors, spins: true }),
		block([0.947, 0.31, 0], [0.02, 0.11, 0.21], {
			color: BLUE_LIGHT,
			light: 'steady',
			around: doors,
			spins: true
		}),
		...[-0.05, 0, 0.05].map((z) =>
			block([0.95, 0.31, z], [0.022, 0.11, 0.008], { color: DARK, around: doors, spins: true })
		),
		...fittings(40, 0.6, [0.64, 0.66], { deep: 0.07, size: [0.05, 0.07], spins: true }),
		...fittings(26, 0.6, [0.12, 0.14], { deep: 0.09, size: [0.05, 0.09], spins: true, seed: 4 }),
		...Array.from({ length: towers }, (_, i) => {
			const r = 0.06 + 0.26 * Math.sqrt(i / Math.max(1, towers));
			const tall = (0.26 - r * 0.5) * (0.5 + 0.7 * scatter(i));
			const angle = i * 2.399963;
			return block(around(angle, r, 0.73 + tall / 2), [0.045, tall, 0.04], {
				color: i % 3 ? HULL : WHITE,
				windows: 0.7,
				turn: [0, angle, 0],
				spins: true
			});
		}),
		lathe(
			[
				[0.1, -0.5],
				[0.1, -0.1],
				[0.16, 0.04],
				[0.34, 0.13]
			],
			{ color: HULL, windows: 0.6, spins: true }
		),
		piping(8, 0.11, [-0.5, 0], { spins: true, thick: 0.02 }),
		...Array.from({ length: decks }, (_, i): StationPart[] => {
			const y = -0.44 - i * (0.36 / Math.max(3, decks));
			const r = 0.36 - i * 0.05;
			return [
				lathe(tube(r, y - 0.045, y + 0.045, 0.02), { color: WHITE, windows: 0.75, spins: true }),
				lathe(hoop(r + 0.006, 0.02, 0.014, y, 0.002), {
					color: i % 2 ? PANEL : 'accent',
					spins: true
				})
			];
		}).flat(),
		lathe(tube(0.08, -0.96, -0.5, 0.03), { color: HULL, windows: 0.4 }),
		lathe(ball(0.07, -0.97, -QUARTER, 0), { color: BLUE_LIGHT, light: 'steady' }),
		beacon([0.955, 0.48, 0], { around: doors, spins: true }),
		block([0, 1.04, 0], [0.012, 0.3, 0.012], { color: PANEL, spins: true }),
		beacon([0, 1.2, 0])
	]
});

/** A broken ring with clamps for a ship in its middle. */
const DRYDOCK = model({
	colors: colors([0.5, 0.3, 0.02], WARM_WINDOWS),
	finish: 1,
	detail: 22,
	counts: {
		arms: count('Clamps', 2, 6, 10),
		rings: count('Rings', 1, 2, 4),
		sheds: count('Workshops', 0, 8, 14)
	},
	parts: ({ arms, rings, sheds }) => {
		const ys = spread(rings, rings > 3 ? 0.3 : 0.42);
		const last = ys[rings - 1];
		// The gap faces the viewer, so ships can be seen going in.
		const open = 0.11;
		const spot = (share: number) => (open + share * (1 - open * 2)) * TAU;
		const on = (share: number, r: number, y: number): Vec3 => [
			Math.sin(spot(share)) * r,
			y,
			Math.cos(spot(share)) * r
		];
		const facing = (share: number): Vec3 => [0, spot(share) - QUARTER, 0];
		return [
			...ys.flatMap((y): StationPart[] => [
				lathe(hoop(1, 0.16, 0.14, y, 0.03), {
					color: HULL,
					windows: 0.5,
					arc: [open, 1 - open]
				}),
				lathe(hoop(1.012, 0.03, 0.04, y, 0.006), { color: 'accent', arc: [open, 1 - open] }),
				...[0, 1].map((end) =>
					block(on(end, 0.92, y), [0.22, 0.2, 0.08], { color: PANEL, turn: facing(end) })
				),
				...[0, 1].map((end) =>
					block(on(end, 0.92, y + 0.11), [0.1, 0.02, 0.04], {
						color: WARM_LIGHT,
						light: 'steady',
						turn: facing(end)
					})
				),
				...Array.from({ length: arms }, (_, i): StationPart[] => {
					const share = (i + 0.5) / arms;
					const reach = 0.24 + 0.16 * scatter(i);
					return [
						block(on(share, 0.86 - reach / 2, y), [reach, 0.05, 0.05], {
							color: PANEL,
							turn: facing(share)
						}),
						block(on(share, 0.86 - reach, y), [0.05, 0.13, 0.12], {
							color: 'accent',
							turn: facing(share)
						}),
						block(on(share, 0.83 - reach, y), [0.02, 0.03, 0.03], {
							color: [0.7, 0.9, 1],
							light: i % 2 ? 'blink' : 'steady',
							turn: facing(share)
						})
					];
				}).flat()
			]),
			...Array.from({ length: 7 }, (_, i) =>
				truss(on(i / 6, 0.92, 0), [last * 2 + 0.1, 0.09, 2 + rings * 2], HULL, facing(i / 6))
			),
			...Array.from({ length: sheds }, (_, i) => {
				const share = (i + 0.5) / sheds;
				const tall = 0.08 + 0.16 * scatter(i);
				return block(on(share, 0.92, last + 0.06 + tall / 2), [0.12, tall, 0.16], {
					color: [WHITE, HULL, RUST][i % 3],
					windows: 0.6,
					front: i % 2 ? [0.8, 0.8] : undefined,
					turn: facing(share)
				});
			}),
			lathe(tube(0.11, -0.5, 0.56, 0.03), { color: WHITE, windows: 0.7, at: [0, 0, -1.08] }),
			lathe(tube(0.16, 0.4, 0.5, 0.02), { color: 'accent', windows: 0.8, at: [0, 0, -1.08] }),
			lathe(tube(0.07, 0.55, 0.6, 0.004), {
				color: BLUE_LIGHT,
				light: 'steady',
				at: [0, 0, -1.08]
			}),
			...Array.from({ length: 8 }, (_, i) =>
				block(on((i + 0.5) / 8, 1.04, i % 2 ? -0.06 : 0.07), [0.09, 0.085, 0.18], {
					color: CONTAINERS[i % CONTAINERS.length],
					container: true,
					turn: facing((i + 0.5) / 8)
				})
			),
			beacon(on(0, 0.92, last + 0.13)),
			beacon(on(1, 0.92, last + 0.13))
		];
	}
});

/** What breaks off a damaged station. Each is about 1 across. */
export const DEBRIS: StationPart[][] = [
	[lathe(hoop(1.4, 0.06, 0.8), { color: HULL, windows: 0.2, arc: [0.16, 0.34], at: [-1.3, 0, 0] })],
	[block([0, 0, 0], [0.9, 0.7, 0.05], { color: WHITE, front: [0.6, 1] })],
	[{ kind: 'truss', length: 1.3, width: 0.26, bays: 4, color: PANEL }],
	[
		block([0, 0, 0], [0.5, 0.6, 0.4], { color: PANEL, windows: 0.2, front: [0.7, 0.6] }),
		block([0.1, 0.5, 0], [0.06, 0.5, 0.06], { color: HULL, turn: [0.2, 0, 0.3] })
	],
	[
		block([0, 0, 0], [0.12, 1.3, 0.12], { color: HULL }),
		block([0.2, 0.4, 0], [0.5, 0.09, 0.09], { color: PANEL, turn: [0, 0, 0.5] })
	],
	[lathe(tube(0.22, -0.4, 0.4, 0.06), { color: 'accent' })],
	[block([0, 0, 0], [0.5, 0.4, 0.34], { color: DARK, front: [0.5, 0.7] })]
];

/** A ring that holds a wormhole open inside it. */
const GATE = model({
	colors: colors([0.02, 0.3, 0.5], [0.35, 0.75, 1]),
	finish: 1,
	detail: 24,
	counts: {
		emitters: count('Emitters', 4, 8, 16),
		panels: count('Solar panels', 0, 4, 8),
		blocks: count('Machinery', 0, 30, 60)
	},
	parts: ({ emitters, panels, blocks }) => [
		lathe(hoop(0.98, 0.13, 0.2, 0, 0.03), { color: HULL, windows: 0.35 }),
		lathe(hoop(0.83, 0.05, 0.08, 0, 0.015), { color: DARK }),
		lathe(hoop(0.775, 0.012, 0.03, 0, 0.004), { color: 'lights', light: 'steady' }),
		...[-0.085, 0.085].map((y) =>
			lathe(hoop(0.995, 0.04, 0.025, y, 0.005), { color: 'accent', sides: 48 })
		),
		...fittings(blocks, 0.975, [-0.06, 0.06], { deep: 0.02, size: [0.06, 0.1], seed: 4 }),
		...[-1, 1].flatMap((side) =>
			fittings(18, 0.91, [0.105 * side, 0.105 * side], {
				deep: 0.07,
				size: [0.02, 0.1],
				seed: side + 6
			})
		),
		// Each emitter reaches in from the ring and lights the edge of the wormhole.
		block([0.93, 0, 0], [0.3, 0.26, 0.15], { color: PANEL, around: emitters, front: [0.9, 0.7] }),
		block([0.8, 0, 0], [0.12, 0.15, 0.09], { color: WHITE, around: emitters }),
		block([0.72, 0, 0], [0.06, 0.07, 0.045], { color: DARK, around: emitters }),
		block([0.685, 0, 0], [0.02, 0.045, 0.03], {
			color: 'lights',
			light: 'steady',
			around: emitters
		}),
		block([1.06, 0, 0], [0.05, 0.12, 0.09], { color: 'accent', around: emitters }),
		block([1.0, 0.14, 0], [0.05, 0.04, 0.04], {
			color: RED_LIGHT,
			light: 'blink',
			around: emitters
		}),
		// The control tower, out on an arm.
		block([0, 0, -1.12], [0.1, 0.1, 0.24], { color: PANEL }),
		lathe(tube(0.11, -0.16, 0.2, 0.03), { color: WHITE, windows: 0.75, at: [0, 0, -1.28] }),
		lathe(tube(0.14, 0.06, 0.13, 0.015), { color: 'accent', windows: 0.8, at: [0, 0, -1.28] }),
		block([0, 0.3, -1.28], [0.012, 0.22, 0.012], { color: PANEL }),
		beacon([0, 0.42, -1.28]),
		block([1.22, 0, 0], [0.24, 0.02, 0.02], { color: PANEL, around: panels, turn: [0, 0, 0] }),
		block([1.38, 0, 0], [0.28, 0.012, 0.2], { color: SOLAR, gloss: 0.7, around: panels })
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
	hulk: HULK,
	wheel: WHEEL,
	relay: RELAY,
	refinery: REFINERY,
	starbase: STARBASE,
	drydock: DRYDOCK,
	gate: GATE
};
