import type {
	LinearColor,
	StationClassId,
	StationColors,
	StationCount,
	StationModel,
	StationMove,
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
const YELLOW_PRIMER: LinearColor = [0.34, 0.26, 0.06];
const YELLOW: LinearColor = [0.5, 0.3, 0.03];
const GREEN: LinearColor = [0.04, 0.14, 0.05];
const RED_VALVE: LinearColor = [0.42, 0.03, 0.02];
const RED_LIGHT: LinearColor = [1, 0.07, 0.04];
const BLUE_LIGHT: StationPaint = 'lights';
const WARM_LIGHT: LinearColor = [1, 0.75, 0.4];
const AMBER_LIGHT: LinearColor = [1, 0.42, 0.06];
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

/** A thin cylinder, too thin for its ends to need a bevel. */
const rod = (thick: number, from: number, to: number): Profile => [
	[0, from],
	[thick / 2, from],
	[thick / 2, to],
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
	block(at, [0.026, 0.026, 0.026], { color: RED_LIGHT, light: 'blink', ...extra });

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
	const many = count * 2;
	return Array.from({ length: many }, (_, i) => {
		const pick = (step: number) => scatter(i + seed * 13, step);
		const angle = (i / many + pick(0.43) * 0.03) * TAU;
		const [x, y, z] = around(angle, r, from + (to - from) * pick(0.7548777));
		return block(
			[x + at[0], y + at[1], z + at[2]],
			[
				deep * (0.8 + pick(0.618034)),
				size[0] * 0.8 * (0.35 + 0.65 * pick(0.5698403)),
				size[1] * 0.8 * (0.35 + 0.65 * pick(0.3819))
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
	lathe(rod(rest.thick ?? 0.024, from, to), {
		color: rest.color ?? PANEL,
		sides: 8,
		at: [r, 0, 0],
		around: count,
		spins: rest.spins
	});

/** The turn that points a part's y axis straight out from the station's axis, `angle` around it. */
const outward = (angle: number): Vec3 => [QUARTER, angle + QUARTER, 0];

/** A thin strip `share` of a turn wide, along y at `r` from the axis, from `from` to `to`. */
const strip = (
	r: number,
	[from, to]: [number, number],
	at: number,
	share: number,
	deep: number
): Pick<Part<'lathe'>, 'profile' | 'arc'> => ({
	profile: hoop(r, deep, to - from, (from + to) / 2, deep * 0.2),
	arc: [at - share / 2, at + share / 2]
});

/**
 * A docking collar pointing along its y axis, `size` across, with a striped edge and approach lights on
 * four guide rails that run in toward it.
 */
function dockPort(at: Vec3, turn: Vec3, size = 0.08, spins?: boolean): StationPart[] {
	const place = { at, turn, spins };
	const rail = size * 1.25;
	return [
		lathe(tube(size * 1.05, -size * 0.3, size * 0.9, size * 0.15), { color: PANEL, ...place }),
		lathe(hoop(size * 1.2, size * 0.3, size * 0.32, size * 0.95, size * 0.05), {
			color: YELLOW,
			hazard: true,
			...place
		}),
		lathe(tube(size * 0.72, size * 0.9, size * 1.16, size * 0.04), { color: DARK, ...place }),
		lathe(hoop(size * 0.78, size * 0.08, size * 0.06, size * 1.12, size * 0.01), {
			color: WARM_LIGHT,
			light: 'steady',
			...place
		}),
		...[0, 0.25, 0.5, 0.75].flatMap((quarter): StationPart[] => [
			{
				kind: 'lathe',
				...strip(rail, [size, size * 3], quarter, 0.025, size * 0.12),
				color: PANEL,
				...place
			},
			...[1.6, 2.1, 2.6, 3].map((y) =>
				lathe(hoop(rail + size * 0.06, size * 0.2, size * 0.14, size * y, size * 0.02), {
					color: [0.45, 0.85, 1],
					light: 'chase',
					arc: [quarter - 0.03, quarter + 0.03],
					...place
				})
			)
		])
	];
}

interface Wing {
	/** How many panels there are along the boom. */
	segments?: number;
	/** The size of one panel, out from the boom and along the station's axis. */
	panel?: [number, number];
	/** Turned around the boom, so the panels face the sun. */
	tilt?: number;
	spins?: boolean;
}

/** A solar wing on a boom reaching out from `r`, `angle` around the axis: panels in frames with gaps between them. */
function solarWing(
	angle: number,
	r: number,
	y: number,
	{ segments = 3, panel = [0.2, 0.3], tilt = 0, spins }: Wing = {}
): StationPart[] {
	const [long, wide] = panel;
	const gap = long * 0.08;
	const reach = segments * (long + gap) + gap * 2;
	const turn: Vec3 = [tilt, angle, 0];
	return [
		block(around(angle, r + reach / 2, y), [reach, 0.018, 0.018], { color: PANEL, turn, spins }),
		block(around(angle, r + 0.02, y), [0.05, 0.05, 0.05], { color: HULL, turn, spins }),
		...Array.from({ length: segments }, (_, i): StationPart[] => {
			const middle = r + gap * 2 + (i + 0.5) * (long + gap);
			return [
				block(around(angle, middle, y), [long + 0.012, wide + 0.012, 0.007], {
					color: PANEL,
					turn,
					spins
				}),
				// Ribs across the front and back of each panel, and the joint it hangs from.
				...[-0.5, 0, 0.5].map((share) =>
					block(around(angle, middle + share * long, y), [0.007, wide + 0.02, 0.018], {
						color: HULL,
						turn,
						spins
					})
				),
				block(around(angle, middle - (long + gap) / 2, y), [gap * 1.4, 0.034, 0.034], {
					color: WHITE,
					turn,
					spins
				}),
				block(around(angle, middle, y), [long, wide, 0.011], {
					color: SOLAR,
					skin: 'solar',
					gloss: 0.7,
					windows: 0,
					turn,
					spins
				})
			];
		}).flat()
	];
}

const add3 = (a: Vec3, b: Vec3): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];

/** Pale radiator fins that get rid of the station's heat, standing out from `r` at `count` angles. `hot` ones glow along their edge. */
function radiators(
	count: number,
	r: number,
	y: number,
	{
		long = 0.3,
		tall = 0.22,
		hot = false,
		offset = 0,
		spins
	}: { long?: number; tall?: number; hot?: boolean; offset?: number; spins?: boolean } = {}
): StationPart[] {
	return Array.from({ length: count }, (_, i): StationPart[] => {
		const angle = ((i + offset) / count) * TAU;
		const turn: Vec3 = [0, angle, 0];
		const middle = around(angle, r + long / 2 + 0.02, y);
		return [
			block(around(angle, r + 0.01, y), [0.04, tall * 0.4, 0.04], { color: PANEL, turn, spins }),
			block(middle, [long, tall, 0.008], {
				color: [0.55, 0.56, 0.55],
				windows: 0,
				turn,
				spins
			}),
			...[-0.3, 0, 0.3].map((share) =>
				block(add3(middle, [0, tall * share, 0]), [long, 0.01, 0.016], {
					color: PANEL,
					turn,
					spins
				})
			),
			...(hot
				? [
						block(around(angle, r + long + 0.02, y), [0.008, tall, 0.012], {
							color: [0.7, 0.16, 0.04],
							light: 'steady' as const,
							turn,
							spins
						})
					]
				: [])
		];
	}).flat();
}

const times3 = (a: Vec3, by: number): Vec3 => [a[0] * by, a[1] * by, a[2] * by];

/** A straight pipe or strut from one point to another. */
function pipe(
	from: Vec3,
	to: Vec3,
	thick: number,
	color: StationPart['color'],
	rest: Pick<StationPart, 'spins' | 'skin' | 'around'> = {}
): StationPart {
	const [dx, dy, dz] = [to[0] - from[0], to[1] - from[1], to[2] - from[2]];
	return lathe(rod(thick, 0, Math.hypot(dx, dy, dz)), {
		color,
		sides: 8,
		at: from,
		turn: [Math.atan2(Math.hypot(dx, dz), dy), Math.atan2(dx, dz), 0],
		...rest
	});
}

/** A small ship tied up at a berth, nose along its y axis, which shows how big the station is. */
function parkedShip(at: Vec3, turn: Vec3, size = 0.06, spins?: boolean): StationPart[] {
	const place = { at, turn, spins };
	return [
		lathe(
			[
				[0, -size],
				[size * 0.26, -size * 0.85],
				[size * 0.3, size * 0.2],
				[size * 0.16, size * 0.8],
				[0, size]
			],
			{ color: WHITE, smooth: true, skin: 'bare', ...place }
		),
		block([0, 0, 0], [size * 1.4, size * 0.5, size * 0.06], {
			color: HULL,
			front: [0.35, 1],
			...place
		}),
		block([0, 0, 0], [size * 0.07, size * 0.55, size * 0.5], {
			color: 'accent',
			front: [1, 0.3],
			...place
		}),
		lathe(hoop(size * 0.31, size * 0.05, size * 0.16, -size * 0.1, size * 0.01), {
			color: PANEL,
			...place
		}),
		lathe(tube(size * 0.16, -size * 1.08, -size * 0.95, size * 0.02), {
			color: [1, 0.55, 0.2],
			light: 'steady',
			...place
		})
	];
}

/** Gives parts a movement of their own, all together. */
const moving = (parts: StationPart[], moves: StationMove): StationPart[] =>
	parts.map((part) => ({ ...part, moves }));

const UP: Vec3 = [0, 1, 0];
const MIDDLE: Vec3 = [0, 0, 0];

/** A plain strip around the axis, which takes half the triangles of a hoop. */
const band = (r: number, width: number, height: number, y = 0): Profile => [
	[r - width, y - height / 2],
	[r, y - height / 2],
	[r, y + height / 2],
	[r - width, y + height / 2]
];

/** Short ribs `share` of a turn wide that cut a hoop into `count` sections. */
const joints = (
	count: number,
	profile: Profile,
	share: number,
	rest: Omit<Part<'lathe'>, 'kind' | 'profile'>
): StationPart => lathe(profile, { around: count, arc: [-share / 2, share / 2], ...rest });

/** The same on something that isn't around the station's own axis, where copies would go astray. */
const looseJoints = (
	count: number,
	profile: Profile,
	share: number,
	rest: Omit<Part<'lathe'>, 'kind' | 'profile' | 'arc'>
): StationPart[] =>
	Array.from({ length: count }, (_, i) =>
		lathe(profile, { arc: [i / count - share / 2, i / count + share / 2], ...rest })
	);

/** A handrail around a deck: `count` posts with two rails. */
const railing = (
	r: number,
	y: number,
	count: number,
	{ tall = 0.018, spins, at }: { tall?: number; spins?: boolean; at?: Vec3 } = {}
): StationPart[] => [
	...[0.5, 1].map((share) =>
		lathe(band(r, 0.002, 0.0025, y + tall * share), { color: PANEL, spins, at })
	),
	...(at
		? []
		: [
				block([r - 0.001, y + tall / 2, 0], [0.0025, tall, 0.0025], {
					color: PANEL,
					around: count,
					spins
				})
			])
];

/** A mast with yards, whips and small dishes. `up` is -1 to hang it upside down. */
function antennas(
	[x, y, z]: Vec3,
	tall: number,
	{ up = 1, spins, seed = 0 }: { up?: number; spins?: boolean; seed?: number } = {}
): StationPart[] {
	const at = (share: number, dx = 0, dz = 0): Vec3 => [x + dx, y + up * tall * share, z + dz];
	const thick = tall * 0.035;
	return [
		block(at(0.03), [thick * 5, tall * 0.06, thick * 5], { color: HULL, spins }),
		block(at(0.25), [thick * 1.8, tall * 0.5, thick * 1.8], { color: PANEL, spins }),
		block(at(0.7), [thick, tall * 0.6, thick], { color: WHITE, spins }),
		...[0.38, 0.56, 0.74].flatMap((share, i) => {
			const wide = tall * (0.32 - i * 0.08);
			const turn: Vec3 = [0, seed + i * 1.1, 0];
			return [
				block(at(share), [wide, thick * 0.7, thick * 0.7], { color: PANEL, turn, spins }),
				...[-0.5, 0.5].map((side) =>
					block(
						at(share + 0.05, Math.cos(turn[1]) * wide * side, -Math.sin(turn[1]) * wide * side),
						[thick * 0.6, tall * 0.13, thick * 0.6],
						{ color: WHITE, spins }
					)
				)
			];
		}),
		lathe(scaled(BOWL, tall * 0.1), {
			color: WHITE,
			smooth: true,
			at: at(0.3, thick * 2),
			turn: [0, 0, -QUARTER * 0.8],
			spins
		})
	];
}

/** A flat radar bar turning on a post. */
const radar = (
	at: Vec3,
	size: number,
	{ speed = 0.9, up = 1, spins }: { speed?: number; up?: number; spins?: boolean } = {}
): StationPart[] => [
	block(add3(at, [0, up * size * 0.25, 0]), [size * 0.12, size * 0.5, size * 0.12], {
		color: PANEL,
		spins
	}),
	...moving(
		[
			block(add3(at, [0, up * size * 0.62, 0]), [size, size * 0.24, size * 0.07], {
				color: WHITE,
				spins
			}),
			block(add3(at, [0, up * size * 0.62, size * 0.07]), [size * 0.9, size * 0.05, size * 0.1], {
				color: PANEL,
				spins
			}),
			block(add3(at, [0, up * size * 0.52, 0]), [size * 0.2, size * 0.1, size * 0.2], {
				color: PANEL,
				spins
			})
		],
		{ kind: 'turn', at, axis: UP, speed }
	)
];

/** A dish on a yoke that looks one way for a while, then another. `turn` is where it points at rest. */
function trackingDish(
	at: Vec3,
	turn: Vec3,
	size: number,
	{
		angle = 0.7,
		seconds = 40,
		phase = 0,
		spins
	}: { angle?: number; seconds?: number; phase?: number; spins?: boolean } = {}
): StationPart[] {
	const place = { at, turn, spins };
	return moving(
		[
			lathe(scaled(BOWL, size), { color: WHITE, smooth: true, skin: 'bare', ...place }),
			...looseJoints(12, scaled(BOWL.slice(1, 5), size * 1.004).toReversed(), 0.004, {
				color: PANEL,
				...place
			}),
			lathe(band(size, size * 0.03, size * 0.05, size * 0.45), { color: PANEL, ...place }),
			lathe(tube(size * 0.13, -size * 0.14, size * 0.05, size * 0.03), { color: PANEL, ...place }),
			lathe(tube(size * 0.02, 0, size * 0.62, size * 0.004), { color: PANEL, sides: 6, ...place }),
			lathe(tube(size * 0.07, size * 0.56, size * 0.7, size * 0.01), { color: 'accent', ...place })
		],
		{ kind: 'sway', at, axis: UP, angle, seconds, phase }
	);
}

/** A small craft going around the station's axis, `y` up it, nose first. `lean` tilts its path. */
const passing = (
	r: number,
	y: number,
	speed: number,
	{ size = 0.03, start = 0, lean = 0 }: { size?: number; start?: number; lean?: number } = {}
): StationPart[] =>
	moving(
		parkedShip(around(start, r, y), [0, start, 0], size)
			.slice(0, 4)
			.map((part) => ({ ...part, turn: [speed > 0 ? -QUARTER : QUARTER, start, 0] as Vec3 })),
		{ kind: 'turn', at: MIDDLE, axis: [Math.sin(lean), Math.cos(lean), 0], speed }
	);

/** A craft that leaves a berth, waits further out and comes back. */
const calling = (
	at: Vec3,
	turn: Vec3,
	by: Vec3,
	{
		size = 0.04,
		seconds = 60,
		phase = 0,
		spins
	}: { size?: number; seconds?: number; phase?: number; spins?: boolean } = {}
): StationPart[] =>
	moving(parkedShip(at, turn, size, spins).slice(0, 5), { kind: 'slide', by, seconds, phase });

/** A train of `cars` running along a rail around the axis. */
const tram = (
	r: number,
	y: number,
	speed: number,
	{
		cars = 3,
		size = 0.03,
		start = 0,
		spins
	}: { cars?: number; size?: number; start?: number; spins?: boolean } = {}
): StationPart[] =>
	moving(
		Array.from({ length: cars }, (_, i): StationPart[] => {
			const angle = start + (i * size * 2.15) / r;
			const turn: Vec3 = [0, angle, 0];
			return [
				block(around(angle, r, y), [size * 0.7, size * 0.6, size * 2], {
					color: i ? WHITE : 'accent',
					windows: 0.9,
					turn,
					spins
				}),
				block(around(angle, r, y - size * 0.4), [size * 0.4, size * 0.3, size * 1.6], {
					color: DARK,
					turn,
					spins
				})
			];
		}).flat(),
		{ kind: 'turn', at: MIDDLE, axis: UP, speed }
	);

/** A building in steps, with plant on its roof and sometimes a mast. It stands on `at`, turned by `angle`. */
function building(
	at: Vec3,
	tall: number,
	wide: number,
	{ seed = 0, angle = 0, spins }: { seed?: number; angle?: number; spins?: boolean } = {}
): StationPart[] {
	const turn: Vec3 = [0, angle, 0];
	const color = seed % 5 === 0 ? PANEL : seed % 3 ? HULL : WHITE;
	const step = 0.45 + 0.35 * scatter(seed, 0.43);
	const off = wide * 0.2 * (scatter(seed, 0.57) - 0.5);
	const up = (y: number, dx = 0): Vec3 => [at[0] + dx, at[1] + y, at[2] + dx];
	return [
		block(up(0.012), [wide * 1.25, 0.024, wide * 1.2], { color: PANEL, turn, spins }),
		block(up(tall * step * 0.5), [wide, tall * step, wide * 0.95], {
			color,
			windows: 0.65,
			turn,
			spins
		}),
		block(up(tall * step), [wide * 1.05, 0.006, wide], { color: PANEL, turn, spins }),
		block(up(tall * (0.5 + step * 0.5), off), [wide * 0.7, tall * (1 - step), wide * 0.66], {
			color: seed % 4 ? color : WHITE,
			windows: 0.7,
			front: seed % 6 ? undefined : [0.7, 0.7],
			turn,
			spins
		}),
		block(up(tall + 0.006, off), [wide * 0.4, 0.016, wide * 0.3], { color: PANEL, turn, spins }),
		block(up(tall * step + 0.01, -wide * 0.3), [wide * 0.24, 0.02, wide * 0.24], {
			color: PANEL,
			turn,
			spins
		}),
		...(seed % 4 === 1
			? [block(up(tall + 0.035, off), [0.004, 0.07, 0.004], { color: PANEL, spins })]
			: [])
	];
}

/** Drums strapped side by side on a cradle, along the axis at `angle` around it. */
const bottles = (
	angle: number,
	r: number,
	y: number,
	{
		count = 3,
		size = 0.03,
		long = 0.12,
		color = WHITE as StationPart['color'],
		spins
	}: {
		count?: number;
		size?: number;
		long?: number;
		color?: StationPart['color'];
		spins?: boolean;
	} = {}
): StationPart[] => {
	const side: Vec3 = [Math.sin(angle), 0, Math.cos(angle)];
	const middle = around(angle, r + size, y);
	return [
		...spread(count, size * 2.1).map((aside) =>
			lathe(tube(size, -long / 2, long / 2, size * 0.6), {
				color,
				at: add3(middle, times3(side, aside)),
				spins
			})
		),
		...[-0.28, 0.28].map((share) =>
			block(add3(middle, [0, long * share, 0]), [size * 2.12, 0.01, size * 2.15 * count], {
				color: PANEL,
				turn: [0, angle, 0],
				spins
			})
		)
	];
};

/** A heavy twin-gun turret on a round base, `angle` around the axis, aimed outward. `up` is 1 on top and -1 underneath. */
function heavyTurret(angle: number, r: number, y: number, up: number, size = 0.07): StationPart[] {
	const base = around(angle, r, y);
	const lift: Vec3 = [base[0], y + up * size * 0.55, base[2]];
	const out: Vec3 = [Math.cos(angle), 0, -Math.sin(angle)];
	const side: Vec3 = [Math.sin(angle), 0, Math.cos(angle)];
	const turn: Vec3 = [0, angle, 0];
	const along = (by: number, aside: number) =>
		add3(lift, add3(times3(out, by), times3(side, aside)));
	return [
		lathe(tube(size * 0.8, -size * 0.25, size * 0.25, size * 0.1), {
			color: PANEL,
			sides: 10,
			at: base,
			spins: true
		}),
		block(lift, [size * 1.5, size * 0.6, size * 1.3], {
			color: HULL,
			skin: 'plates',
			turn,
			spins: true
		}),
		...[-1, 1].flatMap((aside): StationPart[] => [
			block(along(size * 1.6, aside * size * 0.32), [size * 2.2, size * 0.2, size * 0.2], {
				color: DARK,
				turn,
				spins: true
			}),
			block(along(size * 2.75, aside * size * 0.32), [size * 0.3, size * 0.3, size * 0.3], {
				color: PANEL,
				turn,
				spins: true
			})
		]),
		block(along(-size * 0.5, 0), [size * 0.4, size * 0.4, size * 0.4], {
			color: PANEL,
			turn,
			spins: true
		})
	];
}

/** A cylinder with a turning ring around it. */
const RING = model({
	colors: colors([0.03, 0.17, 0.5], WARM_WINDOWS),
	detail: 31.5,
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
		...Array.from({ length: panels }, (_, i) =>
			solarWing((i / panels) * TAU, 0.16, -0.87, { segments: 4, panel: [0.17, 0.3], tilt: 0.3 })
		).flat(),
		...radiators(3, 0.26, -0.5, { long: 0.22, tall: 0.16, offset: 0.5 }),
		...[0.3, 0.8].flatMap((share) =>
			dockPort(around(share * TAU, 0.26, 0.28), outward(share * TAU), 0.06)
		),
		...antennas([0.13, 0.86, 0], 0.26),
		beacon([0.13, 1.13, 0]),
		...radar([-0.12, 0.88, 0.02], 0.09),
		// Collars and pipes that split the hub into decks.
		...[-0.62, -0.44, -0.2, 0.1, 0.52].map((y) =>
			lathe(band(0.268, 0.012, 0.014, y), { color: PANEL })
		),
		...[0.7, 0.76, 0.82].map((y) => lathe(band(0.156, 0.01, 0.01, y), { color: HULL })),
		lathe(band(0.166, 0.01, 0.02, -0.82), { color: 'accent' }),
		joints(12, band(0.17, 0.014, 0.18, -0.88), 0.02, { color: PANEL }),
		...bottles(1.2, 0.16, -0.88, { count: 3, size: 0.026, long: 0.13 }),
		...bottles(4.3, 0.16, -0.88, { count: 3, size: 0.026, long: 0.13, color: YELLOW }),
		// Guides around the bay at the top.
		block([0.128, 0.92, 0], [0.03, 0.05, 0.022], { color: PANEL, around: 8 }),
		...parkedShip(around(0.8 * TAU, 0.37, 0.28), outward(0.8 * TAU + Math.PI), 0.055),
		...calling(
			around(0.3 * TAU, 0.38, 0.28),
			outward(0.3 * TAU + Math.PI),
			times3(around(0.3 * TAU, 0.2, 0.22), 1),
			{ size: 0.05, seconds: 70 }
		),
		...passing(0.6, 0.62, 0.05, { size: 0.03, start: 2, lean: 0.2 }),
		...fittings(30, 0.265, [-0.6, -0.2], { size: [0.07, 0.05], deep: 0.024 }),
		...fittings(18, 0.265, [0.18, 0.36], { seed: 2, size: [0.06, 0.05], deep: 0.022 }),
		piping(6, 0.27, [-0.62, 0.36]),
		piping(12, 0.264, [-0.44, -0.2], { thick: 0.012, color: WHITE }),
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
			...fittings(48, 1, [y - 0.07, y + 0.01], {
				spins: true,
				deep: 0.014,
				size: [0.06, 0.05],
				seed: 3
			}),
			joints(24, hoop(1.006, 0.182, 0.212, y, 0.045), 0.0035, { color: PANEL, spins: true }),
			// Glass over the middle deck on the inside, with a frame every few meters.
			lathe(
				[
					[0.828, y + 0.035],
					[0.826, y - 0.035]
				],
				{ color: [0.05, 0.12, 0.16], gloss: 0.9, windows: 0.5, spins: true }
			),
			block([0.826, y, 0], [0.01, 0.075, 0.006], { color: WHITE, around: 72, spins: true }),
			// The rail that the trams run on.
			lathe(band(0.93, 0.045, 0.012, y + 0.104), { color: DARK, spins: true }),
			...[0.888, 0.934].map((r) =>
				lathe(band(r, 0.004, 0.02, y + 0.106), { color: WHITE, spins: true })
			),
			...[0, 2.1, 4.2].flatMap((start) =>
				tram(0.91, y + 0.126, 0.16, { size: 0.028, cars: 4, start, spins: true })
			),
			...[0.1, -0.1].flatMap((side) =>
				fittings(side > 0 ? 34 : 24, side > 0 ? 0.965 : 0.915, [y + side, y + side], {
					spins: true,
					deep: side > 0 ? 0.028 : 0.05,
					size: [0.04, 0.07],
					seed: side > 0 ? 5 : 8
				})
			),
			lathe(tube(0.026, 0.3, 0.85, 0.004), {
				color: WHITE,
				windows: 0.5,
				turn: [0, 0, -QUARTER],
				at: [0, y, 0],
				around: spokes,
				spins: true
			}),
			{
				...truss([0.585, y, 0], [0.52, 0.085, 9], PANEL, [0, 0, QUARTER]),
				around: spokes,
				spins: true
			},
			block([0.815, y, 0], [0.05, 0.12, 0.12], { color: HULL, around: spokes, spins: true }),
			block([0.36, y, 0], [0.05, 0.13, 0.13], { color: HULL, around: spokes, spins: true }),
			// Lifts along two of the spokes.
			...[0, Math.floor(spokes / 2)].flatMap((i, phase) => {
				const angle = (i / spokes) * TAU;
				return moving(
					[
						block(around(angle, 0.42, y + 0.05), [0.05, 0.03, 0.05], {
							color: 'accent',
							windows: 0.8,
							turn: [0, angle, 0],
							spins: true
						})
					],
					{ kind: 'slide', by: around(angle, 0.34, 0), seconds: 24, phase: phase / 3 }
				);
			})
		])
	]
});

/** A few modules on a girder. */
const OUTPOST = model({
	colors: colors([0.55, 0.16, 0.02], WARM_WINDOWS),
	detail: 23,
	counts: { panels: count('Solar panel pairs', 0, 2, 4), bands: count('Bands', 0, 1, 4) },
	parts: ({ panels, bands }) => [
		truss([0, 0, 0], [1.7, 0.15, 20], HULL),
		...[-0.04, 0.04].map((x) => pipe([x, -0.84, 0], [x, 0.84, 0], 0.022, x > 0 ? YELLOW : WHITE)),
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
				skin: 'solar',
				gloss: 0.7,
				windows: 0,
				mirror: true
			})
		),
		...Array.from({ length: panels }, (_, i): StationPart[] => [
			...[-0.2, -0.1, 0, 0.1, 0.2].map((x) =>
				block([0.38 + i * 0.48 + x, -0.68, 0], [0.008, 0.515, 0.024], {
					color: HULL,
					mirror: true
				})
			),
			...[-0.25, 0.25].map((y) =>
				block([0.38 + i * 0.48, -0.68 + y, 0], [0.42, 0.012, 0.026], {
					color: PANEL,
					mirror: true
				})
			),
			block([0.15 + i * 0.48, -0.68, 0], [0.05, 0.07, 0.07], { color: WHITE, mirror: true })
		]).flat(),
		...trackingDish([0.02, 0.88, 0], [0.75, 0, -0.45], 0.36, { angle: 0.5, seconds: 50 }),
		block([0.02, 0.84, 0], [0.05, 0.12, 0.05], { color: PANEL }),
		...trackingDish([-0.12, 0.62, 0.1], [1.1, 0, 0.5], 0.1, {
			angle: -0.9,
			seconds: 34,
			phase: 0.4
		}),
		// Collars and handrails along the modules.
		...[-0.33, -0.1, 0.05, 0.13].map((y) => lathe(band(0.236, 0.01, 0.01, y), { color: PANEL })),
		...[0.24, 0.34, 0.56].map((y) =>
			lathe(band(0.178, 0.012, 0.012, y), {
				color: PANEL,
				at: [0, 0.02, 0.05],
				turn: [0, 0, QUARTER],
				mirror: true
			})
		),
		...[-0.4, 0.4].flatMap((x) =>
			fittings(9, 0.172, [-0.1, 0.1], { deep: 0.022, size: [0.07, 0.05], seed: 6 + x * 10 }).map(
				(part): StationPart => {
					const [px, py, pz] = part.at!;
					return { ...part, at: [x + py, 0.02 + px, 0.05 + pz], turn: [0, 0, 0] };
				}
			)
		),
		// Fuel, water and air on the girder below, and a crane to move them.
		...[0.3, 1.8, 3.4, 5].flatMap((angle, i) =>
			bottles(angle, 0.09, -0.5 + (i % 2) * 0.02, {
				count: 2,
				size: 0.036,
				long: 0.17,
				color: [WHITE, YELLOW, WHITE, RUST][i]
			})
		),
		...moving(
			[
				block([0.18, 0.42, 0.1], [0.3, 0.022, 0.022], { color: YELLOW, hazard: true }),
				block([0.04, 0.42, 0.1], [0.05, 0.05, 0.05], { color: PANEL }),
				block([0.32, 0.38, 0.1], [0.006, 0.08, 0.006], { color: PANEL }),
				block([0.32, 0.32, 0.1], [0.07, 0.05, 0.05], { color: RUST, container: true })
			],
			{ kind: 'sway', at: [0.04, 0.42, 0.1], axis: UP, angle: 1.4, seconds: 36 }
		),
		...antennas([-0.1, 0.62, -0.06], 0.3, { seed: 1 }),
		...parkedShip([0.86, 0.02, 0.05], [0, 0, QUARTER], 0.11),
		...passing(0.62, 0.35, -0.07, { size: 0.04, lean: 0.3 }),
		beacon([0, -0.9, 0]),
		beacon([0.64, 0.2, 0.05], { mirror: true }),
		...fittings(24, 0.232, [-0.3, 0.26], { size: [0.08, 0.06], deep: 0.022 }),
		piping(4, 0.24, [-0.36, 0.3]),
		...[-0.5, 0.52].map((y) => block([0, y, 0.04], [0.2, 0.14, 0.2], { color: PANEL })),
		block([0.11, 0.52, 0.12], [0.1, 0.1, 0.12], { color: WHITE, windows: 0.3 }),
		...dockPort([0.62, 0.02, 0.05], [0, 0, -QUARTER], 0.07),
		...radiators(2, 0.1, -0.5, { long: 0.18, tall: 0.13, offset: 0.25 })
	]
});

