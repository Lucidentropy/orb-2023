import { seededRandom, type Random } from '$lib/orbitalVelocity/random';
import type { BlockPart, ModelPart, ShipDetail, ShipEngine } from '$lib/types/orbitalVelocity';
import { capitalDrive } from './capitalParts';
import { near } from './hullForms';
import { prismHull, stationAt, type Station } from './prismHull';
import { block, lathe, MIRROR } from './shipParts';
import {
	add,
	beam,
	blend,
	cross,
	fine,
	fineBoth,
	minus,
	sheet,
	solid,
	unit,
	type More,
	type Paint,
	type Point
} from './solidParts';

type CabinStyle = 'raked' | 'upright' | 'wraparound';
type Span = [number, number];
export type Hull = ReturnType<typeof hullOf>;

const TURN = Math.PI * 2;

export const choice = (label: string, names: string[], start = 0): ShipDetail => ({
	label,
	min: 0,
	max: names.length - 1,
	step: 1,
	start,
	names
});

export const FITTINGS = {
	scheme: choice('Paint scheme', [
		'Plain',
		'Band',
		'Side stripe',
		'Two-tone',
		'Hazard stripes',
		'Checkers',
		'Patched up',
		'Racing stripes'
	]),
	bow: choice('Bow', ['Bumper', 'Grille', 'Winch', 'Tyres', 'Crash bars', 'Searchlights']),
	roof: choice('Cab roof', [
		'Beacon bar',
		'Dish',
		'Cooler',
		'Floodlights',
		'Aerials',
		'Luggage rack',
		'Radar',
		'Horns'
	]),
	seed: { label: 'Mix of gear', min: 0, max: 999, step: 1, start: 7 }
} satisfies Record<string, ShipDetail>;

export const rolls = (seed: number, use: number): Random => seededRandom(seed * 6151 + use * 911);

const pick = <T>(all: readonly T[], random: Random): T => all[Math.floor(random() * all.length)];

export function rod(
	color: Paint,
	a: Point,
	b: Point,
	r: number,
	more: More = {},
	sides = 8,
	to = r
): ModelPart {
	const along = unit(minus(b, a));
	const side = unit(cross(along, Math.abs(along[2]) > 0.95 ? [0, 1, 0] : [0, 0, 1]));
	const up = cross(side, along);
	const ring = (at: Point, size: number) =>
		Array.from({ length: sides }, (_, i) => {
			const angle = ((i + 0.5) / sides) * TURN;
			return add(add(at, side, Math.cos(angle) * size), up, Math.sin(angle) * size);
		});
	return solid(color, ring(a, r), ring(b, to), { surface: undefined, ...more });
}

export function torus(
	color: Paint,
	at: Point,
	axis: Point,
	r: number,
	thick: number,
	more: More = {}
): ModelPart {
	const along = unit(axis);
	const side = unit(cross(along, Math.abs(along[2]) > 0.95 ? [0, 1, 0] : [0, 0, 1]));
	const up = cross(side, along);
	return {
		color,
		...more,
		skin: Array.from({ length: 17 }, (_, i) => {
			const angle = (i / 16) * TURN;
			const out = add(add([0, 0, 0], side, Math.cos(angle)), up, Math.sin(angle));
			return Array.from({ length: 9 }, (_, n) => {
				const turn = (-n / 8) * TURN;
				return add(add(at, out, r + Math.cos(turn) * thick), along, Math.sin(turn) * thick);
			});
		})
	};
}

export const tyre = (at: Point, axis: Point, r: number, more: More = {}): ModelPart[] => [
	torus('nozzles', at, axis, r * 0.72, r * 0.3, more),
	rod(
		'plating',
		add(at, unit(axis), -r * 0.12),
		add(at, unit(axis), r * 0.12),
		r * 0.46,
		{ ...more, ...near },
		10
	)
];

export function railing(points: Point[], high: number, r: number, more: More = {}): ModelPart[] {
	const up = (point: Point, share = 1): Point => add(point, [0, 0, high * share]);
	return points.flatMap((point, i) => [
		rod('trim', point, up(point), r, { ...near, ...more }, 5),
		...(i
			? [
					rod('trim', up(points[i - 1]), up(point), r * 1.2, { ...near, ...more }, 5),
					rod('trim', up(points[i - 1], 0.5), up(point, 0.5), r * 0.8, { ...near, ...more }, 4)
				]
			: [])
	]);
}

export function hullOf(rows: Station[], x = 0) {
	const hull = prismHull(rows, x);
	const at = (y: number) => stationAt(rows, y);
	const run = (
		color: Paint,
		[from, to]: Span,
		face: number,
		across: Span = [0, 1],
		lift = 0.004,
		more: More = {}
	): ModelPart[] => {
		const stops = [from, ...rows.map(([y]) => y).filter((y) => y > from && y < to), to].sort(
			(a, b) => a - b
		);
		return stops
			.slice(1)
			.map((y, i) =>
				hull.panel(color, [stops[i], y], face, across, lift, { surface: undefined, ...more })
			);
	};
	const slash = (
		color: Paint,
		y: number,
		wide: number,
		slant: number,
		face: number,
		[l, r]: Span = [0, 1],
		lift = 0.004,
		more: More = {}
	): ModelPart => {
		const loop = (h: number): Point[] => [
			hull.spot(y + wide, face, l, h),
			hull.spot(y + wide + slant, face, r, h),
			hull.spot(y + slant, face, r, h),
			hull.spot(y, face, l, h)
		];
		return solid(color, loop(-0.001), loop(lift), { surface: undefined, ...more });
	};
	return { ...hull, rows, x, at, run, slash, bow: rows[0][0], stern: rows[rows.length - 1][0] };
}

export function plating(
	hull: Hull,
	count: number,
	{ skirt = true, rail = 0.5, deck = true }: { skirt?: boolean; rail?: number; deck?: boolean } = {}
): ModelPart[] {
	const more = hull.x ? { mirror: true } : {};
	const all: Span = [hull.stern + 0.004, hull.bow - 0.004];
	const sides = [2, 6];
	return [
		...(skirt
			? [3, 4, 5].flatMap((face) => hull.run('plating', all, face, [0, 1], 0.004, more))
			: []),
		...(rail
			? sides.flatMap((face) => [
					...hull.run('trim', all, face, [rail - 0.05, rail + 0.05], 0.013, more),
					...hull.run('nozzles', all, face, [rail - 0.075, rail + 0.075], 0.006, more)
				])
			: []),
		...Array.from({ length: count }, (_, i) => {
			const y = blend(all[0], all[1], (i + 1) / (count + 1));
			return (deck ? [0, 1, 2, 6, 7] : [1, 2, 6, 7]).map((face) =>
				hull.panel('nozzles', [y - 0.0025, y + 0.0025], face, [0, 1], 0.0015, { ...near, ...more })
			);
		}).flat()
	];
}

