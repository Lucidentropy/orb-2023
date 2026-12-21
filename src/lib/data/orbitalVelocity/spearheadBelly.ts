import type { ModelPart, SolidPart } from '$lib/types/orbitalVelocity';
import {
	add,
	beam,
	between,
	blend,
	minus,
	solid,
	unit,
	type More,
	type Paint,
	type Point
} from './solidParts';

type Span = [from: number, to: number];

const PORTS = { surface: 'ports' } as const;
const RADIATOR = { surface: 'radiator' } as const;
const LIT = { light: 'steady' } as const;
const FINE = { closeUp: true } as const;

/** Half the ship's width at each place along it. */
export const spearEdge = (y: number) => Math.min(0.4, 0.018 + (0.382 * (0.98 - y)) / 1.7);

/** The open trench between the upper hull and the lower one. */
const TRENCH_TOP = 0.004;
const TRENCH_FLOOR = -0.074;
const trenchDepth = (y: number) => Math.min(0.046, spearEdge(y) * 0.4);

const LIP = -0.091;
/**
 * The lower hull from nose to stern: its place along y, the height of its chine, then half the width
 * and the height of the keel, first where it meets the hull and then at its bottom.
 */
const KEEL: [y: number, chine: number, foot: Span, base: Span][] = [
	[0.985, -0.095, [0.008, -0.097], [0.006, -0.099]],
	[0.7, -0.107, [0.03, -0.121], [0.022, -0.14]],
	[0.46, -0.116, [0.05, -0.137], [0.039, -0.17]],
	[0.33, -0.12, [0.079, -0.141], [0.064, -0.187]],
	[0.15, -0.126, [0.088, -0.146], [0.071, -0.198]],
	[-0.15, -0.133, [0.092, -0.15], [0.074, -0.206]],
	[-0.2, -0.134, [0.123, -0.149], [0.106, -0.206]],
	[-0.41, -0.136, [0.123, -0.15], [0.106, -0.206]],
	[-0.47, -0.136, [0.088, -0.152], [0.068, -0.202]],
	[-0.67, -0.128, [0.152, -0.14], [0.13, -0.19]],
	[-0.8, -0.115, [0.17, -0.126], [0.145, -0.164]]
];
/** Openings in the keel: their place along y and half their width. */
const BAYS: [span: Span, half: number][] = [
	[[-0.13, 0.13], 0.056],
	[[0.36, 0.44], 0.03]
];

const seeded = (seed: number) => {
	const value = Math.sin(seed * 78.233 + 4.7) * 43758.5453;
	return value - Math.floor(value);
};

function sectionAt(y: number): Point[] {
	const i = Math.max(
		1,
		KEEL.findIndex(([at]) => at <= y)
	);
	const [ahead, behind] = [KEEL[i - 1], KEEL[i]];
	const share = (ahead[0] - y) / (ahead[0] - behind[0]);
	const chine = blend(ahead[1], behind[1], share);
	const [foot, base] = ([2, 3] as const).map((k) =>
		[0, 1].map((side) => blend(ahead[k][side], behind[k][side], share))
	);
	const edge = spearEdge(y);
	return [
		[edge - 0.006, y, LIP],
		[blend(foot[0], edge, 0.56), y, chine],
		[foot[0], y, foot[1]],
		[base[0], y, base[1]],
		[0, y, base[1]]
	];
}

/** The faces of the lower hull, from its edge to the bottom of the keel. */
const OUTER = 0;
const INNER = 1;
const WALL = 2;
const BASE = 3;

/** A spot on the lower hull, `u` of the way across a face toward the middle. */
function onBelly(face: number, y: number, u: number): Point {
	const section = sectionAt(y);
	return section[face].map((part, i) => blend(part, section[face + 1][i], u)) as Point;
}

/** Somewhere to build on, with its own directions. */
interface Frame {
	at: Point;
	right: Point;
	ahead: Point;
	out: Point;
	mirror: boolean;
}

const cross = (a: Point, b: Point): Point => [
	a[1] * b[2] - a[2] * b[1],
	a[2] * b[0] - a[0] * b[2],
	a[0] * b[1] - a[1] * b[0]
];

function bellyFrame(face: number, y: number, u: number): Frame {
	const at = onBelly(face, y, u);
	const ahead = unit(minus(onBelly(face, y + 0.004, u), onBelly(face, y - 0.004, u)));
	const right = unit(minus(onBelly(face, y, 0), onBelly(face, y, 1)));
	return { at, right, ahead, out: unit(cross(ahead, right)), mirror: at[0] > 1e-6 };
}

/** Facing down, wherever it is. */
const under = (x: number, y: number, z: number): Frame => ({
	at: [x, y, z],
	right: [1, 0, 0],
	ahead: [0, 1, 0],
	out: [0, 0, -1],
	mirror: x !== 0
});

const place = ({ at, right, ahead, out }: Frame, [x, y, z]: Point) =>
	add(add(add(at, right, x), ahead, y), out, z);

/** A box standing on a frame, from one height to another. `taper` is the size of its outer end. */
function box(
	color: Paint,
	frame: Frame,
	[x, y]: Span,
	[w, l]: Span,
	[from, to]: Span,
	more: More = {},
	taper = 1
): SolidPart {
	const corners = (z: number, share: number) =>
		[
			[-1, -1],
			[1, -1],
			[1, 1],
			[-1, 1]
		].map(([i, j]) => place(frame, [x + (i * w * share) / 2, y + (j * l * share) / 2, z]));
	return solid(color, corners(from, 1), corners(to, taper), { mirror: frame.mirror, ...more });
}

function prism(
	color: Paint,
	frame: Frame,
	[x, y]: Span,
	r: number,
	[from, to]: Span,
	sides = 10,
	taper = 1,
	more: More = {}
): SolidPart {
	const corners = (z: number, share: number) =>
		Array.from({ length: sides }, (_, i) => {
			const angle = ((i + 0.5) * 2 * Math.PI) / sides;
			return place(frame, [x + Math.cos(angle) * r * share, y + Math.sin(angle) * r * share, z]);
		});
	return solid(color, corners(from, 1), corners(to, taper), { mirror: frame.mirror, ...more });
}

