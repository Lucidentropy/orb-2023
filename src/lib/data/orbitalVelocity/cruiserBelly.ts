import type { ModelPart } from '$lib/types/orbitalVelocity';
import { dice, LIT, near, steps } from './hullForms';
import { MIRROR } from './shipParts';
import {
	add,
	beam,
	blend,
	cross,
	minus,
	solid,
	unit,
	type More,
	type Paint,
	type Point
} from './solidParts';

type Span = [number, number];

const PORTS = { surface: 'ports' } as const;
const RADIATOR = { surface: 'radiator' } as const;

/** Reads a table of rows that start with their y, from the nose back. */
function along(table: number[][], y: number): number[] {
	const found = table.findIndex(([at]) => at <= y);
	const i = found < 0 ? table.length - 1 : Math.max(1, found);
	const [ahead, behind] = [table[i - 1], table[i]];
	const share = Math.max(0, Math.min(1, (ahead[0] - y) / (ahead[0] - behind[0])));
	return ahead.map((value, n) => blend(value, behind[n], share));
}

/** Builds on the flat faces of a hull, given its outline at each place along it from the side inward. */
function faceted(section: (y: number) => Point[]) {
	const on = (face: number, y: number, u: number): Point => {
		const [a, b] = [section(y)[face], section(y)[face + 1]];
		return a.map((value, i) => blend(value, b[i], u)) as Point;
	};
	const outward = (face: number, y: number): Point =>
		unit(
			cross(
				minus(on(face, y + 0.004, 0.5), on(face, y - 0.004, 0.5)),
				minus(on(face, y, 0), on(face, y, 1))
			)
		);
	/** A slab on a face, `rise` high. `cut` slopes its ends. */
	const armor = (
		color: Paint,
		face: number,
		[back, front]: Span,
		[outer, inner]: Span,
		rise: number,
		more: More = {},
		cut = 0
	): ModelPart => {
		const out = outward(face, (back + front) / 2);
		const corners = (lift: number, trim: number) =>
			(
				[
					[back + trim, outer],
					[front - trim, outer],
					[front - trim, inner],
					[back + trim, inner]
				] as Span[]
			).map(([y, u]) => add(on(face, y, u), out, lift));
		return solid(color, corners(-0.002, 0), corners(rise, cut), { ...MIRROR, ...more });
	};
	/** Staggered plates over a face, some with vents, windows or hatches. A few show pipes instead. */
	const plating = (seed: number, face: number, [back, front]: Span, rows: Span[]): ModelPart[] => {
		const random = dice(seed);
		return rows.flatMap(([outer, inner], row) => {
			const parts: ModelPart[] = [];
			for (let end = front - row * 0.03; end > back + 0.03; ) {
				const start = Math.max(back, end - 0.06 - 0.09 * random());
				const span: Span = [start + 0.005, end];
				const [kind, rise] = [random(), 0.003 + 0.005 * random()];
				const part = (from: number, to: number): Span => [
					blend(span[0], span[1], from),
					blend(span[0], span[1], to)
				];
				const across = (from: number, to: number): Span => [
					blend(outer, inner, from),
					blend(outer, inner, to)
				];
				end = start;
				if (kind < 0.13) {
					parts.push(
						armor('nozzles', face, span, [outer, inner], 0.001),
						...[0.2, 0.5, 0.8].map((share) => {
							const u = blend(outer, inner, share);
							const at = (y: number) => add(on(face, y, u), outward(face, y), 0.004);
							return beam('trim', at(span[0]), at(span[1]), 0.005, undefined, {
								...MIRROR,
								...near
							});
						})
					);
					continue;
				}
				parts.push(
					armor(kind > 0.72 ? 'plating' : 'hull', face, span, [outer, inner], rise, {}, 0.002)
				);
				if (kind > 0.86)
					parts.push(
						armor('nozzles', face, part(0.2, 0.8), across(0.2, 0.8), rise + 0.002, RADIATOR)
					);
				else if (kind > 0.72)
					parts.push(
						armor('hull', face, part(0.18, 0.82), across(0.2, 0.8), rise + 0.005, {}, 0.002),
						armor('windows', face, part(0.25, 0.75), across(0.44, 0.58), rise + 0.006, {
							...PORTS,
							...near
						})
					);
				else
					for (const color of ['trim', 'nozzles', 'plating'] as const) {
						const [y, u] = [0.12 + 0.6 * random(), 0.1 + 0.6 * random()];
						parts.push(
							armor(
								color,
								face,
								part(y, y + 0.06 + 0.12 * random()),
								across(u, u + 0.06 + 0.16 * random()),
								rise + 0.003 + 0.005 * random(),
								near
							)
						);
					}
			}
			return parts;
		});
	};
	return { armor, plating };
}

