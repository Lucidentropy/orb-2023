import type { ModelPart } from '$lib/types/orbitalVelocity';
import { capitalDrive, collar, director, exchanger, squadron, trunk } from './capitalParts';
import {
	block,
	bothSides,
	lathe,
	MIRROR,
	pair,
	plate,
	retroDrive,
	sideLights,
	type ShipDesign
} from './shipParts';
import {
	beam,
	blend,
	both,
	fine,
	fineBoth,
	solid,
	type More,
	type Paint,
	type Point
} from './solidParts';

type Span = [number, number];
/** A slice across the ship: its place along y, and an outline as x and z that goes around clockwise from the top. */
type Slice = [y: number, outline: Span[]];

const LIT = { light: 'steady' } as const;
const PORTS = { surface: 'ports' } as const;
const RADIATOR = { surface: 'radiator' } as const;
/** Smooth paint, as the crate colors are rough on solid parts. */
const SMOOTH = { surface: undefined };

/** Half the width of the trench that splits the head, and the height of the shell's lower rim. */
const TRENCH = 0.014;
const RIM_Z = -0.012;
/** The top of the jaw, below the lit gap under the shell. */
const JAW_Z = -0.036;

/** The head's right half: the edge of its flat top, the shoulder, and how far out the rim is. */
const HEAD: [y: number, top: Span, shoulder: Span, rim: number][] = [
	[0.34, [0.066, 0.092], [0.132, 0.056], 0.176],
	[0.46, [0.076, 0.099], [0.172, 0.057], 0.236],
	[0.58, [0.076, 0.096], [0.166, 0.054], 0.23],
	[0.7, [0.071, 0.085], [0.148, 0.046], 0.203],
	[0.81, [0.063, 0.069], [0.124, 0.037], 0.17],
	[0.9, [0.054, 0.05], [0.099, 0.025], 0.136],
	[0.965, [0.046, 0.031], [0.077, 0.011], 0.104]
];
const SHELL: Slice[] = HEAD.map(([y, top, shoulder, rim]) => [
	y,
	[
		[TRENCH, top[1]],
		top,
		shoulder,
		[rim, RIM_Z],
		[rim - 0.012, RIM_Z - 0.005],
		[TRENCH, RIM_Z - 0.005]
	]
]);

/** The middle of a flight pod, and its ends. */
const POD = 0.337;
const POD_REAR = -0.43;
const POD_FORE = 0.37;
const POD_OUTLINE: Span[] = [
	[-0.044, 0.036],
	[0.014, 0.036],
	[0.07, 0.004],
	[0.07, -0.013],
	[0.044, -0.042],
	[-0.044, -0.042],
	[-0.056, -0.03],
	[-0.056, 0.022]
];
const podSlice = (y: number, wide = 1, top = 1): Slice => [
	y,
	POD_OUTLINE.map(([x, z]) => [POD + x * wide, z > 0 ? z * top : z])
];
const POD_SLICES = [POD_REAR, -0.27, -0.11, 0.05, 0.21, POD_FORE].map((y) => podSlice(y));

/** The armored top of the spine: its place along y, half its flat top and half its width. */
const SPINE: Slice[] = [
	[-0.44, 0.05, 0.075],
	[-0.31, 0.055, 0.083],
	[-0.18, 0.055, 0.083],
	[-0.05, 0.052, 0.08],
	[0.08, 0.052, 0.08],
	[0.21, 0.058, 0.086],
	[0.345, 0.062, 0.09]
].map(([y, top, side]) => [
	y,
	bothSides([
		[top, 0.098],
		[side, 0.076],
		[side, 0.062]
	])
]);

/** The armor that swells out from the spine between the pylons: its place along y, and how far it reaches. */
const FLANK: Slice[] = [
	[-0.43, 0.016],
	[-0.34, 0.045],
	[-0.2, 0.062],
	[-0.04, 0.066],
	[0.12, 0.06],
	[0.25, 0.04],
	[0.34, 0.016]
].map(([y, out]) => [
	y,
	[
		[0.07, 0.066],
		[0.07 + out * 0.6, 0.052],
		[0.07 + out, 0.02],
		[0.07 + out, -0.004],
		[0.07, -0.008]
	]
]);

/** Where the pylons cross to the pods, and the middle of each group of four turrets on the spine. */
const PYLONS = [0.25, -0.03, -0.31];
const BATTERIES = [0.09, -0.175];

/** The engine nacelles: a high pair close together, and a low pair further out. */
const NACELLES = [
	{ x: 0.124, z: 0.076, front: -0.4 },
	{ x: 0.222, z: -0.038, front: -0.47 }
];
const NACELLE_REAR = -0.87;