/** Armor that follows a face of the lower hull. `rise` is how far it stands out. */
function armor(
	color: Paint,
	face: number,
	[back, front]: Span,
	[outer, inner]: Span,
	[from, to]: Span,
	more: More = {},
	taper = 0
): SolidPart {
	const out = bellyFrame(face, (back + front) / 2, 0.5).out;
	const corners = (lift: number, cut: number) =>
		(
			[
				[back + cut, outer],
				[front - cut, outer],
				[front - cut, inner],
				[back + cut, inner]
			] as Span[]
		).map(([y, u]) => add(onBelly(face, y, u), out, lift));
	return solid(color, corners(from, 0), corners(to, taper), { mirror: true, ...more });
}

/** The lower hull itself, in lengths that leave the hangars open. */
function shell(): ModelPart[] {
	const cuts = [...new Set([...KEEL.map(([y]) => y), ...BAYS.flatMap(([span]) => span)])];
	cuts.sort((a, b) => b - a);
	return cuts.slice(1).flatMap((back, i) => {
		const front = cuts[i];
		const middle = (back + front) / 2;
		const gap = BAYS.find(([[from, to]]) => middle > from && middle < to)?.[1] ?? 0;
		const wings = (y: number): Point[] => {
			const [lip, chine, foot] = sectionAt(y);
			return [
				[gap, y, TRENCH_FLOOR],
				[spearEdge(y), y, TRENCH_FLOOR],
				[spearEdge(y), y, LIP + 0.005],
				lip,
				chine,
				foot,
				[gap, y, foot[2]]
			];
		};
		const keel = (y: number): Point[] => {
			const [, , foot, base] = sectionAt(y);
			return [[gap, y, foot[2]], foot, base, [gap, y, base[2]]];
		};
		return [wings, keel].map((slice) => solid('hull', slice(back), slice(front), { mirror: true }));
	});
}

/** The keel's tall sides, with decks of windows between buttresses, and the plates over its bottom. */
function keelSides(): ModelPart[] {
	const parts: ModelPart[] = [];
	KEEL.slice(1).forEach(([back], i) => {
		const front = Math.min(0.93, KEEL[i][0]);
		const span: Span = [back + 0.003, front - 0.003];
		const deck = (color: Paint, across: Span, out: number, more: More = {}) =>
			parts.push(armor(color, WALL, span, across, [-0.001, out], more));
		deck('plating', [0.02, 0.14], 0.005);
		deck('windows', [0.2, 0.31], 0.0012, PORTS);
		deck('hull', [0.36, 0.44], 0.0035);
		deck('windows', [0.5, 0.61], 0.0012, PORTS);
		deck('nozzles', [0.67, 0.76], 0.0008);
		deck('hull', [0.8, 1], 0.004);
		const count = Math.max(1, Math.round((front - back) / 0.03));
		for (let k = 0; k < count; k++) {
			const y = blend(back, front, (k + 0.5) / count);
			const post = (at: number, wide: number): Span => [at - wide / 2, at + wide / 2];
			parts.push(armor('hull', WALL, post(y, 0.0055), [0.02, 0.98], [0, 0.0075], {}, 0.001));
			if (k % 2)
				parts.push(
					armor('plating', WALL, post(y + 0.012, 0.011), [0.16, 0.66], [0, 0.0052], FINE, 0.001),
					armor('windows', WALL, post(y + 0.012, 0.006), [0.3, 0.4], [0, 0.0058], {
						...LIT,
						...FINE
					})
				);
		}
	});
	const flats: [back: number, front: number, across: Span][] = [
		[-0.79, -0.48, [0.05, 0.36]],
		[-0.79, -0.58, [0.4, 0.68]],
		[0.15, 0.34, [0.05, 0.36]],
		[0.47, 0.68, [0.06, 0.3]]
	];
	flats.forEach(([back, front, across], j) => {
		const count = Math.round((front - back) / 0.05);
		const step = (front - back) / count;
		for (let k = 0; k < count; k++) {
			const span: Span = [back + k * step + 0.002, back + (k + 1) * step - 0.002];
			const tall = 0.003 + 0.004 * seeded(j * 31 + k + 5);
			const vent = (k + j) % 3 === 1;
			parts.push(armor('hull', BASE, span, across, [-0.001, tall], {}, 0.002));
			if (vent)
				parts.push(
					armor(
						'nozzles',
						BASE,
						inset(span, 0.16),
						inset(across, 0.14),
						[0, tall + 0.0015],
						RADIATOR
					)
				);
			else
				parts.push(
					armor(
						'plating',
						BASE,
						inset(span, 0.3),
						inset(across, 0.12),
						[0, tall + 0.004],
						{},
						0.002
					),
					armor('windows', BASE, inset(span, 0.4), inset(across, 0.2), [0, tall + 0.0046], {
						...PORTS,
						...FINE
					})
				);
		}
	});
	return parts;
}