/** Big round fuel tanks around a spine, with booms that reach out to fill up ships. */
const DEPOT = model({
	colors: colors([0.55, 0.28, 0.02], WARM_WINDOWS),
	detail: 35.7,
	counts: {
		tanks: count('Tanks in a layer', 2, 4, 6),
		layers: count('Layers', 1, 2, 3),
		booms: count('Fuel booms', 0, 2, 4)
	},
	parts: ({ tanks, layers, booms }) => {
		const ys = spread(layers, 0.66);
		const size = Math.min(0.3, 0.5 * Math.sin(Math.PI / tanks));
		const r = 0.13 + size;
		const top = ys[layers - 1] + size;
		const bottom = ys[0] - size - 0.12;
		return [
			lathe(tube(0.1, bottom, top + 0.02, 0.03), { color: HULL, skin: 'ribbed' }),
			...ys.flatMap((y, tier): StationPart[] => {
				const at: Vec3 = [r, y, 0];
				return [
					lathe(ball(size), {
						color: tier % 2 ? [0.5, 0.22, 0.05] : WHITE,
						smooth: true,
						skin: 'bare',
						gloss: 0.2,
						at,
						around: tanks
					}),
					lathe(band(size + 0.014, 0.03, 0.04), { color: PANEL, at, around: tanks }),
					// Welds, a catwalk and a ladder on each tank.
					...[-0.55, 0.55].map((share) =>
						lathe(band(size * Math.cos(Math.asin(share)) + 0.004, 0.01, 0.008, size * share), {
							color: tier % 2 ? RUST : HULL,
							at,
							around: tanks
						})
					),
					lathe(band(size + 0.034, 0.034, 0.005, 0.02), { color: YELLOW, at, around: tanks }),
					...[0.4, 1.3, 2.2].map((angle) =>
						block(
							[r + Math.cos(angle) * size * 0.78, y + size * 0.66, Math.sin(angle) * size * 0.78],
							[0.035, 0.03, 0.035],
							{ color: angle > 2 ? 'accent' : PANEL, turn: [0, -angle, -0.7], around: tanks }
						)
					),
					lathe(tube(size * 0.09, size * 1.08, size * 1.2, 0.006), {
						color: RED_VALVE,
						at,
						around: tanks
					}),
					lathe(tube(size * 0.2, size * 0.92, size * 1.1, 0.01), {
						color: PANEL,
						at,
						around: tanks
					}),
					lathe(tube(size * 0.2, -size * 1.1, -size * 0.92, 0.01), {
						color: PANEL,
						at,
						around: tanks
					}),
					block([(0.1 + r - size) / 2, y, 0], [r - size - 0.04, 0.06, 0.06], {
						color: PANEL,
						around: tanks
					}),
					pipe([0.08, y + size * 1.02, 0], [r, y + size * 1.02, 0], 0.025, YELLOW, {
						around: tanks
					}),
					pipe([0.08, y - size * 1.02, 0], [r, y - size * 1.02, 0], 0.02, WHITE, { around: tanks })
				];
			}),
			...Array.from({ length: booms }, (_, i): StationPart[] => {
				const angle = ((i + 0.5) / booms) * TAU + Math.PI / tanks;
				const y = bottom + 0.06;
				const turn: Vec3 = [0, angle, 0];
				return [
					truss(around(angle, 0.55, y - 0.02), [0.9, 0.06, 14], PANEL, outward(angle)),
					pipe(around(angle, 0.1, y - 0.06), around(angle, 0.98, y - 0.06), 0.014, WHITE),
					block(around(angle, 0.6, y + 0.045), [0.1, 0.05, 0.08], {
						color: HULL,
						windows: 0.8,
						turn
					}),
					pipe(around(angle, 0.1, y + 0.03), around(angle, 1, y + 0.03), 0.022, YELLOW),
					block(around(angle, 1.02, y), [0.06, 0.08, 0.08], { color: YELLOW, hazard: true, turn }),
					...[0.55, 0.7, 0.85].map((d) =>
						block(around(angle, d, y - 0.03), [0.02, 0.02, 0.02], {
							color: [0.45, 0.85, 1],
							light: 'chase',
							turn
						})
					),
					...(i
						? calling(around(angle, 1.02, y - 0.16), [0, 0, 0], around(angle, 0.12, -0.2), {
								size: 0.08,
								seconds: 80
							})
						: parkedShip(around(angle, 1.02, y - 0.16), [0, 0, 0], 0.08))
				];
			}).flat(),
			lathe(tube(0.17, top + 0.02, top + 0.24, 0.03), { color: WHITE, windows: 0.7 }),
			lathe(ball(0.17, top + 0.24, 0, QUARTER, 0.6), { color: HULL, windows: 0.3, smooth: true }),
			lathe(hoop(0.185, 0.03, 0.03, top + 0.05, 0.006), { color: 'accent' }),
			...[0.4, 0.4 + Math.PI].flatMap((angle) =>
				dockPort(around(angle, 0.17, top + 0.14), outward(angle), 0.05)
			),
			...[0.4 + QUARTER, 0.4 - QUARTER].flatMap((angle) =>
				solarWing(angle, 0.17, top + 0.14, { segments: 3, panel: [0.15, 0.16] })
			),
			...antennas([0.05, top + 0.32, 0], 0.18),
			...radar([-0.07, top + 0.32, 0], 0.08),
			...[0.06, 0.12, 0.2].map((y) => lathe(band(0.176, 0.01, 0.008, top + y), { color: PANEL })),
			...railing(0.19, top + 0.24, 24),
			lathe(band(0.192, 0.03, 0.006, top + 0.24), { color: PANEL }),
			...fittings(16, 0.17, [top + 0.05, top + 0.22], { deep: 0.022, size: [0.05, 0.04] }),
			// A cage of pipes around the spine.
			piping(4, 0.125, [bottom + 0.04, top], { color: YELLOW }),
			piping(8, 0.115, [bottom + 0.04, top], { thick: 0.014, color: WHITE }),
			...passing(0.8, top + 0.16, 0.05, { size: 0.045, lean: 0.15 }),
			beacon([0, top + 0.4, 0]),
			lathe(
				[
					[0, bottom],
					[0.06, bottom],
					[0.12, bottom - 0.16],
					[0, bottom - 0.16]
				],
				{ color: DARK }
			),
			lathe(tube(0.09, bottom - 0.18, bottom - 0.14, 0.01), {
				color: [1, 0.35, 0.06],
				light: 'steady'
			}),
			beacon([r, top + 0.03, 0], { around: tanks })
		];
	}
});

const CONTAINERS: StationPart['color'][] = [
	'accent',
	[0.42, 0.1, 0.05],
	[0.45, 0.28, 0.04],
	[0.36, 0.37, 0.37],
	[0.05, 0.22, 0.2],
	[0.2, 0.08, 0.06]
];

/** Muted cargo pod paint, so the piers don't look like a toy box. */
const PODS: LinearColor[] = [
	[0.42, 0.4, 0.36],
	[0.45, 0.28, 0.06],
	[0.2, 0.24, 0.26],
	[0.36, 0.12, 0.06],
	[0.5, 0.5, 0.47]
];

/** A turning trading hub: a round concourse of shops, with piers of cargo pods and berths for visiting ships. */
const MARKET = model({
	colors: colors([0.03, 0.2, 0.42], WARM_WINDOWS),
	detail: 48.3,
	counts: { arms: count('Piers', 3, 10, 14), racks: count('Cargo pods along a pier', 0, 3, 3) },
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
			{ color: WHITE, windows: 0.85, spins: true }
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
		lathe(band(0.99, 0.016, 0.01, -0.07), { color: 'accent', spins: true }),
		...[0, 1.6, 3.7].flatMap((start) =>
			tram(0.965, -0.062, -0.12, { size: 0.02, cars: 3, start, spins: true })
		),
		// The roof of the concourse: ribs, skylights between them and a row of shops around the dome.
		block([0.35, 0.522, 0], [0.32, 0.014, 0.012], {
			color: PANEL,
			around: 24,
			turn: [0, 0, -0.13],
			spins: true
		}),
		block([0.53, 0.48, 0.065], [0.09, 0.012, 0.07], {
			color: [0.05, 0.13, 0.17],
			gloss: 0.9,
			windows: 0.6,
			around: 24,
			turn: [0, 0, -0.6],
			spins: true
		}),
		...Array.from({ length: 16 }, (_, i) =>
			building(around((i / 16) * TAU + 0.1, 0.3, 0.525), 0.05 + 0.05 * scatter(i), 0.045, {
				seed: i + 2,
				angle: (i / 16) * TAU + 0.1,
				spins: true
			})
		).flat(),
		...[0.625, 0.6].map((r, i) =>
			lathe(band(r, 0.012, 0.01, i ? 0.285 : 0.31), { color: PANEL, spins: true })
		),
		joints(32, band(0.626, 0.014, 0.12, 0.36), 0.004, { color: PANEL, spins: true }),
		// Awnings and signs over the doors along its edge.
		...Array.from({ length: 12 }, (_, i): StationPart[] => {
			const angle = ((i + 0.5) / 12) * TAU;
			const turn: Vec3 = [0, angle, 0];
			return [
				block(around(angle, 0.655, 0.41), [0.06, 0.008, 0.11], {
					color: i % 3 ? 'accent' : YELLOW,
					turn: [0, angle, 0],
					spins: true
				}),
				block(around(angle, 0.645, 0.44), [0.008, 0.03, 0.09], {
					color: [WARM_LIGHT, [0.2, 0.75, 1], [1, 0.3, 0.45]][i % 3] as LinearColor,
					light: 'steady',
					turn,
					spins: true
				})
			];
		}).flat(),
		// Ribs over the dome.
		...[0, 0.25].map((turned) =>
			lathe(ball(0.203, 0.6, 0), {
				color: PANEL,
				smooth: true,
				around: 6,
				arc: [turned / 3, turned / 3 + 0.006],
				spins: true
			})
		),
		lathe(band(0.205, 0.012, 0.014, 0.606), { color: WHITE, spins: true }),
		...passing(0.86, 0.3, 0.06, { size: 0.03, lean: 0.1 }),
		...passing(1.1, 0.12, -0.045, { size: 0.036, start: 2.5, lean: -0.12 }),
		...Array.from({ length: arms }, (_, arm): StationPart[] => {
			const angle = (arm / arms) * TAU;
			const turn: Vec3 = [0, angle, 0];
			const side: Vec3 = [Math.sin(angle), 0, Math.cos(angle)];
			const pieces: StationPart[] = [
				block(around(angle, 0.6, -0.1), [0.78, 0.035, 0.05], { color: PANEL, turn, spins: true }),
				...[-0.028, 0.028].map((aside) =>
					block(add3(around(angle, 0.62, -0.07), times3(side, aside)), [0.72, 0.006, 0.006], {
						color: WHITE,
						turn,
						spins: true
					})
				),
				...[0.395, 0.565, 0.735, 0.88].map((r) =>
					block(around(angle, r, -0.1), [0.014, 0.05, 0.2], { color: HULL, turn, spins: true })
				),
				block(around(angle, 0.91, -0.055), [0.05, 0.04, 0.045], {
					color: WHITE,
					windows: 0.8,
					turn,
					spins: true
				}),
				pipe(around(angle, 0.24, -0.05), around(angle, 0.96, -0.05), 0.016, YELLOW, {
					spins: true
				}),
				block(around(angle, 0.97, -0.1), [0.04, 0.1, 0.13], {
					color: YELLOW,
					hazard: true,
					turn,
					spins: true
				})
			];
			for (let slot = 0; slot < racks; slot++)
				for (const aside of [-1, 1]) {
					const pick = arm * 6 + slot * 2 + (aside > 0 ? 1 : 0);
					// Some berths are empty.
					if (scatter(pick) < 0.15) continue;
					pieces.push(
						lathe(tube(0.05, -0.072, 0.072, 0.025), {
							color: PODS[Math.floor(scatter(pick, 0.7548777) * PODS.length)],
							skin: 'ribbed',
							at: add3(around(angle, 0.48 + slot * 0.17, -0.1), times3(side, aside * 0.06)),
							turn: outward(angle),
							spins: true
						})
					);
				}
			if (arm % 2 === 0)
				pieces.push(...parkedShip(around(angle, 1.08, -0.1), outward(angle), 0.07, true));
			return pieces;
		}).flat(),
		// A skirt of solar panels under the piers.
		lathe(hoop(0.92, 0.42, 0.012, -0.34, 0.002), {
			color: SOLAR,
			gloss: 0.7,
			windows: 0,
			skin: 'solar',
			spins: true
		}),
		block([0.71, -0.34, 0], [0.44, 0.02, 0.03], { color: PANEL, around: 12, spins: true }),
		block([0.36, -0.22, 0], [0.04, 0.26, 0.04], { color: PANEL, around: 6, spins: true }),
		lathe(hoop(0.4, 0.2, 0.12, -0.5, 0.03), { color: HULL, windows: 0.5, spins: true }),
		block([0.41, -0.5, 0], [0.03, 0.06, 0.12], {
			color: BLUE_LIGHT,
			light: 'steady',
			around: 6,
			spins: true
		}),
		lathe(tube(0.1, -0.85, -0.6, 0.03), { color: PANEL }),
		...fittings(34, 0.243, [-0.36, 0.14], { spins: true, deep: 0.016, size: [0.06, 0.05] }),
		...fittings(16, 0.5, [0.47, 0.48], { spins: true, deep: 0.05, size: [0.05, 0.07], seed: 4 }),
		piping(8, 0.245, [-0.58, 0.2], { spins: true, thick: 0.016 }),
		...antennas([0, 0.78, 0], 0.32),
		beacon([0, 1.11, 0]),
		...radar([0.09, 0.78, 0], 0.07),
		beacon([1, -0.1, 0], { around: 5, spins: true }),
		...[0, 1, 2, 3].flatMap((i) => {
			const angle = (i / 4) * TAU + 0.39;
			return dockPort(around(angle, 0.62, 0.36), outward(angle), 0.05, true);
		})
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
	detail: 56.7,
	counts: {
		frames: count('Frames', 2, 5, 9),
		ribs: count('Ribs on the ship', 0, 7, 9),
		cranes: count('Cranes', 0, 2, 4)
	},
	parts: ({ frames, ribs, cranes }) => [
		...[-0.42, 0.42].flatMap((x) =>
			[-0.34, 0.34].map((z) => truss([x, 0, z], [2.1, 0.09, 30], HULL))
		),
		...spread(frames, 1.92 / (frames - 1)).flatMap((y) =>
			[-0.34, 0.34]
				.map((z) => truss([0, y, z], [0.84, 0.055, 14], PANEL, [0, 0, QUARTER]))
				.concat(
					[-0.42, 0.42].map((x) => truss([x, y, 0], [0.68, 0.055, 11], PANEL, [QUARTER, 0, 0]))
				)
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
			.flatMap((y, i) =>
				moving(
					[
						...[-0.032, 0.032].map((dy) =>
							block([0, y + dy, 0.45], [0.9, 0.018, 0.06], { color: 'accent', hazard: true })
						),
						block([0.42, y, 0.43], [0.07, 0.12, 0.05], { color: PANEL, mirror: true }),
						block([y / 2 - 0.1, y, 0.45], [0.09, 0.09, 0.05], { color: WHITE, windows: 0.8 }),
						block([y / 2 - 0.1, y, 0.35], [0.008, 0.008, 0.16], { color: PANEL }),
						block([y / 2 - 0.1, y, 0.25], [0.1, 0.07, 0.03], { color: RUST }),
						block([y / 2 - 0.1, y, 0.278], [0.05, 0.03, 0.03], { color: YELLOW })
					],
					{ kind: 'slide', by: [0, i % 2 ? -0.24 : 0.22, 0], seconds: 40 + i * 9, phase: i * 0.4 }
				)
			),

		// Stringers along the ribs, plates going on at the back, and what's left of the scaffold.
		...[-1, 1].flatMap((side) =>
			[-0.06, 0.06].map((z) =>
				pipe([side * 0.172, 0, z], [side * 0.05, 0.75, z * 0.3], 0.014, YELLOW_PRIMER)
			)
		),
		...Array.from({ length: 9 }, (_, i) =>
			block([i % 2 ? 0.183 : -0.183, -0.72 + i * 0.075, 0.03], [0.008, 0.06, 0.14], {
				color: i % 3 ? HULL : RUST,
				skin: 'plates',
				windows: 0
			})
		),
		...[-0.7, -0.5, -0.3, -0.1].flatMap((y, i) => [
			block([0, y, 0.128], [0.34, 0.012, 0.012], { color: PANEL }),
			block([(scatter(i) - 0.5) * 0.2, y + 0.08, 0.13], [0.07, 0.07, 0.03], {
				color: i % 2 ? WHITE : PANEL,
				windows: i % 2 ? 0.3 : undefined
			})
		]),
		...Array.from({ length: 16 }, (_, i) =>
			block(
				[(scatter(i, 0.43) - 0.5) * 0.3, -0.74 + scatter(i) * 0.64, 0.126],
				[0.02 + 0.03 * scatter(i, 0.57), 0.02 + 0.04 * scatter(i, 0.7), 0.016],
				{ color: [PANEL, HULL, RUST][i % 3] }
			)
		),
		...[-0.2, 0.2].flatMap((x): StationPart[] =>
			[-0.6, -0.2, 0.2].map((y) => ({
				kind: 'truss',
				at: [x * 1.35, y, 0.05],
				length: 0.34,
				width: 0.04,
				bays: 7,
				color: YELLOW
			}))
		),
		// Walkways, floodlights and pipes on the frame.
		...[-0.42, 0.42].flatMap((x): StationPart[] => [
			block([x, 0, 0.4], [0.06, 1.98, 0.006], { color: PANEL }),
			...[-0.03, 0.03].map((dx) =>
				block([x + dx, 0, 0.42], [0.003, 1.98, 0.003], { color: YELLOW })
			),
			pipe([x * 1.13, -1, 0.3], [x * 1.13, 1, 0.3], 0.018, x > 0 ? YELLOW : WHITE),
			pipe([x * 1.13, -1, 0.26], [x * 1.13, 1, 0.26], 0.012, PANEL)
		]),
		// Robot arms that work on the hull.
		...[
			{ x: 0.4, y: 0.02, seconds: 22, phase: 0 },
			{ x: -0.4, y: 0.38, seconds: 28, phase: 0.3 },
			{ x: -0.4, y: -0.56, seconds: 34, phase: 0.6 }
		].flatMap(({ x, y, seconds, phase }): StationPart[] => {
			const side = Math.sign(x);
			return [
				block([x, y, 0.24], [0.07, 0.07, 0.09], { color: PANEL }),
				...moving(
					[
						block([x - side * 0.075, y, 0.27], [0.17, 0.028, 0.028], { color: YELLOW }),
						block([x - side * 0.16, y, 0.23], [0.026, 0.026, 0.11], { color: WHITE }),
						block([x - side * 0.16, y, 0.165], [0.018, 0.018, 0.03], { color: DARK })
					],
					{ kind: 'sway', at: [x, y, 0.27], axis: [0, 0, 1], angle: side * 0.9, seconds, phase }
				)
			];
		}),
		...antennas([0.64, 0.32, 0], 0.2),
		...radar([0.6, 0.31, 0.05], 0.07),
		...parkedShip([0.98, -0.5, 0.1], [0, 0, 0.2], 0.08),
		...passing(1.02, -0.3, 0.05, { size: 0.035, lean: 0.5 }),
		...[-0.62, -0.42, -0.28, -0.1, 0.02].map((y) =>
			lathe(band(0.156, 0.01, 0.01, y), { color: PANEL, at: [0.64, 0, 0] })
		),
		lathe(tube(0.15, -0.5, 0.3, 0.04), { color: HULL, windows: 0.65, at: [0.64, -0.2, 0] }),
		lathe(tube(0.16, -0.04, 0.04, 0.01), { color: 'accent', at: [0.64, -0.05, 0] }),
		...fittings(30, 0.151, [-0.64, 0.02], { at: [0.64, 0, 0], deep: 0.016, size: [0.05, 0.04] }),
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
		...Array.from({ length: 10 }, (_, i) =>
			block([-0.72, -0.55 + i * 0.1, 0], [0.335, 0.008, 0.024], { color: HULL })
		),
		...[-0.88, -0.72, -0.56].map((x) => block([x, -0.1, 0], [0.01, 0.92, 0.026], { color: PANEL })),
		block([-0.72, -0.1, 0], [0.32, 0.9, 0.015], {
			color: SOLAR,
			skin: 'solar',
			gloss: 0.7,
			windows: 0
		}),
		beacon([0.42, 1.07, 0.34], { mirror: true }),
		beacon([0.42, -1.07, 0.34], { mirror: true }),
		...dockPort([0.64, -0.72, 0], [Math.PI, 0, 0], 0.07),
		// Lights along the frame that lead ships in at the open end.
		...[-0.34, 0.34].flatMap((z) =>
			spread(7, 0.28).map((y) =>
				block([0.47, y, z], [0.025, 0.025, 0.025], {
					color: [0.45, 0.85, 1],
					light: 'chase',
					mirror: true
				})
			)
		)
	]
});

/** Stands a part up `r` from the middle of a rock, `lean` down from its top and `angle` around it. */
const onRock = (lean: number, angle: number, r: number) => ({
	at: around(angle, Math.sin(lean) * r, Math.cos(lean) * r),
	turn: [lean, angle + QUARTER, 0] as Vec3
});

/** A dug-out asteroid with a plant on top, a drill rig boring into its side, and domes where the miners live. */
const MINE = model({
	colors: colors([0.5, 0.26, 0.02], WARM_WINDOWS),
	detail: 44.1,
	counts: {
		domes: count('Domes', 0, 3, 3),
		huts: count('Huts', 0, 5, 5),
		tunnels: count('Tunnels', 0, 5, 5)
	},
	parts: ({ domes, huts, tunnels }) => {
		const rig = { lean: 1.45, angle: 3.9, surface: 0.66 };
		const rigTop = around(rig.angle, Math.sin(rig.lean) * 1.05, Math.cos(rig.lean) * 1.05);
		return (
			[
				{ kind: 'rock', seed: 12, size: 1, color: [0.17, 0.14, 0.12] },
				{ kind: 'rock', seed: 31, size: 0.55, color: [0.15, 0.13, 0.11], at: [0.42, -0.6, 0.3] },
				{ kind: 'rock', seed: 47, size: 0.5, color: [0.19, 0.15, 0.12], at: [-0.5, -0.45, -0.3] },
				// The plant on top, where the ore is sorted.
				lathe(tube(0.2, 0.2, 0.86, 0.04), { color: HULL, windows: 0.6 }),
				lathe(tube(0.26, 0.74, 0.8, 0.02), { color: 'accent' }),
				...[1, -1].map((side) =>
					lathe(tube(0.075, 0.5, 0.92, 0.03), {
						color: RUST,
						skin: 'ribbed',
						at: [0.29 * side, 0, 0.04]
					})
				),
				truss([0, 1.02, 0], [0.4, 0.1, 4], YELLOW),
				beacon([0, 1.25, 0]),
				...[0.34, 0.48, 0.62].map((y) => lathe(band(0.206, 0.01, 0.01, y), { color: PANEL })),
				...fittings(26, 0.2, [0.4, 0.72], { deep: 0.022, size: [0.05, 0.05] }),
				lathe(band(0.3, 0.05, 0.008, 0.8), { color: PANEL }),
				...railing(0.298, 0.804, 30),
				...antennas([0.1, 0.86, 0.06], 0.2),
				piping(6, 0.215, [0.3, 0.74], { color: YELLOW, thick: 0.02 }),
				// Ore comes up from the shafts in pipes that follow the ground.
				...[0.9, 2.7, 4.6].map((angle) =>
					pipe(around(angle, 0.2, 0.52), around(angle, 0.52, 0.34), 0.035, HULL, {
						skin: 'ribbed'
					})
				),
				...radar([-0.12, 0.84, 0.05], 0.09),
				...[0, Math.PI].flatMap((angle) =>
					solarWing(angle + 0.6, 0.06, 1.08, { segments: 3, panel: [0.15, 0.17] })
				),
				...radiators(3, 0.2, 0.8, { long: 0.18, tall: 0.1, offset: 0.3 }),
				// The shaft out to the dock.
				lathe(tube(0.17, 0.3, 0.98, 0.03), { color: PANEL, turn: [QUARTER, 0, 0], windows: 0 }),
				lathe(hoop(0.2, 0.06, 0.07, 0.95, 0.01), { color: 'accent', turn: [QUARTER, 0, 0] }),
				...dockPort([0, 0, 0.99], [QUARTER, 0, 0], 0.1),
				...parkedShip([0.34, 0.06, 1.05], [QUARTER, 0, 0], 0.1),
				...calling([-0.3, 0.02, 1.04], [QUARTER, 0, 0], [-0.1, 0.05, 0.3], {
					size: 0.08,
					seconds: 66
				}),
				...[0.4, 0.55, 0.7, 0.85].map((y) =>
					lathe(band(0.178, 0.012, 0.014, y), { color: HULL, turn: [QUARTER, 0, 0] })
				),
				...[-0.13, 0.13].map((x) =>
					pipe([x, 0.13, 0.4], [x, 0.13, 0.94], 0.026, x > 0 ? YELLOW : WHITE)
				),
				block([0, 0.2, 0.8], [0.16, 0.06, 0.18], { color: WHITE, windows: 0.8 }),
				truss([0.17, 0.05, 1.02], [0.24, 0.05, 6], YELLOW, [0, 0, QUARTER]),
				// The drill rig, its bore glowing where it cuts in.
				...(
					[
						[tube(0.12, -0.25, 0.1, 0.02), PANEL],
						[tube(0.07, 0.1, 0.42, 0.02), HULL],
						[tube(0.085, 0.28, 0.33, 0.01), 'accent'],
						[tube(0.02, 0.42, 0.62, 0.004), PANEL]
					] as const
				).map(([profile, color]) =>
					lathe(profile, {
						color,
						skin: color === HULL ? 'ribbed' : 'hull',
						...onRock(rig.lean, rig.angle, rig.surface)
					})
				),
				lathe(hoop(0.16, 0.035, 0.03, -0.02, 0.006), {
					color: [1, 0.45, 0.1],
					light: 'steady',
					...onRock(rig.lean, rig.angle, rig.surface)
				}),
				// The bit itself never stops, in a cage that holds it steady.
				...moving(
					[0, 1, 2, 3].map((i): StationPart => {
						const { at, turn } = onRock(rig.lean, rig.angle, rig.surface + 0.05 + i * 0.045);
						return lathe(hoop(0.15 - i * 0.012, 0.05, 0.022, 0, 0.004), {
							color: i % 2 ? YELLOW : DARK,
							hazard: i % 2 > 0,
							sides: 7,
							at,
							turn
						});
					}),
					{
						kind: 'turn',
						at: MIDDLE,
						axis: around(rig.angle, Math.sin(rig.lean), Math.cos(rig.lean)),
						speed: 1.4
					}
				),
				pipe(rigTop, [0, 0.55, 0.12], 0.05, YELLOW, { skin: 'ribbed' }),
				...passing(1.12, 0.2, 0.07, { size: 0.05, lean: 0.35 }),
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
					{ angle: 0.4, surface: 0.69 },
					{ angle: 2.3, surface: 0.58 },
					{ angle: 4.1, surface: 0.72 }
				]
					.slice(0, domes)
					.flatMap(({ angle, surface }, i): StationPart[] => {
						const size = 0.17 + i * 0.02;
						const place = onRock(0.75, angle, surface - 0.03);
						return [
							lathe(ball(size + 0.004, 0, 0), {
								color: WHITE,
								smooth: true,
								arc: [0, 0.012],
								...place
							}),
							lathe(ball(size + 0.004, 0, 0), {
								color: WHITE,
								smooth: true,
								arc: [0.333, 0.345],
								...place
							}),
							lathe(ball(size + 0.004, 0, 0), {
								color: WHITE,
								smooth: true,
								arc: [0.667, 0.679],
								...place
							}),
							lathe(hoop(size + 0.02, 0.03, 0.05, 0.02, 0.008), { color: PANEL, ...place }),
							lathe(band(size * 0.78, 0.006, 0.008, size * 0.64), { color: WHITE, ...place })
						];
					}),
				...[
					{ angle: 5.76, surface: 0.59 },
					{ angle: 1.05, surface: 0.47 },
					{ angle: 3.14, surface: 0.92 },
					{ angle: 4.71, surface: 0.58 },
					{ angle: 2.09, surface: 0.52 }
				]
					.slice(0, huts)
					.map(({ angle, surface }, i) => [
						block([0, 0, 0], [0.15, 0.2, 0.12], {
							color: i % 2 ? WHITE : RUST,
							windows: 0.6,
							...onRock(1.2, angle, surface)
						}),
						block([0, 0, 0], [0.16, 0.012, 0.13], {
							color: PANEL,
							...onRock(1.2, angle, surface + 0.1)
						}),
						block([0, 0, 0], [0.06, 0.05, 0.05], {
							color: PANEL,
							...onRock(1.17, angle + 0.04, surface + 0.12)
						}),
						block([0, 0, 0], [0.09, 0.2, 0.09], {
							color: i % 2 ? HULL : WHITE,
							windows: 0.5,
							...onRock(1.0, angle + 0.05, surface)
						}),
						...[0.16, 0.24].map((aside) =>
							lathe(tube(0.032, -0.06, 0.09, 0.02), {
								color: aside > 0.2 ? YELLOW : WHITE,
								...onRock(1.24, angle + aside, surface)
							})
						),
						block([0, 0, 0], [0.007, 0.3, 0.007], {
							color: PANEL,
							...onRock(1.24, angle - 0.1, surface + 0.08)
						})
					])
					.flat(),
				// Tunnel mouths, lit inside.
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
						lathe(tube(0.085, -0.15, 0.05, 0.01), {
							color: PANEL,
							skin: 'plates',
							...onRock(lean, angle, surface)
						}),
						lathe(tube(0.012, 0.05, 0.2, 0.002), {
							color: PANEL,
							at: onRock(lean, angle, surface).at,
							turn: onRock(lean, angle, surface).turn
						})
					])
			] satisfies StationPart[]
		).map((part) => ({ ...part, spins: true }));
	}
});