/** A many-sided outline that starts with the face on top. */
const around = (x: number, z: number, r: number, count = 12): Span[] =>
	Array.from({ length: count }, (_, i): Span => {
		const angle = Math.PI / 2 - ((i - 0.5) / count) * Math.PI * 2;
		return [x + r * Math.cos(angle), z + r * Math.sin(angle)];
	});

const nacelleSlices = ({ x, z, front }: (typeof NACELLES)[number]): Slice[] =>
	[
		[front, 0.016],
		[front - 0.03, 0.036],
		[front - 0.09, 0.051],
		[front - 0.18, 0.058],
		[-0.76, 0.058],
		[NACELLE_REAR, 0.053]
	].map(([y, r]) => [y, around(x, z, r)]);

/** A repeatable number from 0 to 1. */
const chance = (seed: number) => {
	const value = Math.sin(seed * 78.233 + 11.7) * 43758.5453;
	return value - Math.floor(value);
};

const cut = ([y, outline]: Slice): Point[] => outline.map(([x, z]) => [x, y, z]);

/** The outline of a hull anywhere along it, and on past its ends. */
function sliceAt(slices: Slice[], y: number): Span[] {
	const rising = slices[0][0] < slices[1][0];
	const found = slices.findIndex(([at]) => (rising ? at >= y : at <= y));
	const i = Math.max(1, found < 0 ? slices.length - 1 : found);
	const [[from, a], [to, b]] = [slices[i - 1], slices[i]];
	const share = (y - from) / (to - from);
	return a.map(([x, z], n) => [blend(x, b[n][0], share), blend(z, b[n][1], share)]);
}

/** A hull joined from its slices, with an open joint `gap` wide at each. */
function loft(color: Paint, slices: Slice[], gap = 0, more: More = {}): ModelPart[] {
	return slices.slice(1).map(([to], i) => {
		const from = slices[i][0];
		const inset = Math.sign(to - from) * (gap / 2);
		const [low, high] = [from + inset, to - inset].map((y) => cut([y, sliceAt(slices, y)]));
		return solid(color, low, high, more);
	});
}

/**
 * A flat piece lying on one face of a hull, `out` from it. Each corner is a place along y and a
 * share of the way across the face.
 */
function patch(
	color: Paint,
	slices: Slice[],
	face: number,
	corners: Span[],
	out: number,
	more: More = both,
	side = 1
) {
	const outline = (off: number) =>
		corners.map(([y, share]): Point => {
			const slice = sliceAt(slices, y);
			const [a, b] = [slice[face], slice[(face + 1) % slice.length]];
			const [dx, dz] = [b[0] - a[0], b[1] - a[1]];
			const length = Math.hypot(dx, dz) || 1;
			return [
				(a[0] + dx * share - (dz / length) * off) * side,
				y,
				a[1] + dz * share + (dx / length) * off
			];
		});
	return solid(color, outline(-0.003), outline(out), more);
}

/** The corners of a patch between two places along y and two shares across. */
const area = ([back, front]: Span, [from, to]: Span): Span[] => [
	[back, from],
	[front, from],
	[front, to],
	[back, to]
];

/** Armor plates of different lengths and thickness over one face of a hull, with gaps between them. */
function armor(slices: Slice[], face: number, rows: number, seed: number): ModelPart[] {
	return slices.slice(1).flatMap(([end], i) => {
		const [back, front] = [slices[i][0], end].sort((a, b) => a - b);
		const [from, to] = [back + 0.006, front - 0.006];
		return Array.from({ length: rows }, (_, row) => {
			const pick = (n: number) => chance(seed * 31 + i * 7.3 + row * 3.1 + n);
			const split = blend(from, to, 0.28 + 0.44 * pick(1));
			const lengths: Span[] = [
				[from, split - 0.0015],
				[split + 0.0015, to]
			];
			return lengths.map((along, n) =>
				patch(
					pick(n + 2) > 0.8 ? 'plating' : 'hull',
					slices,
					face,
					area(along, [(row + 0.05) / rows, (row + 0.95) / rows]),
					0.0012 + 0.0024 * pick(n + 4),
					fineBoth
				)
			);
		}).flat();
	});
}

/** An open bay in the side of the head, with frames and a row of windows inside. */
const bay = (back: number, front: number): ModelPart[] => [
	patch('plating', SHELL, 2, area([back - 0.008, front + 0.008], [0.2, 0.84]), 0.0042),
	patch('nozzles', SHELL, 2, area([back, front], [0.28, 0.76]), 0.005),
	patch('windows', SHELL, 2, area([back + 0.004, front - 0.004], [0.6, 0.72]), 0.0056, {
		...fineBoth,
		...PORTS
	}),
	...[0.18, 0.5, 0.82].map((share) => {
		const y = blend(back, front, share);
		return patch('trim', SHELL, 2, area([y - 0.004, y + 0.004], [0.28, 0.76]), 0.0068, fineBoth);
	})
];