/** Plates of many sizes in staggered bays. A few are left off, with the pipes behind them showing. */
function plating(): ModelPart[] {
	const parts: ModelPart[] = [];
	for (const face of [OUTER, INNER]) {
		const rows = face === OUTER ? [0.05, 0.36, 0.68, 0.94] : [0.1, 0.4, 0.68, 0.96];
		for (let row = 0; row < 3; row++) {
			let front = 0.9 - row * 0.03;
			for (let i = 0; front > -0.74; i++) {
				const seed = face * 311 + row * 57 + i;
				const back = Math.max(-0.788, front - 0.045 - 0.075 * seeded(seed));
				const span: Span = [back + 0.004, front - 0.002];
				const across: Span = [rows[row], rows[row + 1] - 0.035];
				const kind = seeded(seed + 0.5);
				const tall = 0.002 + 0.0035 * seeded(seed + 0.25);
				front = back;
				if (kind < 0.14 && back < 0.6) {
					parts.push(
						armor('nozzles', face, span, across, [-0.001, 0.0006]),
						...[0.2, 0.42, 0.64, 0.86].map((u, k) => {
							const at = (y: number) =>
								add(onBelly(face, y, blend(...across, u)), bellyFrame(face, y, u).out, 0.002);
							return beam(k % 2 ? 'trim' : 'plating', at(span[0]), at(span[1]), 0.0026, undefined, {
								...FINE,
								mirror: true
							});
						}),
						armor(
							'hull',
							face,
							[middleOf(span) - 0.004, middleOf(span) + 0.004],
							across,
							[0, 0.007],
							FINE
						)
					);
					continue;
				}
				parts.push(
					armor(kind > 0.7 ? 'plating' : 'hull', face, span, across, [-0.001, tall], {}, 0.0015)
				);
				if (kind > 0.88)
					parts.push(
						armor(
							'nozzles',
							face,
							inset(span, 0.3),
							inset(across, 0.25),
							[0, tall + 0.001],
							RADIATOR
						)
					);
				else if (kind > 0.76)
					parts.push(
						armor(
							'hull',
							face,
							inset(span, 0.22),
							inset(across, 0.2),
							[0, tall + 0.004],
							{},
							0.002
						),
						armor(
							'windows',
							face,
							inset(span, 0.28),
							[blend(...across, 0.44), blend(...across, 0.56)],
							[0, tall + 0.0048],
							{ ...PORTS, ...FINE }
						)
					);
				else if (kind > 0.45) {
					// Hatches, vents and lockers, small enough to give away the size of the plate.
					for (let k = 0; k < 3; k++) {
						const at = bellyFrame(
							face,
							blend(span[0], span[1], 0.2 + 0.6 * seeded(seed + k * 7.1)),
							blend(...across, 0.2 + 0.6 * seeded(seed + k * 3.3))
						);
						parts.push(
							box(
								(['trim', 'nozzles', 'plating'] as const)[k],
								at,
								[0, 0],
								[0.003 + 0.007 * seeded(seed + k), 0.004 + 0.012 * seeded(seed + k * 2.3)],
								[0, tall + 0.002 + 0.003 * seeded(seed + k * 5)],
								FINE,
								0.8
							)
						);
					}
				}
			}
		}
	}
	return parts;
}

const middleOf = ([from, to]: Span) => (from + to) / 2;
const inset = ([from, to]: Span, share: number): Span => [
	blend(from, to, share),
	blend(to, from, share)
];

/** Terraces with rows of lit windows where the faces of the lower hull meet. */
function terraces(): ModelPart[] {
	const parts: ModelPart[] = [];
	for (let i = 0; i < 9; i++) {
		const front = 0.86 - i * 0.18;
		const span: Span = [Math.max(-0.786, front - 0.17), front];
		const at = (y: number, dx: number, z: number): Point => {
			const [x, , chine] = sectionAt(y)[1];
			return [x + dx, y, chine + z];
		};
		const strip = (color: Paint, across: Span, z: Span, more: More = {}, cut = 0) => {
			const slice = (y: number) => [
				at(y, across[0], z[0]),
				at(y, across[1], z[0]),
				at(y, across[1], z[1]),
				at(y, across[0], z[1])
			];
			return solid(color, slice(span[0] + cut), slice(span[1] - cut), { mirror: true, ...more });
		};
		parts.push(
			strip('hull', [-0.013, 0.009], [0.004, -0.011]),
			strip('windows', [0.002, 0.0098], [-0.0005, -0.0065], PORTS, 0.006),
			strip('plating', [-0.012, 0.012], [-0.0105, -0.0135], {}, 0.002),
			strip('faction', [-0.004, 0.004], [-0.013, -0.0145], FINE, 0.05)
		);
		for (let k = 0; k < 4; k++) {
			const y = blend(span[0], span[1], 0.14 + k * 0.24);
			const [x, , z] = at(y, 0, -0.013);
			parts.push(
				box('hull', under(x + 0.004, y, z), [0, 0], [0.021, 0.008], [-0.009, 0.004], FINE, 0.8),
				box('trim', under(x - 0.005, y + 0.014, z), [0, 0], [0.006, 0.012], [0, 0.003], FINE)
			);
		}
	}
	return parts;
}

/** The armored spine along the keel, with the faction's stripe. */
function spine(): ModelPart[] {
	const parts: ModelPart[] = [];
	const ridge = (y: number, half: number, from: number, to: number, slim = 0.62): Point[] => {
		const z = sectionAt(y)[3][2];
		return [
			[-half, y, z - from],
			[half, y, z - from],
			[half * slim, y, z - to],
			[-half * slim, y, z - to]
		];
	};
	const runs: [span: Span, half: Span, tall: Span][] = [
		[
			[0.46, 0.7],
			[0.021, 0.015],
			[0.015, 0.012]
		],
		[
			[0.7, 0.965],
			[0.015, 0.006],
			[0.012, 0.005]
		],
		[
			[0.15, 0.34],
			[0.034, 0.025],
			[0.016, 0.014]
		],
		[
			[-0.79, -0.43],
			[0.02, 0.027],
			[0.026, 0.014]
		]
	];
	for (const [[back, front], half, tall] of runs) {
		parts.push(
			solid('hull', ridge(back, half[0], -0.002, tall[0]), ridge(front, half[1], -0.002, tall[1])),
			solid(
				'faction',
				ridge(back, half[0] * 0.24, tall[0] - 0.002, tall[0] + 0.001, 1),
				ridge(front, half[1] * 0.24, tall[1] - 0.002, tall[1] + 0.001, 1)
			)
		);
		const count = Math.round((front - back) / 0.036);
		for (let i = 0; i < count; i++) {
			const share = (i + 0.5) / count;
			const [y, w, h] = [blend(back, front, share), blend(...half, share), blend(...tall, share)];
			const z = sectionAt(y)[3][2];
			parts.push(
				box('plating', under(0, y, z), [0, 0], [w * 2.24, 0.007], [-0.002, h * 0.9], FINE, 0.8),
				box('windows', under(w * 0.98, y + 0.017, z), [0, 0], [0.003, 0.02], [0.002, 0.006], {
					...PORTS,
					...FINE
				}),
				box('trim', under(w + 0.009, y, z), [0, 0], [0.008, 0.014], [-0.001, 0.005], FINE, 0.7),
				box(
					i % 2 ? 'nozzles' : 'plating',
					under(w + 0.011, y + 0.016, z),
					[0, 0],
					[0.012, 0.009],
					[-0.001, 0.003],
					FINE
				)
			);
		}
	}
	return parts;
}