/** Woods, crops and lakes seen through a glass roof. */
const FIELDS: LinearColor[] = [
	[0.03, 0.12, 0.04],
	[0.06, 0.16, 0.04],
	[0.13, 0.15, 0.04],
	[0.02, 0.09, 0.05],
	[0.02, 0.07, 0.12],
	[0.09, 0.1, 0.03]
];

const PETAL_LEAN = 0.5;
const PETAL = 1.45;

/** A long turning cylinder with strips of land inside and mirrors to light them. */
const HABITAT = model({
	colors: colors([0.03, 0.22, 0.3], WARM_WINDOWS),
	detail: 63,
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
		// Fields, woods and lakes under the glass, and the frame that holds it.
		...Array.from({ length: strips * 24 }, (_, i): StationPart => {
			const [strip, row, side] = [
				i % strips,
				Math.floor(i / strips / 2),
				Math.floor(i / strips) % 2
			];
			const from = (strip + 0.51 + side * 0.24) / strips;
			const y = -0.85 + row * (1.7 / 12);
			return lathe(
				[
					[0.3265, y + 0.004],
					[0.3265, y + 1.7 / 12 - 0.004]
				],
				{
					color: FIELDS[Math.floor(scatter(i, 0.7548777) * FIELDS.length)],
					gloss: 0.9,
					windows: scatter(i, 0.43) < 0.3 ? 0.5 : 0.06,
					arc: [from, from + 0.235 / strips],
					spins: true
				}
			);
		}),
		...[0.52, 0.75, 0.98].map((share) =>
			joints(strips, band(0.334, 0.012, 1.7), 0.004, {
				color: WHITE,
				turn: [0, (share / strips) * TAU, 0],
				spins: true
			})
		),
		...spread(24, 1.7 / 24).map((y) =>
			lathe(band(0.332, 0.008, 0.005, y), {
				color: HULL,
				around: strips,
				arc: [0.5 / strips, 1 / strips],
				spins: true
			})
		),
		// Houses and plant on the solid strips.
		...[-0.6, -0.2, 0.2, 0.6].flatMap((y, i) =>
			fittings(22, 0.343, [y - 0.17, y + 0.17], {
				spins: true,
				deep: 0.014,
				size: [0.05, 0.04],
				seed: i + 7
			}).filter((part) => {
				const [x, , z] = part.at!;
				const share = ((Math.atan2(x, z) / TAU + 1) % 1) * strips;
				return share % 1 < 0.48;
			})
		),
		joints(strips * 2, hoop(0.352, 0.02, 1.7, 0, 0.004), 0.008, { color: PANEL, spins: true }),
		// Farms in a ring of drums at the sunny end.
		lathe(hoop(0.56, 0.03, 0.03, 0.9, 0.006), { color: PANEL, spins: true }),
		lathe(tube(0.034, 0.855, 0.945, 0.012), {
			color: WHITE,
			windows: 0.7,
			at: [0.575, 0, 0],
			around: 30,
			spins: true
		}),
		block([0.46, 0.9, 0], [0.2, 0.014, 0.02], { color: HULL, around: 10, spins: true }),
		// Rings and ribs over both ends.
		...[0.2, 0.28].flatMap((r) => {
			const y = 0.85 + 0.5 * Math.sqrt(0.34 ** 2 - r * r);
			return [1, -1].map((side) =>
				lathe(band(r + 0.004, 0.012, 0.012, y * side), { color: PANEL, spins: true })
			);
		}),
		...tram(0.36, 0.0, 0.1, { cars: 4, size: 0.024, spins: true }),
		...antennas([0.08, 1.2, 0.05], 0.14),
		...passing(0.75, 0.55, 0.05, { size: 0.028, lean: 0.25 }),
		...passing(0.62, -0.3, -0.06, { size: 0.024, start: 2, lean: -0.2 }),
		...calling([0, 1.34, 0], [Math.PI, 0, 0], [0.04, 0.16, 0.05], { size: 0.05, seconds: 64 }),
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
		// Each mirror is held flat by a frame, and by cables from the far end.
		...Array.from({ length: mirrors }, (_, i): StationPart[] => {
			const angle = (i / mirrors) * TAU;
			const side: Vec3 = [Math.sin(angle), 0, Math.cos(angle)];
			const spot = (share: number, off = 0.012) =>
				around(
					angle,
					0.36 + Math.sin(PETAL_LEAN) * PETAL * share + Math.cos(PETAL_LEAN) * off,
					-0.85 + Math.cos(PETAL_LEAN) * PETAL * share - Math.sin(PETAL_LEAN) * off
				);
			return [
				...[-0.16, 0, 0.16].map((aside) =>
					pipe(
						add3(spot(0), times3(side, aside)),
						add3(spot(1), times3(side, aside)),
						0.012,
						PANEL,
						{
							spins: true
						}
					)
				),
				...Array.from({ length: 11 }, (_, k) =>
					pipe(
						add3(spot(k / 10), times3(side, -0.165)),
						add3(spot(k / 10), times3(side, 0.165)),
						k % 5 ? 0.007 : 0.014,
						HULL,
						{ spins: true }
					)
				),
				...[-0.15, 0.15].map((aside) =>
					pipe(
						add3(spot(0.72), times3(side, aside)),
						add3(around(angle, 0.36, 0.84), times3(side, aside * 0.7)),
						0.004,
						WHITE,
						{ spins: true }
					)
				),
				block(spot(0), [0.07, 0.05, 0.36], { color: WHITE, turn: [0, angle, 0], spins: true })
			];
		}).flat(),
		lathe(tube(0.12, 0.95, 1.2, 0.03), { color: PANEL }),
		lathe(tube(0.08, 1.15, 1.21, 0.005), { color: BLUE_LIGHT, light: 'steady' }),
		lathe(tube(0.13, 1.06, 1.11, 0.01), { color: 'accent' }),
		lathe(tube(0.1, -1.15, -0.95, 0.03), { color: DARK }),
		beacon([0.12, 1.21, 0], { mirror: true }),
		...dockPort([0, 1.21, 0], [0, 0, 0], 0.07),
		...radiators(4, 0.1, -1.05, { long: 0.25, tall: 0.12, hot: true, offset: 0.125 }),
		...[0, Math.PI].flatMap((angle) =>
			solarWing(angle, 0.12, 1.02, { segments: 4, panel: [0.18, 0.12] })
		),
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

/** An armored fort: a sloped belt of bastions and heavy turrets around a command tower, with shield pylons on top. */
const FORTRESS = model({
	colors: {
		...colors([0.4, 0.02, 0.015], [1, 0.45, 0.25]),
		hull: [0.22, 0.225, 0.23],
		plating: [0.36, 0.36, 0.35],
		frame: [0.1, 0.105, 0.11]
	},
	finish: 1,
	detail: 48.3,
	counts: {
		sides: count('Sides', 5, 8, 12),
		turrets: count('Heavy turrets', 0, 6, 12),
		masts: count('Shield pylons', 0, 4, 8)
	},
	parts: ({ sides, turrets, masts }) => {
		const armor = { sides, spins: true, skin: 'plates' } as const;
		const corner = (i: number) => (i / sides) * TAU - QUARTER;
		const face = (i: number) => ((i + 0.5) / sides) * TAU - QUARTER;
		const flat = Math.cos(Math.PI / sides);
		return [
			lathe(
				[
					[0, -0.44],
					[0.4, -0.42],
					[0.76, -0.22],
					[0.86, -0.13],
					[0.86, 0.13],
					[0.76, 0.22],
					[0.5, 0.32],
					[0, 0.34]
				],
				{ color: HULL, ...armor }
			),
			lathe(
				[
					[0.5, 0.3],
					[0.54, 0.36],
					[0.54, 0.44],
					[0.42, 0.5],
					[0, 0.52]
				],
				{ color: PANEL, ...armor }
			),
			lathe(
				[
					[0.3, 0.5],
					[0.28, 0.64],
					[0.22, 0.68],
					[0.22, 0.76],
					[0.15, 0.8],
					[0, 0.81]
				],
				{ color: HULL, ...armor }
			),
			// Trenches and pipes between the plates, and gun crews' decks under them.
			...[
				[0.812, 0.176],
				[0.64, 0.268]
			].flatMap(([r, y]) =>
				[1, -1].map((up) => lathe(band(r + 0.006, 0.02, 0.014, y * up), { color: DARK, ...armor }))
			),
			...[0.565, 0.33].map((r, i) =>
				lathe(band(r, 0.03, 0.012, i ? 0.53 : 0.4), {
					color: PANEL,
					windows: 0.8,
					sides,
					spins: true
				})
			),
			...Array.from({ length: sides * 3 }, (_, i): StationPart[] => {
				const angle = ((i + 0.5) / (sides * 3)) * TAU - QUARTER;
				const turn: Vec3 = [0, angle, 0];
				return [
					block(around(angle, 0.7, 0.262), [0.07, 0.02, 0.05 + 0.04 * scatter(i)], {
						color: i % 3 ? HULL : PANEL,
						skin: 'plates',
						turn,
						spins: true
					}),
					block(around(angle, 0.52, 0.34), [0.03, 0.03 + 0.03 * scatter(i, 0.43), 0.045], {
						color: i % 2 ? PANEL : HULL,
						turn,
						spins: true
					}),
					block(around(angle, 0.7, -0.268), [0.09, 0.03, 0.06], {
						color: i % 2 ? PANEL : HULL,
						turn,
						spins: true
					})
				];
			}).flat(),
			...fittings(26, 0.4, [0.505, 0.51], { spins: true, deep: 0.03, size: [0.05, 0.05], seed: 2 }),
			...fittings(18, 0.235, [0.68, 0.74], {
				spins: true,
				deep: 0.02,
				size: [0.04, 0.05],
				seed: 5
			}),
			...radar([0.1, 0.78, 0.08], 0.11, { spins: true }),
			...radar([-0.1, 0.78, -0.08], 0.08, { spins: true, speed: -0.6 }),
			...antennas([-0.12, 0.76, 0.1], 0.2, { spins: true }),
			...antennas([0.12, 0.76, -0.1], 0.26, { spins: true, seed: 2 }),
			// Small guns that keep looking around.
			...Array.from({ length: 6 }, (_, i): StationPart[] => {
				const angle = (i / 6) * TAU + 0.2;
				const at = around(angle, 0.46, 0.5);
				const out = around(angle, 1, 0);
				const turn: Vec3 = [0, angle, 0];
				return [
					lathe(tube(0.03, 0, 0.02, 0.005), { color: PANEL, sides: 8, at, spins: true }),
					...moving(
						[
							block(add3(at, [0, 0.035, 0]), [0.05, 0.03, 0.045], {
								color: HULL,
								turn,
								spins: true
							}),
							...[-0.012, 0.012].map((aside) =>
								block(
									add3(
										add3(at, [0, 0.038, 0]),
										add3(times3(out, 0.055), [Math.sin(angle) * aside, 0, Math.cos(angle) * aside])
									),
									[0.07, 0.008, 0.008],
									{ color: DARK, turn, spins: true }
								)
							)
						],
						{
							kind: 'sway',
							at,
							axis: UP,
							angle: i % 2 ? 0.9 : -1.1,
							seconds: 18 + i * 5,
							phase: i * 0.17
						}
					)
				];
			}).flat(),
			// Fighters on patrol.
			...[0, 0.16, 0.32].flatMap((start, i) =>
				passing(1.12 + i * 0.03, 0.34 - i * 0.02, 0.12, { size: 0.035, start, lean: 0.12 })
			),
			// Gun ports around the belt, and the bridge windows up top.
			lathe(hoop(0.874, 0.03, 0.09, 0, 0.004), { color: DARK, windows: 0.6, sides, spins: true }),
			lathe(hoop(0.285, 0.02, 0.035, 0.58, 0.004), {
				color: DARK,
				windows: 0.95,
				sides,
				spins: true
			}),
			lathe(ball(0.09, 0.8, 0, QUARTER), {
				color: [0.05, 0.07, 0.09],
				gloss: 0.9,
				smooth: true,
				spins: true
			}),
			...Array.from({ length: sides }, (_, i): StationPart[] => {
				const angle = corner(i);
				const turn: Vec3 = [0, angle, 0];
				return [
					block(around(angle, 0.9, 0), [0.28, 0.4, 0.26], {
						color: HULL,
						skin: 'plates',
						front: [0.75, 0.75],
						turn,
						spins: true
					}),
					block(around(angle, 1.02, 0), [0.04, 0.3, 0.2], { color: PANEL, turn, spins: true }),
					...[0.12, -0.12].map((y) =>
						block(around(angle, 0.93, y * 1.55), [0.2, 0.03, 0.16], {
							color: PANEL,
							skin: 'plates',
							turn,
							spins: true
						})
					),
					...[-0.062, 0.062].flatMap((aside) => {
						const [dx, dz] = [Math.sin(angle) * aside, Math.cos(angle) * aside];
						return [0.09, -0.09].map((y) =>
							block(add3(around(angle, 1.075, y), [dx, 0, dz]), [0.09, 0.022, 0.022], {
								color: DARK,
								turn,
								spins: true
							})
						);
					}),
					...[0.98, 0.86].map((r, k) =>
						block(around(angle + 0.05 - k * 0.1, r, 0.2), [0.05, 0.05, 0.04], {
							color: HULL,
							windows: 0.6,
							turn,
							spins: true
						})
					),
					block(around(angle, 1.045, 0), [0.012, 0.03, 0.16], {
						color: [1, 0.15, 0.06],
						light: 'steady',
						turn,
						spins: true
					})
				];
			}).flat(),
			// A hangar on every other face, with lights leading in.
			...Array.from({ length: Math.floor(sides / 2) }, (_, k): StationPart[] => {
				const angle = face(k * 2);
				const turn: Vec3 = [0, angle, 0];
				return [
					block(around(angle, 0.86 * flat, 0), [0.04, 0.12, 0.24], {
						color: DARK,
						turn,
						spins: true
					}),
					block(around(angle, 0.86 * flat + 0.01, 0.075), [0.03, 0.02, 0.26], {
						color: YELLOW,
						hazard: true,
						turn,
						spins: true
					}),
					...[0.98, 1.06, 1.14].map((r) =>
						block(around(angle, r, -0.08), [0.02, 0.02, 0.02], {
							color: [1, 0.35, 0.15],
							light: 'chase',
							turn,
							spins: true
						})
					)
				];
			}).flat(),
			...Array.from({ length: turrets }, (_, i): StationPart[] => {
				const angle = ((i + 0.5) / turrets) * TAU - QUARTER;
				return [
					...heavyTurret(angle, 0.62, 0.27, 1),
					...heavyTurret(angle + Math.PI / turrets, 0.62, -0.3, -1)
				];
			}).flat(),
			block([0.42, 0.64, 0], [0.035, 0.3, 0.035], { color: PANEL, around: masts, spins: true }),
			block([0.42, 0.5, 0], [0.1, 0.06, 0.1], { color: HULL, around: masts, spins: true }),
			...[0.6, 0.66, 0.72].map((y) =>
				block([0.42, y, 0], [0.06, 0.012, 0.06], { color: HULL, around: masts, spins: true })
			),
			lathe(ball(0.035, 0.8), {
				color: [1, 0.2, 0.08],
				light: 'steady',
				at: [0.42, 0, 0],
				around: masts,
				spins: true
			}),
			...fittings(sides * 2, 0.7, [0.22, 0.25], {
				spins: true,
				deep: 0.05,
				size: [0.05, 0.1],
				color: HULL
			}),
			lathe(tube(0.2, -0.75, -0.4, 0.06), { color: PANEL, windows: 0.3, spins: true }),
			...fittings(14, 0.2, [-0.7, -0.45], { spins: true }),
			...dockPort([0, -0.78, 0], [Math.PI, 0, 0], 0.09, true),
			...radiators(4, 0.2, -0.58, {
				long: 0.22,
				tall: 0.14,
				hot: true,
				offset: 0.125,
				spins: true
			}),
			block([0, 0.98, 0], [0.025, 0.36, 0.025], { color: 'accent', spins: true }),
			beacon([0, 1.17, 0])
		];
	}
});

/** A large dish on a round lab, inside thin tilted rings. */
const OBSERVATORY = model({
	colors: colors([0.12, 0.06, 0.45], COOL_WINDOWS),
	finish: 2,
	detail: 33.6,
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
		// Panels of the mirror, and the lattice that keeps its shape from behind.
		joints(
			24,
			scaled(BOWL.slice(5, 9), 0.623).map(([r, y]) => [r, y + 0.163]),
			0.0025,
			{ color: PANEL }
		),
		...[0.3, 0.45, 0.54].map((r, i) =>
			lathe(band(r, 0.006, 0.004, 0.16 + [0.065, 0.16, 0.245][i]), { color: PANEL })
		),
		block([0.2, 0.17, 0], [0.4, 0.014, 0.014], { color: PANEL, turn: [0, 0, 0.3], around: 16 }),
		...[0.24, 0.36, 0.52].map((r, i) =>
			lathe(band(r, 0.012, 0.012, [0.17, 0.215, 0.31][i]), { color: HULL })
		),
		...[0.05, 0.1, 0.15].map((y) => lathe(band(0.108, 0.012, 0.01, y), { color: HULL })),
		// The lab: decks, a gallery and small telescopes that follow their own stars.
		...[-0.42, -0.36, -0.14, -0.08].map((y) =>
			lathe(band(Math.sqrt(0.09 - (y + 0.25) ** 2) + 0.006, 0.014, 0.01, y), { color: PANEL })
		),
		lathe(band(0.36, 0.04, 0.008, -0.21), { color: PANEL }),
		...railing(0.359, -0.208, 40),
		...fittings(30, 0.292, [-0.3, -0.2], { deep: 0.022, size: [0.05, 0.05], seed: 9 }),
		...[0.5, 1.7, 2.9, 4.1, 5.3].flatMap((angle, i): StationPart[] => {
			const at = around(angle, 0.345, -0.18);
			const turn: Vec3 = [0.7, angle + QUARTER, 0];
			return [
				block(add3(at, [0, -0.015, 0]), [0.04, 0.03, 0.04], { color: PANEL }),
				...moving(
					[
						lathe(tube(0.024, -0.04, 0.085, 0.004), { color: i % 2 ? WHITE : HULL, at, turn }),
						lathe(tube(0.02, 0.08, 0.087, 0.002), {
							color: [0.05, 0.1, 0.2],
							gloss: 1,
							at,
							turn
						}),
						lathe(band(0.028, 0.006, 0.012, 0.03), { color: 'accent', at, turn })
					],
					{
						kind: 'sway',
						at,
						axis: UP,
						angle: i % 2 ? 1 : -0.8,
						seconds: 30 + i * 7,
						phase: i * 0.21
					}
				)
			];
		}),
		...bottles(1, 0.09, -0.62, { count: 3, size: 0.026, long: 0.12 }),
		...bottles(4.1, 0.09, -0.62, { count: 3, size: 0.026, long: 0.12, color: YELLOW }),
		...antennas([0.05, -0.84, 0.04], 0.2, { up: -1 }),
		...passing(1.04, -0.1, 0.06, { size: 0.035, lean: 0.2 }),
		lathe(tube(0.06, 0.74, 0.86, 0.01), { color: PANEL }),
		lathe(ball(0.05, 0.72), { color: BLUE_LIGHT, light: 'steady' }),
		lathe(tube(0.09, -0.85, -0.5, 0.02), { color: PANEL }),
		...Array.from({ length: panels }, (_, i) =>
			solarWing((i / panels) * TAU, 0.09, -0.72, { segments: 3, panel: [0.13, 0.2] })
		).flat(),
		...dockPort([0, -0.86, 0], [Math.PI, 0, 0], 0.07),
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
		// Sections of each ring, and the instruments it carries around.
		...(
			[
				[1, [0.42, 0, 0], 20],
				[0.9, [-0.3, 0, 0.3], 16],
				[0.81, [0.1, 0, -0.45], 12]
			] as [number, Vec3, number][]
		)
			.slice(0, rings)
			.flatMap(([r, turn, many]) => [
				...looseJoints(many, hoop(r + 0.008, 0.066, 0.076, 0, 0.012), 0.004, {
					color: PANEL,
					turn,
					spins: true
				}),
				...looseJoints(many / 2, hoop(r + 0.02, 0.09, 0.05, 0, 0.012), 0.016, {
					color: WHITE,
					windows: 0.6,
					turn,
					spins: true
				}),
				lathe(band(r + 0.003, 0.006, 0.012), { color: DARK, turn, spins: true })
			]),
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
		return building(around(angle, r, 0.11), tall, wide, { seed: i, angle, spins: true });
	}).flat();

const SPACEPORT = model({
	colors: colors([0.02, 0.2, 0.32], WARM_WINDOWS),
	detail: 71.4,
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
		// Low blocks between the towers, along streets lit from the middle out.
		...Array.from({ length: towers * 2 }, (_, i) => {
			const r = 0.15 + Math.sqrt((i + 0.5) / (towers * 2)) * 0.48;
			const angle = i * 2.399963 + 1.1;
			const tall = 0.02 + 0.035 * scatter(i, 0.43);
			return block(
				around(angle, r, 0.11 + tall / 2),
				[0.03 + 0.03 * scatter(i), tall, 0.03 + 0.03 * scatter(i, 0.57)],
				{
					color: [HULL, WHITE, PANEL, HULL][i % 4],
					windows: 0.6,
					turn: [0, angle, 0],
					spins: true
				}
			);
		}),
		block([0.39, 0.112, 0], [0.5, 0.005, 0.012], {
			color: DARK,
			around: 8,
			spins: true
		}),
		...[0.25, 0.44, 0.64].map((r) =>
			lathe(band(r, 0.014, 0.006, 0.112), { color: DARK, spins: true })
		),
		lathe(band(0.655, 0.004, 0.008, 0.113), { color: WARM_LIGHT, light: 'steady', spins: true }),
		// A line around the rim, with a train in each direction.
		lathe(band(0.705, 0.03, 0.02, 0.1), { color: DARK, spins: true }),
		...[0.673, 0.707].map((r) => lathe(band(r, 0.004, 0.03, 0.1), { color: WHITE, spins: true })),
		...[0, 2, 4.1].flatMap((start) =>
			tram(0.69, 0.122, 0.09, { size: 0.02, cars: 5, start, spins: true })
		),
		// Ribs under the plate and bays along its edge.
		block([0.63, -0.155, 0], [0.62, 0.02, 0.016], {
			color: PANEL,
			around: 24,
			turn: [0, 0, 0.24],
			spins: true
		}),
		...[0.5, 0.75].map((r) =>
			lathe(band(r, 0.02, 0.014, -0.2 + (r - 0.34) * 0.24), { color: PANEL, spins: true })
		),
		joints(48, band(1.004, 0.014, 0.07, 0.02), 0.003, { color: PANEL, spins: true }),
		block([0.965, 0.086, 0], [0.05, 0.02, 0.07], { color: PANEL, around: 24, spins: true }),
		...Array.from({ length: 24 }, (_, i) => {
			const angle = ((i + 0.5) / 24) * TAU;
			return block(around(angle, 0.955, 0.1), [0.03, 0.03 + 0.03 * scatter(i), 0.05], {
				color: i % 3 ? HULL : WHITE,
				windows: 0.6,
				turn: [0, angle, 0],
				spins: true
			});
		}),
		// What stands around each pad, and what's parked on it.
		...Array.from({ length: pads }, (_, i): StationPart[] => {
			const angle = (i / pads) * TAU;
			const at = (dr: number, da: number, y: number) => around(angle + da, 0.82 + dr, y);
			const turn: Vec3 = [0, angle, 0];
			const ship = parkedShip(at(0, 0, 0.135), [QUARTER, angle + i, 0], 0.06, true);
			return [
				block(at(0, 0.18, 0.12), [0.05, 0.06, 0.045], {
					color: WHITE,
					windows: 0.8,
					turn,
					spins: true
				}),
				block(at(0, 0.18, 0.156), [0.06, 0.012, 0.055], { color: 'accent', turn, spins: true }),
				block(at(0.06, 0.17, 0.11), [0.03, 0.03, 0.04], {
					color: RUST,
					container: true,
					turn,
					spins: true
				}),
				block(at(0.06, -0.17, 0.115), [0.035, 0.04, 0.03], {
					color: YELLOW,
					container: true,
					turn,
					spins: true
				}),
				block(at(-0.02, 0, 0.116), [0.16, 0.004, 0.008], { color: YELLOW, turn, spins: true }),
				block(at(0, 0, 0.116), [0.008, 0.004, 0.16], { color: YELLOW, turn, spins: true }),
				...(i % 3 === 0
					? ship
					: i % 3 === 1
						? moving(ship.slice(0, 5), {
								kind: 'slide',
								by: add3(around(angle, 0.22, 0), [0, 0.34, 0]),
								seconds: 50 + i * 6,
								phase: i * 0.23
							})
						: [])
			];
		}).flat(),
		...[-0.36, -0.42, -0.5].map((y) =>
			lathe(band(0.128, 0.014, 0.012, y), { color: HULL, spins: true })
		),
		...radar([0.05, 0.76, 0.03], 0.07, { spins: true }),
		...[0.2, 0.32, 0.44, 0.56].map((y) =>
			lathe(band(0.116, 0.012, 0.008, y), { color: PANEL, spins: true })
		),
		...passing(0.85, 0.42, 0.06, { size: 0.026, lean: 0.12 }),
		...passing(0.5, 0.62, -0.08, { size: 0.02, start: 1.5, lean: 0.1 }),
		...passing(1.06, 0.2, -0.05, { size: 0.03, start: 4, lean: -0.15 }),
		...fittings(30, 0.62, [-0.14, -0.08], { spins: true, deep: 0.07, size: [0.05, 0.1] }),
		...fittings(60, 1, [-0.005, 0.045], { spins: true, deep: 0.012, size: [0.03, 0.05], seed: 5 }),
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
		lathe(hoop(0.12, 0.02, 0.03, 0.1, 0.004), {
			color: YELLOW,
			hazard: true,
			at: [0.82, 0, 0],
			around: pads,
			spins: true
		}),
		...radiators(6, 0.12, -0.45, { long: 0.2, tall: 0.13, spins: true }),
		...[0, 1, 2, 3].flatMap((i) =>
			solarWing((i / 4) * TAU + 0.4, 0.12, -0.62, { segments: 4, panel: [0.15, 0.14], spins: true })
		),
		lathe(ball(0.1, 0.1, 0, QUARTER, 0.8), {
			color: GREEN,
			gloss: 1,
			windows: 0,
			smooth: true,
			at: [0.6, 0, 0.1],
			around: gardens,
			spins: true
		}),
		...[0.004, 0.25, 0.5].map((turned) =>
			lathe(ball(0.102, 0.1, 0, QUARTER, 0.8), {
				color: WHITE,
				smooth: true,
				arc: [turned, turned + 0.012],
				at: [0.6, 0, 0.1],
				around: gardens,
				spins: true
			})
		),
		lathe(band(0.108, 0.012, 0.014, 0.115), {
			color: WHITE,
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
	detail: 48.3,
	counts: { cargo: count('Cargo containers', 0, 12, 12), modules: count('Added modules', 0, 3, 3) },
	parts: ({ cargo, modules }) => [
		block([0, 0.86, 0], [0.3, 0.36, 0.26], { color: RUST, windows: 0.15, front: [0.5, 0.45] }),
		// Patches, ribs and hatches on the old hull.
		...[0.74, 0.82, 0.9, 0.98].map((y) => {
			const share = 1 - ((y - 0.68) / 0.36) * 0.5;
			return block([0, y, 0], [0.306 * share, 0.012, 0.27 * share], { color: PANEL });
		}),
		...Array.from({ length: 22 }, (_, i) =>
			block(
				[(scatter(i, 0.43) - 0.5) * 0.4, -0.8 + scatter(i, 0.57) * 0.34, 0.172],
				[0.05 + 0.05 * scatter(i), 0.03 + 0.05 * scatter(i, 0.38), 0.008],
				{ color: [RUST, HULL, PANEL, WHITE][i % 4], skin: 'plates', windows: 0 }
			)
		),
		...[-0.78, -0.62, -0.46].map((y) => block([0, y, 0], [0.446, 0.014, 0.352], { color: HULL })),
		...[-0.8, -0.7, -0.6, -0.5].map((y) =>
			block([0.3, y, 0], [0.166, 0.012, 0.166], { color: PANEL, mirror: true })
		),
		pipe([-0.2, -0.44, 0.18], [-0.2, 0.44, 0.17], 0.026, YELLOW),
		pipe([-0.17, -0.44, 0.18], [-0.17, 0.44, 0.17], 0.016, WHITE),
		pipe([0.02, -0.44, 0.24], [0.02, 0.44, 0.19], 0.014, RUST),
		// Gangways between the containers, and shacks on top of them.
		...[0.145, -0.11].flatMap((y) => [
			block([0, y, 0.235], [0.5, 0.03, 0.006], { color: PANEL }),
			...[-0.014, 0.014].map((dy) =>
				block([0, y + dy, 0.255], [0.5, 0.003, 0.003], { color: YELLOW })
			)
		]),
		...Array.from({ length: 9 }, (_, i): StationPart[] => {
			const x = (i % 3 === 0 ? -0.17 : i % 3 === 1 ? 0.17 : 0.13) + (scatter(i) - 0.5) * 0.05;
			const y = [0.28, 0.02, -0.24][Math.floor(i / 3)] + (i % 3 === 2 ? 0.07 : -0.03);
			const tall = 0.05 + 0.05 * scatter(i, 0.43);
			return [
				block([x, y, 0.222 + tall / 2], [0.075, 0.065, tall], {
					color: [WHITE, RUST, HULL, YELLOW][i % 4],
					windows: 0.7
				}),
				block([x + 0.008, y, 0.226 + tall], [0.09, 0.078, 0.008], { color: PANEL }),
				...(i % 2 ? [block([x, y, 0.27 + tall], [0.004, 0.004, 0.09], { color: PANEL })] : [])
			];
		}).flat(),
		// The fan that somebody rigged up, and the crane that hoists in supplies.
		...moving(
			[0, 1, 2].map((i) =>
				block([0.17, 0.4, 0.2], [0.13, 0.022, 0.006], {
					color: WHITE,
					turn: [0, 0, (i / 3) * Math.PI]
				})
			),
			{ kind: 'turn', at: [0.17, 0.4, 0.2], axis: [0, 0, 1], speed: 1.1 }
		),
		lathe(hoop(0.075, 0.012, 0.03, 0, 0.003), {
			color: RUST,
			at: [0.17, 0.4, 0.2],
			turn: [QUARTER, 0, 0]
		}),
		...moving(
			[
				block([-0.4, 0.15, 0.2], [0.34, 0.024, 0.024], { color: YELLOW, hazard: true }),
				block([-0.25, 0.15, 0.2], [0.05, 0.05, 0.06], { color: PANEL }),
				block([-0.55, 0.15, 0.13], [0.005, 0.005, 0.13], { color: PANEL }),
				block([-0.55, 0.15, 0.05], [0.07, 0.1, 0.06], { color: 'accent', container: true })
			],
			{ kind: 'sway', at: [-0.25, 0.15, 0.2], axis: [0, 0, 1], angle: 0.9, seconds: 44 }
		),
		...trackingDish([0.08, 0.6, 0.27], [QUARTER, 0, 0.4], 0.09, { angle: 0.8, seconds: 38 }),
		...antennas([-0.08, 0.68, 0.14], 0.26),
		...bottles(-QUARTER, 0.17, -0.3, { count: 4, size: 0.03, long: 0.1, color: WHITE }),
		...parkedShip([0.86, 0.1, 0.02], [0, 0, 0.1], 0.08),
		...calling([0.7, 0.29, 0], [Math.PI, 0, 0], [0.1, 0.22, 0.05], { size: 0.06, seconds: 58 }),
		...passing(0.7, 0.3, 0.07, { size: 0.03, lean: 0.9 }),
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
				}),
				...dockPort([0.7, 0.15, 0], [0, 0, 0], 0.06)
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
		block([-0.33, 0.42, 0.09], [0.02, 0.38, 0.15], { color: PANEL }),
		...[
			[0.55, 0.05],
			[0.45, 0.08],
			[0.35, 0.03],
			[0.29, 0.06]
		].map(([y, tall], i) =>
			block([-0.342, y, 0.1], [0.014, tall, 0.1 + (i % 2) * 0.02], {
				color: i % 2 ? [0.2, 0.75, 1] : [1, 0.12, 0.5],
				light: 'steady'
			})
		),
		block([-0.26, 0.42, 0.1], [0.14, 0.03, 0.03], { color: PANEL }),
		block([-0.5, -0.42, 0], [0.5, 0.03, 0.03], { color: PANEL }),
		...[-0.22, -0.11, 0, 0.11, 0.22].map((dy) =>
			block([-0.56, -0.42 + dy, 0], [0.35, 0.01, 0.024], { color: HULL })
		),
		...[-0.16, 0, 0.16].map((dx) =>
			block([-0.56 + dx, -0.42, 0], [0.01, 0.51, 0.026], { color: PANEL })
		),
		block([-0.56, -0.42, 0], [0.34, 0.5, 0.015], {
			color: SOLAR,
			skin: 'solar',
			gloss: 0.7,
			windows: 0
		}),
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
	detail: 54.6,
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
			// Parks under the glass, between its bars.
			...Array.from({ length: 48 }, (_, j) =>
				lathe(
					[
						[0.754, y + 0.082],
						[0.7135, y + 0.049],
						[0.7135, y - 0.049],
						[0.754, y - 0.082]
					],
					{
						color: FIELDS[Math.floor(scatter(j + i * 7, 0.7548777) * FIELDS.length)],
						gloss: 0.9,
						windows: j % 4 ? 0.1 : 0.6,
						arc: [j / 48 + 0.0015, (j + 1) / 48 - 0.0015],
						spins: true
					}
				)
			),
			...[0.05, 0, -0.05].map((dy) =>
				lathe(
					band(0.7135, 0.006, 0.006, y + dy)
						.map(([r, h]) => [r - 0.004, h])
						.toReversed() as Profile,
					{
						color: WHITE,
						spins: true
					}
				)
			),
			// Plant and lifeboats along the outside, and a track that a repair car follows.
			...fittings(60, 0.985, [y - 0.05, y + 0.05], {
				spins: true,
				deep: 0.022,
				size: [0.045, 0.05],
				seed: i + 4
			}),
			...[1, -1].flatMap((side) => [
				lathe(band(0.9, 0.05, 0.012, y + side * 0.132), { color: DARK, spins: true }),
				...Array.from({ length: 32 }, (_, j) => {
					const angle = ((j + 0.5) / 32) * TAU;
					return block(
						around(angle, 0.92, y + side * 0.125),
						[0.03, 0.03, 0.04 + 0.03 * scatter(j)],
						{
							color: j % 3 ? HULL : WHITE,
							windows: j % 2 ? 0.5 : undefined,
							turn: [0, angle, 0],
							spins: true
						}
					);
				})
			]),
			...[0, 3.2].flatMap((start) =>
				tram(0.872, y + 0.146, -0.13, { size: 0.022, cars: 4, start, spins: true })
			),
			{
				...truss([0.46, y, 0], [0.52, 0.12, 9], PANEL, [0, 0, QUARTER]),
				around: spokes,
				spins: true
			},
			...[0.45, 0.55, 0.65].map((r) =>
				lathe(tube(0.052, r, r + 0.014, 0.003), {
					color: PANEL,
					turn: [0, 0, -QUARTER],
					at: [0, y, 0],
					around: spokes,
					spins: true
				})
			),
			// Cables that brace the rim from the hub.
			...Array.from({ length: spokes * 2 }, (_, j) => {
				const angle = ((j + 0.5) / (spokes * 2)) * TAU;
				return pipe(
					around(angle, 0.19, y),
					around(angle + 0.12 * (j % 2 ? 1 : -1), 0.72, y),
					0.005,
					WHITE,
					{
						spins: true
					}
				);
			}),
			...[0, Math.floor(spokes / 2)].flatMap((j, phase) => {
				const angle = (j / spokes) * TAU;
				return moving(
					[
						block(around(angle, 0.26, y + 0.07), [0.05, 0.03, 0.05], {
							color: 'accent',
							windows: 0.8,
							turn: [0, angle, 0],
							spins: true
						})
					],
					{ kind: 'slide', by: around(angle, 0.42, 0), seconds: 26, phase: phase / 3 }
				);
			}),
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
			...fittings(26, 0.2, [y - 0.06, y + 0.06], {
				spins: true,
				seed: i,
				deep: 0.022,
				size: [0.05, 0.05]
			})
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
		truss([0, -0.18 * wheels - 0.42, 0], [0.4, 0.09, 8], PANEL),
		...[0.16, 0.22, -0.16, -0.22].map((y) =>
			lathe(band(0.137, 0.012, 0.01, y + Math.sign(y) * 0.18 * (wheels - 1)), { color: PANEL })
		),
		...fittings(20, 0.13, [-0.18 * wheels - 0.24, -0.18 * wheels - 0.02], {
			deep: 0.024,
			size: [0.05, 0.04]
		}),
		...[0, 2.1, 4.2].flatMap((angle) =>
			bottles(angle, 0.05, -0.18 * wheels - 0.36, { count: 2, size: 0.026, long: 0.11 })
		),
		...antennas([0.2, 0.18 * wheels + 0.4, 0.05], 0.16),
		...radar([-0.19, 0.18 * wheels + 0.4, 0.03], 0.08),
		...railing(0.222, 0.18 * wheels + 0.4, 28),
		...calling([0, 0.18 * wheels + 0.6, 0], [Math.PI, 0, 0], [0.05, 0.26, 0.08], {
			size: 0.07,
			seconds: 62
		}),
		...passing(0.52, 0.34, 0.07, { size: 0.03, lean: 0.25 }),
		...Array.from({ length: panels }, (_, i) =>
			solarWing((i / panels) * TAU, 0.05, -0.18 * wheels - 0.5, { segments: 3, panel: [0.15, 0.2] })
		).flat(),
		...dockPort([0, 0.18 * wheels + 0.4, 0], [0, 0, 0], 0.1),
		beacon([0, -0.18 * wheels - 0.65, 0])
	]
});

/** Dishes of all sizes on a tall mast, all listening to something else. */
const RELAY = model({
	colors: colors([0.5, 0.2, 0.02], COOL_WINDOWS),
	detail: 37.8,
	counts: {
		dishes: count('Dishes', 1, 6, 9),
		panels: count('Solar panel pairs', 0, 2, 3),
		whips: count('Antennas', 0, 5, 10)
	},
	parts: ({ dishes, panels, whips }) => [
		truss([0, 0.1, 0], [1.9, 0.13, 26], HULL),
		...[-0.035, 0.035].map((x) =>
			pipe([x, -0.6, 0.02], [x, 1, 0.02], 0.014, x > 0 ? YELLOW : WHITE)
		),
		// Platforms up the mast, with cabins on some of them.
		...[-0.02, 0.2, 0.42, 0.64, 0.86].flatMap((y, i): StationPart[] => [
			block([0, y, 0], [0.2, 0.01, 0.2], { color: PANEL }),
			block([0, y + 0.03, 0], [0.202, 0.003, 0.202], { color: YELLOW }),
			block([i % 2 ? -0.05 : 0.05, y + 0.04, 0.06], [0.07, 0.07, 0.05], {
				color: i % 2 ? WHITE : HULL,
				windows: 0.7
			})
		]),
		// Cables from the mast to the end of each boom.
		...[-1, 1].flatMap((side) =>
			[0.1, -0.1].map((z) =>
				pipe(
					[side * 0.06, 0.05, z * 0.5],
					[side * (0.1 + panels * 0.36), -0.46, z * 0.2],
					0.005,
					WHITE
				)
			)
		),
		...[-0.56, -0.48, -0.4, -0.24].map((y) => lathe(band(0.176, 0.012, 0.01, y), { color: PANEL })),
		...fittings(18, 0.13, [-0.76, -0.63], { deep: 0.022, size: [0.04, 0.05], seed: 6 }),
		...[0.6, 2.3, 4].flatMap((angle, i) =>
			trackingDish(around(angle, 0.24, -0.26), [0.9, angle + QUARTER, 0], 0.085, {
				angle: i % 2 ? 1.2 : -1,
				seconds: 26 + i * 8,
				phase: i * 0.3
			}).concat(
				block(around(angle, 0.2, -0.27), [0.1, 0.02, 0.02], { color: PANEL, turn: [0, angle, 0] })
			)
		),
		...radar([0.06, 1.05, 0.05], 0.09),
		...bottles(1.4, 0.13, -0.7, { count: 3, size: 0.022, long: 0.1 }),
		...parkedShip([0, -1.1, 0], [0, 0, 0], 0.07),
		...passing(0.6, 0.1, 0.06, { size: 0.03, lean: 0.3 }),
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
			// The smaller ones look around.
			const looks: StationMove | undefined =
				i % 2 === 0 && i < 7
					? {
							kind: 'sway',
							at: out,
							axis: UP,
							angle: i % 4 ? 0.6 : -0.7,
							seconds: 36 + i * 6,
							phase: i / 7
						}
					: undefined;
			return [
				lathe(scaled(BOWL, size), {
					color: i % 3 ? WHITE : HULL,
					smooth: true,
					skin: 'bare',
					at: out,
					turn
				}),
				...looseJoints(
					size > 0.4 ? 24 : 16,
					scaled(BOWL.slice(5, 9), size).map(([r, y]) => [r, y + 0.003]),
					0.003,
					{
						color: PANEL,
						at: out,
						turn
					}
				),
				...looseJoints(
					size > 0.4 ? 24 : 16,
					scaled(BOWL.slice(1, 5), size * 1.02).toReversed(),
					0.008,
					{
						color: PANEL,
						at: out,
						turn
					}
				),
				lathe(band(size * 0.72, size * 0.05, size * 0.03, size * 0.18), {
					color: PANEL,
					at: out,
					turn
				}),
				lathe(hoop(size, 0.02, 0.02, size * 0.45, 0.004), { color: PANEL, at: out, turn }),
				lathe(tube(0.012, 0, size * 0.62, 0.002), { color: PANEL, sides: 6, at: out, turn }),
				lathe(tube(0.03, size * 0.58, size * 0.7, 0.006), { color: 'accent', at: out, turn }),
				block(around(angle, 0.08 + size * 0.16, y), [0.1 + size * 0.4, 0.05, 0.05], {
					color: PANEL,
					turn: [0, angle, 0]
				})
			].map((part, k, all) => (looks && k < all.length - 1 ? { ...part, moves: looks } : part));
		}).flat(),
		...Array.from({ length: panels }, (_, i): StationPart[] => [
			...[-0.15, -0.05, 0.05, 0.15].map((x) =>
				block([0.36 + i * 0.34 + x, -0.46, 0], [0.007, 0.43, 0.02], { color: HULL, mirror: true })
			),
			...[-0.21, 0.21].map((y) =>
				block([0.36 + i * 0.34, -0.46 + y, 0], [0.31, 0.01, 0.022], { color: PANEL, mirror: true })
			),
			block([0.19 + i * 0.34, -0.46, 0], [0.036, 0.05, 0.05], { color: WHITE, mirror: true })
		]).flat(),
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
				skin: 'solar',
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
		beacon([0, -0.86, 0]),
		...dockPort([0, -0.83, 0], [Math.PI, 0, 0], 0.06),
		...radiators(2, 0.17, -0.45, { long: 0.18, tall: 0.14, offset: 0.25 })
	]
});