/** One length of the trench down the middle of the head, lit from both walls. */
function trench([back, [, from]]: (typeof HEAD)[number], [front, [, to]]: (typeof HEAD)[number]) {
	const wall = (x: number): Point[] => [
		[x, back + 0.004, from - 0.0035],
		[x, front - 0.004, to - 0.0035],
		[x, front - 0.004, to - 0.0085],
		[x, back + 0.004, from - 0.0085]
	];
	return [
		solid('windows', wall(0.0105), wall(TRENCH + 0.001), { ...both, ...PORTS }),
		...[0.2, 0.5, 0.8].map((share) =>
			block(
				'plating',
				[0, blend(back, front, share), blend(from, to, share) - 0.01],
				[0.016, 0.012, 0.01],
				fine
			)
		),
		block('trim', [0, back + 0.002, from - 0.005], [0.03, 0.007, 0.007])
	];
}

/** Both halves of the head's shell over a dark core, with ridges stepping back along the cheeks. */
function head(): ModelPart[] {
	const core = HEAD.map(([y, top, shoulder, rim], i): Slice => {
		const inset = i === HEAD.length - 1 ? -0.006 : i ? 0 : 0.006;
		return [
			y + inset,
			bothSides([
				[top[0] - 0.006, top[1] - 0.012],
				[shoulder[0] - 0.007, shoulder[1] - 0.007],
				[rim - 0.01, RIM_Z - 0.002]
			])
		];
	});
	return [
		...loft('nozzles', core),
		...loft('hull', SHELL, 0.007, both),
		...[0, 1, 2].flatMap((face) => armor(SHELL, face, 2, face + 1)),
		...HEAD.slice(1).flatMap((next, i) => trench(HEAD[i], next)),

		...[0, 1].map((face) =>
			patch('faction', SHELL, face, area([0.832, 0.878], [0.03, 0.97]), 0.0044)
		),
		patch('faction', SHELL, 2, area([0.832, 0.878], [0.03, 0.3]), 0.0044),
		...Array.from({ length: 5 }, (_, i) => {
			const [y, share] = [0.79 - i * 0.017, 0.12 + i * 0.05];
			return patch(
				'plating',
				SHELL,
				1,
				[
					[y, share],
					[y + 0.007, share],
					[y - 0.029, 0.95],
					[y - 0.036, 0.95]
				],
				0.0062
			);
		}),
		...bay(0.6, 0.685),
		...bay(0.475, 0.55),
		...bay(0.355, 0.44),

		// The blunt nose: a grille between two lit ports, and launchers at the corners.
		plate(
			'plating',
			bothSides([
				[0.03, 0.984],
				[0.066, 0.968],
				[0.07, 0.94]
			]),
			[-0.03, 0.006]
		),
		block('nozzles', [0, 0.983, -0.012], [0.034, 0.008, 0.022], RADIATOR),
		block('windows', [0.026, 0.984, -0.008], [0.009, 0.006, 0.009], { ...MIRROR, ...LIT }),
		block('trim', [0, 0.982, 0.006], [0.06, 0.01, 0.005], { bevel: 0.0015 }),
		block('nozzles', [0.043, 0.976, -0.01], [0.012, 0.014, 0.014], {
			...MIRROR,
			hollow: 0.7,
			open: 'front'
		})
	];
}

/** Machinery and light in the gap under the shell, and the jaw below it. */
function jaw(): ModelPart[] {
	const inside = HEAD.map(
		([y, , , rim]): Slice => [
			y,
			bothSides([
				[rim - 0.022, RIM_Z],
				[rim - 0.022, JAW_Z - 0.004]
			])
		]
	);
	const rows = HEAD.slice(0, -1).map(
		([y, , , rim], i): Slice => [
			y,
			bothSides([
				[rim + (i ? 0.009 : 0), JAW_Z],
				[rim + (i ? 0.004 : -0.005), JAW_Z - 0.016],
				[rim * 0.56, -0.088 + i * 0.0055]
			])
		]
	);
	const [lastY, last] = rows[rows.length - 1];
	const chin: Slice = [lastY + 0.045, last.map(([x, z]) => [x * 0.55, blend(z, JAW_Z, 0.62)])];
	return [
		...loft('nozzles', inside),
		...loft('hull', [...rows, chin], 0.006),
		...HEAD.slice(1).flatMap(([front, , , narrow], i) => {
			const [back, , , wide] = HEAD[i];
			const at = (share: number, out: number, z: number): Point => [
				blend(wide, narrow, share) - 0.022 + out,
				blend(back, front, share),
				z
			];
			const lamp = (from: number, to: number, out: number) => [
				at(from, out, -0.02),
				at(to, out, -0.02),
				at(to, out, -0.029),
				at(from, out, -0.029)
			];
			return [
				...[0, 1, 2, 3].map((n) => {
					const [from, to] = [(n + 0.1) / 4, (n + 0.72) / 4];
					return solid('windows', lamp(from, to, 0), lamp(from, to, 0.003), {
						...both,
						...(n % 2 ? PORTS : LIT)
					});
				}),
				...[0.22, 0.47, 0.72, 0.97].map((share) =>
					beam(
						'plating',
						at(share, 0.009, RIM_Z),
						at(share, 0.009, JAW_Z),
						0.0035,
						0.0035,
						fineBoth
					)
				),
				// Lamps along the ledge, which show from above. The chin has none.
				...(i < HEAD.length - 2 ? [0, 1, 2, 3, 4, 5] : []).map((n) => {
					const [from, to] = [(n + 0.15) / 6, (n + 0.8) / 6];
					const strip = (z: number) => [
						at(from, 0.0235, z),
						at(to, 0.0235, z),
						at(to, 0.0275, z),
						at(from, 0.0275, z)
					];
					return solid('windows', strip(JAW_Z - 0.002), strip(JAW_Z + 0.0015), {
						...both,
						...LIT
					});
				}),
				beam('trim', at(0.02, 0.008, -0.033), at(0.98, 0.008, -0.033), 0.002, 0.002, fineBoth)
			];
		}),
		...[0.5, 0.66].map((y) => block('nozzles', [0.05, y, -0.08], [0.036, 0.07, 0.014], MIRROR)),
		block('plating', [0, 0.78, -0.068], [0.03, 0.09, 0.02], { bevel: 0.005 }),
		block('windows', [0, 0.822, -0.068], [0.014, 0.012, 0.012], LIT)
	];
}