export function bays(
	hull: Hull,
	random: Random,
	[from, to]: Span,
	count: number,
	face: number,
	[l, r]: Span,
	m: number,
	kinds: readonly Bay[] = BAYS
): ModelPart[] {
	const more = hull.x ? { mirror: true } : {};
	const close = { ...near, ...more };
	const pitch = (to - from) / count;
	let last: Bay | undefined;
	return Array.from({ length: count }, (_, i): ModelPart[] => {
		const kind = pick(
			kinds.filter((one) => one !== last),
			random
		);
		last = kind;
		const [a, b]: Span = [from + pitch * (i + 0.08), from + pitch * (i + 0.92)];
		const y = (share: number) => blend(a, b, share);
		const u = (share: number) => blend(l, r, share);
		const lay = (
			color: Paint,
			[y0, y1]: Span,
			[u0, u1]: Span,
			lift: number,
			rest: More = close
		): ModelPart =>
			hull.panel(color, [y(y0), y(y1)], face, [u(u0), u(u1)], lift, {
				surface: undefined,
				...rest
			});
		const pipe = (share: number, color: Paint) =>
			rod(
				color,
				hull.spot(y(0), face, u(share), m * 0.09),
				hull.spot(y(1), face, u(share), m * 0.09),
				m * 0.07,
				more,
				6
			);
		switch (kind) {
			case 'vent':
				return [
					lay('trim', [0, 1], [0, 1], m * 0.05, more),
					lay('nozzles', [0.06, 0.94], [0.1, 0.9], m * 0.07, more),
					...Array.from({ length: 6 }, (_, n) =>
						lay('plating', [0.1 + n * 0.14, 0.18 + n * 0.14], [0.14, 0.86], m * 0.12)
					)
				];
			case 'locker':
				return [
					lay('nozzles', [0, 1], [0, 1], m * 0.03, more),
					lay('hull', [0.05, 0.48], [0.08, 0.92], m * 0.09, more),
					lay('hull', [0.52, 0.95], [0.08, 0.92], m * 0.09, more),
					lay('trim', [0.4, 0.45], [0.35, 0.65], m * 0.15),
					lay('trim', [0.55, 0.6], [0.35, 0.65], m * 0.15),
					lay('otherCrates', [0.72, 0.88], [0.2, 0.4], m * 0.1)
				];
			case 'door':
				return [
					lay('trim', [0.22, 0.78], [-0.05, 1.05], m * 0.06, more),
					lay('nozzles', [0.26, 0.74], [0, 1], m * 0.075, more),
					lay('crates', [0.29, 0.71], [0.03, 0.97], m * 0.11, more),
					lay('glass', [0.4, 0.6], [0.16, 0.4], m * 0.13, { ...close, gloss: 1 }),
					lay('trim', [0.6, 0.65], [0.5, 0.7], m * 0.17),
					lay('windows', [0.82, 0.88], [0.1, 0.3], m * 0.09, { ...close, light: 'steady' })
				];
			case 'windows':
				return hull.windows(3, [y(0.06), y(0.94)], face, [u(0.1), u(0.62)], more);
			case 'radiator':
				return [
					lay('trim', [0, 1], [0, 1], m * 0.05, more),
					lay('plating', [0.04, 0.96], [0.08, 0.92], m * 0.1, { ...more, surface: 'radiator' }),
					lay('trim', [0.47, 0.53], [0.02, 0.98], m * 0.13)
				];
			case 'pipes':
				return [
					pipe(0.2, 'trim'),
					pipe(0.48, 'crates'),
					pipe(0.76, 'trim'),
					...[0.15, 0.85].map((share) =>
						lay('nozzles', [share - 0.04, share + 0.04], [0.02, 0.94], m * 0.2)
					)
				];
			case 'sign':
				return [
					lay('nozzles', [0.08, 0.92], [0.1, 0.9], m * 0.04, more),
					lay('otherCrates', [0.11, 0.89], [0.16, 0.84], m * 0.07, more),
					lay('hull', [0.18, 0.3], [0.26, 0.74], m * 0.09),
					lay('hull', [0.36, 0.82], [0.3, 0.42], m * 0.09),
					lay('hull', [0.36, 0.7], [0.54, 0.66], m * 0.09)
				];
			case 'shutter':
				return [
					lay('nozzles', [0, 1], [0, 1], m * 0.03, more),
					...Array.from({ length: 5 }, (_, n) =>
						lay('trim', [0.05, 0.95], [0.04 + n * 0.19, 0.18 + n * 0.19], m * 0.09, more)
					)
				];
		}
	}).flat();
}

const BAYS = [
	'vent',
	'locker',
	'door',
	'windows',
	'radiator',
	'pipes',
	'sign',
	'shutter',
	'vent',
	'locker'
] as const;
export type Bay = (typeof BAYS)[number];

export function painted(hull: Hull, scheme: number, [from, to]: Span, seed: number): ModelPart[] {
	const more = hull.x ? { mirror: true } : {};
	const long = to - from;
	const at = (share: number) => from + long * share;
	const round = [0, 1, 2, 6, 7];
	const thin = 0.0025;
	switch (scheme) {
		case 1:
			return round.flatMap((face) => [
				...hull.run('otherCrates', [at(0.58), at(0.72)], face, [0, 1], thin, more),
				...hull.run('trim', [at(0.74), at(0.76)], face, [0, 1], thin, more)
			]);
		case 2:
			return [
				...hull.run('otherCrates', [from, to], 1, [0.1, 0.9], thin, more),
				...hull.run('otherCrates', [from, to], 7, [0.1, 0.9], thin, more),
				...hull.run('crates', [from, to], 2, [0.06, 0.18], thin, more),
				...hull.run('crates', [from, to], 6, [0.82, 0.94], thin, more)
			];
		case 3:
			return round.flatMap((face) => [
				...hull.run('otherCrates', [at(0.56), hull.bow - 0.003], face, [0, 1], thin, more),
				...hull.run('trim', [at(0.545), at(0.56)], face, [0, 1], thin * 1.4, more)
			]);
		case 4:
			return [1, 7].flatMap((face) => [
				...hull.run('nozzles', [from, to], face, [0.05, 0.95], thin, more),
				...Array.from({ length: Math.round(long / 0.09) }, (_, i) =>
					hull.slash('crates', from + i * 0.09, 0.045, 0.03, face, [0.08, 0.92], thin * 2, more)
				)
			]);
		case 5:
			return [2, 6].flatMap((face) =>
				Array.from({ length: 24 }, (_, i) => {
					const [row, column] = [i % 2, Math.floor(i / 2)];
					const size = 0.032;
					const y = at(0.96) - (column * 2 + row + 1) * size;
					const top = face === 2 ? 0.05 + row * 0.16 : 0.79 - row * 0.16;
					return hull.panel('otherCrates', [y, y + size], face, [top, top + 0.16], thin, {
						surface: undefined,
						...more
					});
				}).slice(0, Math.max(6, Math.min(24, Math.floor(long / 0.032) - 2)))
			);
		case 6: {
			const random = rolls(seed, 6);
			return Array.from({ length: 11 }, () => {
				const [y, wide] = [at(random() * 0.85), 0.05 + random() * 0.13];
				const u = pick([0, 0.33, 0.5, 0.66], random);
				return hull.run(
					pick(['crates', 'otherCrates', 'trim', 'plating'], random),
					[y, Math.min(to, y + wide)],
					pick(round, random),
					[u, Math.min(1, u + 0.34)],
					thin * 1.4,
					more
				);
			}).flat();
		}
		case 7:
			return [
				...hull.run('otherCrates', [from, to], 0, [0.3, 0.42], thin, more),
				...hull.run('otherCrates', [from, to], 0, [0.58, 0.7], thin, more),
				...hull.run('otherCrates', [from, to], 2, [0.12, 0.3], thin, more),
				...hull.run('otherCrates', [from, to], 6, [0.7, 0.88], thin, more)
			];
		default:
			return [
				...hull.run('trim', [from, to], 2, [0.1, 0.14], thin, more),
				...hull.run('trim', [from, to], 6, [0.86, 0.9], thin, more)
			];
	}
}

