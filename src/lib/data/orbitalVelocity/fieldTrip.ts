import type { ModelPart } from '$lib/types/orbitalVelocity';
import { blade, curve, skin, steps } from './parcel';
import { block, GLASS, lathe, MIRROR, pair, type ShipDesign } from './shipParts';
import { add, blend, minus, type Paint, type Point } from './solidParts';

type Span = [number, number];
type More = Parameters<typeof skin>[2];

const LIT = { light: 'steady' } as const;
const BOTH_LIT = { ...MIRROR, ...LIT };
const FINE = { ...MIRROR, closeUp: true };
const FINE_LIT = { ...FINE, ...LIT };

/** The saucer's outline from the nose back: y and half its width. */
const RIM = [
	[1, 0],
	[0.992, 0.012],
	[0.96, 0.04],
	[0.88, 0.1],
	[0.74, 0.18],
	[0.58, 0.243],
	[0.42, 0.283],
	[0.28, 0.3],
	[0.17, 0.296],
	[0.08, 0.268],
	[0.01, 0.215],
	[-0.05, 0.155],
	[-0.1, 0.1],
	[-0.14, 0.045],
	[-0.15, 0]
];

/** Where the bridge is. The saucer's tiers and plates are laid out around it. */
const CENTER = 0.3;

const EDGE = steps(200)
	.map((share) => curve(RIM, share))
	.map(([y, width]) => ({
		angle: Math.atan2(Math.max(0, width), y - CENTER),
		reach: Math.hypot(width, y - CENTER)
	}));

/** How far the saucer's edge is from the bridge, at an angle clockwise from the nose. */
function reach(angle: number): number {
	const turn = Math.abs(Math.atan2(Math.sin(angle), Math.cos(angle)));
	const found = EDGE.findIndex((spot) => spot.angle >= turn);
	const i = Math.max(1, found < 0 ? EDGE.length - 1 : found);
	const [a, b] = [EDGE[i - 1], EDGE[i]];
	const share = b.angle > a.angle ? (turn - a.angle) / (b.angle - a.angle) : 0;
	return blend(a.reach, b.reach, Math.max(0, Math.min(1, share)));
}

const RIM_HALF = 0.009;
const DOME = 0.042;
const BELLY = 0.034;

/** Raised decks that step up toward the bridge: the share of the way out each ends at, and its height. */
const TIERS: Span[] = [
	[0.86, 0.006],
	[0.7, 0.007],
	[0.54, 0.008],
	[0.4, 0.008],
	[0.26, 0.01]
];

/** Shares of the way out that follow the saucer's top closely, with one just inside and outside every step. */
const TOP_ROWS = [
	...steps(22).map((share) => share * 0.99),
	...TIERS.flatMap(([at]) => [at - 0.009, at + 0.009])
].sort((a, b) => a - b);

function smooth(from: number, to: number, value: number): number {
	const share = Math.max(0, Math.min(1, (value - from) / (to - from)));
	return share * share * (3 - 2 * share);
}

/** The height of the saucer's top at a share of the way from the bridge to the edge. */
const crown = (out: number) =>
	RIM_HALF +
	DOME * (1 - out ** 1.7) +
	TIERS.reduce((sum, [at, lift]) => sum + lift * (1 - smooth(at - 0.008, at + 0.008, out)), 0);

/** A spot on the saucer's top, `lift` above it: an angle clockwise from the nose and a share of the way out. */
function onSaucer(angle: number, out: number, lift = 0): Point {
	const r = reach(angle) * out;
	return [Math.sin(angle) * r, CENTER + Math.cos(angle) * r, crown(out) + lift];
}

function underSaucer(angle: number, out: number, lift = 0): Point {
	const r = reach(angle) * out;
	return [
		Math.sin(angle) * r,
		CENTER + Math.cos(angle) * r,
		-RIM_HALF - BELLY * (1 - out * out) - lift
	];
}

const AROUND = steps(192).map((share) => share * Math.PI * 2);

