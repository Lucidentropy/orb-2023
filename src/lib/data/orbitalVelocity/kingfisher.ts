import type { ModelPart } from '$lib/types/orbitalVelocity';
import { blade, curve, skin, steps, turned } from './parcel';
import {
	block,
	clutter,
	GLASS,
	lathe,
	MIRROR,
	pair,
	ROUND,
	sideLights,
	type ShipDesign
} from './shipParts';
import {
	add,
	beam,
	blend,
	both,
	cross,
	fine,
	fineBoth,
	minus,
	sheet,
	unit,
	type Paint,
	type Point
} from './solidParts';

type Span = [number, number];
type More = Parameters<typeof skin>[2];

/** The upper hull from the nose back: y, half its width, its top, its waist, and how round it is (1) or boxy (0). */
const HULL = [
	[0.95, 0.015, 0.002, -0.02, 1],
	[0.9, 0.031, 0.02, -0.02, 0.95],
	[0.8, 0.055, 0.042, -0.018, 0.9],
	[0.68, 0.083, 0.067, -0.015, 0.8],
	[0.55, 0.112, 0.092, -0.012, 0.75],
	[0.42, 0.136, 0.112, -0.01, 0.7],
	[0.25, 0.156, 0.13, -0.01, 0.66],
	[0.1, 0.168, 0.146, -0.01, 0.62],
	[-0.1, 0.176, 0.155, -0.01, 0.6],
	[-0.3, 0.178, 0.156, -0.01, 0.6],
	[-0.5, 0.172, 0.15, -0.01, 0.62],
	[-0.64, 0.155, 0.135, -0.01, 0.68],
	[-0.74, 0.13, 0.11, -0.01, 0.75],
	[-0.79, 0.1, 0.085, -0.005, 0.8]
];

/** The flat keel under it, which spreads into the wings: y, half its width, its middle, and how far it goes up and down. */
const KEEL = [
	[0.93, 0.02, -0.024, 0.006, 0.012],
	[0.8, 0.085, -0.02, 0.014, 0.03],
	[0.62, 0.142, -0.016, 0.018, 0.045],
	[0.4, 0.182, -0.014, 0.02, 0.06],
	[0.15, 0.217, -0.014, 0.022, 0.07],
	[-0.1, 0.25, -0.014, 0.024, 0.075],
	[-0.35, 0.275, -0.014, 0.024, 0.075],
	[-0.55, 0.265, -0.014, 0.024, 0.07],
	[-0.7, 0.22, -0.012, 0.022, 0.055],
	[-0.79, 0.16, -0.01, 0.018, 0.035]
];

/** The canopy, laid out like the hull. */
const CANOPY = [
	[0.54, 0.02, 0.09, 0.07, 0.9],
	[0.47, 0.058, 0.124, 0.08, 0.85],
	[0.36, 0.084, 0.17, 0.08, 0.75],
	[0.24, 0.095, 0.206, 0.08, 0.7],
	[0.14, 0.095, 0.22, 0.08, 0.7],
	[0.06, 0.09, 0.216, 0.08, 0.7]
];

/** The fairing the canopy runs into. */
const SPINE = [
	[0.085, 0.099, 0.228, 0.08, 0.68],
	[0, 0.097, 0.219, 0.08, 0.68],
	[-0.1, 0.084, 0.196, 0.08, 0.7],
	[-0.2, 0.06, 0.164, 0.08, 0.75],
	[-0.24, 0.035, 0.14, 0.08, 0.8]
];

/** A row's numbers at a distance along a shape. */
function rowAt(rows: number[][], y: number): number[] {
	const found = rows.findIndex(([at]) => at <= y);
	const i = Math.max(1, found < 0 ? rows.length - 1 : found);
	const share = (rows[i - 1][0] - y) / (rows[i - 1][0] - rows[i][0]);
	return curve(rows, (i - 1 + share) / (rows.length - 1));
}

const bent = (value: number, power: number) => Math.sign(value) * Math.abs(value) ** power;