/** Towers, tanks and a lot of pipes, with ore coming in underneath and waste gas burning off. */
const REFINERY = model({
	colors: colors([0.5, 0.27, 0.02], WARM_WINDOWS),
	finish: 3,
	detail: 54.6,
	counts: {
		towers: count('Towers', 2, 7, 10),
		tanks: count('Tanks', 0, 6, 8),
		flares: count('Flares', 0, 3, 5)
	},
	parts: ({ towers, tanks, flares }) => {
		const spots = Array.from({ length: towers }, (_, i) => {
			const r = i ? 0.16 + 0.32 * scatter(i, 0.43) : 0;
			const [x, , z] = around(i * 2.399963, r, 0);
			return {
				x,
				z,
				tall: i ? 0.3 + 0.42 * scatter(i) : 0.92,
				wide: i ? 0.05 + 0.04 * scatter(i, 0.7548777) : 0.1
			};
		});
		return [
			lathe(tube(0.62, -0.14, -0.02, 0.03), { color: PANEL, windows: 0.35, sides: 8 }),
			lathe(hoop(0.64, 0.05, 0.03, -0.08, 0.006), { color: 'accent', sides: 8 }),
			...fittings(50, 0.4, [0, 0.02], { deep: 0.07, size: [0.06, 0.08] }),
			...fittings(40, 0.52, [0, 0.01], { deep: 0.05, size: [0.05, 0.07], seed: 6 }),
			lathe(band(0.635, 0.03, 0.006, -0.015), { color: YELLOW, sides: 8 }),
			...[0.012, 0.024].map((y) => lathe(band(0.63, 0.002, 0.003, y), { color: YELLOW, sides: 8 })),
			// Pipes that run around the edge of the deck, and their supports.
			...[0.655, 0.675].map((r, i) =>
				lathe(band(r, 0.012, 0.012, -0.05 - i * 0.02), { color: i ? WHITE : RUST, sides: 8 })
			),
			// A crane over the deck, ore cars on their way up, and craft that come and go.
			block([-0.5, 0.18, 0.24], [0.03, 0.4, 0.03], { color: PANEL }),
			...moving(
				[
					block([-0.36, 0.4, 0.24], [0.44, 0.02, 0.02], { color: YELLOW, hazard: true }),
					block([-0.5, 0.41, 0.24], [0.06, 0.05, 0.05], { color: WHITE, windows: 0.8 }),
					block([-0.6, 0.4, 0.24], [0.05, 0.05, 0.06], { color: DARK }),
					block([-0.2, 0.33, 0.24], [0.004, 0.14, 0.004], { color: PANEL }),
					block([-0.2, 0.25, 0.24], [0.06, 0.04, 0.04], { color: RUST, container: true })
				],
				{ kind: 'sway', at: [-0.5, 0.4, 0.24], axis: UP, angle: 1.3, seconds: 40 }
			),
			...[0, 1, 2].flatMap((i) =>
				moving(
					[
						block([0.64, -0.44, -0.03 + i * 0.03], [0.05, 0.035, 0.026], { color: RUST }),
						block([0.64, -0.42, -0.03 + i * 0.03], [0.04, 0.012, 0.02], { color: [0.2, 0.15, 0.1] })
					],
					{ kind: 'slide', by: [-0.42, 0, 0], seconds: 20 + i * 5, phase: i * 0.3 }
				)
			),
			...parkedShip([0.98, -0.5, 0.02], [0, 0, QUARTER], 0.1),
			...calling([0.86, -0.72, 0.1], [0, 0, 0.6], [0.2, -0.16, 0.1], { size: 0.08, seconds: 66 }),
			...passing(0.96, 0.24, 0.06, { size: 0.035, lean: 0.15 }),
			...antennas([0.08, 0.86, 0.05], 0.14),
			...fittings(22, 0.62, [-0.11, -0.05], { deep: 0.03, size: [0.07, 0.09], seed: 3 }),
			...spots.flatMap(({ x, z, tall, wide }, i): StationPart[] => {
				const at: Vec3 = [x, -0.02, z];
				return [
					lathe(tube(wide, 0, tall, wide * 0.4), {
						color: [WHITE, HULL, RUST][i % 3],
						skin: i % 2 ? 'ribbed' : 'hull',
						windows: 0.12,
						at
					}),
					...[0.3, 0.55, 0.8].map((share) =>
						lathe(band(wide + 0.022, 0.03, 0.014, tall * share), { color: YELLOW, at })
					),
					lathe(band(wide + 0.06, 0.06, 0.008, tall * 0.65), { color: PANEL, at }),
					lathe(ball(wide * 0.7, tall, 0, QUARTER, 0.6), { color: PANEL, smooth: true, at }),
					// Risers up the side.
					...[0, 1.7, 3.6].map((angle, k) => {
						const [ox, , oz] = around(angle, wide + 0.018, 0);
						return pipe(
							[x + ox, -0.02, z + oz],
							[x + ox, tall * 0.95, z + oz],
							k ? 0.012 : 0.02,
							k ? YELLOW : PANEL
						);
					})
				];
			}),
			// Racks of pipes between neighboring towers, and mains back to the middle.
			...spots.slice(1).flatMap(({ x, z }, i): StationPart[] => [
				...[0.12, 0.19, 0.26].map((y, k) =>
					pipe([spots[i].x, y, spots[i].z], [x, y, z], 0.018, [YELLOW, PANEL, WHITE][k])
				),
				pipe([0, 0.05, 0], [x, 0.05, z], 0.032, HULL),
				block([(x + spots[i].x) / 2, 0.06, (z + spots[i].z) / 2], [0.04, 0.16, 0.04], {
					color: PANEL
				})
			]),
			// Cooling towers, open at the top, with heat glowing inside.
			...[0.9, 3.5].flatMap((angle): StationPart[] => {
				const at = around(angle, 0.44, -0.02);
				return [
					lathe(
						[
							[0.15, 0],
							[0.11, 0.14],
							[0.095, 0.22],
							[0.105, 0.3],
							[0.095, 0.3],
							[0.085, 0.22],
							[0.1, 0.14],
							[0.14, 0.01]
						],
						{ color: WHITE, smooth: true, skin: 'ribbed', at }
					),
					lathe(
						[
							[0.09, 0.26],
							[0, 0.26]
						],
						{ color: [0.6, 0.22, 0.06], light: 'flame', at }
					)
				];
			}),
			// Heat exchangers along the edge of the deck.
			...Array.from({ length: 4 }, (_, i) => {
				const angle = (i / 4) * TAU + 0.4;
				return lathe(tube(0.04, -0.16, 0.16, 0.015), {
					color: HULL,
					skin: 'ribbed',
					at: around(angle, 0.56, 0.05),
					turn: [QUARTER, angle, 0]
				});
			}),
			lathe(ball(0.17), {
				color: WHITE,
				smooth: true,
				skin: 'bare',
				gloss: 0.2,
				at: [0.8, -0.1, 0],
				around: tanks
			}),
			...[-0.55, 0.55].map((share) =>
				lathe(band(0.17 * Math.sqrt(1 - share * share) + 0.004, 0.01, 0.008, 0.17 * share), {
					color: HULL,
					at: [0.8, -0.1, 0],
					around: tanks
				})
			),
			lathe(band(0.204, 0.03, 0.005, 0.02), { color: YELLOW, at: [0.8, -0.1, 0], around: tanks }),
			lathe(tube(0.02, 0.17, 0.2, 0.004), { color: RED_VALVE, at: [0.8, -0.1, 0], around: tanks }),
			lathe(hoop(0.18, 0.03, 0.04, 0, 0.008), {
				color: 'accent',
				at: [0.8, -0.1, 0],
				around: tanks
			}),
			block([0.63, -0.1, 0], [0.2, 0.06, 0.06], { color: PANEL, around: tanks }),
			pipe([0.62, -0.02, 0], [0.8, 0.07, 0], 0.016, YELLOW, { around: tanks }),
			// Ore comes in underneath, up a conveyor from the haulers.
			truss([0, -0.5, 0], [0.75, 0.16, 11], HULL),
			...[-0.93, -0.87].map((y) => lathe(band(0.226, 0.012, 0.01, y), { color: PANEL })),
			...fittings(24, 0.22, [-0.95, -0.85], { deep: 0.022, size: [0.04, 0.05], seed: 8 }),
			lathe(
				[
					[0.08, -0.66],
					[0.22, -0.46],
					[0.22, -0.34],
					[0, -0.34]
				],
				{ color: RUST, skin: 'plates' }
			),
			truss([0.42, -0.5, 0], [0.5, 0.07, 10], YELLOW, [0, 0, QUARTER]),
			...[-0.08, 0.08].map((z) =>
				lathe(tube(0.06, -0.1, 0.1, 0.02), {
					color: RUST,
					skin: 'ribbed',
					at: [0.74, -0.5, z],
					turn: [0, 0, QUARTER]
				})
			),
			piping(6, 0.12, [-0.86, -0.1], { color: YELLOW, thick: 0.03 }),
			lathe(tube(0.22, -0.98, -0.82, 0.04), { color: HULL, windows: 0.7 }),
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
						{ color: [1, 0.42, 0.08], light: 'flame', smooth: true, at: [x, 0, z] }
					)
				];
			}).flat(),
			...[QUARTER, -QUARTER].flatMap((angle) =>
				solarWing(angle, 0.22, -0.9, { segments: 3, panel: [0.16, 0.14] })
			),
			beacon([0, 0.93, 0]),
			...radiators(3, 0.08, -0.25, { long: 0.3, tall: 0.14, hot: true, offset: 0.17 }),
			...dockPort([0, -1.0, 0], [Math.PI, 0, 0], 0.07)
		];
	}
});