/** A fighter hanging from its clamp. */
function hanging(x: number, y: number, z: number): ModelPart[] {
	const at = under(x, y, z);
	return [
		box('trim', at, [0, 0], [0.003, 0.004], [0, 0.012], FINE),
		box('hull', at, [0, -0.002], [0.022, 0.011], [0.012, 0.0145], FINE),
		box('trim', at, [0, 0.002], [0.007, 0.024], [0.011, 0.0175], FINE, 0.7),
		box('windows', at, [0, -0.0115], [0.005, 0.002], [0.012, 0.016], { ...LIT, ...FINE })
	];
}

/** An open bay lit from inside, with a toothed frame around its mouth. */
function hangar([[back, front], half]: (typeof BAYS)[number], large: boolean): ModelPart[] {
	const [y, l] = [(back + front) / 2, front - back];
	const roof = under(0, y, TRENCH_FLOOR + 0.002);
	const mouth = (at: number) => sectionAt(at)[3][2];
	const deep = -mouth(y) + TRENCH_FLOOR;
	const parts: ModelPart[] = [
		box('nozzles', roof, [0, 0], [half * 2, l], [0, 0.004]),
		box('plating', { ...roof, mirror: false }, [0, 0], [half * 0.5, l], [0, 0.007]),
		box(
			'windows',
			roof,
			[0, front - y - 0.003],
			[half * 1.7, 0.006],
			[deep * 0.3, deep * 0.42],
			PORTS
		),
		box(
			'windows',
			roof,
			[0, back - y + 0.003],
			[half * 1.7, 0.006],
			[deep * 0.3, deep * 0.42],
			PORTS
		),
		box(
			'windows',
			roof,
			[0, back - y + 0.003],
			[half * 1.4, 0.006],
			[deep * 0.6, deep * 0.68],
			PORTS
		)
	];
	const side = under(half, y, TRENCH_FLOOR);
	parts.push(
		box('windows', side, [-0.001, 0], [0.004, l * 0.94], [deep * 0.3, deep * 0.42], PORTS),
		box('windows', side, [-0.001, 0], [0.004, l * 0.94], [deep * 0.6, deep * 0.68], PORTS),
		box('plating', side, [-0.005, 0], [0.01, l], [deep * 0.47, deep * 0.53]),
		box('windows', side, [-0.004, 0], [0.005, l * 0.96], [deep * 0.9, deep * 0.94], LIT)
	);
	const ribs = Math.round(l / 0.026);
	for (let i = 0; i < ribs; i++) {
		const at = ((i + 0.5) / ribs - 0.5) * l;
		const lip = under(half, y + at, mouth(y + at));
		parts.push(
			box('hull', roof, [0, at], [half * 2, 0.004], [0, 0.009], FINE),
			box('hull', side, [-0.003, at], [0.006, 0.005], [0, deep * 0.96], FINE),
			box('windows', roof, [half * 0.62, at + 0.009], [half * 0.34, 0.003], [0.003, 0.006], {
				...LIT,
				...FINE,
				mirror: true
			}),
			// The frame around the mouth.
			box('hull', lip, [0.005, 0], [0.016, 0.019], [-0.002, 0.009], {}, 0.86),
			box('plating', lip, [0.016, 0], [0.01, 0.012], [-0.003, 0.005], FINE, 0.8)
		);
		if (large && i % 2) parts.push(...hanging(half * 0.55, y + at, TRENCH_FLOOR - 0.009));
	}
	for (const end of [back, front]) {
		const out = end === back ? -1 : 1;
		const lip = under(0, end, mouth(end));
		parts.push(
			box('hull', lip, [0, out * 0.007], [half * 2 + 0.034, 0.016], [-0.002, 0.011], {}, 0.92),
			box('windows', lip, [0, out * 0.007], [half * 1.5, 0.004], [0.01, 0.0118], PORTS),
			box('faction', lip, [0, out * 0.017], [half * 1.2, 0.005], [-0.002, 0.006])
		);
	}
	if (large) {
		// A gantry across the opening, with a control booth hung from it.
		const beamAt = -0.052;
		const gantry = under(0, beamAt, mouth(beamAt));
		parts.push(
			box('hull', gantry, [0, 0], [half * 2, 0.012], [-0.012, -0.003]),
			box('windows', gantry, [0, 0], [half * 1.8, 0.0128], [-0.009, -0.006], PORTS),
			box('plating', gantry, [0, 0], [0.024, 0.026], [-0.016, 0.002], {}, 0.8),
			box('windows', gantry, [0, 0], [0.0246, 0.0265], [-0.007, -0.003], PORTS)
		);
	}
	return parts;
}