export function prow(hull: Hull, kind: number, m: number): ModelPart[] {
	const [y, half, top, bottom] = hull.rows[0];
	const { x } = hull;
	const twin = x ? { mirror: true } : {};
	const close = { ...near, ...twin };
	const [z, high] = [(top + bottom) / 2, top - bottom];
	const box = (
		color: Paint,
		[u, v, t]: Point,
		[a, b, c]: Point,
		more: Partial<BlockPart> = close
	): ModelPart =>
		block(color, [x + u * half, y + v, z + t * high], [a * half * 2, b, c * high], more);
	const lamp = (u: number, t: number, size = 0.3): ModelPart[] => [
		box('trim', [u, 0.006, t], [0.15 * (size / 0.3), 0.022, size], twin),
		block(
			'windows',
			[x + u * half, y + 0.018, z + t * high],
			[half * 0.21 * (size / 0.3), 0.008, high * size * 0.66],
			{ ...twin, light: 'steady' }
		)
	];
	const spot = (u: number, v: number, t: number): Point => [x + u * half, y + v, z + t * high];
	const parts: ModelPart[] = [
		box('plating', [0, 0.003, 0], [0.92, 0.012, 0.86], twin),
		box('nozzles', [0, 0.008, -0.05], [0.56, 0.012, 0.5], twin),
		...[-0.86, 0.86].map((u) => box('trim', [u, 0.012, -0.32], [0.05, 0.025, 0.14]))
	];
	if (kind !== 5) parts.push(...lamp(-0.72, 0.16), ...lamp(0.72, 0.16));
	if (kind === 0) {
		parts.push(
			box('trim', [0, 0.026, -0.28], [1.08, 0.034, 0.34], { ...twin, bevel: high * 0.05 }),
			box('nozzles', [0, 0.044, -0.28], [1.0, 0.006, 0.24], twin),
			...Array.from({ length: 6 }, (_, i) =>
				sheet(
					'crates',
					[
						spot(-0.93 + i * 0.32, 0.049, -0.4),
						spot(-0.79 + i * 0.32, 0.049, -0.4),
						spot(-0.65 + i * 0.32, 0.049, -0.17),
						spot(-0.79 + i * 0.32, 0.049, -0.17)
					],
					0.004,
					{ surface: undefined, ...twin }
				)
			)
		);
	} else if (kind === 1) {
		parts.push(
			...Array.from({ length: 5 }, (_, i) =>
				box('trim', [0, 0.018, -0.25 + i * 0.105], [0.54, 0.018, 0.045], twin)
			),
			...[-0.5, 0.5].map((u) => box('trim', [u, 0.02, -0.05], [0.04, 0.026, 0.56], twin)),
			box('trim', [0, 0.022, -0.36], [0.98, 0.028, 0.14], { ...twin, bevel: high * 0.03 }),
			box('otherCrates', [0, 0.03, 0.02], [0.12, 0.014, 0.2])
		);
	} else if (kind === 2) {
		parts.push(
			rod('trim', spot(-0.42, 0.026, -0.05), spot(0.42, 0.026, -0.05), high * 0.15, twin, 12),
			...[-0.44, 0.44].map((u) =>
				rod(
					'crates',
					spot(u - 0.04, 0.026, -0.05),
					spot(u + 0.04, 0.026, -0.05),
					high * 0.24,
					twin,
					12
				)
			),
			...[-0.2, 0, 0.2].map((u) =>
				rod(
					'nozzles',
					spot(u - 0.03, 0.026, -0.05),
					spot(u + 0.03, 0.026, -0.05),
					high * 0.17,
					close
				)
			),
			rod('nozzles', spot(0, 0.03, -0.2), spot(0, 0.03, -0.6), m * 0.05, close, 5),
			box('crates', [0, 0.03, -0.64], [0.1, 0.03, 0.16])
		);
	} else if (kind === 3) {
		const r = Math.min(high * 0.4, half * 0.34);
		parts.push(
			...[-0.62, 0, 0.62].flatMap((u) => tyre(spot(u, 0.026, -0.2), [0, 1, 0], r, twin)),
			rod('trim', spot(-0.8, 0.012, 0.34), spot(0.8, 0.012, 0.34), m * 0.07, close, 6)
		);
	} else if (kind === 4) {
		const r = Math.max(m * 0.08, high * 0.035);
		const out = 0.045;
		parts.push(
			...[-0.42, 0.34].map((t) =>
				rod('crates', spot(-0.86, out, t), spot(0.86, out, t), r, twin, 6)
			),
			...[-0.86, -0.3, 0.3, 0.86].flatMap((u) => [
				rod('crates', spot(u, out, -0.42), spot(u, out, 0.34), r, twin, 6),
				rod('trim', spot(u, 0, -0.1), spot(u, out, -0.1), r * 0.8, close, 5)
			])
		);
	} else {
		parts.push(
			...[-0.7, -0.26, 0.26, 0.7].flatMap((u) => [
				rod('trim', spot(u, 0, 0.12), spot(u, 0.03, 0.12), high * 0.2, twin, 12, high * 0.23),
				rod('windows', spot(u, 0.03, 0.12), spot(u, 0.036, 0.12), high * 0.17, {
					...twin,
					light: 'steady'
				})
			]),
			box('trim', [0, 0.02, -0.34], [0.96, 0.026, 0.13], twin)
		);
	}
	return parts;
}