/** A wide domed dock on a long stem, big enough to park a fleet in. */
const STARBASE = model({
	colors: colors([0.03, 0.16, 0.42], COOL_WINDOWS),
	detail: 88,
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
		// Ribs, trenches and skylights over the dome.
		pipe([0.725, 0.605, 0], [0.88, 0.482, 0], 0.016, PANEL, { spins: true, around: 20 }),
		pipe([0.47, 0.704, 0], [0.7, 0.614, 0], 0.016, PANEL, { spins: true, around: 12 }),
		...[0.88, 0.82].map((r) =>
			lathe(band(r + 0.004, 0.012, 0.008, 0.46 + (0.9 - r) * 0.78), { color: PANEL, spins: true })
		),
		...[0.6, 0.5].map((r) =>
			lathe(band(r, 0.03, 0.016, 0.7 - (r - 0.46) * 0.385), {
				color: DARK,
				windows: 0.9,
				spins: true
			})
		),
		lathe(band(0.36, 0.03, 0.014, 0.725), { color: PANEL, spins: true }),
		block([0.81, 0.541, 0], [0.09, 0.012, 0.055], {
			color: [0.05, 0.12, 0.17],
			gloss: 0.9,
			windows: 0.7,
			around: 40,
			turn: [0, 0, -0.66],
			spins: true
		}),
		...Array.from({ length: 40 }, (_, i) => {
			const angle = ((i + 0.5) / 40) * TAU;
			return block(around(angle, 0.655, 0.635), [0.04, 0.02 + 0.03 * scatter(i), 0.05], {
				color: i % 3 ? HULL : WHITE,
				windows: 0.6,
				turn: [0, angle, 0],
				spins: true
			});
		}),
		// Decks in the wall between the doors.
		...[0.25, 0.37].map((y) => lathe(band(0.946, 0.012, 0.006, y), { color: PANEL, spins: true })),
		joints(60, band(0.945, 0.012, 0.17, 0.31), 0.0016, { color: PANEL, spins: true }),
		...fittings(50, 0.942, [0.23, 0.39], {
			deep: 0.012,
			size: [0.03, 0.035],
			spins: true,
			seed: 7
		}),
		// The underside: ribs, pipes and a promenade that looks down.
		block([0.6, 0.142, 0], [0.5, 0.018, 0.014], {
			color: PANEL,
			around: 30,
			turn: [0, 0, 0.09],
			spins: true
		}),
		...[0.45, 0.6, 0.75].map((r) =>
			lathe(band(r, 0.016, 0.014, 0.12 + (r - 0.3) * 0.089), { color: HULL, spins: true })
		),
		lathe(tube(0.24, 0.05, 0.1, 0.02), { color: DARK, windows: 0.9, spins: true }),
		lathe(band(0.255, 0.02, 0.01, 0.045), { color: 'accent', spins: true }),
		// Dishes and radars among the towers, and a fleet that comes and goes.
		...radar([0.14, 0.76, 0.1], 0.08, { spins: true }),
		...radar([-0.2, 0.75, 0.12], 0.06, { spins: true, speed: -0.7 }),
		...[0.6, 2.6, 4.7].flatMap((angle, i): StationPart[] => [
			block(around(angle, 0.42, 0.72), [0.05, 0.03, 0.05], {
				color: HULL,
				turn: [0, angle, 0],
				spins: true
			}),
			...trackingDish(around(angle, 0.42, 0.75), [0.6, angle + QUARTER, 0], 0.055, {
				angle: i % 2 ? 1.1 : -1.3,
				seconds: 30 + i * 9,
				phase: i * 0.27,
				spins: true
			})
		]),
		...[0, 0.11, 0.22].flatMap((start, i) =>
			passing(1.08 + i * 0.03, 0.56, 0.07, { size: 0.026, start, lean: 0.1 })
		),
		...passing(0.62, -0.3, -0.06, { size: 0.032, start: 2, lean: -0.15 }),
		...passing(0.46, 1, 0.09, { size: 0.02, start: 4, lean: 0.12 }),
		...calling(around(0, 1.02, 0.31), [0, 0, QUARTER], [0.26, 0.05, 0], {
			size: 0.045,
			seconds: 54,
			spins: true
		}),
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
			return building(around(angle, r, 0.735), tall, 0.046, { seed: i, angle, spins: true });
		}).flat(),
		...Array.from({ length: towers * 3 }, (_, i) => {
			const r = 0.08 + 0.26 * Math.sqrt((i + 0.5) / (towers * 3));
			const tall = 0.015 + 0.03 * scatter(i, 0.43);
			return block(
				around(i * 2.399963 + 1, r, 0.73 + tall / 2),
				[0.03, tall, 0.024 + 0.02 * scatter(i)],
				{
					color: [HULL, WHITE, PANEL][i % 3],
					windows: 0.6,
					turn: [0, i * 2.399963 + 1, 0],
					spins: true
				}
			);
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
				}),
				...railing(r - 0.01, y + 0.045, 48, { tall: 0.014, spins: true }),
				...fittings(16, r - 0.05, [y + 0.05, y + 0.052], {
					deep: 0.04,
					size: [0.03, 0.05],
					spins: true,
					seed: i + 11
				})
			];
		}).flat(),
		lathe(tube(0.08, -0.96, -0.5, 0.03), { color: HULL, windows: 0.4 }),
		lathe(ball(0.07, -0.97, -QUARTER, 0), { color: BLUE_LIGHT, light: 'steady' }),
		beacon([0.955, 0.48, 0], { around: doors, spins: true }),
		// Guide rails with lights that lead ships in to each door.
		...[0.39, 0.23].flatMap((y): StationPart[] => [
			block([1.04, y, 0], [0.2, 0.012, 0.012], { color: PANEL, around: doors, spins: true }),
			...[0.98, 1.04, 1.1].map((r) =>
				block([r, y, 0], [0.02, 0.022, 0.022], {
					color: [0.45, 0.85, 1],
					light: 'chase',
					around: doors,
					spins: true
				})
			)
		]),
		...radiators(6, 0.1, -0.25, { long: 0.18, tall: 0.13, spins: true }),
		...[0, 1, 2].flatMap((i) =>
			solarWing((i / 3) * TAU, 0.08, -0.85, { segments: 4, panel: [0.16, 0.2] })
		),
		block([0, 1.04, 0], [0.012, 0.3, 0.012], { color: PANEL, spins: true }),
		beacon([0, 1.2, 0])
	]
});

/** A broken ring with clamps for a ship in its middle. */
const DRYDOCK = model({
	colors: colors([0.5, 0.3, 0.02], WARM_WINDOWS),
	finish: 1,
	detail: 71.4,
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
				// Sections, walkways and a rail for the tenders along each ring.
				...Array.from({ length: 28 }, (_, i): StationPart => {
					const at = open + ((i + 0.5) / 28) * (1 - open * 2);
					return lathe(hoop(1.006, 0.172, 0.152, y, 0.03), {
						color: i % 7 ? PANEL : 'accent',
						arc: [at - 0.0016, at + 0.0016]
					});
				}),
				...[0.866, 0.972].map((r) =>
					lathe(band(r, 0.008, 0.02, y + 0.076), { color: YELLOW, arc: [open, 1 - open] })
				),
				lathe(band(0.94, 0.04, 0.01, y + 0.072), { color: DARK, arc: [open, 1 - open] }),
				...Array.from({ length: 40 }, (_, i): StationPart => {
					const share = (i + 0.5) / 40;
					return block(on(share, 0.84, y + (scatter(i, 0.43) - 0.5) * 0.09), [0.02, 0.03, 0.05], {
						color: [PANEL, HULL, WHITE][i % 3],
						turn: facing(share)
					});
				}),
				...Array.from({ length: 26 }, (_, i): StationPart => {
					const share = (i + 0.3) / 26;
					return block(on(share, 1.004, y + (scatter(i, 0.57) - 0.5) * 0.08), [0.02, 0.04, 0.06], {
						color: [HULL, PANEL, WHITE, RUST][i % 4],
						turn: facing(share)
					});
				}),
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
					const turn = facing(share);
					// They reach in and draw back, as if they were being tried out.
					return [
						block(on(share, 0.8, y), [0.14, 0.09, 0.09], { color: HULL, skin: 'plates', turn }),
						block(on(share, 0.8, y + 0.06), [0.08, 0.04, 0.05], {
							color: WHITE,
							windows: 0.8,
							turn
						}),
						...moving(
							[
								truss(on(share, 0.86 - reach / 2, y), [reach, 0.05, 6], PANEL, outward(turn[1])),
								pipe(on(share, 0.86, y), on(share, 0.86 - reach, y), 0.022, WHITE),
								block(on(share, 0.86 - reach, y), [0.03, 0.13, 0.12], {
									color: 'accent',
									hazard: true,
									turn
								}),
								...[-0.045, 0.045].map((dy) =>
									block(on(share, 0.83 - reach, y + dy), [0.05, 0.022, 0.09], { color: DARK, turn })
								),
								block(on(share, 0.835 - reach, y), [0.02, 0.02, 0.02], {
									color: [0.7, 0.9, 1],
									light: 'steady',
									turn
								})
							],
							{
								kind: 'slide',
								by: on(share, i % 2 ? 0.07 : -0.08, 0),
								seconds: 26 + ((i * 7) % 5) * 4,
								phase: scatter(i)
							}
						)
					];
				}).flat()
			]),
			...Array.from({ length: 7 }, (_, i) =>
				truss(on(i / 6, 0.92, 0), [last * 2 + 0.1, 0.09, 4 + rings * 3], HULL, facing(i / 6))
			),
			...Array.from({ length: sheds }, (_, i) => {
				const share = (i + 0.5) / sheds;
				const tall = 0.08 + 0.16 * scatter(i);
				const turn = facing(share);
				const top = last + 0.06 + tall;
				return [
					block(on(share, 0.92, last + 0.06 + tall / 2), [0.12, tall, 0.16], {
						color: [WHITE, HULL, RUST][i % 3],
						windows: 0.6,
						front: i % 2 ? [0.8, 0.8] : undefined,
						turn
					}),
					block(on(share, 0.92, top), i % 2 ? [0.1, 0.01, 0.135] : [0.13, 0.01, 0.17], {
						color: PANEL,
						turn
					}),
					block(on(share, 0.93, top + 0.015), [0.04, 0.03, 0.05], { color: HULL, turn }),
					...bottles(spot(share) - QUARTER, 0.87, top + 0.03, {
						count: 2,
						size: 0.013,
						long: 0.05
					}),
					...(i % 3 ? [] : antennas(on(share, 0.9, top), 0.14, { seed: i }))
				];
			}).flat(),
			// Tenders on the rails, and a crane that travels along the top.
			...[0.24, 0.62].flatMap((share, i) =>
				moving(
					[
						block(on(share, 0.92, -last + 0.095), [0.09, 0.035, 0.09], {
							color: YELLOW,
							turn: facing(share)
						}),
						block(on(share, 0.94, -last + 0.125), [0.04, 0.03, 0.05], {
							color: WHITE,
							windows: 0.9,
							turn: facing(share)
						}),
						block(on(share, 0.84, -last + 0.13), [0.16, 0.014, 0.014], {
							color: PANEL,
							turn: facing(share)
						})
					],
					{
						kind: 'sway',
						at: MIDDLE,
						axis: UP,
						angle: i ? 0.9 : 0.7,
						seconds: 60 + i * 14,
						phase: i * 0.4
					}
				)
			),
			...radar([0.06, 0.58, -1.06], 0.07),
			...antennas([-0.05, 0.56, -1.12], 0.2),
			...[-0.4, -0.2, 0, 0.2, 0.34].map((y) =>
				lathe(band(0.115, 0.01, 0.01, y), { color: PANEL, at: [0, 0, -1.08] })
			),
			...fittings(24, 0.112, [-0.46, 0.36], {
				at: [0, 0, -1.08],
				deep: 0.016,
				size: [0.05, 0.03]
			}),
			...passing(1.16, 0.1, 0.05, { size: 0.026, lean: 0.12 }),
			...passing(0.36, 0.5, -0.08, { size: 0.022, start: 1, lean: 0.2 }),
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
			beacon(on(1, 0.92, last + 0.13)),
			// Approach lights out in front of the gap.
			...[-0.22, 0.22].flatMap((x): StationPart[] => [
				truss([x, 0, 1.25], [0.5, 0.04, 4], PANEL, [QUARTER, 0, 0]),
				...[1.05, 1.17, 1.29, 1.41].map((z) =>
					block([x, 0.03, z], [0.03, 0.03, 0.03], { color: [0.45, 0.85, 1], light: 'chase' })
				)
			])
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
	detail: 57.8,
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
		// Sections of the ring, coils around it and the pipes that keep them cold.
		joints(48, hoop(0.986, 0.142, 0.212, 0, 0.03), 0.0018, { color: PANEL }),
		joints(emitters * 2, hoop(1, 0.17, 0.236, 0, 0.03), 0.006, {
			color: HULL,
			skin: 'plates',
			turn: [0, Math.PI / emitters / 2, 0]
		}),
		...[0.88, 0.905, 0.93].map((r, i) =>
			lathe(band(r, 0.01, 0.014, 0.108), { color: [YELLOW, WHITE, RUST][i] })
		),
		...fittings(60, 0.952, [0.112, 0.114], { deep: 0.022, size: [0.02, 0.04], seed: 9 }),
		joints(96, band(0.836, 0.012, 0.086), 0.002, { color: HULL }),
		...[0.04, 0.08].map((off) =>
			block([0.86 - off, 0.02 + off, 0], [0.02, 0.17 - off * 2, 0.12], {
				color: YELLOW,
				around: emitters
			})
		),
		block([0.95, 0.135, 0.055], [0.16, 0.02, 0.018], { color: YELLOW, around: emitters }),
		block([0.95, 0.135, -0.055], [0.16, 0.02, 0.018], { color: HULL, around: emitters }),
		// Repair cars that go around the ring.
		...[0, 1.3, 3.6].flatMap((start) => tram(0.966, 0.12, 0.06, { size: 0.02, cars: 3, start })),
		...radar([0.06, 0.2, -1.28], 0.09),
		...[-0.1, -0.04, 0.02, 0.16].map((y) =>
			lathe(band(0.115, 0.01, 0.01, y), { color: PANEL, at: [0, 0, -1.28] })
		),
		...fittings(14, 0.112, [-0.14, 0.04], { at: [0, 0, -1.28], deep: 0.016, size: [0.03, 0.03] }),
		...passing(1.2, 0.2, 0.05, { size: 0.026, lean: 0.08 }),
		// The control tower, out on an arm.
		block([0, 0, -1.12], [0.1, 0.1, 0.24], { color: PANEL }),
		lathe(tube(0.11, -0.16, 0.2, 0.03), { color: WHITE, windows: 0.75, at: [0, 0, -1.28] }),
		lathe(tube(0.14, 0.06, 0.13, 0.015), { color: 'accent', windows: 0.8, at: [0, 0, -1.28] }),
		block([0, 0.3, -1.28], [0.012, 0.22, 0.012], { color: PANEL }),
		beacon([0, 0.42, -1.28]),
		...Array.from({ length: panels }, (_, i) =>
			solarWing(((i + 0.5) / panels) * TAU, 1.08, 0, {
				segments: 2,
				panel: [0.16, 0.22],
				tilt: QUARTER
			})
		).flat(),
		...radiators(4, 1.08, 0, { long: 0.2, tall: 0.18, hot: true, offset: 0.25 }),
		// Lights along each emitter that run in toward the wormhole.
		...[0.76, 0.84, 0.92, 1.0].map((r) =>
			block([r, 0.135, 0], [0.025, 0.012, 0.025], {
				color: 'lights',
				light: 'chase',
				around: emitters
			})
		)
	]
});