/** The main reactor's dome, seated in a stepped collar behind the hangar. */
function reactor(y: number, r: number): ModelPart[] {
	const z = sectionAt(y)[3][2];
	const seat = under(0, y, z);
	const steps = 32;
	const rows = 7;
	const shape = (row: number): Span => {
		const angle = (row / rows) * (Math.PI / 2);
		return [r * Math.sin(angle), z - 0.012 - r * 0.6 * Math.cos(angle)];
	};
	const parts: ModelPart[] = [
		prism('plating', seat, [0, 0], r * 1.5, [-0.004, 0.006], 8, 0.96),
		prism('nozzles', seat, [0, 0], r * 1.32, [0.005, 0.0068], 8),
		prism('hull', seat, [0, 0], r * 1.22, [0.005, 0.013], 16, 0.95),
		prism('nozzles', seat, [0, 0], r * 1.07, [0.012, 0.0136], 24),
		{
			color: 'hull',
			skin: Array.from({ length: rows + 1 }, (_, row) => {
				const [wide, at] = shape(row);
				return Array.from({ length: steps + 1 }, (_, i): Point => {
					const angle = (i / steps) * 2 * Math.PI;
					return [Math.cos(angle) * wide, y + Math.sin(angle) * wide, at];
				});
			})
		},
		prism('plating', under(0, y, z - 0.012 - r * 0.6), [0, 0], r * 0.3, [-0.004, 0.003], 16, 0.8),
		prism('windows', under(0, y, z - 0.012 - r * 0.6), [0, 0], r * 0.17, [0, 0.0038], 12, 1, LIT),
		prism('nozzles', under(0, y, z - 0.012 - r * 0.6), [0, 0], r * 0.11, [0, 0.005], 12)
	];
	for (let i = 0; i < 16; i++) {
		const angle = ((i + 0.5) / 16) * 2 * Math.PI;
		const [c, s] = [Math.cos(angle), Math.sin(angle)];
		const spoke: Frame = {
			...seat,
			right: [-s, c, 0],
			ahead: [c, s, 0]
		};
		parts.push(
			box('plating', spoke, [0, r * 1.14], [r * 0.15, r * 0.13], [0.012, 0.019], FINE, 0.8),
			box('windows', spoke, [r * 0.21, r * 1.17], [r * 0.18, r * 0.03], [0.012, 0.0145], {
				...LIT,
				...FINE
			}),
			box('trim', spoke, [0, r * 1.37], [r * 0.12, r * 0.1], [0.005, 0.01], FINE, 0.8)
		);
		if (i % 2) continue;
		// Straps over the dome, every fourth one marked.
		for (let row = 2; row < rows; row++) {
			const [a, b] = [shape(row), shape(row + 1)];
			const spot = ([wide, at]: Span): Point => [
				c * wide * 1.004,
				y + s * wide * 1.004,
				at - 0.0006
			];
			parts.push(
				beam(i % 8 ? 'plating' : 'faction', spot(a), spot(b), r * 0.03, undefined, FINE, 0.6)
			);
		}
	}
	return parts;
}

/** A twin gun house hung from the lower hull. */
function hungGun(face: number, y: number, u: number, size: number): ModelPart[] {
	const at = bellyFrame(face, y, u);
	const barrel = (dx: number) =>
		beam(
			'trim',
			place(at, [dx, size * 0.6, size * 0.95]),
			place(at, [dx, size * 2.5, size]),
			size * 0.11,
			size * 0.08,
			{
				...FINE,
				mirror: at.mirror
			}
		);
	return [
		prism('nozzles', at, [0, 0], size * 1.5, [-0.001, size * 0.25], 10),
		prism('plating', at, [0, 0], size * 1.2, [size * 0.2, size * 0.5], 10, 0.9),
		box('hull', at, [0, 0], [size * 1.7, size * 1.6], [size * 0.45, size * 1.4], {}, 0.72),
		box('faction', at, [0, -size * 0.3], [size * 0.5, size * 0.5], [size, size * 1.45], FINE),
		barrel(-size * 0.4),
		barrel(size * 0.4)
	];
}

/** A long blade swept back and out from under the hull, held by two rams. */
function strakes(): ModelPart[] {
	const [back, front] = [-0.66, 0.2].map((y) => add(onBelly(INNER, y, 0.42), [0, 0, 0.004]));
	const tip: Point = [0.332, -0.775, -0.268];
	// The tip runs the same way as the foot, which keeps the blade flat.
	const at = (along: number, out: number): Point => {
		const foot = between(back, front, along);
		return between(foot, add(tip, minus(front, back), along * 0.16), out);
	};
	const facing = unit(cross(minus(at(1, 0), at(0, 0)), minus(at(0, 1), at(0, 0))));
	/** A piece of the blade, `thick` on both sides of its middle. */
	const piece = (color: Paint, corners: Span[], thick: number, more: More = {}, side = 0) => {
		const spots = corners.map(([along, out]) => at(along, out));
		return solid(
			color,
			spots.map((spot) => add(spot, facing, side - thick)),
			spots.map((spot) => add(spot, facing, side + thick)),
			{ mirror: true, ...more }
		);
	};
	const strip = (color: Paint, along: Span, out: Span, thick: number, more: More = {}) =>
		piece(
			color,
			[
				[along[0], out[0]],
				[along[1], out[0]],
				[along[1], out[1]],
				[along[0], out[1]]
			],
			thick,
			more
		);
	const parts: ModelPart[] = [
		strip('plating', [0, 1], [0, 1], 0.0028),
		strip('hull', [0.93, 1], [0, 1], 0.0048),
		strip('hull', [0, 0.05], [0, 1], 0.0045),
		strip('hull', [0, 1], [0.94, 1], 0.0055),
		strip('faction', [0.05, 0.93], [0.8, 0.86], 0.0036),
		strip('faction', [0.05, 0.93], [0.89, 0.91], 0.0036),
		strip('hull', [0, 1], [0, 0.1], 0.009),
		strip('windows', [0.04, 0.9], [0.055, 0.085], 0.0094, PORTS)
	];
	for (let i = 0; i < 5; i++) {
		const along = 0.07 + i * 0.172;
		parts.push(
			strip('hull', [along, along + 0.158], [0.18, 0.5], 0.0038),
			strip('hull', [along, along + 0.158], [0.525, 0.77], 0.0034),
			strip('nozzles', [along + 0.03, along + 0.13], [0.115, 0.155], 0.0036, RADIATOR),
			strip('plating', [along + 0.07, along + 0.082], [0.1, 0.78], 0.0052),
			strip('trim', [along + 0.1, along + 0.125], [0.2, 0.225], 0.0048, FINE)
		);
	}
	for (const [y, along, out] of [
		[-0.12, 0.62, 0.55],
		[-0.5, 0.2, 0.5]
	]) {
		const foot = onBelly(OUTER, y, 0.55);
		const hold = add(at(along, out), facing, 0);
		const elbow = add(foot, minus(hold, foot), 0.55);
		parts.push(
			beam('plating', foot, elbow, 0.0062, undefined, { mirror: true }),
			beam('trim', elbow, hold, 0.0036, undefined, { mirror: true }),
			prism('hull', bellyFrame(OUTER, y, 0.55), [0, 0], 0.014, [-0.002, 0.01], 8, 0.8),
			beam('hull', add(hold, [0, -0.012, 0]), add(hold, [0, 0.012, 0]), 0.0068, undefined, {
				mirror: true
			})
		);
	}
	return parts;
}