export function roofGear(kind: number, [x, y, z]: Point, wide: number, m: number): ModelPart[] {
	const at = (u: number, v: number, t: number): Point => [x + u * m, y + v * m, z + t * m];
	const box = (
		color: Paint,
		spot: Point,
		[a, b, c]: Point,
		more: Partial<BlockPart> = {}
	): ModelPart => block(color, at(...spot), [a * m, b * m, c * m], more);
	const half = wide / 2 - 0.25;
	const whip = (u: number, v: number, tall: number) => [
		rod('nozzles', at(u, v, 0), at(u, v, 0.2), 0.09 * m, near, 6),
		rod('trim', at(u, v, 0.2), at(u, v - tall * 0.08, tall), 0.035 * m, {}, 5, 0.015 * m)
	];
	switch (kind) {
		case 1:
			return [
				rod('plating', at(0, -0.2, 0), at(0, -0.2, 0.45), 0.13 * m),
				rod('trim', at(0, -0.1, 0.62), at(0, 0.18, 0.9), 0.24 * m, {}, 14, 0.78 * m),
				rod('nozzles', at(0, 0.17, 0.89), at(0, 0.19, 0.91), 0.68 * m, near, 14),
				rod('trim', at(0, 0.18, 0.9), at(0, 0.6, 1.32), 0.035 * m, near, 5),
				box('crates', [0, 0.6, 1.32], [0.16, 0.16, 0.16], near)
			];
		case 2:
			return [
				box('hull', [0, -0.35, 0.28], [half * 1.7, 1.3, 0.56], { bevel: 0.07 * m }),
				rod('nozzles', at(0, -0.35, 0.55), at(0, -0.35, 0.6), 0.5 * m, {}, 14),
				...[0, 1, 2].map((i) => {
					const turn = (i / 3) * Math.PI;
					const [c, s] = [Math.cos(turn) * 0.46, Math.sin(turn) * 0.46];
					return rod('trim', at(-c, -0.35 - s, 0.62), at(c, -0.35 + s, 0.62), 0.04 * m, near, 4);
				}),
				...[-0.16, 0, 0.16].map((t) =>
					box('nozzles', [0, 0.31, 0.28 + t], [half * 1.4, 0.04, 0.08], near)
				)
			];
		case 3:
			return [
				box('plating', [0, 0.75, 0.14], [half * 2, 0.18, 0.16]),
				...[-1, -0.34, 0.34, 1].flatMap((u) => [
					box('trim', [u * half * 0.86, 0.8, 0.36], [0.44, 0.24, 0.36], { bevel: 0.04 * m }),
					box('windows', [u * half * 0.86, 0.94, 0.36], [0.34, 0.05, 0.26], { light: 'steady' })
				])
			];
		case 4:
			return [
				...whip(-half * 0.8, -0.9, 2.6),
				...whip(half * 0.8, -0.9, 2),
				...whip(half * 0.35, -1.1, 1.3),
				box('plating', [0, -0.95, 0.13], [half * 1.9, 0.4, 0.26], { bevel: 0.05 * m }),
				box('windows', [0, -0.73, 0.15], [0.5, 0.04, 0.08], { ...near, light: 'blips' })
			];
		case 5:
			return [
				...[-1, 1].map((u) =>
					rod('trim', at(u * half, -1.3, 0.2), at(u * half, 0.8, 0.2), 0.05 * m, {}, 5)
				),
				...[-1.2, -0.5, 0.2, 0.75].map((v) =>
					rod('trim', at(-half, v, 0.2), at(half, v, 0.2), 0.04 * m, near, 5)
				),
				box('crates', [-half * 0.4, -0.75, 0.46], [half * 0.95, 0.75, 0.46], { bevel: 0.05 * m }),
				box('otherCrates', [half * 0.5, -0.6, 0.4], [half * 0.72, 1, 0.34], { bevel: 0.1 * m }),
				box('hull', [0, 0.35, 0.37], [half * 1.6, 0.5, 0.28], { bevel: 0.05 * m }),
				box('nozzles', [-half * 0.4, -0.75, 0.7], [half * 0.97, 0.09, 0.03], near)
			];
		case 6:
			return [
				rod('plating', at(0, -0.3, 0), at(0, -0.3, 0.7), 0.12 * m),
				rod('trim', at(0, -0.3, 0.6), at(0, -0.3, 0.8), 0.24 * m, {}, 10),
				box('hull', [0, -0.3, 0.95], [half * 1.9, 0.24, 0.28], { bevel: 0.05 * m }),
				box('nozzles', [0, -0.16, 0.95], [half * 1.75, 0.05, 0.18], near),
				...whip(half * 0.8, -1.1, 1.5)
			];
		case 7:
			return [
				...[-0.34, 0.34].flatMap((u) => [
					rod('trim', at(u, -0.7, 0.24), at(u, 0.35, 0.24), 0.07 * m, {}, 8),
					rod('trim', at(u, 0.35, 0.24), at(u, 0.75, 0.24), 0.08 * m, {}, 10, 0.22 * m)
				]),
				box('plating', [0, -0.75, 0.2], [1.1, 0.4, 0.36], { bevel: 0.05 * m }),
				...[-1, 1].map((u) =>
					box('windows', [u * half * 0.85, -0.7, 0.17], [0.28, 0.28, 0.3], {
						light: 'blink',
						bevel: 0.05 * m
					})
				)
			];
		default:
			return [
				box('plating', [0, 0.1, 0.09], [half * 2, 0.46, 0.16]),
				...[-1, 1].map((u) =>
					box('windows', [u * half * 0.62, 0.1, 0.3], [half * 0.68, 0.4, 0.3], {
						light: 'blink',
						bevel: 0.06 * m
					})
				),
				box('trim', [0, 0.1, 0.28], [half * 0.46, 0.38, 0.26], { bevel: 0.04 * m })
			];
	}
}