/** The command deck across the back of the head, and domes over the joint behind it. */
function command(): ModelPart[] {
	const tier = (color: Paint, wide: number, [back, front]: Span, z: Span) =>
		plate(
			color,
			bothSides([
				[wide * 0.55, front],
				[wide, front - 0.02],
				[wide, back + 0.014],
				[wide * 0.7, back]
			]),
			z,
			{ top: 0.93 }
		);
	return [
		tier('plating', 0.062, [0.46, 0.585], [0.088, 0.106]),
		block('windows', [0, 0.577, 0.108], [0.05, 0.004, 0.005], PORTS),
		tier('hull', 0.05, [0.468, 0.568], [0.106, 0.119]),
		block('windows', [0, 0.561, 0.1205], [0.032, 0.006, 0.005], LIT),
		tier('plating', 0.03, [0.476, 0.55], [0.119, 0.129]),
		...director(0, 0.505, 0.137, 0.02),
		...[-0.012, 0.012].map((dy) =>
			block('trim', [0.058, 0.52 + dy, 0.106], [0.012, 0.007, 0.012], fineBoth)
		),
		...collar(0.036, 0.4, 0.099, 0.022),
		...exchanger(0.04, 0.63, 0.092, 0.034, 0.05)
	];
}

/** A disc behind the head with a ring around an orb, rays, and a bar on each side. */
function crest(y: number, z: number): ModelPart[] {
	return [
		plate('faction', around(0, y, 0.047, 24), [z - 0.004, z + 0.0035]),
		plate('hull', around(0, y, 0.041, 24), [z, z + 0.0045]),
		plate('trim', around(0, y, 0.02, 16), [z, z + 0.006]),
		plate('faction', around(0, y, 0.014, 16), [z, z + 0.0075]),
		block('trim', [0.029, y, z + 0.005], [0.011, 0.006, 0.003], MIRROR),
		...[45, 90, 135, 225, 270, 315].map((degrees) => {
			const angle = (degrees * Math.PI) / 180;
			const at = (r: number): Point => [Math.cos(angle) * r, y + Math.sin(angle) * r, z + 0.005];
			return beam('trim', at(0.027), at(0.038), 0.0026, 0.0008, fine);
		})
	];
}