const DRIFTING: StationMove = { kind: 'turn', at: MIDDLE, axis: [0.3, 1, 0.45], speed: 0.07 };

const BLACK_FOIL: LinearColor = [0.1, 0.1, 0.105];
const GOLD: LinearColor = [0.85, 0.5, 0.09];
const SILVER: LinearColor = [0.62, 0.63, 0.64];
const BRASS: LinearColor = [0.44, 0.33, 0.12];

const toward = (from: Vec3, to: Vec3): Vec3 => {
	const [dx, dy, dz] = [to[0] - from[0], to[1] - from[1], to[2] - from[2]];
	return [Math.atan2(Math.hypot(dx, dz), dy), Math.atan2(dx, dz), 0];
};

const voyager = (extra: StationPart[] = []) =>
	model({
		colors: { ...colors([0.85, 0.5, 0.09], WARM_WINDOWS), hull: [0.66, 0.66, 0.63] },
		wear: 0.35,
		detail: 40,
		counts: {},
		parts: () => {
			const mast: [Vec3, Vec3] = [
				[0.06, -0.08, 0.08],
				[0.34, -0.72, 0.62]
			];
			const along = (share: number): Vec3 =>
				mast[0].map((from, i) => from + (mast[1][i] - from) * share) as Vec3;
			const lying: Vec3 = [0, 0, QUARTER];
			return moving(
				[
					lathe(
						[
							[0, 0],
							[0.13, 0.012],
							[0.26, 0.052],
							[0.38, 0.12],
							[0.374, 0.128],
							[0.255, 0.064],
							[0.13, 0.024],
							[0, 0.012]
						],
						{ color: HULL, smooth: true, skin: 'bare', at: [0, 0.08, 0] }
					),
					lathe(hoop(0.384, 0.012, 0.012, 0.203, 0.002), { color: SILVER, skin: 'bare' }),
					lathe(
						[
							[0.055, 0.08],
							[0.045, 0.15],
							[0.028, 0.22],
							[0, 0.22]
						],
						{ color: SILVER, skin: 'bare' }
					),
					lathe(tube(0.055, 0.315, 0.335, 0.006), { color: HULL, skin: 'bare' }),
					...[0.1, 0.433, 0.767].map((share) =>
						pipe(
							around(share * TAU, 0.27, 0.14),
							around(share * TAU, 0.045, 0.325),
							0.014,
							SILVER,
							{ skin: 'bare' }
						)
					),
					lathe(tube(0.185, -0.055, 0.06, 0.012), {
						color: BLACK_FOIL,
						sides: 10,
						skin: 'blanket'
					}),
					block([0.178, 0.002, 0], [0.012, 0.07, 0.07], {
						color: SILVER,
						around: 5,
						skin: 'ribbed'
					}),
					lathe(ball(0.085, -0.075), { color: SILVER, smooth: true, skin: 'bare' }),
					lathe(hoop(0.13, 0.016, 0.02, -0.15, 0.004), { color: PANEL, skin: 'bare' }),
					...[0, 0.25, 0.5, 0.75].map((share) =>
						pipe(around(share * TAU, 0.15, -0.05), around(share * TAU, 0.12, -0.15), 0.014, SILVER)
					),
					lathe(tube(0.075, 0, 0.012, 0.003), {
						color: GOLD,
						gloss: 0.3,
						skin: 'bare',
						at: around(TAU * 0.75, 0.178, 0.003),
						turn: outward(TAU * 0.75)
					}),
					lathe(tube(0.024, 0.01, 0.017, 0.002), {
						color: [0.55, 0.3, 0.05],
						skin: 'bare',
						at: around(TAU * 0.75, 0.178, 0.003),
						turn: outward(TAU * 0.75)
					}),
					pipe([-0.16, 0, 0], [-0.46, -0.03, 0], 0.024, SILVER, { skin: 'bare' }),
					pipe([-0.14, -0.05, 0.05], [-0.42, -0.035, 0.01], 0.014, SILVER),
					...[0, 1, 2].flatMap((i): StationPart[] => {
						const x = -0.5 - i * 0.15;
						return [
							lathe(tube(0.042, -0.064, 0.064, 0.01), {
								color: [0.2, 0.2, 0.21],
								skin: 'ribbed',
								at: [x, -0.03, 0],
								turn: lying
							}),
							...[-0.05, 0, 0.05].map((y) =>
								lathe(hoop(0.056, 0.02, 0.01, y, 0.002), {
									color: SILVER,
									skin: 'bare',
									at: [x, -0.03, 0],
									turn: lying
								})
							)
						];
					}),
					truss([0.4, 0, 0], [0.48, 0.05, 8], SILVER, lying),
					block([0.42, 0.045, 0], [0.09, 0.05, 0.07], { color: BLACK_FOIL, skin: 'blanket' }),
					block([0.53, 0.04, 0.01], [0.06, 0.045, 0.05], { color: GOLD, skin: 'blanket' }),
					block([0.69, 0, 0], [0.13, 0.1, 0.1], { color: BLACK_FOIL, skin: 'blanket' }),
					lathe(tube(0.034, -0.02, 0.2, 0.006), { color: HULL, skin: 'bare', at: [0.72, 0, 0.06] }),
					lathe(tube(0.022, 0.198, 0.204, 0.001), { color: DARK, gloss: 0.8, at: [0.72, 0, 0.06] }),
					lathe(tube(0.024, 0, 0.13, 0.005), { color: HULL, skin: 'bare', at: [0.65, 0, 0.055] }),
					lathe(scaled(BOWL, 0.055), { color: GOLD, skin: 'bare', at: [0.7, 0.05, -0.04] }),
					block([0.8, 0.0, 0], [0.07, 0.06, 0.06], { color: SILVER, skin: 'bare' }),
					truss(along(0.5), [Math.hypot(0.28, 0.64, 0.54), 0.034, 18], BRASS, toward(...mast)),
					block(along(0.55), [0.05, 0.05, 0.05], { color: BLACK_FOIL, skin: 'blanket' }),
					block(along(1), [0.05, 0.05, 0.05], { color: HULL, skin: 'bare' }),
					pipe([-0.05, -0.05, -0.1], [-0.5, -0.5, -0.58], 0.013, SILVER, { skin: 'bare' }),
					pipe([0.05, -0.05, -0.1], [0.42, -0.62, -0.5], 0.013, SILVER, { skin: 'bare' }),
					block([0, -0.19, -0.12], [0.16, 0.006, 0.11], { color: HULL, skin: 'bare' }),
					...extra
				],
				DRIFTING
			);
		}
	});

const VOYAGER = voyager();

const VOYAGER_3 = voyager([
	block([0.21, 0.155, 0.12], [0.17, 0.012, 0.13], {
		color: [0.5, 0.13, 0.04],
		skin: 'plates',
		turn: [0.12, 0, 0.32]
	}),
	block([-0.19, 0.15, -0.14], [0.1, 0.012, 0.1], {
		color: [0.05, 0.24, 0.3],
		skin: 'plates',
		turn: [-0.14, 0.3, -0.3]
	}),
	lathe(hoop(0.05, 0.012, 0.05, 0, 0.002), {
		color: YELLOW,
		skin: 'bare',
		at: [-0.35, -0.02, 0],
		turn: [0, 0, QUARTER]
	}),
	block([0, -0.02, -0.21], [0.07, 0.05, 0.05], { color: YELLOW, skin: 'bare' }),
	beacon([0, -0.02, -0.25])
]);

const LETTERS: Record<string, [number, number, number, number][]> = {
	U: [
		[0, 0, 0, 4],
		[0, 0, 2, 0],
		[2, 0, 2, 4]
	],
	S: [
		[0, 0, 2, 0],
		[2, 0, 2, 2],
		[0, 2, 2, 2],
		[0, 2, 0, 4],
		[0, 4, 2, 4]
	],
	A: [
		[0, 0, 0, 4],
		[0, 4, 2, 4],
		[2, 0, 2, 4],
		[0, 2, 2, 2]
	]
};

const lettering = (text: string, [x, y, z]: Vec3, size: number): StationPart[] =>
	[...text].flatMap((letter, i) =>
		LETTERS[letter].map(([x0, y0, x1, y1]) =>
			block(
				[x + (i * 3.1 + (x0 + x1) / 2) * size, y + ((y0 + y1) / 2) * size, z],
				[(Math.abs(x1 - x0) + 0.55) * size, (Math.abs(y1 - y0) + 0.55) * size, 0.004],
				{ color: DARK, skin: 'bare' }
			)
		)
	);

const STRIPES: LinearColor[] = [
	[0.5, 0.03, 0.04],
	[0.7, 0.7, 0.68]
];

const flag = ([x, y, z]: Vec3, wide: number): StationPart[] => {
	const tall = wide * 0.56;
	return [
		...Array.from({ length: 7 }, (_, i) =>
			block([x, y + tall * (0.5 - (i + 0.5) / 7), z], [wide, tall / 7, 0.004], {
				color: STRIPES[i % 2],
				skin: 'bare'
			})
		),
		block([x - wide * 0.3, y + tall * 0.214, z + 0.002], [wide * 0.4, tall * 0.571, 0.004], {
			color: [0.02, 0.04, 0.2],
			skin: 'bare'
		})
	];
};

const TILES: LinearColor = [0.055, 0.057, 0.063];

const ORBITER = model({
	colors: { ...colors([0.02, 0.04, 0.2], WARM_WINDOWS), hull: [0.64, 0.64, 0.62] },
	wear: 0.5,
	detail: 80,
	counts: {},
	parts: () => {
		const bell = (at: Vec3): StationPart =>
			lathe(
				[
					[0, -0.8],
					[0.05, -0.85],
					[0.07, -0.885],
					[0.078, -0.885],
					[0.055, -0.8],
					[0.03, -0.72],
					[0, -0.72]
				],
				{ color: [0.24, 0.22, 0.21], smooth: true, skin: 'bare', at }
			);
		const nose = (r: number): Profile => [
			[r, 0.4],
			[r, 0.52],
			[r * 0.93, 0.64],
			[r * 0.74, 0.76],
			[r * 0.46, 0.86],
			[r * 0.2, 0.91],
			[0, 0.925]
		];
		const window = (angle: number, y: number, r: number, size: [number, number], lean: number) =>
			block([Math.sin(angle) * r, y, Math.cos(angle) * r], [...size, 0.012], {
				color: [0.015, 0.02, 0.03],
				gloss: 0.9,
				turn: [-lean, angle, 0]
			});
		return moving(
			[
				lathe(hoop(0.15, 0.016, 0.92, -0.04, 0.003), {
					color: HULL,
					skin: 'bare',
					arc: [0.25, 0.75]
				}),
				lathe(hoop(0.156, 0.008, 1.2, -0.12, 0.002), {
					color: TILES,
					skin: 'plates',
					arc: [0.36, 0.64]
				}),
				lathe(nose(0.15), { color: HULL, smooth: true, skin: 'bare' }),
				lathe(nose(0.155), { color: TILES, smooth: true, skin: 'plates', arc: [0.33, 0.67] }),
				lathe(
					[
						[0.078, 0.855],
						[0.036, 0.913],
						[0, 0.932]
					],
					{ color: [0.13, 0.13, 0.135], smooth: true, skin: 'bare' }
				),
				lathe(tube(0.152, 0.4, 0.43, 0.004), { color: HULL, skin: 'bare' }),
				lathe(tube(0.156, -0.76, -0.49, 0.012), { color: HULL, skin: 'bare' }),
				...[-0.62, -0.21, 0.21, 0.62].map((angle) =>
					window(angle, 0.665, 0.134, [0.046, 0.055], 0.42)
				),
				...[-0.26, 0.26].map((angle) => window(angle, 0.57, 0.148, [0.045, 0.045], 0)),
				block([0.146, 0.53, -0.02], [0.012, 0.07, 0.07], { color: SILVER, skin: 'bare' }),
				...[-0.04, 0, 0.04].map((x) =>
					block([x, 0.785, 0.103], [0.018, 0.026, 0.014], {
						color: DARK,
						skin: 'bare',
						turn: [-0.75, 0, 0]
					})
				),
				lathe(hoop(0.15, 0.008, 0.88, -0.04, 0.002), {
					color: HULL,
					skin: 'bare',
					arc: [0.389, 0.639],
					at: [0.265, 0, 0.096],
					mirror: true
				}),
				lathe(hoop(0.143, 0.004, 0.82, -0.04, 0.001), {
					color: SILVER,
					gloss: 0.3,
					skin: 'bare',
					arc: [0.4, 0.625],
					at: [0.265, 0, 0.096],
					mirror: true
				}),
				block([0, -0.04, -0.075], [0.23, 0.9, 0.02], { color: [0.4, 0.41, 0.4], skin: 'blanket' }),
				...spread(7, 0.13).map((y) =>
					lathe(hoop(0.135, 0.014, 0.014, y - 0.04, 0.003), {
						color: PANEL,
						skin: 'bare',
						arc: [0.27, 0.73]
					})
				),
				lathe(tube(0.075, 0.24, 0.41, 0.012), { color: [0.5, 0.5, 0.46], skin: 'blanket' }),
				lathe(tube(0.045, 0.22, 0.25, 0.006), { color: PANEL, skin: 'bare' }),
				lathe(tube(0.085, -0.4, -0.16, 0.02), {
					color: GOLD,
					skin: 'blanket',
					at: [0, 0, -0.005]
				}),
				lathe(hoop(0.092, 0.012, 0.018, -0.28, 0.003), { color: SILVER, skin: 'bare' }),
				block([0.05, 0.03, -0.04], [0.07, 0.09, 0.05], { color: WHITE, skin: 'bare' }),
				block([-0.04, -0.02, -0.045], [0.06, 0.06, 0.04], { color: PANEL, skin: 'bare' }),
				pipe([-0.135, 0.34, 0.03], [-0.16, 0.02, 0.22], 0.019, HULL, { skin: 'bare' }),
				pipe([-0.16, 0.02, 0.22], [-0.33, -0.27, 0.3], 0.017, HULL, { skin: 'bare' }),
				lathe(ball(0.017), { color: DARK, skin: 'bare', at: [-0.135, 0.34, 0.03] }),
				lathe(ball(0.017), { color: DARK, skin: 'bare', at: [-0.16, 0.02, 0.22] }),
				lathe(tube(0.016, -0.04, 0.02, 0.003), {
					color: DARK,
					skin: 'bare',
					at: [-0.33, -0.27, 0.3],
					turn: toward([-0.16, 0.02, 0.22], [-0.33, -0.27, 0.3])
				}),
				...(
					[
						{ z: -0.108, color: HULL, skin: 'bare' },
						{ z: -0.127, color: TILES, skin: 'plates' }
					] as const
				).flatMap(({ z, color, skin }): StationPart[] => [
					block([0, -0.38, z], [1.27, 0.56, 0.02], { color, skin, front: [0.34, 1] }),
					block([0, -0.695, z], [1.27, 0.07, 0.02], { color, skin }),
					block([0, 0.16, z], [0.432, 0.52, 0.02], { color, skin, front: [0.62, 1] })
				]),
				...[-1, 1].flatMap((side): StationPart[] => [
					pipe(
						[side * 0.216, -0.1, -0.117],
						[side * 0.635, -0.66, -0.117],
						0.036,
						[0.2, 0.2, 0.21],
						{
							skin: 'bare'
						}
					),
					pipe([side * 0.134, 0.42, -0.117], [side * 0.216, -0.1, -0.117], 0.034, TILES, {
						skin: 'bare'
					})
				]),
				block([0, -0.655, -0.096], [1.24, 0.008, 0.004], { color: DARK, skin: 'bare' }),
				block([0.4, -0.695, -0.096], [0.008, 0.07, 0.004], {
					color: DARK,
					skin: 'bare',
					mirror: true
				}),
				block([0, -0.81, -0.115], [0.27, 0.1, 0.018], { color: TILES, skin: 'plates' }),
				...flag([-0.38, -0.55, -0.096], 0.15),
				...lettering('USA', [0.3, -0.59, -0.096], 0.021),
				block([0, -0.7, 0.32], [0.032, 0.4, 0.32], {
					color: HULL,
					skin: 'bare',
					front: [0.7, 0.55],
					turn: [QUARTER + 0.3, 0, 0]
				}),
				block([0, -0.63, 0.13], [0.04, 0.3, 0.08], {
					color: HULL,
					skin: 'bare',
					front: [0.5, 1]
				}),
				lathe(
					[
						[0, -0.8],
						[0.05, -0.79],
						[0.068, -0.7],
						[0.06, -0.55],
						[0.03, -0.44],
						[0, -0.41]
					],
					{ color: HULL, smooth: true, skin: 'bare', at: [0.095, 0, 0.1], mirror: true }
				),
				lathe(
					[
						[0, -0.83],
						[0.034, -0.85],
						[0.038, -0.85],
						[0.018, -0.78],
						[0, -0.78]
					],
					{ color: [0.24, 0.22, 0.21], skin: 'bare', at: [0.095, 0, 0.1], mirror: true }
				),
				bell([0, 0, 0.055]),
				bell([0.075, 0, -0.05]),
				bell([-0.075, 0, -0.05])
			],
			DRIFTING
		);
	}
});

const ASPHALT: LinearColor = [0.03, 0.032, 0.038];
const ROAD_PAINT: LinearColor = [0.27, 0.265, 0.24];
const ROAD_YELLOW: LinearColor = [0.36, 0.22, 0.03];
const CHROME: LinearColor = [0.3, 0.32, 0.35];
const ENAMEL: LinearColor = [0.4, 0.37, 0.29];
const PINK_NEON: LinearColor = [1, 0.03, 0.2];
const AMBER_NEON: LinearColor = [1, 0.42, 0.04];
const BUN: LinearColor = [0.42, 0.2, 0.05];
const DINING_ROOM: LinearColor = [0.62, 0.36, 0.13];

/** A ball small enough to need only a few faces. */
const bead = (r: number): Profile =>
	[-1, -0.5, 0, 0.5, 1].map((up) => [
		r * Math.max(0, Math.cos(up * QUARTER)),
		r * Math.sin(up * QUARTER)
	]);

/** A box with round ends along x, `long` between the middles of its ends. */
function loaf(
	[x, y, z]: Vec3,
	[long, tall, r]: Vec3,
	rest: Pick<StationPart, 'color' | 'light' | 'skin' | 'gloss'>
): StationPart[] {
	const end: Profile =
		tall < 0.02 ? rod(r * 2, -tall / 2, tall / 2) : tube(r, -tall / 2, tall / 2, 0.006);
	return [
		block([x, y, z], [long, tall, r * 2], rest),
		lathe(end, { at: [x + long / 2, y, z], arc: [0, 0.5], ...rest }),
		lathe(end, { at: [x - long / 2, y, z], arc: [0.5, 1], ...rest })
	];
}

/** A glowing tube through points on a flat sign that faces z, in front of a wider metal channel. */
const neon = (points: Vec3[], thick: number, color: StationPart['color']): StationPart[] =>
	points.slice(1).flatMap((to, i): StationPart[] => {
		const from = points[i];
		const [dx, dy] = [to[0] - from[0], to[1] - from[1]];
		const middle = times3(add3(from, to), 0.5);
		const [long, turn] = [Math.hypot(dx, dy), [0, 0, Math.atan2(dy, dx)] as Vec3];
		return [
			block(add3(middle, [0, 0, -thick * 0.9]), [long + thick * 1.9, thick * 1.9, thick], {
				color: DARK,
				skin: 'bare',
				turn
			}),
			block(middle, [long + thick * 0.8, thick, thick], { color, light: 'steady', turn })
		];
	});

/** Parts made smaller by a share and moved to a place. Only for those without copies around the axis. */
function shrunk(parts: StationPart[], by: number, to: Vec3): StationPart[] {
	const place = (at: Vec3 = MIDDLE) => add3(times3(at, by), to);
	const moved = new Map<StationMove, StationMove>();
	const movesOf = (moves?: StationMove) => {
		if (!moves || moves.kind === 'slide') return moves;
		if (!moved.has(moves)) moved.set(moves, { ...moves, at: place(moves.at) });
		return moved.get(moves);
	};
	return parts.map((part): StationPart => {
		const rest = { at: place(part.at), moves: movesOf(part.moves) };
		if (part.kind === 'lathe') return { ...part, ...rest, profile: scaled(part.profile, by) };
		return part.kind === 'block' ? { ...part, ...rest, size: times3(part.size, by) } : part;
	});
}

/**
 * A Star Camper parked on a deck, `long` from end to end, with its nose away from the viewer until it's
 * turned. The numbers are those of the ship in `camper.ts`: x to the right, y toward the nose and z up.
 */