export function decking(hull: Hull, seed: number, m: number, [from, to]: Span): ModelPart[] {
	const more = hull.x ? { mirror: true } : {};
	const close = { ...near, ...more };
	const random = rolls(seed, 8);
	const rows = Math.max(2, Math.round((to - from) / 0.17));
	const pitch = (to - from) / rows;
	const lay = (color: Paint, y: Span, face: number, u: Span, lift: number, rest: More = close) =>
		hull.panel(color, y, face, u, lift, { surface: undefined, ...rest });
	return Array.from({ length: rows }, (_, i): ModelPart[] => {
		const [a, b] = [from + pitch * (i + 0.08), from + pitch * (i + 0.92)];
		if (hull.rows.some(([y]) => y > a && y < b)) return [];
		const split = pick([0.34, 0.5, 0.66], random);
		const plates: Span[] = [
			[0.03, split - 0.015],
			[split + 0.015, 0.97]
		];
		const wide = hull.at((a + b) / 2)[1] * 2;
		return [
			...plates.flatMap(([l, r]) => {
				const sunk = random() < 0.3;
				const bolt = (y: number, u: number) =>
					lay(
						'trim',
						[y - m * 0.06, y + m * 0.06],
						0,
						[u - (m * 0.06) / wide, u + (m * 0.06) / wide],
						m * 0.06
					);
				const [v, w] = [a + m * 0.18, b - m * 0.18];
				const inset = (m * 0.18) / wide;
				const edge = m * 0.05;
				const slim = edge / wide;
				return [
					...(sunk
						? [
								lay('nozzles', [a, b], 0, [l, r], 0.0032),
								lay('plating', [a + edge, b - edge], 0, [l + slim, r - slim], m * 0.05, more)
							]
						: [
								lay('nozzles', [a, a + edge], 0, [l, r], 0.0032),
								lay('nozzles', [b - edge, b], 0, [l, r], 0.0032),
								lay('nozzles', [a, b], 0, [l, l + slim], 0.0032),
								lay('nozzles', [a, b], 0, [r - slim, r], 0.0032)
							]),
					...[v, w].flatMap((y) => [bolt(y, l + inset), bolt(y, r - inset)]),
					...(sunk
						? [0.25, 0.5, 0.75].map((share) =>
								lay(
									'trim',
									[blend(a, b, share) - m * 0.05, blend(a, b, share) + m * 0.05],
									0,
									[l + inset * 2, r - inset * 2],
									m * 0.09
								)
							)
						: [])
				];
			}),
			...[1, 7].flatMap((face) => [
				lay('trim', [a + pitch * 0.3, a + pitch * 0.52], face, [0.36, 0.44], m * 0.14),
				lay('nozzles', [a + pitch * 0.27, a + pitch * 0.32], face, [0.32, 0.48], m * 0.1),
				lay('nozzles', [a + pitch * 0.5, a + pitch * 0.55], face, [0.32, 0.48], m * 0.1)
			]),
			lay('trim', [a, b], 4, [0.22, 0.3], m * 0.2, more),
			lay('trim', [a, b], 4, [0.7, 0.78], m * 0.2, more),
			lay('nozzles', [a, b], 4, [0.38, 0.62], m * 0.08)
		];
	}).flat();
}

export function transom(hull: Hull, seed: number): ModelPart[] {
	const [y, half, top, bottom] = hull.rows[hull.rows.length - 1];
	const kind = Math.floor(rolls(seed, 9)() * 4);
	const [z, high] = [(top + bottom) / 2, top - bottom];
	const box = (
		color: Paint,
		[u, v, t]: Point,
		[a, b, c]: Point,
		more: Partial<BlockPart> = {}
	): ModelPart =>
		block(color, [hull.x + u * half, y - v, z + t * high], [a * half * 2, b, c * high], more);
	const parts: ModelPart[] = [
		box('plating', [0, 0.003, 0], [0.92, 0.012, 0.88]),
		box('trim', [0, 0.016, -0.36], [1.02, 0.03, 0.16], { bevel: high * 0.03 }),
		...[-0.76, 0.76].flatMap((u) => [
			box('trim', [u, 0.012, 0.16], [0.17, 0.018, 0.32]),
			box('leftLight', [u, 0.022, 0.22], [0.12, 0.006, 0.12], { light: 'steady' }),
			box('windows', [u, 0.022, 0.08], [0.12, 0.006, 0.09], { light: 'steady' })
		])
	];
	const slats = (u: number, wide: number) => [
		box('nozzles', [u, 0.012, 0.06], [wide, 0.012, 0.6]),
		...Array.from({ length: 5 }, (_, i) =>
			box('trim', [u, 0.02, -0.17 + i * 0.115], [wide * 0.92, 0.014, 0.05], near)
		)
	];
	if (kind === 0) return [...parts, ...slats(-0.28, 0.24), ...slats(0.28, 0.24)];
	if (kind === 1)
		return [
			...parts,
			box('trim', [0, 0.012, 0.06], [0.52, 0.012, 0.68]),
			...[-0.25, 0.25].flatMap((u) => [
				box('crates', [u, 0.02, 0.06], [0.23, 0.012, 0.6]),
				box('nozzles', [u, 0.027, 0.2], [0.13, 0.006, 0.12], near),
				box('trim', [u * 0.3, 0.03, 0.02], [0.02, 0.014, 0.22], near)
			])
		];
	const at = (u: number, v: number, t: number): Point => [hull.x + u * half, y - v, z + t * high];
	if (kind === 2)
		return [
			...parts,
			...slats(0.24, 0.3),
			rod('trim', at(-0.34, 0.01, 0.06), at(-0.34, 0.035, 0.06), high * 0.27, {}, 14),
			rod('plating', at(-0.34, 0.035, 0.06), at(-0.34, 0.045, 0.06), high * 0.2, {}, 14),
			rod('crates', at(-0.34, 0.045, 0.06), at(-0.34, 0.055, 0.06), high * 0.08, near, 8)
		];
	return [
		...parts,
		box('crates', [0, 0.02, -0.02], [0.26, 0.03, 0.42], { bevel: high * 0.03 }),
		torus('trim', at(0, 0.05, -0.08), [1, 0, 0], high * 0.13, high * 0.035),
		...[-0.42, 0.42].flatMap((u) => [
			rod('trim', at(u, 0.01, 0.05), at(u, 0.035, 0.05), high * 0.17, {}, 12),
			rod('nozzles', at(u, 0.035, 0.05), at(u, 0.04, 0.05), high * 0.12, near, 12)
		])
	];
}

const LOOSE = [
	'toolbox',
	'cans',
	'drums',
	'coil',
	'crates',
	'bottles',
	'tyre',
	'spool',
	'cones',
	'generator',
	'tarp',
	'cooler',
	'plant',
	'pipes'
] as const;
export type Loose = (typeof LOOSE)[number];