/** The long armored spine, its machinery sides glowing red, and the platforms of the main batteries. */
function spine(): ModelPart[] {
	const body: Slice[] = [
		[-0.46, 1.05],
		[0.36, 1]
	].map(([y, wide]) => [
		y,
		bothSides([
			[0.07 * wide, 0.066],
			[0.078 * wide, 0],
			[0.072 * wide, -0.05],
			[0.05 * wide, -0.066]
		])
	]);
	const keel = [-0.42, 0.36].map(
		(y): Slice => [
			y,
			bothSides([
				[0.038, -0.06],
				[0.026, -0.082]
			])
		]
	);
	return [
		...loft('nozzles', body),
		...loft('plating', keel),
		...loft('hull', SPINE, 0.007),
		...armor(SPINE, 0, 2, 7),
		...loft('hull', FLANK, 0.006, both),
		...armor(FLANK, 0, 1, 8),
		...armor(FLANK, 1, 2, 9),

		block('crates', [0.08, -0.05, -0.027], [0.006, 0.74, 0.026], { ...MIRROR, ...SMOOTH }),
		block('crates', [0.0835, -0.05, -0.016], [0.004, 0.72, 0.003], { ...MIRROR, ...LIT }),
		...Array.from({ length: 19 }, (_, i) =>
			block(
				i % 3 ? 'plating' : 'hull',
				[0.084, -0.41 + i * 0.04, -0.028],
				[0.012, 0.009, 0.036],
				MIRROR
			)
		),
		...[-0.17, 0.11].map((y) =>
			beam('trim', [0.09, y - 0.08, -0.034], [0.09, y + 0.08, -0.034], 0.004, 0.004, fineBoth)
		),

		...crest(0.262, 0.1),
		...BATTERIES.flatMap((y) => [
			block('plating', [0, y, 0.1], [0.112, 0.13, 0.012], { bevel: 0.004 }),
			block('nozzles', [0, y, 0.1065], [0.008, 0.12, 0.004], fine),
			block('windows', [0.057, y, 0.1], [0.004, 0.11, 0.005], { ...fineBoth, ...PORTS })
		]),
		...collar(0, -0.04, 0.1, 0.03),
		...trunk(0.036, -0.04, 0.1, 0.026, 0.1),
		...exchanger(0, 0.175, 0.1, 0.07, 0.03),
		...exchanger(0.03, -0.35, 0.1, 0.034, 0.11),
		...collar(0, -0.267, 0.1, 0.022)
	];
}

/** An arched arm to the flight pods: two girders around a dark middle, with a grating on top. */
function pylon(y: number): ModelPart[] {
	const line: [x: number, z: number, wide: number][] = [
		[0.066, 0.062, 0.05],
		[0.158, 0.074, 0.041],
		[0.226, 0.056, 0.038],
		[0.302, 0.03, 0.042]
	];
	const arm = (color: Paint, share: number, [low, high]: Span, more: More = both, shift = 0) =>
		line.slice(1).map((next, i) => {
			const outline = ([x, z, wide]: (typeof line)[number]): Point[] => {
				const [half, at] = [wide * share, y + wide * shift];
				return [
					[x, at - half, z + high],
					[x, at + half, z + high],
					[x, at + half, z + low],
					[x, at - half, z + low]
				];
			};
			return solid(color, outline(line[i]), outline(next), more);
		});
	/** A place on the front or back of the arm. */
	const side = (s: number, share: number, out: number, up: number): Point => {
		const [[x, z, wide], [toX, toZ, toWide]] = [line[1], line[2]];
		return [
			blend(x, toX, share),
			y + s * (blend(wide, toWide, share) + out),
			blend(z, toZ, share) + up
		];
	};
	return [
		...arm('nozzles', 0.86, [-0.03, -0.002]),
		...[0.8, -0.8].flatMap((shift) => arm('hull', 0.2, [-0.034, 0.002], both, shift)),
		...arm('plating', 0.42, [-0.004, 0.001], { ...both, ...RADIATOR }),
		...line.slice(1).flatMap(([toX, toZ], i) => {
			const [x, z, wide] = line[i];
			return [0.06, 0.5, 0.94].map((share) =>
				block(
					'trim',
					[blend(x, toX, share), y, blend(z, toZ, share)],
					[0.007, wide * 1.3, 0.006],
					fineBoth
				)
			);
		}),
		...[-1, 1].map((s) => {
			const face = (out: number) => [
				side(s, 0.1, out, -0.012),
				side(s, 0.9, out, -0.012),
				side(s, 0.9, out, -0.018),
				side(s, 0.1, out, -0.018)
			];
			return solid('windows', face(-0.002), face(0.001), { ...fineBoth, ...PORTS });
		}),
		block('plating', [0.303, y, 0.026], [0.034, 0.096, 0.03], { ...MIRROR, bevel: 0.006 }),
		block('faction', [0.312, y, 0.0415], [0.01, 0.07, 0.003], fineBoth)
	];
}

/** Letters made of bars. Their sides go from 0 at the bottom left to 1 at the top right. */
const LETTERS: Record<string, [left: number, low: number, right: number, high: number][]> = {
	B: [
		[0, 0, 0.26, 1],
		[0.26, 0, 0.8, 0.18],
		[0.26, 0.41, 0.8, 0.59],
		[0.26, 0.82, 0.8, 1],
		[0.74, 0.12, 1, 0.45],
		[0.74, 0.55, 1, 0.88]
	],
	U: [
		[0, 0, 0.26, 1],
		[0.74, 0, 1, 1],
		[0.26, 0, 0.74, 0.18]
	],
	L: [
		[0, 0, 0.26, 1],
		[0.26, 0, 0.95, 0.18]
	],
	W: [
		[0, 0, 0.22, 1],
		[0.78, 0, 1, 1],
		[0.4, 0.18, 0.6, 0.7],
		[0.22, 0, 0.78, 0.18]
	],
	A: [
		[0, 0, 0.26, 1],
		[0.74, 0, 1, 1],
		[0.26, 0.82, 0.74, 1],
		[0.26, 0.36, 0.74, 0.54]
	],
	R: [
		[0, 0, 0.26, 1],
		[0.26, 0.82, 1, 1],
		[0.74, 0.56, 1, 0.82],
		[0.26, 0.38, 1, 0.56],
		[0.62, 0, 0.88, 0.38]
	],
	K: [
		[0, 0, 0.26, 1],
		[0.26, 0.4, 0.52, 0.6],
		[0.48, 0.56, 0.76, 0.8],
		[0.72, 0.76, 1, 1],
		[0.48, 0.2, 0.76, 0.44],
		[0.72, 0, 1, 0.24]
	]
};