const LIP = -0.108;
/**
 * The lower hull from the nose back: y, half its width, where its slope ends (half width, height),
 * then the keel where it meets the hull and at its bottom.
 */
const KEEL = [
	[0.975, 0.047, 0.03, -0.116, 0.012, -0.12, 0.008, -0.126],
	[0.72, 0.147, 0.098, -0.135, 0.036, -0.142, 0.028, -0.163],
	[0.3, 0.21, 0.138, -0.15, 0.056, -0.157, 0.045, -0.192],
	[0.1, 0.236, 0.152, -0.155, 0.062, -0.162, 0.05, -0.204],
	[-0.19, 0.246, 0.16, -0.158, 0.066, -0.165, 0.054, -0.208],
	[-0.26, 0.248, 0.16, -0.158, 0.104, -0.163, 0.09, -0.208],
	[-0.49, 0.254, 0.16, -0.156, 0.104, -0.162, 0.09, -0.208],
	[-0.56, 0.255, 0.16, -0.154, 0.076, -0.16, 0.062, -0.202],
	[-0.73, 0.257, 0.16, -0.144, 0.112, -0.15, 0.096, -0.18],
	[-0.86, 0.236, 0.15, -0.122, 0.1, -0.127, 0.086, -0.144]
];
const [SLOPE, FLAT, WALL, BASE] = [0, 1, 2, 3];
/** The hangar in the keel: its place along y and half its width. */
const BAY: Span = [-0.12, 0.13];
const BAY_HALF = 0.036;
const REACTOR = -0.375;

function keelAt(y: number): Point[] {
	const [, wide, slope, slopeZ, foot, footZ, base, baseZ] = along(KEEL, y);
	return [
		[wide, y, LIP],
		[slope, y, slopeZ],
		[foot, y, footZ],
		[base, y, baseZ],
		[0, y, baseZ]
	];
}

/** A flat box from one height to another. */
function slab(
	color: Paint,
	[x, y]: Span,
	[w, l]: Span,
	[top, bottom]: Span,
	more: More = {}
): ModelPart {
	const corners = (z: number): Point[] => [
		[x - w / 2, y - l / 2, z],
		[x + w / 2, y - l / 2, z],
		[x + w / 2, y + l / 2, z],
		[x - w / 2, y + l / 2, z]
	];
	return solid(color, corners(top), corners(bottom), more);
}

/** A shallow trench of machinery along a side, between two lips and crossed by posts. */
function trench(
	seed: number,
	edge: (y: number) => number,
	[back, front]: Span,
	[low, high]: Span,
	pitch: number
): ModelPart[] {
	const random = dice(seed);
	const bar = (
		color: Paint,
		[from, to]: Span,
		[bottom, top]: Span,
		out: number,
		more: More = {}
	): ModelPart => {
		const slice = (y: number): Point[] => {
			const x = edge(y);
			return [
				[x - 0.02, y, bottom],
				[x + out, y, bottom],
				[x + out, y, top],
				[x - 0.02, y, top]
			];
		};
		return solid(color, slice(from), slice(to), { ...MIRROR, ...more });
	};
	const count = Math.max(1, Math.round((front - back) / pitch));
	const step = (front - back) / count;
	return Array.from({ length: count }, (_, i): ModelPart[] => {
		const from = back + i * step;
		const to = from + step;
		const inner: Span = [from + 0.002, to - 0.002];
		return [
			bar('nozzles', [from, to], [low, high], 0.002),
			bar(i % 4 === 2 ? 'plating' : 'hull', inner, [high, high + 0.018], 0.015),
			bar('hull', inner, [low - 0.018, low], 0.017),
			bar('plating', [from - 0.004, from + 0.004], [low, high], 0.012),
			bar('windows', [from + 0.008, to - 0.006], [high - 0.008, high - 0.002], 0.004, PORTS),
			bar('trim', [from, to], [low + 0.004, low + 0.009], 0.007, near),
			...(['trim', 'plating', 'hull'] as const).map((color, n) => {
				const y = blend(from + 0.01, to - 0.016, (n + random() * 0.7) / 3);
				const foot = blend(low, high, random() * 0.35);
				const tall = (high - low) * (0.25 + 0.35 * random());
				return bar(
					color,
					[y, y + step * (0.1 + 0.14 * random())],
					[foot, foot + tall],
					0.005 + 0.007 * random(),
					near
				);
			})
		];
	}).flat();
}