export function loose(random: Random, [x, y, z]: Point, m: number, only?: Loose): ModelPart[] {
	const kind = only ?? pick(LOOSE, random);
	const turned = random() < 0.5;
	const at = (u: number, v: number, t: number): Point =>
		turned ? [x + v * m, y - u * m, z + t * m] : [x + u * m, y + v * m, z + t * m];
	const box = (
		color: Paint,
		spot: Point,
		[a, b, c]: Point,
		more: Partial<BlockPart> = {}
	): ModelPart =>
		block(color, at(...spot), turned ? [b * m, a * m, c * m] : [a * m, b * m, c * m], more);
	const upright = (color: Paint, [u, v]: Span, r: number, [low, high]: Span, more: More = {}) =>
		rod(color, at(u, v, low), at(u, v, high), r * m, more, 12);
	const paint = pick(['crates', 'otherCrates', 'hull', 'trim'] as const, random);
	const second = paint === 'crates' ? 'otherCrates' : 'crates';
	switch (kind) {
		case 'toolbox':
			return [
				box(paint, [0, 0, 0.3], [1.1, 0.6, 0.6], { bevel: 0.05 * m }),
				...[0.18, 0.36].map((t) => box('nozzles', [0, 0, t], [1.12, 0.62, 0.03], near)),
				box('trim', [0, 0, 0.64], [0.6, 0.08, 0.07], near)
			];
		case 'cans':
			return [-0.42, 0, 0.42].flatMap((u, i) => [
				box(i === 1 ? second : paint, [u, 0, 0.32], [0.34, 0.6, 0.64], { bevel: 0.05 * m }),
				box('nozzles', [u, 0.16, 0.68], [0.1, 0.12, 0.1], near)
			]);
		case 'drums':
			return [
				[-0.36, -0.3],
				[0.36, -0.3],
				[0, 0.34]
			].flatMap(([u, v], i) => [
				upright(i === 2 ? second : paint, [u, v], 0.33, [0, 0.95]),
				upright('nozzles', [u, v], 0.345, [0.3, 0.35], near),
				upright('nozzles', [u, v], 0.345, [0.62, 0.67], near),
				upright('trim', [u, v], 0.26, [0.95, 0.97], near)
			]);
		case 'coil':
			return [
				torus(paint, at(0, 0, 0.1), [0, 0, 1], 0.5 * m, 0.09 * m),
				torus(paint, at(0.03, 0.02, 0.26), [0, 0, 1], 0.48 * m, 0.09 * m),
				torus(paint, at(0, -0.02, 0.42), [0, 0, 1], 0.44 * m, 0.08 * m, near)
			];
		case 'crates':
			return [
				box(paint, [-0.35, 0, 0.35], [0.75, 0.75, 0.7]),
				box(second, [0.45, -0.1, 0.27], [0.62, 0.62, 0.54]),
				box(paint, [-0.3, 0.02, 0.95], [0.55, 0.55, 0.45]),
				...[0.05, 0.62].map((t) => box('trim', [-0.35, 0, t], [0.79, 0.79, 0.05], near)),
				box('trim', [0.45, -0.1, 0.5], [0.66, 0.66, 0.05], near)
			];
		case 'bottles':
			return [
				...[-0.45, -0.15, 0.15, 0.45].flatMap((u, i) => [
					upright(i % 2 ? second : paint, [u, 0], 0.13, [0, 1.15]),
					upright('trim', [u, 0], 0.07, [1.15, 1.32], near)
				]),
				box('nozzles', [0, 0, 0.75], [1.24, 0.32, 0.07], near),
				box('plating', [0, 0, 0.04], [1.3, 0.45, 0.08])
			];
		case 'tyre':
			return [0.18, 0.5].flatMap((t, i) =>
				tyre(at(i * 0.06, 0, t), [0, 0, 1], 0.6 * m, i ? {} : near)
			);
		case 'spool':
			return [
				upright('crates', [0, 0], 0.62, [0, 0.1]),
				upright('nozzles', [0, 0], 0.44, [0.1, 0.72]),
				upright('crates', [0, 0], 0.62, [0.72, 0.82]),
				upright('trim', [0, 0], 0.16, [0.82, 0.86], near)
			];
		case 'cones':
			return [
				[-0.4, 0],
				[0.1, 0.25],
				[0.35, -0.3]
			].flatMap(([u, v]) => [
				box('nozzles', [u, v, 0.03], [0.42, 0.42, 0.06], near),
				rod('crates', at(u, v, 0.05), at(u, v, 0.75), 0.17 * m, {}, 8, 0.04 * m),
				rod('trim', at(u, v, 0.32), at(u, v, 0.46), 0.13 * m, near, 8, 0.1 * m)
			]);
		case 'generator':
			return [
				box('nozzles', [0, 0, 0.06], [1.3, 0.8, 0.12]),
				box(paint, [0, 0, 0.45], [1.15, 0.7, 0.66], { bevel: 0.06 * m }),
				box('plating', [0.59, 0, 0.45], [0.03, 0.52, 0.42], { surface: 'radiator' }),
				box('windows', [-0.3, 0, 0.79], [0.2, 0.12, 0.03], { ...near, light: 'blips' }),
				rod('trim', at(0.3, 0.1, 0.78), at(0.3, 0.1, 1.15), 0.07 * m, near, 6)
			];
		case 'tarp': {
			const loop = (a: number, b: number, t: number): Point[] => [
				at(-a, -b, t),
				at(a, -b, t),
				at(a, b, t),
				at(-a, b, t)
			];
			return [
				solid(paint, loop(0.75, 0.6, 0), loop(0.68, 0.52, 0.45), { surface: 'rough' }),
				solid(paint, loop(0.68, 0.52, 0.45), loop(0.34, 0.3, 0.8), { surface: 'rough' }),
				...[-0.25, 0.25].flatMap((u) => [
					beam('trim', at(u, -0.62, 0.02), at(u * 0.8, -0.3, 0.83), 0.025 * m, undefined, near),
					beam('trim', at(u * 0.8, -0.3, 0.83), at(u * 0.8, 0.3, 0.83), 0.025 * m, undefined, near),
					beam('trim', at(u * 0.8, 0.3, 0.83), at(u, 0.62, 0.02), 0.025 * m, undefined, near)
				])
			];
		}
		case 'cooler':
			return [
				box(second, [0, 0, 0.24], [0.8, 0.5, 0.48], { bevel: 0.05 * m }),
				box('trim', [0, 0, 0.52], [0.84, 0.54, 0.1], { bevel: 0.03 * m }),
				box('nozzles', [0, 0, 0.6], [0.4, 0.06, 0.05], near)
			];
		case 'plant':
			return [
				rod('crates', at(0, 0, 0), at(0, 0, 0.45), 0.2 * m, {}, 10, 0.3 * m),
				...Array.from({ length: 7 }, (_, i) => {
					const turn = (i / 7) * TURN;
					const far = 0.35 + random() * 0.3;
					return beam(
						'otherCrates',
						at(0, 0, 0.42),
						at(Math.cos(turn) * far, Math.sin(turn) * far, 0.8 + random() * 0.5),
						0.05 * m,
						0.09 * m,
						near,
						0.4
					);
				})
			];
		case 'pipes':
			return [
				...[-0.3, -0.1, 0.1, 0.3].map((u) =>
					rod(paint, at(u, -0.95, 0.12), at(u, 0.95, 0.12), 0.09 * m, {}, 7)
				),
				...[-0.2, 0, 0.2].map((u) =>
					rod('trim', at(u, -0.9, 0.29), at(u, 0.85, 0.29), 0.09 * m, {}, 7)
				),
				...[-0.6, 0.6].map((v) => box('nozzles', [0, v, 0.2], [0.86, 0.08, 0.42], near))
			];
	}
}

export function scattered(seed: number, spots: Point[], m: number, share = 0.8): ModelPart[] {
	const random = rolls(seed, 3);
	const left = [...LOOSE];
	return spots.flatMap((spot, i) => {
		const own = rolls(seed, 40 + i);
		const kind = left.splice(Math.floor(random() * left.length), 1)[0];
		return random() < share ? loose(own, spot, m, kind) : [];
	});
}