/** A spot on a body, `lift` above it. The angle is 0 on the right at the waist, and goes up and over. */
function onBody(rows: number[][], y: number, angle: number, lift = 0): Point {
	const [, width, top, waist, round] = rowAt(rows, y);
	return [
		(width + lift) * bent(Math.cos(angle), round),
		y,
		waist + (top - waist + lift) * bent(Math.sin(angle), round)
	];
}

/** Part of a body's surface between two distances along it and two angles. */
const patch = (
	color: Paint,
	rows: number[][],
	[front, back]: Span,
	[from, to]: Span,
	lift = 0,
	more?: More,
	[long, round]: Span = [6, 6]
) =>
	skin(
		color,
		steps(long).map((share) =>
			steps(round).map((turn) =>
				onBody(rows, blend(front, back, share), blend(from, to, turn), lift)
			)
		),
		more
	);

const whole = (color: Paint, rows: number[][], long: number, more?: More) =>
	patch(color, rows, [rows[0][0], rows[rows.length - 1][0]], [0, Math.PI], 0, more, [long, 24]);

/** A hose through some points. */
function hose(points: Point[], r: number): ModelPart {
	return skin(
		'nozzles',
		steps(22).map((share) => {
			const at = curve(points, share);
			const along = unit(
				minus(curve(points, Math.min(1, share + 0.01)), curve(points, Math.max(0, share - 0.01)))
			);
			const side = unit(cross([0, 0, 1], along));
			const up = cross(along, side);
			return steps(8).map((turn) => {
				const angle = turn * Math.PI * 2;
				return add(add(at, side, Math.cos(angle) * r), up, Math.sin(angle) * r);
			});
		}),
		MIRROR
	);
}

/** The wing's front and back edges, from the hull out, and its thickness. */
const WING: { front: Point[]; back: Point[] } = {
	front: [
		[0.2, -0.08, -0.012],
		[0.6, -0.43, -0.018]
	],
	back: [
		[0.2, -0.7, -0.012],
		[0.6, -0.65, -0.018]
	]
};
const wingThick = (share: number) => blend(0.026, 0.013, share);

/** A panel on top of the wing, between two shares of its span and of the way to its back edge. */
const onWing = (color: Paint, [inner, outer]: Span, [fore, aft]: Span, lift: number) =>
	skin(
		color,
		steps(4).map((along) =>
			steps(4).map((turn): Point => {
				const span = blend(outer, inner, turn);
				const chord = blend(fore, aft, along);
				const at = add(
					curve(WING.front, span),
					minus(curve(WING.back, span), curve(WING.front, span)),
					chord
				);
				const height = wingThick(span) * Math.sqrt(1 - (2 * chord - 1) ** 2);
				return add(at, [0, 0, height + lift]);
			})
		),
		MIRROR
	);

/** A spot on the sloped armor between the hull and the wing. Shares go outward and back. */
const onSlope = (out: number, back: number, lift = 0): Point => [
	blend(0.2, 0.43, out),
	blend(-0.345 - 0.04 * out, -0.62, back),
	blend(0.112, 0.036, out) + lift
];
const slope = (
	color: Paint,
	[a, b]: Span,
	[c, d]: Span,
	lift: number,
	thick: number,
	more = both
) =>
	sheet(
		color,
		[onSlope(a, c, lift), onSlope(a, d, lift), onSlope(b, d, lift), onSlope(b, c, lift)],
		thick,
		more
	);

/** The main engines: a high pair and a smaller, low one. */
const ENGINES = [
	{ x: 0.128, z: 0.082, r: 0.092, back: -0.985 },
	{ x: 0.102, z: -0.092, r: 0.068, back: -0.92 }
];