/** What fills one length of the trench, between two frames. */
function machinery(y: number, l: number, seed: number): ModelPart[] {
	const edge = spearEdge(y);
	const deep = trenchDepth(y);
	const floor: Frame = {
		at: [edge, y, TRENCH_FLOOR],
		right: [1, 0, 0],
		ahead: unit([-0.2247, 1, 0]),
		out: [0, 0, 1],
		mirror: true
	};
	const tall = TRENCH_TOP - TRENCH_FLOOR;
	const x = -deep * 0.55;
	const kind = Math.floor(seeded(seed) * 5);
	if (kind === 0)
		// A turbine on its end, with a duct leaving the top.
		return [
			prism('plating', floor, [x, 0], l * 0.32, [0, tall * 0.2], 14),
			prism('trim', floor, [x, 0], l * 0.26, [tall * 0.2, tall * 0.62], 14, 0.9),
			prism('hull', floor, [x, 0], l * 0.31, [tall * 0.36, tall * 0.45], 14),
			prism('nozzles', floor, [x, 0], l * 0.2, [tall * 0.6, tall], 12),
			box('hull', floor, [x, l * 0.36], [deep * 0.5, l * 0.16], [0, tall * 0.5], FINE),
			box(
				'windows',
				floor,
				[x + deep * 0.26, l * 0.36],
				[0.002, l * 0.14],
				[tall * 0.2, tall * 0.38],
				{ ...PORTS, ...FINE }
			)
		];
	if (kind === 1)
		// Stacked decks with a gun on top.
		return [
			prism('hull', floor, [x + 0.008, 0], l * 0.37, [0, tall * 0.13], 10),
			prism('plating', floor, [x, 0], l * 0.27, [tall * 0.1, tall * 0.34], 10),
			prism('hull', floor, [x + 0.004, 0], l * 0.33, [tall * 0.33, tall * 0.42], 10),
			box('plating', floor, [x, 0], [deep * 0.5, l * 0.34], [tall * 0.4, tall * 0.72], {}, 0.8),
			box(
				'windows',
				floor,
				[x + deep * 0.22, 0],
				[0.003, l * 0.3],
				[tall * 0.48, tall * 0.6],
				PORTS
			),
			...[-1, 1].map((side) =>
				beam(
					'trim',
					place(floor, [x + 0.006, side * l * 0.17, tall * 0.5]),
					place(floor, [0.006, side * l * 0.17, tall * 0.52]),
					0.0017,
					0.0013,
					{ mirror: true, ...FINE }
				)
			)
		];
	if (kind === 2)
		// Tanks lying side by side.
		return [
			...[0, 1].flatMap((level) => {
				const z = tall * (0.23 + 0.4 * level);
				const from = place(floor, [x - level * 0.006, -l * 0.4, z]);
				const to = place(floor, [x - level * 0.006, l * 0.4, z]);
				return [
					beam(level ? 'trim' : 'plating', from, to, tall * 0.2, undefined, { mirror: true }),
					...[0.18, 0.5, 0.82].map((share) =>
						beam(
							'hull',
							add(from, minus(to, from), share - 0.03),
							add(from, minus(to, from), share + 0.03),
							tall * 0.225,
							undefined,
							{ mirror: true, ...FINE }
						)
					)
				];
			}),
			box('faction', floor, [x + 0.012, 0], [0.002, l * 0.1], [tall * 0.1, tall * 0.36], FINE)
		];
	if (kind === 3)
		// A boat bay with its lights on.
		return [
			box('hull', floor, [x + 0.004, 0], [deep * 0.8, l * 0.86], [tall * 0.66, tall * 0.84]),
			box('hull', floor, [x + 0.004, 0], [deep * 0.9, l * 0.9], [0, tall * 0.16]),
			box('windows', floor, [x - 0.003, 0], [0.004, l * 0.8], [tall * 0.5, tall * 0.62], LIT),
			box(
				'windows',
				floor,
				[x + 0.004 + deep * 0.41, 0],
				[0.002, l * 0.8],
				[tall * 0.7, tall * 0.8],
				PORTS
			),
			box(
				'plating',
				floor,
				[x + 0.004, 0],
				[deep * 0.34, l * 0.4],
				[tall * 0.15, tall * 0.32],
				FINE,
				0.6
			),
			box(
				'trim',
				floor,
				[x + 0.004, -l * 0.3],
				[deep * 0.3, l * 0.1],
				[tall * 0.15, tall * 0.44],
				FINE
			)
		];
	// Heat exchangers under a gallery.
	return [
		...[-0.28, 0, 0.28].map((at) =>
			box(
				'plating',
				floor,
				[x, at * l],
				[deep * 0.6, l * 0.2],
				[0, tall * (0.5 + 0.12 * Math.sin(seed + at * 9))],
				{ ...RADIATOR }
			)
		),
		box('hull', floor, [x + 0.004, 0], [deep * 0.7, l * 0.9], [tall * 0.12, tall * 0.19], FINE),
		box('hull', floor, [x, 0], [deep * 0.7, l * 0.84], [tall * 0.72, tall * 0.8]),
		box(
			'windows',
			floor,
			[x + deep * 0.35, 0],
			[0.002, l * 0.76],
			[tall * 0.73, tall * 0.79],
			PORTS
		)
	];
}