export function bottle(
	[x, z]: Span,
	[aft, fore]: Span,
	r: number,
	paint: Paint = 'hull',
	more: { mirror?: boolean | 'only' } = {}
): ModelPart[] {
	const cap = Math.min(r * 0.62, (fore - aft) * 0.24);
	const at = (share: number) => blend(aft, fore, share);
	const hoop = (
		y: number,
		long: number,
		size: number,
		color: Paint,
		rest: Partial<BlockPart> = {}
	) =>
		block(color, [x, y, z], [r * 2 * size, long, r * 2 * size], {
			round: true,
			segments: 24,
			...more,
			...rest
		});
	return [
		lathe(
			paint,
			[x, z],
			[
				[aft, r * 0.3],
				[aft + cap * 0.12, r * 0.62],
				[aft + cap * 0.45, r * 0.88],
				[aft + cap, r],
				[aft + cap, r],
				[fore - cap, r],
				[fore - cap, r],
				[fore - cap * 0.45, r * 0.88],
				[fore - cap * 0.12, r * 0.62],
				[fore, r * 0.3]
			],
			more
		),
		hoop(aft + cap, r * 0.16, 1.035, 'trim'),
		hoop(fore - cap, r * 0.16, 1.035, 'trim'),
		hoop(at(0.5), r * 0.7, 1.012, 'otherCrates'),
		hoop(at(0.5) + r * 0.44, r * 0.08, 1.018, 'nozzles', near),
		hoop(at(0.5) - r * 0.44, r * 0.08, 1.018, 'nozzles', near),
		block('trim', [x, fore + r * 0.08, z], [r * 0.42, r * 0.3, r * 0.42], {
			round: true,
			hollow: 0.6,
			open: 'front',
			...more
		}),
		block('plating', [x, at(0.3), z + r * 1.01], [r * 0.5, r * 0.7, r * 0.12], {
			...near,
			...more
		}),
		block('crates', [x, at(0.3), z + r * 1.12], [r * 0.26, r * 0.26, r * 0.16], {
			...near,
			...more
		})
	];
}

/** Pressure cab with separate panes and interior fittings. Dimensions here are in meters. */
export function cab(
	meters: number,
	[x, y, deck]: Point,
	width: number,
	crew: 1 | 2,
	style: CabinStyle
): ModelPart[] {
	const m = 2 / meters;
	const half = width / 2;
	const at = (xM: number, yM: number, zM: number): Point => [x + xM * m, y + yM * m, deck + zM * m];
	const box = (color: Paint, pos: Point, size: Point, more: Partial<BlockPart> = {}) =>
		block(color, at(...pos), [size[0] * m, size[1] * m, size[2] * m], more);
	const fore = style === 'upright' ? 2 : style === 'raked' ? 1.52 : 1.72;
	const browWidth = style === 'wraparound' ? half - 0.15 : half - 0.25;
	const frame = (wide: number, nose: number, z: number, shoulder: number): Point[] => [
		at(-wide, -1.57, z),
		at(wide, -1.57, z),
		at(wide, shoulder, z),
		at(wide * 0.63, nose, z),
		at(0, nose + 0.036, z),
		at(-wide * 0.63, nose, z),
		at(-wide, shoulder, z)
	];
	const sill = frame(half, 2.1, 0.98, 1.14);
	const brow = frame(browWidth, fore, 2.19, fore - 0.62);
	const floor = sill.map(([x, y]) => [x, y, deck + 0.085 * m] satisfies Point);
	const roof = brow.map(
		([px, py, pz]) => [x + (px - x) * 1.034, py, pz + 0.19 * m] satisfies Point
	);
	const parts: ModelPart[] = [
		solid('plating', floor, sill),
		solid('hull', brow, roof),
		box('hull', [0, -1.8, 1.15], [width, 0.49, 2.23], { bevel: 0.12 * m }),
		box('trim', [0, -2.057, 1.0], [1.12, 0.1, 2.06], { bevel: 0.105 * m }),
		box('nozzles', [0, -2.116, 0.99], [0.96, 0.045, 1.99], { bevel: 0.07 * m }),
		box('hull', [0, -2.151, 0.99], [0.87, 0.047, 1.92], { bevel: 0.06 * m }),
		box('glass', [0, -2.183, 1.51], [0.36, 0.022, 0.31], { bevel: 0.055 * m, gloss: 1 }),
		box('windows', [0.55, -2.12, 1.0], [0.082, 0.053, 0.24], { ...fine, light: 'steady' }),
		box('trim', [-0.32, -2.186, 0.97], [0.094, 0.07, 0.25], fine),
		box('plating', [0, -0.2, 0.16], [width * 0.88, 3.35, 0.13], { surface: 'radiator' }),
		box('plating', [0, fore - 0.4, 1.04], [width * 0.78, 0.56, 0.28], {
			bevel: 0.1 * m,
			front: [0.84, 0.54]
		})
	];
	for (let i = 0; i < sill.length; i++) {
		const n = (i + 1) % sill.length;
		if (i === 0) parts.push(sheet('plating', [sill[i], sill[n], brow[n], brow[i]], 0.045 * m));
		else
			parts.push({
				color: 'glass',
				clear: true,
				gloss: 0.95,
				skin: [
					[sill[n], sill[i]],
					[brow[n], brow[i]]
				]
			});
		parts.push(
			beam('trim', sill[i], brow[i], 0.043 * m, 0.032 * m),
			beam('plating', sill[i], sill[n], 0.067 * m),
			beam('trim', brow[i], brow[n], 0.045 * m)
		);
	}
	for (const side of [-1, 1]) {
		const outer = side * half;
		parts.push(
			beam('trim', at(outer, -1.61, 0.54), at(outer, 1.14, 0.54), 0.045 * m),
			beam(
				'nozzles',
				at(side * browWidth, -0.4, 2.29),
				at(side * browWidth * 0.78, 0.94, 2.29),
				0.034 * m,
				undefined,
				fine
			),
			beam(
				'trim',
				at(side * 0.61, -2.11, 0.44),
				at(side * 0.61, -2.29, -0.7),
				0.036 * m,
				undefined,
				fine
			)
		);
	}
	for (const step of [-0.13, -0.41, -0.69]) {
		parts.push(
			box('trim', [0, -2.24, step], [1.11, 0.33, 0.055], {
				...fine,
				surface: 'radiator'
			})
		);
	}
	for (const seatX of crew === 2 ? [-width * 0.235, width * 0.235] : [0]) {
		parts.push(
			box('nozzles', [seatX, -0.52, 0.34], [0.43, 0.48, 0.35], { ...fine, bevel: 0.04 * m }),
			box('otherCrates', [seatX, -0.44, 0.6], [0.58, 0.61, 0.16], { ...fine, bevel: 0.044 * m }),
			beam('plating', at(seatX, -0.71, 0.6), at(seatX, -0.88, 1.37), 0.23 * m, 0.2 * m, fine, 0.22),
			box('otherCrates', [seatX, -0.9, 1.43], [0.26, 0.13, 0.2], { ...fine, bevel: 0.034 * m }),
			box('trim', [seatX, fore - 0.45, 1.215], [0.52, 0.28, 0.048], { ...fine, bevel: 0.02 * m }),
			box('windows', [seatX, fore - 0.47, 1.246], [0.41, 0.17, 0.023], {
				...fine,
				light: 'steady'
			}),
			...[-0.28, 0.28].flatMap((offset) => [
				beam(
					'nozzles',
					at(seatX + offset, 0.01, 0.7),
					at(seatX + offset, 0.24, 0.93),
					0.042 * m,
					undefined,
					fine
				),
				box('trim', [seatX + offset, 0.25, 0.94], [0.085, 0.125, 0.095], {
					...fine,
					bevel: 0.02 * m
				})
			])
		);
	}
	return parts;
}