/** A housing, a dark neck, and a wide ribbed drum with a hole at the back. */
function engine({ x, z, r, back }: (typeof ENGINES)[number]): ModelPart[] {
	const length = r * 1.9;
	const front = back + length;
	return [
		lathe(
			'hull',
			[x, z],
			[
				[front + 0.03, r * 0.66],
				[front + 0.05, r * 0.8],
				[front + 0.16, r * 0.8],
				[front + 0.27, r * 0.58],
				[front + 0.35, r * 0.1]
			],
			MIRROR
		),
		lathe(
			'nozzles',
			[x, z],
			[
				[front - 0.01, r * 0.72],
				[front + 0.012, r * 0.54],
				[front + 0.024, r * 0.62],
				[front + 0.036, r * 0.54]
			],
			MIRROR
		),
		block('plating', [x, back + length / 2, z], [r * 1.8, length, r * 1.8], {
			...MIRROR,
			...ROUND,
			segments: 32,
			hollow: 0.86
		}),
		...[
			[back + r * 0.1, 0.96],
			[back + r * 0.42, 0.91],
			[front - r * 0.12, 0.93]
		].map(
			([y, share]): ModelPart => ({
				color: 'trim',
				ring: r * share,
				at: [x, y, z],
				tube: [r * 0.12, r * 0.13],
				mirror: true
			})
		),
		...Array.from({ length: 10 }, (_, i) => {
			const angle = ((i + 0.5) / 10) * Math.PI * 2;
			const [c, s] = [Math.cos(angle) * r * 0.92, Math.sin(angle) * r * 0.92];
			return beam(
				'trim',
				[x + c, back + r * 0.5, z + s],
				[x + c, front - r * 0.2, z + s],
				r * 0.06,
				undefined,
				fineBoth
			);
		})
	];
}

/** Where the small craft at the end of each wing sits. */
const POD: Span = [0.6, 0.012];

const pod = (): ModelPart[] => [
	lathe(
		'hull',
		POD,
		[
			[-0.62, 0.028],
			[-0.58, 0.038],
			[-0.48, 0.047],
			[-0.39, 0.043],
			[-0.31, 0.027],
			[-0.27, 0.01],
			[-0.265, 0]
		],
		MIRROR
	),
	lathe(
		'glass',
		[POD[0], POD[1] + 0.022],
		[
			[-0.5, 0],
			[-0.485, 0.016],
			[-0.45, 0.03],
			[-0.4, 0.034],
			[-0.35, 0.024],
			[-0.315, 0]
		],
		{ ...MIRROR, ...GLASS }
	),
	{
		color: 'hull',
		ring: 0.034,
		at: [POD[0], -0.415, POD[1] + 0.022],
		tube: [0.006, 0.008],
		mirror: true
	},
	lathe(
		'otherCrates',
		POD,
		[
			[-0.665, 0.044],
			[-0.655, 0.045],
			[-0.6, 0.028]
		],
		MIRROR
	),
	block('nozzles', [POD[0], -0.668, POD[1]], [0.08, 0.02, 0.08], {
		...MIRROR,
		...ROUND,
		segments: 24,
		hollow: 0.86
	}),
	...[-0.042, 0.042].flatMap((dx) => [
		lathe(
			'trim',
			[POD[0] + dx, -0.012],
			[
				[-0.42, 0.011],
				[-0.32, 0.011],
				[-0.31, 0.006],
				[-0.23, 0.006]
			],
			MIRROR
		),
		lathe(
			'crates',
			[POD[0] + dx, -0.012],
			[
				[-0.235, 0.0095],
				[-0.2, 0.0085],
				[-0.195, 0.004]
			],
			MIRROR
		)
	]),
	skin(
		'faction',
		blade(
			[
				[0.625, -0.44, 0.004],
				[0.715, -0.555, -0.012]
			],
			[
				[0.625, -0.6, 0.004],
				[0.715, -0.635, -0.012]
			],
			() => 0.007,
			4
		),
		MIRROR
	)
];

const canards = (): ModelPart[] => [
	skin(
		'hull',
		blade(
			[
				[0.08, 0.7, 0.018],
				[0.25, 0.625, 0.026]
			],
			[
				[0.08, 0.535, 0.018],
				[0.25, 0.53, 0.026]
			],
			(share) => blend(0.016, 0.01, share),
			6
		),
		MIRROR
	),
	skin(
		'faction',
		blade(
			[
				[0.25, 0.626, 0.026],
				[0.295, 0.585, 0.034]
			],
			[
				[0.25, 0.529, 0.026],
				[0.295, 0.515, 0.034]
			],
			(share) => blend(0.0105, 0.004, share),
			4
		),
		MIRROR
	),
	...[0.165, 0.222].flatMap((x) => [
		lathe(
			'plating',
			[x, 0.002],
			[
				[0.505, 0.01],
				[0.52, 0.015],
				[0.64, 0.015],
				[0.65, 0.009],
				[0.7, 0.009]
			],
			MIRROR
		),
		lathe(
			'crates',
			[x, 0.002],
			[
				[0.695, 0.0125],
				[0.728, 0.011],
				[0.734, 0.005]
			],
			MIRROR
		)
	])
];