function starCamper(on: Vec3, long: number, angle: number): StationPart[] {
	type Look = Pick<StationPart, 'color' | 'light' | 'skin' | 'gloss' | 'turn'>;
	const CREAM: Look = { color: [0.42, 0.395, 0.32], skin: 'bare' };
	const ORANGE: Look = { color: [0.5, 0.13, 0.015], skin: 'bare' };
	const BROWN: Look = { color: [0.12, 0.04, 0.014], skin: 'bare' };
	const TRIM: Look = { color: CHROME, skin: 'bare' };
	const BLACK: Look = { color: [0.03, 0.03, 0.034], skin: 'bare' };
	const GLASS: Look = { color: [0.05, 0.085, 0.105], skin: 'bare', gloss: 1 };
	const LAMP: Look = { color: WARM_WINDOWS, light: 'steady' };
	const box = ([x, y, z]: Vec3, [wide, deep, tall]: Vec3, look: Omit<WallPiece, 'size'>) =>
		block([x, z, -y], [wide, tall, deep], look);
	const turned = ([x, y, z]: Vec3, turn: Vec3, profile: Profile, look: Look) =>
		lathe(profile, { ...look, at: [x, z, -y], turn });
	const slope: Vec3 = [0.464, 0, 0];
	const kick: Vec3 = [-0.604, 0, 0];
	const forward: Vec3 = [-QUARTER, 0, 0];
	const sideways: Vec3 = [QUARTER, QUARTER, 0];
	const ground = -0.259;

	const middle = [
		box([0, -0.035, 0.035], [0.4, 1.79, 0.37], CREAM),
		box([0, 0.48, -0.073], [0.4, 0.96, 0.156], CREAM),
		box([0, 0.5, 0.102], [0.4, 0.91, 0.196], { ...CREAM, front: [1, 0.79] }),
		box([0, 0.02, -0.175], [0.3, 1.76, 0.05], BLACK),
		// The front: a windscreen under a visor, a grille and a bumper.
		box([0, 0.914, 0.1], [0.385, 0.006, 0.2], { ...BLACK, turn: slope }),
		box([0, 0.88, 0.211], [0.38, 0.09, 0.025], CREAM),
		...[-0.05, 0, 0.05].map((x) => box([x, 0.915, 0.226], [0.02, 0.02, 0.012], LAMP)),
		box([0, 0.963, -0.062], [0.19, 0.012, 0.078], BLACK),
		...[-0.085, -0.062, -0.039].map((z) => box([0, 0.971, z], [0.19, 0.008, 0.007], TRIM)),
		box([0, 0.978, -0.128], [0.42, 0.03, 0.036], TRIM),
		// On the roof: air conditioning, a hatch, luggage, a board tied on top and a dish.
		box([0, 0.42, 0.246], [0.17, 0.2, 0.05], TRIM),
		box([0, 0.66, 0.232], [0.08, 0.08, 0.02], GLASS),
		box([-0.07, -0.33, 0.265], [0.11, 0.15, 0.06], BROWN),
		box([0.07, -0.31, 0.272], [0.1, 0.11, 0.075], ORANGE),
		box([0.065, -0.45, 0.26], [0.11, 0.11, 0.05], BLACK),
		box([-0.075, -0.49, 0.257], [0.1, 0.12, 0.045], { color: 'accent', skin: 'bare' }),
		box([-0.07, -0.65, 0.262], [0.1, 0.15, 0.055], CREAM),
		box([0.085, -0.74, 0.3], [0.08, 0.44, 0.018], ORANGE),
		turned([-0.11, 0.17, 0.27], [0.7, 0.4, 0], scaled(BOWL, 0.066), TRIM),
		// The back: a window, the spare wheel and a bumper.
		box([0.01, -0.932, 0.13], [0.17, 0.008, 0.095], TRIM),
		box([0.01, -0.936, 0.13], [0.15, 0.008, 0.076], LAMP),
		turned([0.03, -0.95, -0.01], forward, tube(0.066, -0.03, 0.03, 0.01), BLACK),
		turned([0.03, -0.95, -0.01], forward, tube(0.046, -0.036, 0, 0.004), ORANGE),
		box([0, -0.955, -0.135], [0.4, 0.034, 0.03], TRIM)
	];
	const sides = [-1, 1].flatMap((s): StationPart[] => {
		const flat = (y: number, z: number, deep: number, tall: number, out: number, look: Look) =>
			box([s * (0.2 + out / 2), y, z], [out, deep, tall], look);
		const window = (y: number, z: number, deep: number, tall: number, look: Look) => [
			flat(y, z, deep + 0.022, tall + 0.022, 0.012, TRIM),
			flat(y, z, deep, tall, 0.016, look)
		];
		return [
			flat(0.24, 0, 1.36, 0.042, 0.006, ORANGE),
			flat(0.265, -0.037, 1.33, 0.018, 0.006, BROWN),
			flat(-0.585, 0.1, 0.36, 0.05, 0.005, { ...ORANGE, turn: kick }),
			flat(-0.605, 0.075, 0.4, 0.018, 0.006, { ...BROWN, turn: kick }),
			flat(-0.76, 0.06, 0.38, 0.022, 0.005, { ...ORANGE, turn: kick }),
			...window(0.77, 0.1, 0.12, 0.1, GLASS),
			...window(0.33, 0.115, 0.17, 0.085, LAMP),
			...window(0.07, 0.115, 0.15, 0.085, LAMP),
			...window(-0.16, 0.125, 0.09, 0.06, GLASS),
			...window(-0.35, 0.115, 0.11, 0.085, LAMP),
			flat(0.56, 0.02, 0.15, 0.33, 0.007, BLACK),
			flat(0.56, 0.022, 0.13, 0.315, 0.01, CREAM),
			flat(0.56, 0.115, 0.08, 0.09, 0.014, GLASS),
			flat(0.56, 0.001, 0.13, 0.042, 0.012, ORANGE),
			// The awning, rolled up.
			...Array.from({ length: 12 }, (_, i) =>
				flat(0.505 - i * 0.07, 0.188, 0.07, 0.032, 0.034, i % 2 ? ORANGE : CREAM)
			),
			...[0.71, -0.55].flatMap((y) => [
				turned([s * 0.17, y, -0.165], sideways, tube(0.094, -0.05, 0.05, 0.012), BLACK),
				turned([s * 0.2, y, -0.165], sideways, tube(0.054, -0.026, 0.026, 0.006), TRIM)
			]),
			box([s * 0.098, 0.92, 0.1], [0.165, 0.012, 0.165], { ...GLASS, turn: slope }),
			box([s * 0.145, 0.966, -0.052], [0.08, 0.014, 0.05], TRIM),
			...[0.126, 0.164].map((x) => box([s * x, 0.974, -0.052], [0.028, 0.012, 0.028], LAMP)),
			box([s * 0.146, 0.968, -0.092], [0.05, 0.012, 0.014], ORANGE),
			box([s * 0.252, 0.862, 0.095], [0.022, 0.02, 0.088], BLACK),
			box([s * 0.225, 0.855, 0.12], [0.06, 0.008, 0.008], TRIM),
			box([s * 0.176, -0.936, 0.02], [0.026, 0.012, 0.09], { color: RED_LIGHT, light: 'steady' }),
			// Stub wings with a fin at each end, and a rocket strapped to the root of each.
			block([s * 0.36, -0.035, 0.4], [0.5, 0.36, 0.03], {
				...CREAM,
				front: [0.55, 0.5],
				turn: [QUARTER, s * (QUARTER - 0.3), 0]
			}),
			box([s * 0.53, -0.58, 0.05], [0.016, 0.3, 0.15], { ...ORANGE, front: [1, 0.55] }),
			turned(
				[s * 0.29, 0, 0.04],
				forward,
				[
					[0, -0.8],
					[0.062, -0.8],
					[0.08, -0.66],
					[0.078, -0.16]
				],
				CREAM
			),
			turned(
				[s * 0.29, 0, 0.04],
				forward,
				[
					[0.079, -0.16],
					[0.05, -0.07],
					[0.012, -0.02],
					[0, -0.02]
				],
				ORANGE
			),
			...[-0.7, -0.44, -0.28].map((y) =>
				turned([s * 0.29, y, 0.04], forward, band(0.088, 0.02, 0.024), TRIM)
			),
			turned([s * 0.29, -0.82, 0.04], forward, tube(0.055, -0.05, 0.03, 0.006), BLACK)
		];
	});

	const by = long / 2;
	const [c, s] = [Math.cos(angle), Math.sin(angle)];
	return shrunk([...middle, ...sides], by, MIDDLE).map((part): StationPart => {
		const [x, y, z] = part.at ?? MIDDLE;
		const [rx, ry, rz] = part.turn ?? MIDDLE;
		return {
			...part,
			at: add3(on, [c * x + s * z, y - ground * by, c * z - s * x]),
			turn: [rx, ry + angle, rz]
		};
	});
}

type WallPiece = Omit<Part<'block'>, 'kind' | 'at'>;

/** The chrome building, `long` between its round ends, standing on y = 0 with its door toward the viewer. */
function dinerBuilding(): StationPart[] {
	const [long, r] = [0.86, 0.27];
	const room = (y: number, tall: number, wider: number, look: Parameters<typeof loaf>[2]) =>
		loaf([0, y + tall / 2, 0], [long, tall, r + wider], look);
	/** Spots along the front wall and around both of its ends, with the turn that faces each outward. */
	const wall = (count: number, out: number): { at: [number, number]; turn: number }[] => {
		const bend = (Math.PI * (r + out)) / 2;
		const total = long + bend * 2;
		return Array.from({ length: count }, (_, i) => {
			const along = ((i + 0.5) / count) * total;
			if (along > bend && along < bend + long)
				return { at: [along - bend - long / 2, r + out], turn: 0 };
			const side = along <= bend ? -1 : 1;
			const angle = side * ((side < 0 ? bend - along : along - bend - long) / (r + out));
			return {
				at: [side * (long / 2) + Math.sin(angle) * (r + out), Math.cos(angle) * (r + out)],
				turn: angle
			};
		});
	};
	const onWall = (
		count: number,
		out: number,
		y: number,
		make: (i: number) => WallPiece | null
	): StationPart[] =>
		wall(count, out).flatMap(({ at: [x, z], turn }, i) => {
			const made = make(i);
			if (!made) return [];
			const { size, ...rest } = made;
			return [block([x, y, z], size, { turn: [0, turn, 0], ...rest })];
		});
	const cup: Vec3 = [0.2, 0.41, 0];
	const steam = (x: number, tall: number) =>
		neon(
			Array.from(
				{ length: 9 },
				(_, i): Vec3 => [cup[0] + x + Math.sin(i * 0.95) * 0.02, cup[1] + 0.235 + (i / 8) * tall, 0]
			),
			0.014,
			BLUE_LIGHT
		).flatMap((part) =>
			part.light ? [part, { ...part, at: add3(part.at ?? MIDDLE, [0, 0, -0.025]) }] : [part]
		);
	const bun = { color: BUN, smooth: true, skin: 'bare' } as const;
	const burger: Vec3 = [-0.24, 0.366, 0];

	return [
		...room(0, 0.012, 0.1, { color: ENAMEL, skin: 'bare' }),
		...onWall(52, 0.075, 0.0125, (i) => ({
			size: [0.036, 0.004, 0.034],
			color: i % 2 ? DARK : 'accent',
			skin: 'bare'
		})),
		...onWall(56, 0.04, 0.0125, (i) => ({
			size: [0.032, 0.004, 0.034],
			color: i % 2 ? 'accent' : DARK,
			skin: 'bare'
		})),
		// Walls: chrome, then red enamel between bright strips, up to the counter.
		...room(0.012, 0.03, 0.004, { color: CHROME, skin: 'ribbed' }),
		...room(0.042, 0.062, 0, { color: 'accent', skin: 'bare' }),
		...[0.056, 0.073, 0.09].flatMap((y) =>
			room(y - 0.003, 0.006, 0.005, { color: CHROME, skin: 'bare' })
		),
		...room(0.104, 0.012, 0.012, { color: CHROME, skin: 'bare' }),
		// The dining room, seen through its windows: red booths, lamps and a few people.
		...room(0.116, 0.1, -0.05, { color: DINING_ROOM, light: 'steady' }),
		...onWall(27, -0.026, 0.138, (i) => ({
			size: [0.012, 0.05, 0.036],
			color: i % 9 === 4 ? DARK : 'accent',
			skin: 'bare'
		})),
		...onWall(27, -0.036, 0.198, (i) =>
			i % 2 ? { size: [0.02, 0.012, 0.012], color: [1, 0.85, 0.5], light: 'steady' } : null
		),
		...wall(54, -0.032).flatMap(({ at: [x, z] }, i) =>
			scatter(i) < 0.3
				? [
						lathe(bead(0.0105), {
							color: DARK,
							smooth: true,
							skin: 'bare',
							at: [x, 0.166, z]
						}),
						block([x, 0.14, z], [0.026, 0.034, 0.014], {
							color: [GREEN, HULL, YELLOW, SOLAR][i % 4],
							skin: 'bare'
						})
					]
				: []
		),
		...onWall(18, -0.006, 0.166, () => ({
			size: [0.011, 0.1, 0.014],
			color: CHROME,
			skin: 'bare'
		})),
		block([0, 0.166, 0.012 - r], [long + 0.12, 0.1, 0.02], {
			color: CHROME,
			skin: 'ribbed'
		}),
		// The roof, in steps like an old railroad car, with neon under its edge.
		...room(0.216, 0.014, 0.02, { color: CHROME, skin: 'bare' }),
		...room(0.23, 0.014, 0.03, { color: PINK_NEON, light: 'steady' }),
		...room(0.244, 0.016, 0.036, { color: CHROME, skin: 'bare' }),
		...room(0.26, 0.022, 0, { color: ENAMEL, skin: 'bare' }),
		...room(0.282, 0.018, -0.05, { color: CHROME, skin: 'bare' }),
		...loaf([0, 0.32, 0], [long - 0.1, 0.04, 0.13], {
			color: DINING_ROOM,
			light: 'steady'
		}),
		...spread(17, 0.058).flatMap((x) => [
			block([x, 0.32, 0], [0.008, 0.042, 0.268], { color: CHROME, skin: 'bare' })
		]),
		...loaf([0, 0.347, 0], [long - 0.1, 0.014, 0.145], {
			color: CHROME,
			skin: 'bare'
		}),
		...loaf([0, 0.359, 0], [long - 0.12, 0.012, 0.11], {
			color: 'accent',
			skin: 'bare'
		}),
		// The way in, under a round canopy.
		block([0, 0.11, r + 0.02], [0.17, 0.2, 0.09], { color: CHROME, skin: 'bare' }),
		block([0, 0.1, r + 0.066], [0.125, 0.165, 0.006], {
			color: [0.95, 0.6, 0.24],
			light: 'steady'
		}),
		...[-0.0625, 0, 0.0625].map((x) =>
			block([x, 0.1, r + 0.07], [0.009, 0.17, 0.01], {
				color: 'accent',
				skin: 'bare'
			})
		),
		...[-0.015, 0.015].map((x) =>
			block([x, 0.09, r + 0.077], [0.005, 0.05, 0.006], {
				color: CHROME,
				skin: 'bare'
			})
		),
		...[0.215, 0.235].flatMap((y, i) =>
			lathe(tube(0.14 - i * 0.02, y, y + 0.018, 0.005), {
				color: i ? CHROME : 'accent',
				skin: 'bare',
				at: [0, 0, r + 0.03]
			})
		),
		lathe(band(0.143, 0.01, 0.008, 0.224), {
			color: BLUE_LIGHT,
			light: 'steady',
			at: [0, 0, r + 0.03]
		}),
		...[0.012, 0.004].map((y, i) =>
			block([0, y, r + 0.1 + i * 0.03], [0.2 + i * 0.05, 0.012, 0.09], {
				color: CHROME,
				skin: 'bare'
			})
		),
		// A burger and a bottomless cup of coffee on the roof, both big enough to see from orbit.
		...[
			lathe(tube(0.155, 0, 0.045, 0.018), bun),
			lathe(tube(0.168, 0.045, 0.085, 0.014), { color: [0.09, 0.03, 0.012], skin: 'bare' }),
			block([0, 0.09, 0], [0.25, 0.01, 0.25], {
				color: [0.75, 0.4, 0.02],
				skin: 'bare',
				turn: [0, 0.6, 0]
			}),
			lathe(tube(0.158, 0.095, 0.112, 0.006), { color: 'accent', skin: 'bare' }),
			...Array.from({ length: 18 }, (_, i) =>
				block(around((i / 18) * TAU, 0.15, 0.12 + (i % 2) * 0.006), [0.06, 0.009, 0.06], {
					color: [0.1, 0.34, 0.03],
					skin: 'bare',
					turn: [0, (i / 18) * TAU, i % 2 ? 0.25 : -0.2]
				})
			),
			lathe(ball(0.16, 0.128, 0, QUARTER, 0.72), bun),
			...Array.from({ length: 22 }, (_, i) => {
				const [up, angle] = [0.35 + 0.6 * Math.sqrt((i + 0.5) / 22), i * 2.39996];
				const flat = Math.sqrt(1 - up * up) * 0.161;
				return block(around(angle, flat, 0.128 + up * 0.116), [0.014, 0.005, 0.008], {
					color: ENAMEL,
					skin: 'bare',
					turn: [0, angle, -Math.asin(flat / 0.161)]
				});
			})
		].map((part) => ({ ...part, at: add3(part.at ?? MIDDLE, burger) })),
		...shrunk(
			[
				lathe(
					[
						[0, 0],
						[0.05, 0],
						[0.1, 0.016],
						[0.1, 0.02],
						[0.05, 0.008],
						[0, 0.008]
					],
					{ color: ENAMEL, smooth: true, skin: 'bare', at: [0, -0.045, 0] }
				),
				lathe(
					[
						[0, -0.035],
						[0.036, -0.035],
						[0.058, 0],
						[0.069, 0.05],
						[0.071, 0.105],
						[0.065, 0.105],
						[0.062, 0.09],
						[0, 0.09]
					],
					{ color: ENAMEL, smooth: true, skin: 'bare', at: MIDDLE }
				),
				lathe(tube(0.0635, 0.086, 0.094, 0.002), {
					color: [0.05, 0.018, 0.008],
					skin: 'bare',
					at: MIDDLE
				}),
				lathe(band(0.0725, 0.006, 0.014, 0.066), { color: 'accent', skin: 'bare', at: MIDDLE }),
				lathe(hoop(0.036, 0.013, 0.016, 0, 0.003), {
					color: ENAMEL,
					skin: 'bare',
					at: [0.085, 0.045, 0],
					turn: [QUARTER, 0, 0]
				})
			],
			1.75,
			cup
		),
		...[-0.05, 0, 0.05].flatMap((x, i) => steam(x, i === 1 ? 0.2 : 0.15)),
		// Behind the kitchen: water, gas, vents and a dish for the game.
		...bottles(QUARTER, 0.3, 0.09, { count: 5, size: 0.034, long: 0.16 }),
		...[-0.3, -0.18].map((x) =>
			lathe(tube(0.026, 0.27, 0.4, 0.004), {
				color: PANEL,
				skin: 'ribbed',
				at: [x, 0, -0.17]
			})
		),
		...trackingDish([-0.45, 0.36, -0.13], [0.9, 0, 0.3], 0.085, { seconds: 48 })
	];
}

/** A sign on a pole standing on y = 0: a milkshake in neon, with an arrow of running bulbs under a starburst. */
function roadSign(): StationPart[] {
	const sign: Vec3 = [0, 0.62, 0];
	const swoosh = Array.from({ length: 19 }, (_, i): Vec3 => {
		const angle = 0.25 * Math.PI + (i / 18) * 1.25 * Math.PI;
		return [sign[0] + Math.cos(angle) * 0.25, sign[1] + Math.sin(angle) * 0.32, sign[2] + 0.05];
	});
	const burst: Vec3 = [sign[0], sign[1] + 0.42, sign[2]];
	const bothSides = (parts: StationPart[]) =>
		parts.flatMap((part): StationPart[] => {
			const [x, y, z] = part.at ?? MIDDLE;
			return [part, { ...part, at: [x, y, -z] }];
		});
	const drawn = (points: [number, number][], thick: number, color: StationPart['color']) =>
		bothSides(
			neon(
				points.map(([x, y]) => add3(sign, [x, y, 0.036])),
				thick,
				color
			)
		);
	return [
		block([0, 0.2, 0], [0.034, 0.44, 0.034], { color: CHROME, skin: 'bare' }),
		block([0, 0.02, 0], [0.12, 0.04, 0.12], { color: PANEL }),
		block(sign, [0.27, 0.46, 0.036], { color: CHROME, skin: 'bare' }),
		block(sign, [0.25, 0.44, 0.044], { color: 'accent', skin: 'bare' }),
		...drawn(
			[
				[-0.075, 0.05],
				[-0.045, -0.13],
				[0.045, -0.13],
				[0.075, 0.05],
				[-0.075, 0.05]
			],
			0.016,
			BLUE_LIGHT
		),
		...drawn(
			[
				[0, -0.13],
				[0, -0.17]
			],
			0.016,
			BLUE_LIGHT
		),
		...drawn(
			[
				[-0.055, -0.178],
				[0.055, -0.178]
			],
			0.016,
			BLUE_LIGHT
		),
		...drawn(
			[
				[-0.066, 0.075],
				[-0.05, 0.11],
				[-0.015, 0.128],
				[0.03, 0.115],
				[0.066, 0.075]
			],
			0.02,
			[1, 0.62, 0.5]
		),
		...drawn(
			[
				[0.025, 0.12],
				[0.06, 0.195]
			],
			0.013,
			AMBER_NEON
		),
		...bothSides([
			lathe(ball(0.022), {
				color: PINK_NEON,
				light: 'steady',
				at: add3(sign, [-0.02, 0.155, 0.04])
			})
		]),
		...swoosh.slice(1).map((to, i) => pipe(swoosh[i], to, 0.034, YELLOW, { skin: 'bare' })),
		...swoosh.map((at) =>
			block(at, [0.017, 0.017, 0.052], { color: [1, 0.8, 0.4], light: 'chase' })
		),
		block(add3(swoosh[18], [0.05, 0, 0]), [0.12, 0.11, 0.034], {
			color: YELLOW,
			skin: 'bare',
			front: [0.02, 1],
			turn: [0, 0, -QUARTER]
		}),
		...moving(
			[
				lathe(ball(0.036), { color: 'accent', smooth: true, skin: 'bare', at: burst }),
				...Array.from({ length: 16 }, (_, i): StationPart[] => {
					const up = 1 - ((i + 0.5) / 16) * 2;
					const angle = i * 2.39996;
					const flat = Math.sqrt(1 - up * up);
					const out: Vec3 = [Math.cos(angle) * flat, up, Math.sin(angle) * flat];
					const tip = add3(burst, times3(out, i % 2 ? 0.07 : 0.1));
					return [
						pipe(burst, tip, 0.006, CHROME, { skin: 'bare' }),
						lathe(bead(0.0105), {
							color: i % 2 ? BLUE_LIGHT : AMBER_NEON,
							light: 'steady',
							at: tip
						})
					];
				}).flat()
			],
			{ kind: 'turn', at: burst, axis: UP, speed: 0.35 }
		)
	];
}

const LOT_LIGHTS: [number, number][] = [
	[-0.25, 0.31],
	[0.25, 0.31],
	[-0.3, 0.76],
	[0.3, 0.76],
	[-0.84, -0.03],
	[0.83, 0.2],
	[-0.18, -0.48],
	[0.34, -0.74]
];

const LANDING_ZONES: Vec3[] = [
	[-0.68, 0.09, 0.09],
	[0.52, 0.4, 0.15],
	[0, 0.6, 0.2],
	[-0.5, 0.42, 0.15],
	[-0.66, -0.15, 0.09],
	[-0.42, -0.54, 0.13],
	[0.05, -0.62, 0.15]
];

/** The length of the ship itself, next to a station with a radius of 220. */
const CAMPER_LONG = 38 / 220;