/** A strip that follows the edge of the ship, `inset` in from it. */
function along(
	color: Paint,
	[back, front]: Span,
	[far, near]: Span,
	z: Span,
	more: More = {}
): SolidPart {
	const slice = (y: number): Point[] => {
		const edge = spearEdge(y);
		const scale = trenchDepth(y) / 0.046;
		return [
			[edge - far * scale, y, z[0]],
			[edge - near * scale, y, z[0]],
			[edge - near * scale, y, z[1]],
			[edge - far * scale, y, z[1]]
		];
	};
	return solid(color, slice(back), slice(front), { mirror: true, ...more });
}

function trench(): ModelPart[] {
	const parts: ModelPart[] = [];
	// The wall at the back, in lengths that keep its slope.
	const cuts = [-0.8, -0.72, 0.16, 0.5, 0.75, 0.93];
	const tall = TRENCH_TOP - TRENCH_FLOOR;
	const z = (from: number, to: number): Span => [
		TRENCH_FLOOR + tall * from,
		TRENCH_FLOOR + tall * to
	];
	cuts.slice(1).forEach((front, i) => {
		const span: Span = [cuts[i], front];
		parts.push(
			along('nozzles', span, [0.07, 0.046], z(0, 1)),
			along('windows', span, [0.05, 0.0452], z(0.42, 0.54), PORTS),
			along('windows', span, [0.05, 0.0452], z(0.64, 0.7), PORTS),
			along('windows', span, [0.05, 0.0452], z(0.84, 0.92), PORTS),
			along('plating', span, [0.05, 0.042], z(0.56, 0.61)),
			// Pipes along the foot of the wall and under the overhang.
			along('trim', span, [0.012, 0.0075], z(0.0, 0.065)),
			along('plating', span, [0.0065, 0.003], z(0.0, 0.05)),
			along('trim', span, [0.042, 0.037], z(0.9, 0.96)),
			along('nozzles', span, [0.034, 0.02], z(0.93, 1)),
			along('windows', span, [0.0045, 0.0035], z(0.95, 0.985), LIT)
		);
	});
	const count = 24;
	for (let i = 0; i <= count; i++) {
		const y = -0.752 + (i * 1.64) / count;
		const edge = spearEdge(y);
		const deep = trenchDepth(y);
		if (i < count) parts.push(...near(machinery(y + 0.034, 0.054, i + 2)));
		// Some frames are left out for wider openings, and every sixth is a heavy pylon.
		const heavy = i % 6 === 0;
		if (!heavy && seeded(i + 0.7) < 0.42) continue;
		// Frames that hold the two halves of the hull apart.
		const post = (dy: number, w: number, near: number, color: Paint, more: More = {}) =>
			along(color, [y + dy - w / 2, y + dy + w / 2], [0.046, near], z(0, 1), more);
		parts.push(
			post(0, heavy ? 0.017 : 0.006, heavy ? 0.003 : 0.016, 'hull'),
			box(
				heavy ? 'faction' : 'plating',
				{
					at: [edge, y, TRENCH_FLOOR],
					right: [1, 0, 0],
					ahead: [0, 1, 0],
					out: [0, 0, 1],
					mirror: true
				},
				[-deep * (heavy ? 0.06 : 0.33), 0],
				[0.004, heavy ? 0.011 : 0.008],
				[tall * 0.4, tall * 0.62],
				FINE
			)
		);
	}
	return parts;
}

/** Slabs of armor along both rims of the trench, with gaps between them. */
function rims(): ModelPart[] {
	const parts: ModelPart[] = [];
	const lip = (color: Paint, [back, front]: Span, out: Span, z: Span, more: More = {}) => {
		const slice = (y: number): Point[] => [
			[spearEdge(y) + out[0], y, z[0]],
			[spearEdge(y) + out[1], y, z[0]],
			[spearEdge(y) + out[1], y, z[1]],
			[spearEdge(y) + out[0], y, z[1]]
		];
		return solid(color, slice(back), slice(front), { mirror: true, ...more });
	};
	for (let i = 0; i < 13; i++) {
		// The side of the upper hull, between its mooring points.
		const y = -0.688 + i * 0.121;
		const span: Span = [y + 0.012, y + 0.109];
		parts.push(
			lip('hull', span, [-0.006, 0.0022], [0.01, 0.03]),
			lip('windows', inset(span, 0.08), [-0.006, 0.0027], [0.0175, 0.022], PORTS),
			lip('plating', inset(span, i % 2 ? 0.36 : 0.42), [-0.006, 0.0036], [0.008, 0.032], FINE)
		);
	}
	let front = 0.93;
	for (let i = 0; front > -0.7; i++) {
		const back = Math.max(-0.716, front - 0.05 - 0.07 * seeded(i + 90));
		const out = 0.003 + 0.004 * seeded(i + 40);
		parts.push(
			lip(
				'hull',
				[back + 0.003, front - 0.003],
				[-0.014, out],
				[TRENCH_FLOOR + 0.004, LIP + 0.002]
			),
			lip('plating', [back + 0.012, front - 0.012], [-0.01, out + 0.0016], [-0.079, -0.084], FINE)
		);
		if (i % 3 === 1)
			parts.push(
				lip(
					'windows',
					[back + 0.014, front - 0.014],
					[-0.01, out + 0.002],
					[-0.0795, -0.0835],
					PORTS
				)
			);
		for (let k = 0; k < 3; k++) {
			const y = blend(back, front, 0.2 + 0.3 * k);
			parts.push(
				box(
					k === 1 ? 'trim' : 'plating',
					under(spearEdge(y) - 0.006, y, LIP),
					[0, 0],
					[0.012, 0.009],
					[-0.002, 0.004],
					FINE,
					0.8
				),
				box(
					'hull',
					{ ...under(spearEdge(y) - 0.004, y, TRENCH_FLOOR), out: [0, 0, 1] },
					[0, 0],
					[0.008, 0.012],
					[0, 0.0065],
					FINE,
					0.7
				)
			);
		}
		front = back;
	}
	return parts;
}