/** The rocket on a pylon over each wing. */
const ROCKET: Span = [0.335, 0.158];

const rocket = (): ModelPart[] => [
	beam('plating', [0.325, -0.47, 0.06], [ROCKET[0], -0.47, ROCKET[1]], 0.03, 0.016, both, 0.4),
	lathe(
		'otherCrates',
		ROCKET,
		[
			[-0.63, 0.013],
			[-0.6, 0.02],
			[-0.52, 0.03],
			[-0.43, 0.03],
			[-0.36, 0.021]
		],
		MIRROR
	),
	lathe(
		'crates',
		ROCKET,
		[
			[-0.36, 0.0215],
			[-0.32, 0.013],
			[-0.3, 0]
		],
		MIRROR
	),
	...[0, 1, 2, 3].map((i) => {
		const angle = ((i + 0.5) / 4) * Math.PI * 2;
		const at = (r: number, y: number): Point => [
			ROCKET[0] + Math.cos(angle) * r,
			y,
			ROCKET[1] + Math.sin(angle) * r
		];
		return sheet(
			'plating',
			[at(0.01, -0.57), at(0.044, -0.62), at(0.044, -0.65), at(0.01, -0.64)],
			0.005,
			both
		);
	})
];

/** Where the turret in the middle of the deck turns. */
const TABLE: Span = [0, -0.41];

/** A flat hoop lying on the deck, between two distances from its middle and two heights. */
const hoop = ([inner, outer]: Span, [low, high]: Span, more?: More) =>
	turned(
		'trim',
		TABLE,
		[
			[inner, low],
			[inner, high],
			[outer, high],
			[outer, low],
			[inner, low]
		],
		more
	);

/** An open bay framed by thick rails, with a turntable over the machinery in it. */
const bay = (): ModelPart[] => [
	block('nozzles', [0, -0.41, 0.153], [0.25, 0.38, 0.02]),
	...clutter(5, 16, [0.02, 0.085], [-0.56, -0.26], 0.16, 0.026),
	block('hull', [0.128, -0.41, 0.163], [0.042, 0.45, 0.056], { ...MIRROR, bevel: 0.014 }),
	...[-0.615, -0.205].map((y) =>
		block('hull', [0, y, 0.163], [0.24, 0.044, 0.054], { bevel: 0.013 })
	),
	...[-0.54, -0.47, -0.35, -0.28].map((y) =>
		block('plating', [0.128, y, 0.1905], [0.022, 0.03, 0.003], fineBoth)
	),
	hoop([0.086, 0.098], [0.196, 0.208]),
	hoop([0.063, 0.069], [0.204, 0.211], fine),
	...Array.from({ length: 8 }, (_, i) => {
		const angle = (i / 8) * Math.PI * 2;
		const at = (r: number, z: number): Point => [
			TABLE[0] + Math.cos(angle) * r,
			TABLE[1] + Math.sin(angle) * r,
			z
		];
		return beam('trim', at(0.03, 0.212), at(0.09, 0.202), 0.005);
	}),
	turned('plating', TABLE, [
		[0, 0.226],
		[0.03, 0.225],
		[0.04, 0.216],
		[0.045, 0.196],
		[0.05, 0.155]
	])
];

/** The gun mounts behind the cockpit. */
const MOUNT: Span = [0.112, -0.07];