export function cover(
	x: number,
	y: number,
	z: number,
	w: number,
	l: number,
	mirror = false,
	color: Paint = 'hull'
): ModelPart[] {
	return [
		block('nozzles', [x, y, z], [w, l, 0.012], { mirror }),
		block(color, [x, y, z + 0.009], [w * 0.9, l * 0.9, 0.014], { mirror, bevel: 0.004 }),
		...[-1, 1].flatMap((side) =>
			[-1, 1].map((end) =>
				block('trim', [x + w * 0.38 * side, y + l * 0.38 * end, z + 0.018], [0.01, 0.01, 0.006], {
					mirror,
					closeUp: true
				})
			)
		),
		block('trim', [x, y + l * 0.26, z + 0.021], [w * 0.4, 0.008, 0.01], { mirror, closeUp: true })
	];
}

export function grate(
	[x, y, z]: Point,
	width: number,
	length: number,
	count = 6,
	mirror = false
): ModelPart[] {
	return [
		block('trim', [x, y, z], [width, length, 0.02], { mirror, bevel: 0.005 }),
		block('nozzles', [x, y, z + 0.006], [width * 0.88, length * 0.92, 0.014], { mirror }),
		...Array.from({ length: count }, (_, i) =>
			block(
				'plating',
				[x, y + length * 0.92 * ((i + 0.5) / count - 0.5), z + 0.014],
				[width * 0.86, (length * 0.42) / count, 0.014],
				{ mirror, closeUp: true }
			)
		)
	];
}

export function nacelle(
	x: number,
	y: number,
	z: number,
	w: number,
	l: number,
	scheme = 0
): ModelPart[] {
	const [h, fore, aft] = [w * 0.46, y + l / 2, y - l / 2];
	const hull = hullOf(
		[
			[fore, w * 0.34, z + h * 0.62, z - h * 0.7, 0.5],
			[fore - l * 0.13, w * 0.46, z + h * 0.94, z - h * 0.92, 0.42],
			[fore - l * 0.3, w * 0.5, z + h, z - h, 0.42],
			[aft + l * 0.1, w * 0.5, z + h, z - h, 0.42],
			[aft, w * 0.42, z + h * 0.82, z - h * 0.82, 0.5]
		],
		x
	);
	const span = (a: number, b: number): Span => [aft + l * a, aft + l * b];
	return [
		...hull.body('plating'),
		hull.band('trim', span(0.03, 0.08), w * 0.03),
		hull.band('hull', span(0.62, 0.74), w * 0.025, { surface: undefined }),
		hull.band('trim', span(0.755, 0.78), w * 0.03),
		block('nozzles', [x, fore + w * 0.01, z], [w * 0.5, w * 0.08, h * 0.96], { ...MIRROR }),
		...[-0.26, 0, 0.26].map((t) =>
			block('trim', [x, fore + w * 0.05, z + h * t], [w * 0.46, w * 0.05, h * 0.12], MIRROR)
		),
		...[0, 1, 2].flatMap((face) => [
			hull.panel('nozzles', span(0.16, 0.56), face, [0.1, 0.9], w * 0.015, MIRROR),
			...hull.ribs(
				face === 1 ? 'hull' : 'trim',
				7,
				span(0.2, 0.52),
				face,
				[0.16, 0.84],
				l * 0.026,
				w * 0.045,
				fineBoth
			)
		]),
		...(scheme % 2
			? hull.run('crates', span(0.8, 0.99), 0, [0.1, 0.9], w * 0.02, MIRROR)
			: hull.run('otherCrates', span(0.8, 0.99), 1, [0.1, 0.9], w * 0.02, MIRROR)),
		rod(
			'nozzles',
			[x + w * 0.55, aft + l * 0.12, z - h * 0.35],
			[x + w * 0.55, fore - l * 0.2, z - h * 0.35],
			w * 0.05,
			MIRROR,
			7
		),
		...[0.2, 0.42, 0.64].map((share) =>
			block(
				'trim',
				[x + w * 0.54, aft + l * share, z - h * 0.35],
				[w * 0.13, l * 0.03, w * 0.15],
				fineBoth
			)
		)
	];
}

export type Mounts = Parameters<typeof capitalDrive>[1];

function collar({ at: [x, y, z], radius: r }: ShipEngine, style: number): ModelPart[] {
	const grid = style === 2 || style === 4;
	const point = (theta: number, radius: number, offset: number): Point => [
		x + radius * Math.cos(theta),
		y + offset,
		z + radius * Math.sin(theta)
	];
	const segments = grid ? 4 : 10;
	const parts: ModelPart[] = [];
	for (let i = 0; i < segments; i++) {
		const theta = ((i + (grid ? 0.5 : 0)) * 2 * Math.PI) / segments;
		const width = r * (grid ? 0.11 : 0.075);
		parts.push(
			beam(
				'trim',
				point(theta, r * 1.2, r * 0.37),
				point(theta, r * 1.34, r * 0.05),
				width,
				width * 0.76,
				fine
			),
			beam(
				'nozzles',
				point(theta, r * 1.31, r * 0.1),
				point(theta, r * 1.13, -r * 0.29),
				width * 0.64,
				width * 0.39,
				fine
			)
		);
	}
	return parts;
}

export function workDrive(style: number, mounts: Mounts) {
	const main = capitalDrive(style, mounts);
	const fittings: More = { ...MIRROR, closeUp: true };
	for (const [x, y, z, r] of mounts) {
		const mount = (dx: number, dy: number, dz: number): Point => [
			x + dx * r,
			y + dy * r,
			z + dz * r
		];
		main.nozzles.push(
			beam(
				'plating',
				mount(-0.93, -0.06, 0.42),
				mount(-1.16, 0.89, 0.51),
				r * 0.19,
				r * 0.12,
				fittings
			),
			beam('trim', mount(0.94, -0.06, 0.42), mount(1.17, 0.87, 0.51), r * 0.17, r * 0.1, fittings),
			block('nozzles', mount(0, 0.07, 0.88), [r * 0.9, r * 0.69, r * 0.26], {
				...fittings,
				bevel: r * 0.1,
				surface: 'radiator'
			})
		);
	}
	main.nozzles.push(...main.engines.flatMap((engine) => collar(engine, style)));
	return main;
}