/** Decks stacked in the gap of the bow, with guns on them and a lit bridge. */
function bow(): ModelPart[] {
	const deck = (y: number): Frame => ({
		at: [0, y, TRENCH_FLOOR],
		right: [1, 0, 0],
		ahead: [0, 1, 0],
		out: [0, 0, 1],
		mirror: false
	});
	const at = deck(0.945);
	const pairAt = { ...deck(0.925), at: [0.016, 0.925, TRENCH_FLOOR] as Point, mirror: true };
	const barrel = (x: number, y: number, z: number, l: number) =>
		beam('trim', [x, y, z], [x, y + l, z], 0.0014, 0.001, { mirror: true, ...FINE });
	return [
		prism('hull', at, [0, 0.004], 0.0215, [0, 0.009], 12),
		prism('nozzles', at, [0, 0], 0.017, [0.009, 0.013], 12),
		prism('hull', at, [0, 0.001], 0.0195, [0.013, 0.02], 12, 0.95),
		prism('plating', at, [0, -0.002], 0.015, [0.02, 0.036], 10, 0.9),
		box('windows', at, [0, 0.0115], [0.016, 0.003], [0.024, 0.029], PORTS),
		box('hull', at, [0, -0.002], [0.026, 0.024], [0.036, 0.047], {}, 0.84),
		box('leftLight', at, [0, 0.0095], [0.014, 0.002], [0.039, 0.0425], LIT),
		box('plating', at, [0, -0.004], [0.017, 0.018], [0.047, 0.079], {}, 0.9),
		box('windows', at, [0, 0.0046], [0.012, 0.002], [0.054, 0.06], PORTS),
		prism('hull', pairAt, [0, 0], 0.013, [0, 0.007], 10),
		prism('plating', pairAt, [0, 0], 0.009, [0.007, 0.022], 10),
		prism('hull', pairAt, [0, 0], 0.012, [0.022, 0.028], 10),
		box('trim', pairAt, [0, 0], [0.01, 0.014], [0.028, 0.037], {}, 0.8),
		barrel(0.0135, 0.93, -0.042, 0.036),
		barrel(0.0185, 0.93, -0.042, 0.036),
		barrel(0.004, 0.955, -0.057, 0.04),
		// Jaws on the two halves of the bow.
		solid(
			'plating',
			[
				[-0.024, 0.95, -0.077],
				[0.024, 0.95, -0.077],
				[0.02, 0.95, -0.101],
				[-0.02, 0.95, -0.101]
			],
			[
				[-0.02, 0.994, -0.079],
				[0.02, 0.994, -0.079],
				[0.013, 0.99, -0.098],
				[-0.013, 0.99, -0.098]
			]
		),
		box('faction', deck(0.991), [0, 0], [0.018, 0.008], [-0.018, -0.009]),
		box('nozzles', deck(0.993), [0, 0], [0.01, 0.006], [-0.0155, -0.0115], FINE)
	];
}

/** The stern under the main engines: a cradle with cooling fins and pipes to the lower pair. */
function cradle(): ModelPart[] {
	const parts: ModelPart[] = [
		solid(
			'hull',
			[
				[-0.17, -0.872, -0.088],
				[0.17, -0.872, -0.088],
				[0.145, -0.862, -0.166],
				[-0.145, -0.862, -0.166]
			],
			[
				[-0.21, -0.77, -0.088],
				[0.21, -0.77, -0.088],
				[0.17, -0.77, -0.17],
				[-0.17, -0.77, -0.17]
			]
		),
		solid(
			'plating',
			[
				[0.2, -0.862, -0.09],
				[0.365, -0.85, -0.09],
				[0.35, -0.84, -0.115],
				[0.2, -0.85, -0.128]
			],
			[
				[0.2, -0.78, -0.09],
				[0.392, -0.78, -0.09],
				[0.375, -0.78, -0.116],
				[0.2, -0.78, -0.136]
			],
			{ mirror: true }
		)
	];
	for (let i = 0; i < 9; i++) {
		const x = i * 0.018;
		parts.push(
			box(
				i % 2 ? 'trim' : 'plating',
				under(x, -0.82, -0.167),
				[0, 0],
				[0.006, 0.078],
				[-0.004, 0.0125],
				FINE,
				0.8
			)
		);
	}
	for (const y of [-0.795, -0.845])
		parts.push(box('hull', under(0, y, -0.168), [0, 0], [0.31, 0.008], [-0.004, 0.0155], {}, 0.96));
	for (const x of [0.235, 0.285, 0.335])
		parts.push(
			box('nozzles', under(x, -0.813, -0.118), [0, 0], [0.038, 0.05], [-0.014, 0.013], RADIATOR),
			box('hull', under(x + 0.024, -0.813, -0.118), [0, 0], [0.007, 0.056], [-0.014, 0.017], FINE)
		);
	parts.push(
		box(
			'windows',
			{ ...under(0, -0.8005, -0.1), ahead: [0, -1, 0] },
			[0, 0],
			[0.74, 0.004],
			[-0.018, -0.008],
			PORTS
		)
	);
	return parts;
}

/** Leaves pieces out when the ship is small on screen. */
const near = (parts: ModelPart[]) => parts.map((part) => ({ ...part, closeUp: true }));

/** Everything below the upper hull: the trench around it and the lower hull. */
export const spearheadBelly = (): ModelPart[] => [
	...trench(),
	...rims(),
	...near(bow()),
	...shell(),
	...near(plating()),
	...near(keelSides()),
	...terraces(),
	...near(spine()),
	...BAYS.flatMap((bay, i) => hangar(bay, i === 0)),
	...reactor(-0.305, 0.074),
	...strakes(),
	...near(hungGun(INNER, 0.68, 0.5, 0.0095)),
	...[0.5, 0.29, 0.06, -0.4, -0.58].flatMap((y) => near(hungGun(INNER, y, 0.88, 0.0095))),
	...[0.64, 0.4, 0.16, -0.68].flatMap((y) => near(hungGun(OUTER, y, 0.35, 0.0085))),
	...cradle()
];