/** The gun mounts, the intakes beside them and the hoses that run back into the hull. */
const shoulders = (): ModelPart[] => [
	lathe(
		'plating',
		[MOUNT[0], 0.155],
		[
			[-0.19, 0.012],
			[-0.17, 0.034],
			[-0.12, 0.042],
			[0, 0.042],
			[0.03, 0.036],
			[0.035, 0.026]
		],
		MIRROR
	),
	...[-0.13, -0.01].map(
		(y): ModelPart => ({
			color: 'trim',
			ring: 0.042,
			at: [MOUNT[0], y, 0.155],
			tube: [0.006, 0.012],
			mirror: true
		})
	),
	turned(
		'nozzles',
		MOUNT,
		[
			[0, 0.208],
			[0.022, 0.207],
			[0.027, 0.202],
			[0.029, 0.18]
		],
		MIRROR
	),
	block('hull', [0.192, 0.02, 0.05], [0.066, 0.24, 0.074], {
		...MIRROR,
		bevel: 0.016,
		front: [1.25, 1.2],
		hollow: 0.8,
		open: 'front'
	}),
	block('trim', [0.192, 0.135, 0.05], [0.09, 0.016, 0.096], {
		...MIRROR,
		bevel: 0.02,
		hollow: 0.8,
		open: 'front'
	}),
	...[-0.02, 0, 0.02].map((dz) =>
		block('plating', [0.192, 0.124, 0.05 + dz], [0.07, 0.012, 0.005], fineBoth)
	),
	hose(
		[
			[0.185, -0.08, 0.062],
			[0.25, -0.125, 0.088],
			[0.272, -0.205, 0.084],
			[0.235, -0.285, 0.092],
			[0.13, -0.32, 0.1]
		],
		0.014
	),
	hose(
		[
			[0.185, -0.07, 0.044],
			[0.27, -0.115, 0.05],
			[0.305, -0.205, 0.046],
			[0.26, -0.305, 0.056],
			[0.14, -0.355, 0.07]
		],
		0.014
	)
];

const cockpit = (): ModelPart[] => {
	const arch = (y: number, wide: number) =>
		patch('hull', CANOPY, [y + wide, y - wide], [0, Math.PI], 0.005, undefined, [2, 24]);
	return [
		whole('glass', CANOPY, 18, GLASS),
		arch(0.385, 0.006),
		arch(0.235, 0.006),
		arch(0.085, 0.016),
		patch('hull', CANOPY, [0.52, 0.08], [0, 0.42], 0.005, MIRROR, [14, 5]),
		patch('hull', CANOPY, [0.52, 0.08], [1.48, Math.PI - 1.48], 0.005, undefined, [14, 2]),
		whole('hull', SPINE, 12),
		patch('crates', SPINE, [0.055, 0.035], [0.3, Math.PI - 0.3], 0.003, undefined, [2, 20])
	];
};

const fuselage = (): ModelPart[] => [
	whole('hull', HULL, 44),
	skin(
		'otherCrates',
		steps(36).map((share) => {
			const [y, width, middle, up, down] = curve(KEEL, share);
			return steps(28).map((turn): Point => {
				const angle = turn * Math.PI * 2;
				const rise = Math.sin(angle);
				return [
					width * bent(Math.cos(angle), 1.25),
					y,
					middle + (rise > 0 ? up : down) * bent(rise, 1.1)
				];
			});
		})
	),
	lathe(
		'nozzles',
		[0, -0.01],
		[
			[0.935, 0.017],
			[0.965, 0.011],
			[0.97, 0.006],
			[0.998, 0.004],
			[1, 0]
		]
	),
	block('nozzles', [0, -0.775, 0.04], [0.19, 0.04, 0.09], { bevel: 0.02 }),

	// A line of orange along the waist, and seams and hatches over the nose.
	patch('crates', HULL, [0.88, -0.05], [0.16, 0.34], 0.003, MIRROR, [22, 3]),
	...[0.86, 0.7, 0.55].map((y) =>
		patch('nozzles', HULL, [y + 0.002, y - 0.002], [0.05, Math.PI - 0.05], 0.0015, fine, [1, 20])
	),
	...[0.83, 0.815, 0.8, 0.785].map((y) =>
		patch('nozzles', HULL, [y + 0.0045, y - 0.0045], [0.95, Math.PI - 0.95], 0.004, fine, [1, 8])
	),
	patch('plating', HULL, [0.735, 0.565], [0.85, 1.12], 0.007, MIRROR, [8, 4]),
	turned(
		'glass',
		[0, 0.665],
		[
			[0, 0.084],
			[0.013, 0.082],
			[0.021, 0.076],
			[0.025, 0.06]
		],
		GLASS
	),
	patch('plating', HULL, [0.45, 0.36], [0.5, 0.78], 0.0035, MIRROR),
	patch('plating', HULL, [0.33, 0.24], [0.5, 0.78], 0.0035, MIRROR),
	patch('faction', HULL, [0.5, 0.47], [0.36, 0.95], 0.003, MIRROR),
	patch('plating', HULL, [-0.63, -0.72], [0.8, Math.PI - 0.8], 0.004, undefined, [4, 12])
];