/** The ship's name on the sloping side of one pod. It isn't mirrored, so it reads the right way around on both. */
function nameplate(name: string, from: number, side: number): ModelPart[] {
	const [wide, step] = [0.0165, 0.0218];
	const to = from + step * name.length - (step - wide);
	return [
		patch(
			'plating',
			POD_SLICES,
			1,
			area([from - 0.007, to + 0.007], [0.12, 0.88]),
			0.0044,
			{},
			side
		),
		...[...name].flatMap((letter, i) =>
			LETTERS[letter].map(([left, low, right, high]) => {
				const [a, b] = [left, right].map((share) => i * step + share * wide);
				const along: Span = side > 0 ? [from + a, from + b] : [to - b, to - a];
				const across: Span = [0.78 - 0.56 * high, 0.78 - 0.56 * low];
				return patch('trim', POD_SLICES, 1, area(along, across), 0.0062, fine, side);
			})
		)
	];
}

/** The open end of a flight pod, with the lit hangar inside. `end` is 1 at the front and -1 at the back. */
function mouth(y: number, end: 1 | -1, wide: number, z: number, tall: number): ModelPart[] {
	return [
		block('plating', [POD, y, z], [wide, 0.05, tall], {
			...MIRROR,
			hollow: 0.82,
			open: end > 0 ? 'front' : 'back'
		}),
		block('otherCrates', [POD, y - end * 0.006, z], [wide * 0.8, 0.004, tall * 0.8], {
			...MIRROR,
			...LIT
		}),
		...[-0.27, 0, 0.27].map((share) =>
			block(
				'windows',
				[POD + share * wide, y + end * 0.021, z - tall * 0.4],
				[0.004, 0.008, 0.003],
				{ ...fineBoth, ...LIT }
			)
		)
	];
}

/** A flight pod on each side: armor over a dark core, a hangar mouth at both ends and ribs along the lower edge. */
function pods(): ModelPart[] {
	const nose = [podSlice(POD_FORE), podSlice(0.41, 0.94, 0.86), podSlice(0.447, 0.8, 0.42)];
	const tail = [podSlice(POD_REAR), podSlice(-0.447, 0.88, 0.7)];
	const core = [POD_REAR + 0.01, POD_FORE - 0.01].map(
		(y): Slice => [y, POD_OUTLINE.map(([x, z]) => [POD + x * 0.93, z * 0.9])]
	);
	return [
		...loft('nozzles', core, 0, both),
		...loft('hull', POD_SLICES, 0.007, both),
		...loft('hull', nose, 0.003, both),
		...loft('hull', tail, 0.003, both),
		...armor(POD_SLICES, 0, 2, 4),
		...armor(POD_SLICES, 1, 2, 5),
		...mouth(0.458, 1, 0.09, -0.013, 0.05),
		...mouth(-0.458, -1, 0.096, -0.009, 0.054),

		patch('plating', nose, 0, area([0.413, 0.445], [0.2, 0.8]), 0.003),
		...[0.417, 0.424, 0.431, 0.438].map((y) =>
			patch('nozzles', nose, 0, area([y, y + 0.003], [0.28, 0.72]), 0.0042, fineBoth)
		),
		...[0, 1].map((face) =>
			patch('faction', POD_SLICES, face, area([0.346, 0.362], [0.02, 0.98]), 0.0046)
		),

		// Hangar windows and launch tubes along the outer side.
		block('nozzles', [POD + 0.069, -0.03, -0.0045], [0.006, 0.78, 0.014], MIRROR),
		...Array.from({ length: 10 }, (_, i) => -0.38 + i * 0.077).flatMap((y) => [
			block('windows', [POD + 0.0715, y - 0.014, -0.003], [0.003, 0.036, 0.006], {
				...MIRROR,
				...PORTS
			}),
			block('plating', [POD + 0.0715, y + 0.022, -0.0045], [0.008, 0.02, 0.015], MIRROR),
			block('nozzles', [POD + 0.0755, y + 0.022, -0.0045], [0.003, 0.011, 0.008], fineBoth)
		]),
		...Array.from({ length: 27 }, (_, i) => -0.415 + i * 0.029).map((y) =>
			patch('plating', POD_SLICES, 3, area([y, y + 0.012], [0, 1]), 0.005, fineBoth)
		),

		// A service trench along the roof, with fighters parked beside it.
		block('nozzles', [POD - 0.036, -0.03, 0.0365], [0.01, 0.74, 0.003], MIRROR),
		block('windows', [POD - 0.036, -0.03, 0.0375], [0.004, 0.72, 0.003], {
			...fineBoth,
			...PORTS
		}),
		...squadron(POD - 0.012, -0.175, 0.0395, 3, 0.05),
		...squadron(POD - 0.012, 0.1, 0.0395, 3, 0.05),
		...[1, -1].flatMap((side) => nameplate('BULWARK', 0.17, side))
	];
}