/** The keel, with an opening for the hangar, and the sloped hull above it. */
function keelHull(): ModelPart[] {
	const cuts = [...KEEL.map(([y]) => y), ...BAY].sort((a, b) => b - a);
	return cuts.slice(1).flatMap((back, i) => {
		const front = cuts[i];
		const gap = back >= BAY[0] && front <= BAY[1] ? BAY_HALF : 0;
		const upper = (y: number): Point[] => {
			const [lip, slope, foot] = keelAt(y);
			return [[0, y, -0.07], [lip[0], y, -0.07], lip, slope, foot, [0, y, foot[2]]];
		};
		const lower = (y: number): Point[] => {
			const [, , foot, base] = keelAt(y);
			const top = foot[2] + 0.002;
			return [[gap, y, top], [foot[0], y, top], base, [gap, y, base[2]]];
		};
		return [upper, lower].map((slice) => solid('hull', slice(back), slice(front), MIRROR));
	});
}

/** A lit hangar in the keel, with two shuttles in their cradles. */
function hangar(): ModelPart[] {
	const [ceiling, sill] = [keelAt(0)[2][2] - 0.0015, keelAt(0)[3][2]];
	const long = BAY[1] - BAY[0];
	return [
		slab('nozzles', [0, 0.005], [BAY_HALF * 2, long], [ceiling + 0.004, ceiling]),
		slab('windows', [BAY_HALF - 0.004, 0.005], [0.005, long * 0.94], [ceiling, ceiling - 0.006], {
			...MIRROR,
			...LIT
		}),
		...steps(5).map((share) =>
			slab(
				'trim',
				[0, blend(BAY[0] + 0.006, BAY[1] - 0.006, share)],
				[BAY_HALF * 2, 0.007],
				[ceiling, ceiling - 0.012]
			)
		),
		...[-0.045, 0.055].flatMap((y) => [
			slab('hull', [0, y], [0.022, 0.05], [ceiling, ceiling - 0.018], near),
			slab('plating', [0, y - 0.006], [0.04, 0.018], [ceiling - 0.004, ceiling - 0.012], near),
			slab('faction', [0, y + 0.012], [0.0225, 0.007], [ceiling, ceiling - 0.0185], near)
		]),
		slab('faction', [BAY_HALF + 0.005, 0.005], [0.006, long], [sill + 0.002, sill - 0.005], MIRROR),
		...BAY.map((y) =>
			slab('trim', [0, y], [BAY_HALF * 2 + 0.024, 0.012], [sill + 0.01, sill - 0.007])
		)
	];
}

/** The bottom of the reactor, a low dome with braces around it. */
function reactor(): ModelPart[] {
	const bottom = keelAt(REACTOR)[3][2];
	const spot = (angle: number, r: number, z: number): Point => [
		Math.cos(angle) * r,
		REACTOR + Math.sin(angle) * r,
		bottom - z
	];
	const ring = (r: number, z: number): Point[] =>
		Array.from({ length: 20 }, (_, i) => spot((i * Math.PI) / 10, r, z));
	const tier = (color: Paint, [r, z]: Span, [r2, z2]: Span, more: More = {}) =>
		solid(color, ring(r, z), ring(r2, z2), more);
	return [
		tier('plating', [0.082, -0.002], [0.078, 0.007]),
		tier('nozzles', [0.07, 0], [0.069, 0.009]),
		tier('hull', [0.06, 0], [0.052, 0.02]),
		tier('hull', [0.052, 0.02], [0.034, 0.032]),
		tier('trim', [0.034, 0.03], [0.03, 0.035]),
		tier('windows', [0.02, 0.03], [0.018, 0.037], LIT),
		...Array.from({ length: 10 }, (_, i) => {
			const angle = ((i + 0.5) * Math.PI) / 5;
			return beam('trim', spot(angle, 0.076, 0.006), spot(angle, 0.05, 0.021), 0.007);
		})
	];
}