/** A piece lying on the saucer's top, between two shares of the way out and two angles. */
const deck = (
	color: Paint,
	[inner, outer]: Span,
	[from, to]: Span,
	lift: number,
	more: More = MIRROR,
	[rows, columns]: Span = [2, 6]
) =>
	skin(
		color,
		steps(rows).map((share) =>
			steps(columns).map((turn) =>
				onSaucer(blend(from, to, turn), blend(inner, outer, share), lift)
			)
		),
		more
	);

/** A row's numbers at a distance along a body. */
function rowAt(rows: number[][], y: number): number[] {
	const found = rows.findIndex(([at]) => at <= y);
	const i = Math.max(1, found < 0 ? rows.length - 1 : found);
	const share = (rows[i - 1][0] - y) / (rows[i - 1][0] - rows[i][0]);
	return curve(rows, (i - 1 + share) / (rows.length - 1));
}

const bent = (value: number, power: number) => Math.sign(value) * Math.abs(value) ** power;

/**
 * A spot on a body, `lift` above it. Each row is y, half its width, its top, its waist, its
 * underside, and how round it is (1) or boxy (0). The angle is 0 on the right at the waist, and
 * goes up and over.
 */
function onBody(rows: number[][], y: number, angle: number, lift = 0): Point {
	const [, width, top, waist, under, round] = rowAt(rows, y);
	const [c, s] = [Math.cos(angle), Math.sin(angle)];
	const tall = s < 0 ? waist - under : top - waist;
	return [(width + lift) * bent(c, round), y, waist + (tall + lift) * bent(s, round)];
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

const ends = (rows: number[][]): Span => [rows[0][0], rows[rows.length - 1][0]];

const upper = (color: Paint, rows: number[][], long: number, more?: More) =>
	patch(color, rows, ends(rows), [0, Math.PI], 0, more, [long, 20]);

const lower = (color: Paint, rows: number[][], long: number) =>
	patch(color, rows, ends(rows), [Math.PI, Math.PI * 2], 0, undefined, [long, 20]);

/** The hull that hangs under the back of the saucer and runs out into the tail. */
const HULL = [
	[0.2, 0.05, 0, -0.03, -0.06, 0.9],
	[0.1, 0.09, 0.015, -0.03, -0.095, 0.85],
	[0, 0.112, 0.03, -0.035, -0.115, 0.85],
	[-0.08, 0.108, 0.042, -0.035, -0.12, 0.85],
	[-0.15, 0.096, 0.044, -0.033, -0.115, 0.85],
	[-0.25, 0.077, 0.038, -0.028, -0.098, 0.85],
	[-0.36, 0.06, 0.029, -0.022, -0.076, 0.85],
	[-0.47, 0.044, 0.02, -0.016, -0.054, 0.9],
	[-0.57, 0.028, 0.011, -0.012, -0.034, 0.9],
	[-0.65, 0.013, 0.003, -0.009, -0.018, 1],
	[-0.7, 0.002, -0.004, -0.007, -0.01, 1]
];

/** How high the ship's top is on its middle line. */
function spineFoot(y: number): number {
	const out = y > CENTER ? (y - CENTER) / reach(0) : (CENTER - y) / reach(Math.PI);
	const [front, back] = ends(HULL);
	return Math.max(out <= 1 ? crown(out) : -1, y <= front && y >= back ? rowAt(HULL, y)[2] : -1);
}

/** A low body along the middle line, from rows of y, half its width and how far it stands up. */
const raised = (rows: number[][], round: number) =>
	rows.map(([y, width, rise]) => [y, width, spineFoot(y) + rise, spineFoot(y) - 0.03, 0, round]);

const CANOPY = raised(
	[
		[0.47, 0.003, 0.002],
		[0.435, 0.014, 0.008],
		[0.39, 0.024, 0.013],
		[0.34, 0.029, 0.015],
		[0.295, 0.028, 0.014],
		[0.265, 0.02, 0.009],
		[0.25, 0.01, 0.004]
	],
	0.75
);

const COAMING = raised(
	[
		[0.495, 0.004, 0.002],
		[0.44, 0.021, 0.005],
		[0.39, 0.032, 0.007],
		[0.34, 0.038, 0.008],
		[0.295, 0.037, 0.008],
		[0.26, 0.029, 0.006],
		[0.238, 0.014, 0.003]
	],
	0.7
);

/** The dark hollow the bridge sits in. */
const WELL = raised(
	[
		[0.57, 0.004, 0.001],
		[0.48, 0.03, 0.003],
		[0.4, 0.05, 0.004],
		[0.33, 0.058, 0.004],
		[0.27, 0.056, 0.004],
		[0.22, 0.045, 0.003],
		[0.19, 0.03, 0.002]
	],
	0.7
);

const SPINE = raised(
	[
		[0.24, 0.03, 0.004],
		[0.16, 0.04, 0.009],
		[0.05, 0.044, 0.011],
		[-0.1, 0.042, 0.011],
		[-0.25, 0.035, 0.01],
		[-0.4, 0.025, 0.008],
		[-0.52, 0.015, 0.006],
		[-0.62, 0.006, 0.003]
	],
	0.75
);

/** A repeatable number from 0 to 1 for each seed. */
function scatter(seed: number): number {
	const value = Math.sin(seed * 127.1 + 3.7) * 43758.5453;
	return value - Math.floor(value);
}

/** The shade of a plate. The hull's own shows wherever there is none. */
function shade(seed: number): Paint | null {
	const roll = scatter(seed);
	return roll < 0.2 ? 'trim' : roll < 0.38 ? 'plating' : roll < 0.58 ? 'otherCrates' : null;
}

/** The decks between the tiers: how far out each is, the angles it covers and how many rings of plates it has. */
const ZONES: [Span, Span, number][] = [
	[[0.275, 0.385], [0.22, Math.PI - 0.42], 2],
	[[0.415, 0.525], [0.1, Math.PI - 0.36], 2],
	[[0.555, 0.685], [0.06, Math.PI - 0.3], 3],
	[[0.715, 0.845], [0.05, Math.PI - 0.27], 3],
	[[0.875, 0.925], [0.05, Math.PI - 0.4], 1]
];

/** Rings of hull plates: how far out each ring is, the angles it covers and how many plates wide it is. */
const PLATES = ZONES.flatMap(([[inner, outer], angles, rings]) =>
	Array.from({ length: rings }, (_, i): [Span, Span, number] => [
		[blend(inner, outer, i / rings) + 0.003, blend(inner, outer, (i + 1) / rings) - 0.003],
		angles,
		Math.round(blend(inner, outer, (i + 0.5) / rings) * 52)
	])
);

/** Plates one to three widths long in a few shades of the hull, with dark seams between them. */
function plates(): ModelPart[] {
	const parts: ModelPart[] = [];
	PLATES.forEach(([ring, [from, to], count], band) => {
		const step = (to - from) / count;
		for (let i = 0; i < count; ) {
			const wide = Math.min(count - i, 1 + Math.floor(scatter(band * 53 + i) * 3));
			const [start, end] = [from + step * i, from + step * (i + wide)];
			const color = shade(band * 31 + i + 0.5);
			if (color)
				parts.push(
					deck(color, ring, [start + 0.002, end - 0.002], 0.0015, MIRROR, [2, 3 * wide])
				);
			parts.push(deck('nozzles', ring, [end - 0.0015, end + 0.0015], 0.002, FINE, [2, 1]));
			i += wide;
		}
	});
	return parts;
}

/** Dark lines over the plates: rings between them, and spokes running out from the bridge. */
const seams = (): ModelPart[] => [
	...[0.33, 0.47, 0.598, 0.642, 0.758, 0.802].map((out) =>
		deck('nozzles', [out - 0.002, out + 0.002], [0.06, Math.PI - 0.36], 0.002, MIRROR, [1, 72])
	),
	...[0.34, 0.62, 0.9, 1.2, 1.5, 1.82, 2.14, 2.44].map((angle) =>
		deck('nozzles', [0.42, 0.92], [angle - 0.0025, angle + 0.0025], 0.0025, FINE, [30, 1])
	)
];

/** Rows of tiny lit cabin windows at the foot of each tier, which show how big the ship is. */
const cabinLights = (): ModelPart[] =>
	[0.872, 0.712, 0.552, 0.412].flatMap((out, row) => {
		const count = Math.round(out * 80);
		return steps(count).flatMap((share, i) => {
			const angle = 0.2 + share * 2.35;
			return scatter(row * 97 + i) < 0.5
				? [
						deck(
							'crates',
							[out, out + 0.007],
							[angle - 0.005, angle + 0.005],
							0.003,
							FINE_LIT,
							[1, 1]
						)
					]
				: [];
		});
	});

const WINDOWS: Span = [0.95, 2];

/** A band of dark windows along each side of the saucer's edge. */
function rimWindows(): ModelPart[] {
	const [from, to] = WINDOWS;
	const step = (to - from) / 8;
	return [
		deck('nozzles', [0.928, 0.99], [from - 0.02, to + 0.02], 0.002, MIRROR, [2, 24]),
		...Array.from({ length: 8 }, (_, i) =>
			deck(
				'glass',
				[0.938, 0.982],
				[from + step * i + 0.008, from + step * (i + 1) - 0.008],
				0.004,
				{ ...MIRROR, ...GLASS },
				[2, 3]
			)
		)
	];
}

/** Where a nacelle's middle line is: x and z. */
const NACELLE: Span = [0.39, 0.11];

/** A nacelle's radius at each y, from its tail to the tip of its cap. */
const POD: Span[] = [
	[-1, 0.006],
	[-0.97, 0.01],
	[-0.9, 0.016],
	[-0.8, 0.023],
	[-0.7, 0.03],
	[-0.6, 0.036],
	[-0.5, 0.0405],
	[-0.42, 0.042],
	[-0.33, 0.042],
	[-0.308, 0.039],
	[-0.292, 0.03],
	[-0.282, 0.017],
	[-0.277, 0.002]
];

function podRadius(y: number): number {
	const found = POD.findIndex(([at]) => at >= y);
	const i = Math.max(1, found < 0 ? POD.length - 1 : found);
	const [[from, a], [to, b]] = [POD[i - 1], POD[i]];
	return blend(a, b, (y - from) / (to - from));
}

const ALL_ROUND: Span = [0, Math.PI * 2];

/**
 * Part of the right nacelle's surface, which is wider than it is tall. The angle is 0 on its
 * outer side, and goes up and over.
 */
const pod = (
	color: Paint,
	[front, back]: Span,
	[from, to]: Span = ALL_ROUND,
	lift = 0,
	more: More = MIRROR
) =>
	skin(
		color,
		steps(Math.max(1, Math.round((front - back) * 40))).map((share) => {
			const y = blend(front, back, share);
			const r = podRadius(y) + lift;
			return steps(Math.max(2, Math.round((to - from) * 5))).map((turn): Point => {
				const angle = blend(from, to, turn);
				return [
					NACELLE[0] + Math.cos(angle) * r * 1.12,
					y,
					NACELLE[1] + Math.sin(angle) * r * 0.82
				];
			});
		}),
		more
	);

/** A long drive pod on each side: a lit cap, glowing coils behind it and a tail drawn out to a point. */
const nacelles = (): ModelPart[] => [
	pod('hull', [-0.277, -1]),
	pod('windows', [-0.33, -0.385], ALL_ROUND, 0.0008, BOTH_LIT),
	...[-0.338, -0.348, -0.358, -0.368, -0.378].map((y) =>
		pod('plating', [y + 0.0025, y - 0.0025], ALL_ROUND, 0.002)
	),
	pod('windows', [-0.3, -0.309], ALL_ROUND, 0.001, BOTH_LIT),
	pod('leftLight', [-0.2775, -0.299], ALL_ROUND, 0.001, BOTH_LIT),

	// A long bar of light down each shoulder, in a dark housing.
	...[0.62, Math.PI - 0.62].flatMap((middle) => [
		pod('nozzles', [-0.43, -0.95], [middle - 0.24, middle + 0.24], 0.001),
		pod('windows', [-0.445, -0.935], [middle - 0.11, middle + 0.11], 0.0022, BOTH_LIT)
	]),

	// Plates along the top between the bars, a dark keel, and seams around the tail.
	...[-0.44, -0.53, -0.61, -0.7, -0.78, -0.86].map((front, i) =>
		pod(
			shade(i * 7 + 2) ?? 'trim',
			[front, front - 0.075],
			[Math.PI / 2 - 0.28, Math.PI / 2 + 0.28],
			0.0012
		)
	),
	pod('plating', [-0.42, -0.9], [Math.PI * 1.5 - 0.4, Math.PI * 1.5 + 0.4], 0.001),
	...[-0.405, -0.48, -0.6, -0.72, -0.83, -0.92].map((y) =>
		pod('nozzles', [y + 0.0015, y - 0.0015], ALL_ROUND, 0.0008, FINE)
	),
	block('nozzles', [NACELLE[0], -0.997, NACELLE[1]], [0.014, 0.01, 0.01], {
		...MIRROR,
		round: true
	})
];

/** The front and back edges of the right pylon, from the hull out to the nacelle. */
const PYLON: { front: Point[]; back: Point[] } = {
	front: [
		[0.06, -0.04, 0],
		[0.13, -0.12, 0.02],
		[0.21, -0.235, 0.052],
		[0.29, -0.36, 0.085],
		[0.345, -0.44, 0.102],
		[0.372, -0.475, 0.108]
	],
	back: [
		[0.035, -0.4, 0],
		[0.11, -0.41, 0.022],
		[0.2, -0.45, 0.055],
		[0.285, -0.52, 0.086],
		[0.345, -0.585, 0.102],
		[0.372, -0.62, 0.108]
	]
};

const pylonThick = (share: number) => blend(0.018, 0.007, share);

/** A panel set into both faces of the pylons, between two shares of their span and of the way back. */
function inlay(
	color: Paint,
	[inner, outer]: Span,
	[fore, aft]: Span,
	lift = 0.001,
	more: More = MIRROR
): ModelPart {
	const edge = (chord: number) =>
		steps(10).map((share): Point => {
			const span = blend(inner, outer, share);
			const front = curve(PYLON.front, span);
			return add(front, minus(curve(PYLON.back, span), front), chord);
		});
	return skin(
		color,
		blade(edge(fore), edge(aft), (share) => pylonThick(blend(inner, outer, share)) + lift, 8),
		more
	);
}

/** A thin pylon sweeping out, back and up from the hull to each nacelle. */
const pylons = (): ModelPart[] => [
	skin('hull', blade(PYLON.front, PYLON.back, pylonThick, 40), MIRROR),
	inlay('trim', [0.08, 0.3], [0.08, 0.4]),
	inlay('otherCrates', [0.34, 0.6], [0.5, 0.92]),
	inlay('plating', [0.06, 0.95], [0.43, 0.47]),
	inlay('trim', [0.66, 0.93], [0.1, 0.4]),
	...[0.32, 0.63].map((span) =>
		inlay('nozzles', [span - 0.005, span + 0.005], [0.05, 0.95], 0.0015, FINE)
	)
];

export const FIELD_TRIP: ShipDesign = {
	id: 'field-trip',
	name: 'Field Trip',
	maker: 'nightjar',
	tier: 5,
	special: true,
	description:
		'A survey prototype that left its yard before anyone was cleared to fly it. It turns up a long way from anywhere, going very fast, and its crew is never in class.',
	model: {
		colors: {
			hull: [0.09, 0.087, 0.092],
			trim: [0.118, 0.114, 0.12],
			plating: [0.062, 0.06, 0.066],
			otherCrates: [0.105, 0.094, 0.092],
			nozzles: [0.03, 0.03, 0.035],
			glass: [0.01, 0.025, 0.06],
			windows: [0.1, 0.55, 1],
			crates: [0.85, 0.93, 1],
			leftLight: [1, 0.03, 0.02]
		},
		details: {},
		build: () => ({
			parts: [
				skin('hull', [
					...TOP_ROWS.map((out) => AROUND.map((angle) => onSaucer(angle, out))),
					...[0.004, -0.004].map((z) =>
						AROUND.map((angle): Point => {
							const [x, y] = onSaucer(angle, 1);
							return [x, y, z];
						})
					),
					...[0.99, 0.9, 0.75, 0.55, 0.3, 0].map((out) =>
						AROUND.map((angle) => underSaucer(angle, out))
					)
				]),
				skin(
					'plating',
					[0.62, 0.5].map((out) => AROUND.map((angle) => underSaucer(angle, out, 0.003)))
				),

				upper('hull', HULL, 28),
				lower('hull', HULL, 28),
				...[-0.17, -0.25, -0.33, -0.41, -0.49, -0.57].map((front, i) =>
					patch(
						shade(i * 11 + 5) ?? 'plating',
						HULL,
						[front, front - 0.07],
						[0.3, 0.95],
						0.0012,
						MIRROR,
						[3, 4]
					)
				),
				...pylons(),
				...nacelles(),

				...plates(),
				...seams(),
				...cabinLights(),
				...rimWindows(),

				// A darker edge all the way around, a blue dish under the bow of the hull, and a red
				// glow at the back of the saucer on each side.
				deck('plating', [0.968, 0.996], [0, Math.PI], 0.0012, MIRROR, [2, 72]),
				patch(
					'windows',
					HULL,
					[0.185, 0.1],
					[Math.PI * 1.5 - 0.45, Math.PI * 1.5 + 0.45],
					0.002,
					LIT,
					[4, 6]
				),
				deck('leftLight', [0.95, 0.972], [2.58, 2.72], 0.003, BOTH_LIT, [1, 4]),

				// A strip of white light around the bow, and running lights on the outer tier.
				deck('crates', [0.942, 0.96], [0.06, 0.78], 0.004, BOTH_LIT, [2, 16]),
				...[0.5, 1.1, 1.7, 2.3].map((angle) =>
					deck('crates', [0.87, 0.884], [angle - 0.012, angle + 0.012], 0.005, BOTH_LIT, [1, 1])
				),

				// The bridge: a pointed pane of dark glass in a frame, sitting in a dark hollow.
				upper('nozzles', WELL, 12),
				upper('trim', COAMING, 10),
				upper('glass', CANOPY, 10, GLASS),
				...[0.4, 0.345, 0.29].map((y) =>
					patch(
						'trim',
						CANOPY,
						[y + 0.003, y - 0.003],
						[0.12, Math.PI - 0.12],
						0.0015,
						{ closeUp: true },
						[1, 10]
					)
				),
				patch(
					'trim',
					CANOPY,
					[0.455, 0.26],
					[Math.PI / 2 - 0.07, Math.PI / 2 + 0.07],
					0.0015,
					undefined,
					[8, 2]
				),

				// The spine runs from the bridge to the tail, with a dark channel of lights down it.
				upper('hull', SPINE, 18),
				patch(
					'nozzles',
					SPINE,
					[0.18, -0.54],
					[Math.PI / 2 - 0.62, Math.PI / 2 + 0.62],
					0.0015,
					undefined,
					[16, 4]
				),
				...[0.08, 0, -0.08, -0.16, -0.24, -0.32, -0.4, -0.48].map((y) =>
					patch(
						'windows',
						SPINE,
						[y + 0.006, y - 0.006],
						[Math.PI / 2 - 0.42, Math.PI / 2 + 0.42],
						0.003,
						LIT,
						[1, 3]
					)
				)
			],
			engines: [-1, 1].map((side) => ({
				at: [side * NACELLE[0], -1, NACELLE[1]] as Point,
				radius: 0.008
			})),
			hardpoints: {
				guns: pair(0.07, 0.86, 0.016),
				turrets: [
					[0, -0.52, 0.026],
					[0, 0.68, 0.04],
					[0, -0.2, -0.13]
				],
				size: 0.042
			}
		})
	}
};