/** Tanks, bottles and pipes packed between the engines. */
function machinery(): ModelPart[] {
	const deck = 0.05;
	const pipe = (points: Point[], r: number, more: More = both) =>
		points.slice(1).map((point, i) => beam('trim', points[i], point, r, r, more));
	return [
		lathe(
			'hull',
			[0, deck + 0.02],
			[
				[-0.8, 0.012],
				[-0.79, 0.021],
				[-0.5, 0.021],
				[-0.475, 0.014],
				[-0.455, 0]
			]
		),
		...[-0.77, -0.69, -0.61, -0.53].map(
			(y): ModelPart => ({
				color: 'plating',
				ring: 0.0215,
				at: [0, y, deck + 0.02],
				tube: [0.006, 0.012]
			})
		),
		...[-0.6, -0.76].map((y) =>
			lathe(
				'trim',
				[0.042, deck + 0.014],
				[
					[y - 0.05, 0],
					[y - 0.045, 0.012],
					[y + 0.02, 0.0155],
					[y + 0.04, 0.012],
					[y + 0.05, 0.005],
					[y + 0.066, 0.005],
					[y + 0.07, 0]
				],
				MIRROR
			)
		),
		...pipe(
			[
				[0.06, -0.8, deck + 0.004],
				[0.06, -0.56, deck + 0.004],
				[0.034, -0.5, deck + 0.012],
				[0.034, -0.45, deck + 0.02]
			],
			0.005
		),
		...pipe(
			[
				[0.02, -0.68, deck + 0.036],
				[0.05, -0.68, deck + 0.036],
				[0.078, -0.68, deck + 0.02]
			],
			0.004,
			fineBoth
		),
		...pipe(
			[
				[0.02, -0.52, deck + 0.034],
				[0.056, -0.54, deck + 0.03],
				[0.078, -0.56, deck + 0.02]
			],
			0.004,
			fineBoth
		),
		...exchanger(0.052, -0.84, 0.052, 0.05, 0.05),
		...[-0.72, -0.64, -0.56].map((y) =>
			block('windows', [0.0625, y, deck + 0.013], [0.005, 0.02, 0.004], { ...fineBoth, ...PORTS })
		)
	];
}

/** An armored engine nacelle on each side, with ribs around its lower half and a hood over its nozzle. */
function nacelle(spot: (typeof NACELLES)[number], n: number): ModelPart[] {
	const { x, z, front } = spot;
	const slices = nacelleSlices(spot);
	const [body, tip] = [front - 0.18, slices.slice(1, 4)];
	const straight = [-0.76, blend(-0.76, body, 0.5), body].map(
		(y): Slice => [y, around(x, z, 0.058)]
	);
	const hood = (y: number, r: number): Point[] =>
		[-1.2, -0.8, -0.4, 0, 0.4, 0.8, 1.2].map((angle) => [
			x + Math.sin(angle) * r,
			y,
			z + Math.cos(angle) * r
		]);
	const band = (color: Paint, y: number, ring: number, tube: Span): ModelPart => ({
		color,
		ring,
		at: [x, y, z],
		tube,
		mirror: true
	});
	return [
		...loft('hull', slices, 0.005, both),
		...loft(
			'nozzles',
			[tip[1][0], -0.8].map((y): Slice => [y, around(x, z, 0.048)]),
			0,
			both
		),
		...[0, 1, 2, 10, 11].flatMap((face) => armor(straight, face, 1, 20 + n * 13 + face)),
		...[0, 2, 10].flatMap((face) => armor(tip, face, 1, 60 + n * 13 + face)),
		...Array.from(
			{ length: 11 },
			(_, i): ModelPart =>
				({
					...band('plating', -0.75 + ((body + 0.75) * i) / 10, 0.0585, [0.009, 0.01]),
					arc: [0.54, 1.02],
					closeUp: true
				}) as ModelPart
		),
		band('faction', -0.782, 0.0575, [0.006, 0.016]),
		band('plating', NACELLE_REAR, 0.053, [0.01, 0.022]),
		...[0, 1, 2, 3, 4, 5].map((i) => {
			const end = (y: number, low: number, high: number) => {
				const [under, over] = [hood(y, low), hood(y, high)];
				return [under[i], under[i + 1], over[i + 1], over[i]];
			};
			const reach = [-0.915, -0.94, -0.962][Math.min(i, 5 - i)];
			return solid('hull', end(-0.85, 0.055, 0.0625), end(reach, 0.054, 0.0585), both);
		}),
		block('windows', [x + 0.0555, blend(-0.7, body, 0.5), z + 0.012], [0.008, 0.12, 0.006], {
			...MIRROR,
			...PORTS
		}),
		...[0.3, 0.7].map((share) =>
			block('nozzles', [x, blend(-0.74, body, share), z + 0.0575], [0.02, 0.026, 0.006], {
				...MIRROR,
				...RADIATOR
			})
		)
	];
}