/** A streamlined chrome diner in the middle of a landing field the size of a small town. */
const DINER = model({
	colors: {
		...colors([0.36, 0.012, 0.018], WARM_WINDOWS),
		hull: [0.3, 0.31, 0.32],
		plating: [0.42, 0.4, 0.34],
		lights: [0.03, 0.8, 0.72]
	},
	detail: 44,
	counts: {},
	parts: () => {
		const deck = -0.12;
		const paint = { color: ROAD_PAINT, skin: 'bare' } as const;
		const yellow = { color: ROAD_YELLOW, skin: 'bare' } as const;
		const line = (
			[x, z]: [number, number],
			[toX, toZ]: [number, number],
			look: Pick<StationPart, 'color' | 'skin'> = paint,
			wide = 0.006
		): StationPart =>
			block(
				[(x + toX) / 2, deck + 0.001, (z + toZ) / 2],
				[wide, 0.004, Math.hypot(toX - x, toZ - z)],
				{ ...look, turn: [0, Math.atan2(toX - x, toZ - z), 0] }
			);
		const lamp = (x: number, z: number, color: LinearColor) =>
			block([x, deck + 0.003, z], [0.008, 0.006, 0.008], {
				color,
				light: 'steady'
			});
		const circle = (
			x: number,
			z: number,
			r: number,
			wide: number,
			look: typeof paint | typeof yellow
		) => lathe(hoop(r, wide, 0.004, 0, 0.001), { at: [x, deck + 0.001, z], ...look });

		const [loopLong, loopRound, loopZ] = [0.215, 0.255, -0.07];
		const onLoop = (x: number, z: number): [number, number] => {
			const from = Math.max(-loopLong, Math.min(loopLong, x));
			const far = Math.hypot(x - from, z - loopZ);
			return [from + ((x - from) / far) * loopRound, loopZ + ((z - loopZ) / far) * loopRound];
		};
		const leadIn = (x: number, z: number, r: number): StationPart => {
			const [toX, toZ] = onLoop(x, z);
			const far = Math.hypot(toX - x, toZ - z);
			return line([x + ((toX - x) / far) * r, z + ((toZ - z) / far) * r], [toX, toZ], yellow);
		};
		const landingZone = ([x, z, r]: Vec3): StationPart[] => {
			const facing = Math.atan2(onLoop(x, z)[1] - z, onLoop(x, z)[0] - x);
			const spot = (angle: number, out: number): [number, number] => [
				x + Math.cos(facing + angle) * out * r,
				z + Math.sin(facing + angle) * out * r
			];
			const size = r < 0.1 ? 1 : r < 0.18 ? 2 : 3;
			const lights = size * 4 + 4;
			return [
				lathe(rod(r * 1.1, -0.001, 0.001), {
					color: [0.017, 0.017, 0.019],
					skin: 'bare',
					at: [x, deck, z]
				}),
				circle(x, z, r, 0.009, paint),
				circle(x, z, r * 0.52, 0.007, yellow),
				...[0, 1, 2, 3].flatMap((i) => [
					line(spot(i * QUARTER, 0.64), spot(i * QUARTER, 0.95), paint, 0.008),
					line(spot(i * QUARTER, 0), spot(i * QUARTER, 0.2), yellow, 0.007)
				]),
				...Array.from({ length: size }, (_, i) =>
					line(
						spot(Math.PI - 0.13, 1.1 + (i * 0.018) / r),
						spot(Math.PI + 0.13, 1.1 + (i * 0.018) / r),
						paint,
						0.009
					)
				),
				...Array.from({ length: lights }, (_, i) => {
					const [lx, lz] = spot(((i + 0.5) / lights) * TAU, 1.07);
					return lamp(lx, lz, [0.12, 1, 0.3]);
				}),
				leadIn(x, z, r)
			];
		};

		const [left, right, back, front] = [0.485, 0.645, -0.57, -0.23];
		const middle = (left + right) / 2;
		const freightZone = [
			line([left, back], [left, front]),
			line([right, back], [right, front]),
			line([left, back], [right, back]),
			line([left, front], [right, front]),
			line([middle, back + 0.03], [middle, front - 0.03], yellow),
			line([middle - 0.035, front - 0.03], [middle + 0.035, front - 0.03], yellow, 0.009),
			...[0, 1, 2, 3, 4, 5, 6, 7].flatMap((i) =>
				[left, right].map((x) =>
					line(
						[x + (x < middle ? 0.004 : -0.004), back + 0.02 + i * 0.041],
						[x + (x < middle ? 0.026 : -0.026), back + 0.042 + i * 0.041],
						yellow,
						0.007
					)
				)
			),
			...[left - 0.013, right + 0.013].flatMap((x) =>
				spread(5, 0.08).map((z) => lamp(x, (back + front) / 2 + z, AMBER_NEON))
			)
		];
		const pumps: Vec3 = [0.66, deck, 0.06];

		return [
			lathe(tube(0.95, deck - 0.035, deck, 0.006), { color: ASPHALT }),
			lathe(hoop(0.985, 0.04, 0.034, deck - 0.01, 0.008), { color: CHROME, skin: 'bare' }),
			lathe(band(0.991, 0.02, 0.009, deck - 0.012), { color: BLUE_LIGHT, light: 'steady' }),
			lathe(hoop(0.955, 0.035, 0.035, deck - 0.05, 0.008), { color: 'accent', skin: 'bare' }),
			...shrunk(dinerBuilding(), 0.5, [0, deck, -0.07]),
			...shrunk(roadSign(), 0.56, [-0.72, deck, -0.42]),
			circle(0, 0, 0.915, 0.006, yellow),
			circle(0, 0, 0.9, 0.006, yellow),
			block([0.93, deck + 0.003, 0], [0.007, 0.006, 0.007], {
				color: [0.1, 0.3, 1],
				light: 'steady',
				around: 40
			}),
			...LANDING_ZONES.flatMap(landingZone),
			...freightZone,
			...[-1, 1].flatMap((side) => [
				line([-loopLong, loopZ + side * loopRound], [loopLong, loopZ + side * loopRound], yellow),
				lathe(hoop(loopRound + 0.003, 0.006, 0.004, 0, 0.001), {
					at: [side * loopLong, deck + 0.001, loopZ],
					arc: side > 0 ? [0, 0.5] : [0.5, 1],
					...yellow
				})
			]),
			...starCamper([0.52, deck + 0.003, 0.4], CAMPER_LONG, 1.95),
			// Lamps on tall poles, two to each.
			...LOT_LIGHTS.flatMap(([x, z]) => [
				block([x, deck + 0.09, z], [0.007, 0.18, 0.007], { color: CHROME, skin: 'bare' }),
				block([x, deck + 0.18, z], [0.085, 0.006, 0.008], { color: CHROME, skin: 'bare' }),
				...[-0.036, 0.036].map((side) =>
					block([x + side, deck + 0.178, z], [0.03, 0.009, 0.02], {
						color: WARM_LIGHT,
						light: 'steady'
					})
				)
			]),
			// Fuel pumps, under lit globes.
			block(add3(pumps, [0, 0.004, 0]), [0.13, 0.008, 0.2], { color: ENAMEL, skin: 'bare' }),
			...[-0.06, 0, 0.06].flatMap((z) => [
				block(add3(pumps, [0, 0.032, z]), [0.026, 0.05, 0.022], { color: 'accent', skin: 'bare' }),
				lathe(bead(0.012), {
					color: [0.75, 0.75, 0.66],
					light: 'steady',
					at: add3(pumps, [0, 0.067, z])
				})
			]),
			...dockPort(around(-0.95, 0.965, deck - 0.03), outward(-0.95), 0.03),
			...dockPort(around(Math.PI + 0.95, 0.965, deck - 0.03), outward(Math.PI + 0.95), 0.03),
			// Under the deck.
			lathe(
				[
					[0.93, deck - 0.066],
					[0.72, deck - 0.14],
					[0.4, deck - 0.2],
					[0, deck - 0.22]
				].reverse() as Profile,
				{ color: HULL, windows: 0.25 }
			),
			lathe(hoop(0.74, 0.04, 0.03, deck - 0.14, 0.008), { color: CHROME, skin: 'bare' }),
			lathe(tube(0.22, deck - 0.34, deck - 0.2, 0.03), { color: PANEL, windows: 0.4 }),
			...radiators(4, 0.2, deck - 0.28, { long: 0.24, tall: 0.12, offset: 0.5 }),
			...bottles(0, 0.22, deck - 0.27, { count: 3, size: 0.035, long: 0.13 }),
			beacon([0.975, deck + 0.004, 0], { around: 8 }),
			beacon([0, deck - 0.35, 0])
		].map((part: StationPart) => ({ ...part, spins: true }));
	}
});

/** Two framed solar panels on a short boom through `at`, side by side as seen from outside. */
function sidePanels(
	at: Vec3,
	angle: number,
	[long, tall]: [number, number],
	{ gap = 0.03, tilt = 0, spins }: { gap?: number; tilt?: number; spins?: boolean } = {}
): StationPart[] {
	const side: Vec3 = [Math.sin(angle), 0, Math.cos(angle)];
	const place = { turn: [tilt, angle + QUARTER, 0] as Vec3, spins };
	return [
		block(at, [gap * 2 + long * 2, 0.008, 0.008], { color: PANEL, ...place }),
		...[-1, 1].flatMap((way): StationPart[] => {
			const middle = add3(at, times3(side, way * (gap + long / 2)));
			return [
				block(middle, [long + 0.008, tall + 0.008, 0.005], { color: PANEL, ...place }),
				block(middle, [long, tall, 0.008], {
					color: SOLAR,
					skin: 'solar',
					gloss: 0.7,
					windows: 0,
					...place
				}),
				block(middle, [0.005, tall + 0.012, 0.012], { color: HULL, ...place }),
				block(add3(at, times3(side, way * gap * 0.7)), [0.016, 0.022, 0.022], {
					color: WHITE,
					...place
				})
			];
		})
	];
}

/** A relay of its own on a deck: a cabin, a dish looking outward, a mast, batteries and the panels that run it. */
function relayPost(
	angle: number,
	r: number,
	y: number,
	size: number,
	seed: number,
	spins?: boolean
): StationPart[] {
	const turn: Vec3 = [0, angle, 0];
	const out: Vec3 = [Math.cos(angle), 0, -Math.sin(angle)];
	const side: Vec3 = [Math.sin(angle), 0, Math.cos(angle)];
	const spot = (forward: number, up: number, aside = 0): Vec3 =>
		add3(
			add3(around(angle, r, y + up * size), times3(out, forward * size)),
			times3(side, aside * size)
		);
	const box = (
		[forward, up, aside]: Vec3,
		[deep, tall, wide]: Vec3,
		rest: Omit<Part<'block'>, 'kind' | 'at' | 'size'>
	) =>
		block(spot(forward, up, aside), [deep * size, tall * size, wide * size], {
			turn,
			spins,
			...rest
		});
	const dish = { at: spot(0.62, 0.62), turn: [1.15, angle + QUARTER, 0] as Vec3, spins };
	const bowl = size * (0.62 + 0.16 * scatter(seed));
	/** A spot on the dish: `across` from its middle, `share` of a turn around it, `deep` along where it looks. */
	const onDish = (share: number, across: number, deep: number): Vec3 => {
		const [x, z] = [Math.cos(share * TAU) * across, Math.sin(share * TAU) * across];
		const [sin, cos] = [Math.sin(dish.turn[0]), Math.cos(dish.turn[0])];
		const forward = deep * sin + z * cos;
		return add3(
			add3(dish.at, [0, deep * cos - z * sin, 0]),
			add3(times3(out, forward), times3(side, -x))
		);
	};
	return [
		box([0, 0, 0], [1.5, 0.1, 1.3], { color: PANEL }),
		box([0, 0.06, 0], [1.54, 0.03, 1.34], { color: YELLOW, hazard: true }),
		box([0, -0.16, 0], [1.1, 0.2, 0.3], { color: HULL }),
		box([-0.1, 0.38, 0], [0.7, 0.6, 0.8], { color: seed % 2 ? WHITE : HULL, windows: 0.7 }),
		box([-0.1, 0.7, 0], [0.76, 0.06, 0.86], { color: 'accent' }),
		box([-0.3, 0.8, 0.2], [0.22, 0.16, 0.3], { color: PANEL }),
		box([0.3, 0.42, 0.24], [0.1, 0.36, 0.22], { color: PANEL }),
		...[-1, 1].map((way) =>
			box([-0.05, 0.22, way * 0.53], [0.5, 0.26, 0.16], { color: way > 0 ? YELLOW_PRIMER : PANEL })
		),
		...[-1, 1].map((way) => box([0.7, 0.17, way * 0.6], [0.05, 0.22, 0.05], { color: WHITE })),
		box([0.7, 0.27, 0], [0.04, 0.03, 1.22], { color: WHITE }),
		// The mast and its crossbars.
		box([-0.42, 1.25, -0.2], [0.07, 1.3, 0.07], { color: PANEL }),
		...[0.95, 1.3, 1.6].map((up, i) =>
			box([-0.42, up, -0.2], [0.04, 0.04, 0.62 - i * 0.16], { color: WHITE })
		),
		box([-0.42, 1.95, -0.2], [0.09, 0.09, 0.09], { color: AMBER_LIGHT, light: 'blink' }),
		pipe(spot(0.25, 0.4), dish.at, size * 0.12, PANEL, { spins }),
		lathe(scaled(BOWL, bowl), { color: WHITE, smooth: true, skin: 'bare', ...dish }),
		...looseJoints(10, scaled(BOWL.slice(1, 5), bowl * 1.02).toReversed(), 0.01, {
			color: PANEL,
			...dish
		}),
		lathe(band(bowl, bowl * 0.04, bowl * 0.07, bowl * 0.45), { color: 'accent', ...dish }),
		// What holds the receiver in front of the dish.
		...[0, 1, 2].map((i) =>
			pipe(
				onDish(i / 3, bowl * 0.9, bowl * 0.4),
				onDish(i / 3, bowl * 0.06, bowl * 0.68),
				bowl * 0.035,
				PANEL,
				{ spins }
			)
		),
		lathe(tube(bowl * 0.2, -bowl * 0.2, bowl * 0.04, bowl * 0.04), { color: PANEL, ...dish }),
		lathe(tube(bowl * 0.09, bowl * 0.56, bowl * 0.72, bowl * 0.01), { color: PANEL, ...dish }),
		...sidePanels(spot(0, -0.72), angle, [size * 1.05, size * 0.86], {
			gap: size * 0.22,
			tilt: -0.3,
			spins
		}),
		box([0, -0.45, 0], [0.1, 0.6, 0.1], { color: PANEL }),
		// Braces under the deck, cables down to the panels, and what's on the roof and by the door.
		...[-1, 1].flatMap((way) => [
			pipe(spot(0.5, -0.06, way * 0.5), spot(0, -0.5, 0), size * 0.05, HULL, { spins }),
			pipe(spot(-0.5, -0.06, way * 0.5), spot(0, -0.5, 0), size * 0.05, HULL, { spins }),
			pipe(spot(-0.2, -0.06, way * 0.2), spot(0, -0.72, way * 0.3), size * 0.03, YELLOW, { spins })
		]),
		box([-0.02, 0.77, -0.14], [0.3, 0.08, 0.3], { color: HULL }),
		box([0.05, 0.79, 0.28], [0.14, 0.12, 0.14], { color: WHITE }),
		box([0.26, 0.28, -0.12], [0.02, 0.36, 0.2], { color: DARK }),
		box([0.27, 0.52, -0.12], [0.04, 0.04, 0.12], { color: WARM_LIGHT, light: 'steady' }),
		...[0.2, 0.35, 0.5].map((up) => box([-0.47, up, 0.1], [0.05, 0.03, 0.5], { color: PANEL })),
		box([-0.66, 0.2, 0.3], [0.2, 0.28, 0.3], { color: WHITE }),
		box([-0.66, 0.36, 0.3], [0.22, 0.03, 0.32], { color: 'accent' })
	];
}

/** A small relay that flies by itself beside the others. */
function relayBuoy(angle: number, r: number, y: number, size: number): StationPart[] {
	const at = around(angle, r, y);
	const place = { color: PANEL, at };
	return [
		lathe(tube(size * 0.3, -size * 0.5, size * 0.5, size * 0.08), { ...place, color: WHITE }),
		lathe(band(size * 0.33, size * 0.06, size * 0.14, size * 0.2), { ...place, color: 'accent' }),
		lathe(scaled(BOWL, size * 0.5), {
			color: WHITE,
			smooth: true,
			skin: 'bare',
			at: around(angle, r - size * 0.34, y),
			turn: [-QUARTER, angle + QUARTER, 0]
		}),
		block(add3(at, [0, size * 0.8, 0]), [size * 0.05, size * 0.7, size * 0.05], { color: PANEL }),
		block(add3(at, [0, size * 1.18, 0]), [size * 0.13, size * 0.13, size * 0.13], {
			color: AMBER_LIGHT,
			light: 'blink'
		}),
		...sidePanels(at, angle, [size * 1.1, size * 0.62], { gap: size * 0.36, tilt: -0.25 })
	];
}

/** A chain of sensor relays around one mast, each with panels of its own, under the lamp that started it. */
const BEACON = model({
	colors: colors([0.5, 0.2, 0.02], WARM_WINDOWS),
	detail: 46,
	wear: 0.3,
	counts: {
		relays: count('Relays on the ring', 2, 6, 8),
		outposts: count('Relays on booms', 0, 4, 6),
		panels: count('Solar panels on each wing', 0, 4, 5),
		buoys: count('Relays flying alongside', 0, 3, 6)
	},
	parts: ({ relays, outposts, panels, buoys }) => [
		truss([0, 0.02, 0], [1.5, 0.11, 24], HULL),
		...[-0.03, 0.03].map((x) =>
			pipe([x, -0.5, 0.055], [x, 0.66, 0.055], 0.012, x > 0 ? YELLOW : WHITE)
		),
		...[-0.3, -0.16, 0.16, 0.56].flatMap((y, i): StationPart[] => [
			block([0, y, 0], [0.17, 0.01, 0.17], { color: PANEL }),
			block([0, y + 0.007, 0], [0.172, 0.003, 0.172], { color: YELLOW }),
			block([i % 2 ? -0.05 : 0.05, y + 0.035, 0.06], [0.055, 0.05, 0.05], {
				color: i % 2 ? WHITE : HULL,
				windows: 0.7
			})
		]),

		// Conduits up the mast, junction boxes, and dishes and antennas under the lamp.
		...[-0.03, 0.03].map((z) => pipe([-0.058, -0.5, z], [-0.058, 0.66, z], 0.01, DARK)),
		...Array.from({ length: 9 }, (_, i) =>
			block(
				[i % 2 ? 0.055 : -0.055, -0.36 + i * 0.115, i % 3 ? 0.045 : -0.045],
				[0.03, 0.035, 0.03],
				{
					color: [HULL, WHITE, YELLOW_PRIMER][i % 3]
				}
			)
		),
		...[0.4, 2.5, 4.6].flatMap((angle, i): StationPart[] => {
			const at = around(angle, 0.1, 0.63);
			const turn: Vec3 = [1.25, angle + QUARTER, 0];
			return [
				pipe([0, 0.61, 0], at, 0.012, PANEL),
				lathe(scaled(BOWL, 0.05), { color: WHITE, smooth: true, skin: 'bare', at, turn }),
				lathe(tube(0.005, 0, 0.034, 0.001), { color: i ? PANEL : 'accent', sides: 6, at, turn })
			];
		}),
		...[1.4, 3.6, 5.6].map((angle, i) =>
			block(around(angle, 0.14, 0.83 + i * 0.01), [0.004, 0.13 + i * 0.02, 0.004], { color: WHITE })
		),

		// The lamp in its cage, with the beams that go around.
		lathe(tube(0.085, 0.69, 0.75, 0.012), { color: PANEL }),
		...fittings(6, 0.085, [0.69, 0.74], { deep: 0.02, size: [0.03, 0.03], seed: 4 }),
		lathe(band(0.15, 0.06, 0.008, 0.765), { color: PANEL }),
		...railing(0.149, 0.768, 16),
		lathe(tube(0.1, 0.77, 0.79, 0.006), { color: 'accent' }),
		lathe(ball(0.075, 0.865), { color: WARM_LIGHT, light: 'steady', smooth: true }),
		block([0.096, 0.865, 0], [0.008, 0.16, 0.008], { color: PANEL, around: 8 }),
		lathe(band(0.101, 0.008, 0.007, 0.865), { color: PANEL }),
		lathe(tube(0.108, 0.94, 0.96, 0.006), { color: 'accent' }),
		lathe(tube(0.05, 0.955, 0.99, 0.01), { color: PANEL }),
		...antennas([0.02, 0.985, 0], 0.16),
		block([0.19, 0.865, 0], [0.15, 0.022, 0.022], {
			color: AMBER_LIGHT,
			light: 'steady',
			mirror: true,
			spins: true
		}),

		// The ring that turns, with a relay at the end of every spoke.
		lathe(tube(0.1, 0.27, 0.43, 0.014), { color: WHITE, windows: 0.5, spins: true }),
		lathe(hoop(0.116, 0.03, 0.03, 0.35, 0.006), { color: 'accent', spins: true }),
		lathe(hoop(0.11, 0.03, 0.02, 0.26, 0.004), { color: YELLOW, hazard: true }),
		...fittings(8, 0.1, [0.28, 0.42], { deep: 0.02, size: [0.05, 0.04], seed: 3, spins: true }),
		lathe(hoop(0.5, 0.032, 0.036, 0.33, 0.007), { color: HULL, spins: true }),
		lathe(band(0.505, 0.008, 0.01, 0.33), { color: DARK, spins: true }),
		joints(relays * 4, hoop(0.506, 0.044, 0.046, 0.33, 0.006), 0.006, {
			color: PANEL,
			spins: true
		}),
		lathe(band(0.17, 0.07, 0.007, 0.425), { color: PANEL, spins: true }),
		...railing(0.169, 0.43, 16, { spins: true }),
		lathe(band(0.462, 0.012, 0.008, 0.353), { color: YELLOW, spins: true }),
		block([0.505, 0.307, 0], [0.02, 0.014, 0.03], {
			color: PANEL,
			around: relays * 3,
			spins: true
		}),
		...Array.from({ length: relays }, (_, i): StationPart[] => {
			const angle = (i / relays) * TAU;
			const half = angle + Math.PI / relays;
			return [
				...[-0.014, 0.014].map((y) =>
					pipe(around(angle, 0.09, 0.35 + y * 2), around(angle, 0.48, 0.33 + y), 0.01, PANEL, {
						spins: true
					})
				),
				...[0.18, 0.27, 0.36].map((r) =>
					block(around(angle, r, 0.343), [0.008, 0.05, 0.02], {
						color: HULL,
						turn: [0, angle, 0],
						spins: true
					})
				),
				pipe(around(angle, 0.09, 0.42), around(angle, 0.47, 0.35), 0.004, WHITE, { spins: true }),
				block(around(half, 0.49, 0.36), [0.04, 0.03, 0.07], {
					color: i % 2 ? WHITE : PANEL,
					turn: [0, half, 0],
					spins: true
				}),
				block(around(half, 0.51, 0.33), [0.012, 0.012, 0.03], {
					color: AMBER_LIGHT,
					light: 'chase',
					turn: [0, half, 0],
					spins: true
				}),
				block(around(half + 0.1, 0.485, 0.42), [0.004, 0.14, 0.004], { color: WHITE, spins: true }),
				block(around(half - 0.1, 0.485, 0.39), [0.004, 0.09, 0.004], { color: WHITE, spins: true }),
				...relayPost(angle, 0.5, 0.37, 0.088, i, true)
			];
		}).flat(),

		// Bigger relays that stay put, out on booms.
		...Array.from({ length: outposts }, (_, i): StationPart[] => {
			const angle = ((i + 0.5) / outposts) * TAU;
			const y = i % 2 ? -0.1 : 0;
			const out = 0.74;
			return [
				...[-1, 1].map((way) =>
					pipe(
						around(angle, 0.06, y - 0.02 + way * 0.03),
						around(angle, out, y - 0.02 + way * 0.012),
						0.013,
						PANEL
					)
				),
				...[0.2, 0.32, 0.44, 0.56].map((r) =>
					block(around(angle, r, y - 0.02), [0.01, 0.068 - r * 0.055, 0.018], {
						color: HULL,
						turn: [0, angle, 0]
					})
				),
				pipe([0, y + 0.2, 0], around(angle, out - 0.06, y), 0.004, WHITE),
				pipe([0, y - 0.2, 0], around(angle, out - 0.06, y - 0.04), 0.004, WHITE),
				...[0.3, 0.42, 0.54].map((r) =>
					block(around(angle, r, y + 0.012), [0.022, 0.009, 0.009], {
						color: AMBER_LIGHT,
						light: 'chase',
						turn: [0, angle, 0]
					})
				),
				...relayPost(angle, out, y, 0.13, i + 3)
			];
		}).flat(),

		// The wings that run all of it.
		...(panels
			? [0, Math.PI].flatMap((angle) => [
					...solarWing(angle, 0.13, -0.52, {
						segments: panels,
						panel: [0.19, 0.42],
						tilt: angle ? 0.25 : -0.25
					}),
					pipe([0, -0.2, 0], around(angle, 0.165 + panels * 0.2052, -0.5), 0.004, WHITE),
					pipe([0, -0.66, 0], around(angle, 0.165 + panels * 0.2052, -0.54), 0.004, WHITE),
					// A receiver at the tip of the wing.
					block(around(angle, 0.175 + panels * 0.2052, -0.52), [0.05, 0.05, 0.05], {
						color: WHITE
					}),
					block(around(angle, 0.175 + panels * 0.2052, -0.45), [0.006, 0.12, 0.006], {
						color: PANEL
					}),
					lathe(scaled(BOWL, 0.045), {
						color: WHITE,
						smooth: true,
						skin: 'bare',
						at: around(angle, 0.2 + panels * 0.2052, -0.53),
						turn: outward(angle)
					}),
					beacon(around(angle, 0.175 + panels * 0.2052, -0.385))
				])
			: []),
		lathe(tube(0.125, -0.64, -0.4, 0.02), { color: PANEL }),
		...[-0.61, -0.43].map((y) => lathe(band(0.134, 0.014, 0.02, y), { color: 'accent' })),
		piping(8, 0.128, [-0.6, -0.44], { color: HULL, thick: 0.014 }),
		...fittings(14, 0.125, [-0.59, -0.45], { deep: 0.03, size: [0.07, 0.05], seed: 9 }),
		...[-0.56, -0.52, -0.48].map((y) => lathe(band(0.131, 0.008, 0.006, y), { color: HULL })),
		lathe(band(0.15, 0.03, 0.007, -0.395), { color: PANEL }),
		...railing(0.149, -0.392, 16),

		// The keeper's cabin, and the batteries for when the star is out of sight.
		lathe(tube(0.15, -0.84, -0.65, 0.03), { color: WHITE, windows: 0.55 }),
		lathe(hoop(0.163, 0.03, 0.03, -0.745, 0.006), { color: 'accent' }),
		...fittings(12, 0.15, [-0.82, -0.67], { deep: 0.025, size: [0.06, 0.05], seed: 6 }),
		...[0.9, 2.25, 4.05, 5.4].flatMap((angle, i) =>
			bottles(angle, 0.155, -0.74, {
				count: 3,
				size: 0.02,
				long: 0.1,
				color: i % 2 ? WHITE : YELLOW
			})
		),
		lathe(band(0.19, 0.045, 0.007, -0.815), { color: PANEL }),
		...railing(0.189, -0.812, 20),
		...radiators(2, 0.15, -0.76, { long: 0.2, tall: 0.13, hot: true }),
		...dockPort([0, -0.85, 0], [Math.PI, 0, 0], 0.05),
		...antennas([0.1, -0.84, 0.05], 0.15, { up: -1, seed: 1 }),
		...trackingDish([-0.13, -0.3, 0.1], [1, -0.5, 0], 0.085, { angle: 1, seconds: 34 }),
		...trackingDish([0.13, -0.24, 0.08], [1.1, 0.6, 0], 0.07, {
			angle: -0.9,
			seconds: 27,
			phase: 0.4
		}),
		...radar([0, 0.58, 0.05], 0.085),

		// More of them keep pace outside, all in one slow circle.
		...moving(
			Array.from({ length: buoys }, (_, i) =>
				relayBuoy((i / buoys) * TAU + 0.5, 0.98, 0.1 + 0.16 * ((i % 3) - 1), 0.07)
			).flat(),
			{ kind: 'turn', at: MIDDLE, axis: [0.16, 1, 0], speed: -0.05 }
		)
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
	diner: DINER,
	wheel: WHEEL,
	relay: RELAY,
	refinery: REFINERY,
	starbase: STARBASE,
	drydock: DRYDOCK,
	gate: GATE,
	beacon: BEACON,
	'voyager-1': VOYAGER,
	'voyager-2': VOYAGER,
	'voyager-3': VOYAGER_3,
	orbiter: ORBITER
};