/** Everything under the cruiser's decks: a stepped keel, sloped armor and trenches along the sides. */
export function cruiserBelly(side: number): ModelPart[] {
	const keel = faceted(keelAt);
	const FLANK = [
		[0.34, 0.274, -0.112],
		[0.06, side - 0.004, -0.13],
		[-0.56, side - 0.004, -0.13],
		[-0.64, side - 0.05, -0.114]
	];
	/** The underside of a side hull, from its edge to the step beside the main hull. */
	const flankAt = (y: number): Point[] => {
		const [, x, z] = along(FLANK, y);
		return [
			[x, y, -0.086],
			[x - 0.036, y, z],
			[0.226, y, z - 0.004]
		];
	};
	const flank = faceted(flankAt);
	const flanks = FLANK.slice(1).map(([back], i) => {
		const slice = (y: number): Point[] => {
			const [edge, ...rest] = flankAt(y);
			return [[0.226, y, -0.07], [edge[0], y, -0.07], edge, ...rest];
		};
		return solid('hull', slice(back), slice(FLANK[i][0]), MIRROR);
	});

	// A deck of windows along the keel, between two bands and crossed by buttresses.
	const walls = KEEL.slice(1).flatMap(([back], i): ModelPart[] => {
		const front = Math.min(0.9, KEEL[i][0]);
		const span: Span = [back + 0.003, front - 0.003];
		const count = Math.max(1, Math.round((front - back) / 0.055));
		return [
			keel.armor('plating', WALL, span, [0.04, 0.26], 0.005),
			keel.armor('windows', WALL, span, [0.36, 0.52], 0.0015, PORTS),
			keel.armor('hull', WALL, span, [0.66, 0.98], 0.005),
			...Array.from({ length: count }, (_, k) => {
				const y = blend(back, front, (k + 0.5) / count);
				return keel.armor('hull', WALL, [y - 0.005, y + 0.005], [0.02, 0.98], 0.009, {}, 0.001);
			})
		];
	});

	const BOW = [
		[0.98, 0.05],
		[0.72, 0.15],
		[0.1, 0.24]
	];
	const bow = (y: number) => along(BOW, y)[1] * 0.985;
	const beside = () => side - 0.002;
	const halves: Span[] = [
		[0.06, 0.49],
		[0.55, 0.95]
	];
	return [
		...keelHull(),
		...flanks,
		...walls,
		...keel.plating(311, SLOPE, [-0.56, 0.9], halves),
		...keel.plating(313, FLAT, [-0.82, 0.88], halves),
		...keel.plating(317, BASE, [0.17, 0.84], [[0.3, 0.92]]),
		...keel.plating(319, BASE, [-0.84, -0.5], [[0.24, 0.92]]),
		...flank.plating(323, 1, [-0.56, 0.28], halves),
		...flank.plating(327, 0, [-0.54, 0.05], [[0.1, 0.9]]),
		// A stripe along the middle of the keel.
		keel.armor('faction', BASE, [0.18, 0.7], [0.84, 1], 0.009),
		keel.armor('faction', BASE, [-0.72, -0.58], [0.84, 1], 0.009),
		// Pipes in the step between the main hull and the side hulls.
		...[0.217, 0.204].map((x, i) =>
			beam(i ? 'plating' : 'trim', [x, 0.26, -0.12], [x, -0.55, -0.132], 0.009, undefined, {
				...MIRROR,
				...near
			})
		),
		...hangar(),
		...reactor(),
		...trench(331, bow, [0.42, 0.76], [-0.062, -0.012], 0.06),
		...trench(337, beside, [-0.56, -0.385], [-0.042, 0.022], 0.058),
		...trench(341, beside, [-0.095, 0.045], [-0.042, 0.022], 0.047),
		// Radiators under the engine blocks.
		slab('trim', [0.28, -0.77], [0.15, 0.09], [-0.1, -0.123], MIRROR),
		slab('nozzles', [0.28, -0.77], [0.12, 0.07], [-0.1, -0.126], { ...MIRROR, ...RADIATOR }),
		...[-0.03, 0.03].map((dx) =>
			slab('hull', [0.28 + dx, -0.77], [0.014, 0.09], [-0.1, -0.13], MIRROR)
		)
	];
}