/** The engine block, and everything it carries. */
function stern(): ModelPart[] {
	const hold: Slice[] = [
		[-0.42, 0.62],
		[-0.5, 1],
		[-0.82, 1],
		[-0.88, 0.8]
	].map(([y, wide]) => [
		y,
		bothSides([
			[0.1 * wide, 0.052],
			[0.168 * wide, 0.012],
			[0.168 * wide, -0.034],
			[0.09 * wide, -0.074]
		])
	]);
	return [
		...loft('plating', hold, 0.004),
		block('nozzles', [0, -0.66, 0.0525], [0.13, 0.38, 0.006]),
		...[-0.56, -0.68, -0.8].map((y) =>
			block('nozzles', [0.05, y, -0.072], [0.07, 0.07, 0.012], { ...MIRROR, ...RADIATOR })
		),
		...NACELLES.flatMap(nacelle),
		...[-0.55, -0.72].flatMap((y) => [
			block('trim', [0.12, y, 0.03], [0.05, 0.036, 0.05], MIRROR),
			block('trim', [0.172, y, -0.03], [0.05, 0.036, 0.04], MIRROR)
		]),
		// Feed lines from the spine into the upper pair.
		...[0, 0.016].map((dx) =>
			beam('trim', [0.07 + dx * 0.4, -0.36, 0.07], [0.112 + dx, -0.46, 0.086], 0.007, 0.007, both)
		)
	];
}

/** A carrier with a split, armored head over a lit seam, flight pods on arched arms and four large nacelles. */
export const BULWARK: ShipDesign = {
	id: 'bulwark',
	name: 'Old Bulwark',
	maker: 'corran',
	tier: 6,
	special: true,
	description:
		'A carrier from a war most people only read about, kept flying long after its sisters were scrapped. Its crew still runs drills, and they are very good at them.',
	model: {
		colors: {
			hull: [0.225, 0.23, 0.24],
			plating: [0.105, 0.108, 0.115],
			trim: [0.34, 0.335, 0.32],
			nozzles: [0.05, 0.052, 0.058],
			crates: [0.3, 0.022, 0.014],
			otherCrates: [0.75, 0.36, 0.08]
		},
		details: {},
		build: () => {
			const main = capitalDrive(0, [
				...NACELLES.map(({ x, z }): [number, number, number, number] => [x, -0.878, z, 0.039]),
				[0.046, -0.868, -0.004, 0.03]
			]);
			const slowing = retroDrive([
				[0.052, 0.966, -0.026, 0.008],
				[0.222, 0.52, -0.024, 0.009, true],
				[0.405, 0.3, -0.027, 0.009, true],
				[0.405, -0.36, -0.027, 0.009, true],
				[0.278, -0.72, -0.038, 0.009, true]
			]);
			return {
				parts: [
					...head(),
					...jaw(),
					...command(),
					...spine(),
					...PYLONS.flatMap(pylon),
					...pods(),
					...stern(),
					...machinery(),
					...main.nozzles,
					...slowing.nozzles,
					...sideLights(0.408, 0.33, 0.004, 0.22),
					...sideLights(0.231, 0.47, -0.012, 0.16)
				],
				engines: main.engines,
				retros: slowing.retros,
				hardpoints: {
					guns: [...pair(0.034, 0.91, 0.05), ...pair(0.1, 0.72, 0.068)],
					turrets: [
						...BATTERIES.flatMap((y) =>
							[0.034, -0.034].flatMap((dy) => pair(0.032, y + dy, 0.108))
						),
						...pair(0.1, 0.56, 0.087),
						...pair(0.1, 0.42, 0.083),
						...[0.095, -0.015, -0.125, -0.235, -0.345].flatMap((y) => pair(0.362, y, 0.032)),
						...pair(0.124, -0.62, 0.137)
					]
				}
			};
		}
	}
};