const wings = (): ModelPart[] => [
	skin('otherCrates', blade(WING.front, WING.back, wingThick, 10), MIRROR),
	onWing('plating', [0.24, 0.86], [0.03, 0.12], 0.002),
	onWing('plating', [0.58, 0.88], [0.22, 0.52], 0.0015),
	onWing('hull', [0.61, 0.85], [0.26, 0.48], 0.003),
	onWing('nozzles', [0.18, 0.9], [0.8, 0.812], 0.002),
	onWing('nozzles', [0.55, 0.56], [0.14, 0.97], 0.002),

	slope('plating', [0.02, 0.96], [0.04, 0.97], -0.024, 0.036),
	slope('hull', [0, 1], [0, 1], 0, 0.018),
	slope('faction', [0.62, 0.74], [0.02, 0.98], 0.011, 0.005),
	...[0.14, 0.24, 0.34].map((back) =>
		slope('crates', [0.8, 0.94], [back, back + 0.05], 0.011, 0.005, fineBoth)
	),
	slope('plating', [0.08, 0.5], [0.72, 0.9], 0.011, 0.006),
	...rocket()
];

const tail = (): ModelPart[] => [
	skin(
		'hull',
		blade(
			[
				[0.125, -0.47, 0.11],
				[0.15, -0.62, 0.21],
				[0.18, -0.74, 0.32]
			],
			[
				[0.125, -0.79, 0.11],
				[0.15, -0.81, 0.21],
				[0.18, -0.865, 0.32]
			],
			(share) => blend(0.017, 0.009, share),
			12
		),
		MIRROR
	),
	skin(
		'faction',
		blade(
			[
				[0.18, -0.739, 0.32],
				[0.2, -0.805, 0.385]
			],
			[
				[0.18, -0.866, 0.32],
				[0.2, -0.9, 0.385]
			],
			(share) => blend(0.0095, 0.006, share),
			4
		),
		MIRROR
	),
	lathe(
		'otherCrates',
		[0.2, 0.388],
		[
			[-0.96, 0.004],
			[-0.94, 0.011],
			[-0.8, 0.011],
			[-0.76, 0]
		],
		MIRROR
	)
];

export const KINGFISHER: ShipDesign = {
	id: 'kingfisher',
	name: 'Kingfisher',
	maker: 'vey',
	tier: 4,
	special: true,
	description:
		'A long-nosed explorer with two more cockpits, one at the end of each wing. Whoever sits out there gets a gun, a small engine and a say in where it goes.',
	model: {
		colors: {
			hull: [0.012, 0.085, 0.2],
			plating: [0.045, 0.055, 0.075],
			crates: [0.62, 0.13, 0.02],
			otherCrates: [0.36, 0.37, 0.37]
		},
		details: {},
		build: () => ({
			parts: [
				...fuselage(),
				...cockpit(),
				...shoulders(),
				...bay(),
				...canards(),
				...wings(),
				...pod(),
				...ENGINES.flatMap(engine),
				...tail(),
				...sideLights(0.715, -0.6, -0.012, 0.3)
			],
			engines: [
				...ENGINES.flatMap(({ x, z, r, back }) =>
					pair(x, back + r * 0.5, z).map((at) => ({ at, radius: r * 0.78 }))
				),
				...pair(POD[0], -0.671, POD[1]).map((at) => ({ at, radius: 0.033 }))
			],
			hardpoints: {
				guns: [...pair(0.193, 0.6, 0.034), ...pair(POD[0], -0.3, 0.036)],
				turrets: [[...TABLE, 0.226], ...pair(...MOUNT, 0.208)]
			}
		})
	}
};
