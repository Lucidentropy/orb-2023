import type { ModelPart, SkinPart } from '$lib/types/orbitalVelocity';
import { GLASS, MIRROR } from './shipParts';
import { add, blend, cross, minus, solid, unit, type Paint, type Point } from './solidParts';

type Span = [number, number];
type More = Partial<Omit<SkinPart, 'skin' | 'color'>>;

const RADIANS = Math.PI / 180;
/** How far apart the slices of a body are. */
const SLICE = 0.07;
/** How far the edge of a raised panel goes into the hull, so no gap shows under it. */
const SUNK = -0.003;

export const near = { closeUp: true };
export const nearBoth = { ...MIRROR, ...near };
export const LIT = { light: 'steady' } as const;

/** Even shares from 0 to 1. */
export const steps = (count: number) => Array.from({ length: count + 1 }, (_, i) => i / count);

/** A repeatable run of numbers from 0 to 1. */
export function dice(seed: number): () => number {
	let state = seed * 7919 + 13;
	return () => {
		state = (state * 16807) % 2147483647;
		return state / 2147483647;
	};
}

const skin = (color: Paint, rows: Point[][], more: More = {}): SkinPart => ({
	color,
	skin: rows,
	...more
});

const far = (a: Point, b: Point) => Math.hypot(...minus(a, b));

/** How many steps a stretch takes, at `size` each. */
const fit = (length: number, size: number, least = 1) => Math.max(least, Math.ceil(length / size));

type Place = (row: number, column: number, lift: number) => Point;

/** A panel over a stretch of a surface that stands out of it, with beveled edges that catch the light. */
function raised(color: Paint, place: Place, lift: number, more: More = {}): SkinPart {
	const [down, across] = [
		far(place(0, 0.5, 0), place(1, 0.5, 0)),
		far(place(0.5, 0, 0), place(0.5, 1, 0))
	];
	const shares = (length: number, count: number) => {
		const edge = Math.min(0.25, (lift * 0.9) / (length || 1));
		return [0, ...steps(count).map((share) => blend(edge, 1 - edge, share)), 1];
	};
	const rows = shares(down, fit(down, 0.09));
	const columns = shares(across, fit(across, 0.045, 2));
	return skin(
		color,
		rows.map((row, i) =>
			columns.map((column, n) => {
				const edge = i % (rows.length - 1) === 0 || n % (columns.length - 1) === 0;
				return place(row, column, edge ? SUNK : lift);
			})
		),
		more
	);
}

/** A sheet lying flush on a stretch of a surface. */
function flush(color: Paint, place: Place, lift: number, more: More = {}): SkinPart {
	const down = fit(far(place(0, 0.5, 0), place(1, 0.5, 0)), 0.06);
	const across = fit(far(place(0.5, 0, 0), place(0.5, 1, 0)), 0.04, 2);
	return skin(
		color,
		steps(down).map((row) => steps(across).map((column) => place(row, column, lift))),
		more
	);
}

/** A loop of points shrunk toward its middle, `dy` farther along. */
function shrunk(loop: Point[], share: number, dy = 0): Point[] {
	const [x, z] = [0, 2].map((axis) => {
		const values = loop.map((point) => point[axis]);
		return (Math.min(...values) + Math.max(...values)) / 2;
	});
	return loop.map(([px, y, pz]) => [blend(x, px, share), y + dy, blend(z, pz, share)]);
}

/**
 * A smooth body through a table of slices from the nose back. Each has its y, half its width, its
 * top, its waist, its underside, and how round it is: 1 is an ellipse and lower is boxier. One that
 * isn't on the middle line gets a twin on the other side, and `x` can depend on y to bend it
 * sideways. Angles are in degrees, 0 on the right at the waist and 90 on top. `finer` is how many
 * times more points it gets than usual.
 */
export function form(table: number[][], x: number | ((y: number) => number) = 0, finer = 1) {
	const middle = typeof x === 'number' ? () => x : x;
	const rows = table.map((row) => [...row, 1].slice(0, 6));
	const [front, back] = [rows[0][0], rows[rows.length - 1][0]];
	const slopes = rows.map((_, i) => {
		const [a, b] = [rows[Math.max(0, i - 1)], rows[Math.min(rows.length - 1, i + 1)]];
		return a.map((value, n) => (b[n] - value) / (b[0] - a[0]));
	});
	const twin: More = x ? MIRROR : {};
	/** Points around it. Large bodies need more to look round. */
	const widest = Math.max(...rows.map((row) => row[1]));
	const around = finer * (widest > 0.24 ? 36 : widest > 0.12 ? 28 : widest > 0.06 ? 20 : 12);

	const at = (y: number): number[] => {
		const held = Math.max(back, Math.min(front, y));
		const i = Math.max(
			1,
			rows.findIndex((row) => row[0] <= held)
		);
		const [a, b] = [rows[i - 1], rows[i]];
		const size = b[0] - a[0];
		const t = (held - a[0]) / size;
		const [t2, t3] = [t * t, t * t * t];
		return a.map((value, n) =>
			n
				? value * (2 * t3 - 3 * t2 + 1) +
					slopes[i - 1][n] * size * (t3 - 2 * t2 + t) +
					b[n] * (3 * t2 - 2 * t3) +
					slopes[i][n] * size * (t3 - t2)
				: y
		);
	};
	const on = (y: number, angle: number, lift = 0): Point => {
		const [, wide, top, waist, under, round] = at(y);
		const bent = (value: number) => Math.sign(value) * Math.abs(value) ** Math.max(0.4, round);
		const [c, s] = [Math.cos(angle * RADIANS), Math.sin(angle * RADIANS)];
		const tall = s < 0 ? waist - under : top - waist;
		return [
			middle(y) + (Math.max(0, wide) + lift) * bent(c),
			y,
			waist + (Math.max(0, tall) + lift) * bent(s)
		];
	};
	const loop = (y: number, lift = 0): Point[] => {
		const points = Array.from({ length: around }, (_, i) => on(y, (i / around) * 360, lift));
		return [...points, points[0]];
	};
	const place =
		([from, to]: Span, [right, left]: Span): Place =>
		(row, column, lift) =>
			on(blend(to, from, row), blend(right, left, column), lift);

	/** The whole body. Either end can have a hole, `front` or `back` of its size. */
	const body = (
		color: Paint,
		holes: { front?: number; back?: number; depth?: number } = {},
		more: More = {}
	): ModelPart[] => {
		const { depth = 0.12 } = holes;
		const ys = rows.slice(1).flatMap(([y], i) => {
			const before = rows[i][0];
			const count = fit(before - y, SLICE / finer);
			return steps(count)
				.slice(1)
				.map((share) => blend(before, y, share));
		});
		const [first, last] = [loop(front), loop(back)];
		const lip = (edge: Point[], share: number, dy: number) => shrunk(edge, share, dy);
		const all: Point[][] = [
			...(holes.front ? [lip(first, holes.front, -0.012)] : [shrunk(first, 0), first]),
			first,
			...ys.map((y) => loop(y)),
			last,
			...(holes.back ? [lip(last, holes.back, 0.012)] : [last, shrunk(last, 0)])
		];
		const inside = (edge: Point[], share: number, way: number): Point[][] => [
			lip(edge, share, way * 0.012),
			lip(edge, share * 0.92, way * depth),
			lip(edge, share * 0.92, way * depth),
			lip(edge, 0, way * depth)
		];
		return [
			skin(color, all, { ...twin, ...more }),
			...(holes.front
				? [skin('nozzles', inside(first, holes.front, -1).reverse(), { ...twin, ...more })]
				: []),
			...(holes.back ? [skin('nozzles', inside(last, holes.back, 1), { ...twin, ...more })] : [])
		];
	};

	/** A sheet lying on it between two distances along it and two angles. */
	const patch = (color: Paint, ys: Span, angles: Span, lift = 0.003, more: More = {}) =>
		flush(color, place(ys, angles), lift, { ...twin, ...more });

	/** A panel standing out of it, with beveled edges. */
	const plate = (color: Paint, ys: Span, angles: Span, lift = 0.008, more: More = {}) =>
		raised(color, place(ys, angles), lift, { ...twin, ...more });

	/** A band all the way around it. */
	const hoop = (color: Paint, [from, to]: Span, lift = 0.005, more: More = {}): ModelPart => {
		const edge = Math.min(lift * 0.8, (to - from) * 0.25);
		return skin(
			color,
			[loop(to, SUNK), loop(to - edge, lift), loop(from + edge, lift), loop(from, SUNK)],
			{ ...twin, ...more }
		);
	};

	/** A dark gap between plates, around it or along it. */
	const seam = (y: number, angles: Span = [0, 180], more: More = {}) =>
		patch('nozzles', [y - 0.0028, y + 0.0028], angles, 0.0022, { ...near, ...more });
	const line = (angle: number, ys: Span, more: More = {}) => {
		const turn = 0.0028 / Math.max(0.02, at((ys[0] + ys[1]) / 2)[1]) / RADIANS;
		return patch('nozzles', ys, [angle - turn, angle + turn], 0.0022, { ...near, ...more });
	};

	/** Rows of hull plates, cut to different widths and none of them quite level. */
	const plates = (
		seed: number,
		[from, to]: Span,
		[right, left]: Span,
		[long, wide]: Span,
		more: More = {}
	): ModelPart[] => {
		const random = dice(seed);
		return Array.from({ length: long }, (_, i) => {
			const [a, b] = [i, i + 1].map((row) => blend(from, to, row / long));
			return Array.from({ length: wide }, (_, n): ModelPart[] => {
				const [c, d] = [n, n + 1].map((column) => blend(right, left, column / wide));
				const pick = random();
				const lift = 0.0035 + random() * 0.004;
				if (pick < 0.16) return [];
				const color: Paint = pick < 0.24 ? 'trim' : pick < 0.36 ? 'plating' : 'hull';
				const gap = (d - c) * 0.035;
				const cut = random() < 0.4 ? blend(a, b, 0.35 + random() * 0.3) : a;
				return [
					plate(color, [cut + 0.004, b - 0.004], [c + gap, d - gap], lift, { ...near, ...more }),
					...(cut > a
						? [plate('hull', [a + 0.004, cut - 0.004], [c + gap, d - gap], lift * 0.7, near)]
						: []
					).map((part) => ({ ...part, ...more }))
				];
			}).flat();
		}).flat();
	};

	/** A sunken bay with a raised frame and slats across it. */
	const louvre = (
		count: number,
		[from, to]: Span,
		[right, left]: Span,
		more: More = {}
	): SkinPart[] => {
		const pitch = (to - from) / count;
		const rim = (left - right) * 0.06;
		return [
			patch('nozzles', [from, to], [right, left], 0.004, more),
			...Array.from({ length: count }, (_, i) =>
				plate(
					'plating',
					[from + pitch * (i + 0.2), from + pitch * (i + 0.72)],
					[right + rim, left - rim],
					0.009,
					{ ...near, ...more }
				)
			),
			...[from, to].map((y) =>
				plate('trim', [y - 0.006, y + 0.006], [right - rim, left + rim], 0.011, more)
			),
			...[right, left].map((angle) =>
				plate('trim', [from, to], [angle - rim * 0.6, angle + rim * 0.6], 0.011, more)
			)
		];
	};

	/** Boxes, hatches and conduits standing on a stretch of it. */
	const works = (
		seed: number,
		count: number,
		ys: Span,
		angles: Span,
		size: number,
		more: More = {}
	): ModelPart[] => {
		const random = dice(seed);
		const paints: Paint[] = ['plating', 'trim', 'hull', 'plating', 'nozzles'];
		return Array.from({ length: count }, () => {
			const y = blend(ys[0], ys[1], random());
			const angle = blend(angles[0], angles[1], random());
			const long = size * (0.35 + random());
			const turn =
				(size * (0.25 + random() * 0.6)) / Math.max(size, on(y, angle)[2], at(y)[1]) / RADIANS;
			const tall = size * (0.2 + random() * 0.45);
			const corners = (lift: number, inset: number): Point[] => [
				on(y - long * inset, angle - turn * inset, lift),
				on(y - long * inset, angle + turn * inset, lift),
				on(y + long * inset, angle + turn * inset, lift),
				on(y + long * inset, angle - turn * inset, lift)
			];
			return solid(
				paints[Math.floor(random() * paints.length)],
				corners(-0.004, 1),
				corners(tall, 0.82),
				{ ...near, ...(twin as object), ...(more as object) }
			);
		});
	};

	/** A row of lit windows. */
	const windows = (count: number, [from, to]: Span, angles: Span, more: More = {}): ModelPart[] => {
		const pitch = (to - from) / count;
		return [
			patch('nozzles', [from - pitch * 0.3, to + pitch * 0.3], angles, 0.003, more),
			...Array.from({ length: count }, (_, i) =>
				patch(
					'windows',
					[from + pitch * (i + 0.18), from + pitch * (i + 0.82)],
					[blend(angles[0], angles[1], 0.2), blend(angles[0], angles[1], 0.8)],
					0.005,
					{ ...LIT, ...more }
				)
			)
		];
	};

	return { at, on, body, patch, plate, hoop, seam, line, plates, louvre, works, windows };
}

export type Form = ReturnType<typeof form>;

/** The same table with every slice moved or scaled, for a shape that follows another. */
export const reshape = (table: number[][], change: (row: number[]) => number[]) =>
	table.map((row) => change([...row]));

/**
 * A bubble of glass over a crew, with thin bows across it and a collar where it meets the hull.
 * `bows` are where along it the frames are, and `collar` is how far out and how high that stands.
 */
export function bubble(
	table: number[][],
	bows: number[],
	{
		frame = 'plating',
		collar = [0.014, 0.4],
		width = 0.007,
		x = 0
	}: {
		frame?: Paint;
		collar?: Span;
		width?: number;
		x?: number;
	} = {}
): ModelPart[] {
	const glass = form(table, x);
	const [out, high] = collar;
	const foot = form(
		reshape(table, ([y, wide, top, waist, under, round = 1]) => [
			y,
			wide + out,
			blend(waist, top, high),
			waist,
			under,
			round
		]).map((row, i, all) => {
			const end = i === 0 ? out * 1.6 : i === all.length - 1 ? -out * 1.6 : 0;
			return [row[0] + end, ...row.slice(1)];
		}),
		x
	);
	return [
		...glass.body('glass', {}, GLASS),
		...bows.map((y) => glass.plate(frame, [y - width, y + width], [-4, 184], 0.006)),
		...foot.body(frame)
	];
}

interface BladeShape {
	/** Points along each edge, from where it meets the hull out to its tip. */
	front: Point[];
	back: Point[];
	/** Half its thickness at both ends. */
	thick: Span;
	/** Whether there's another one on the other side. */
	mirror?: boolean;
}

/** A thin, curved blade with a rounded front, for wings and fins. Spans go outward, chords from front to back. */
export function blade({ front, back, thick, mirror = true }: BladeShape) {
	const twin: More = mirror ? MIRROR : {};
	const along = (points: Point[], share: number): Point => {
		const at = Math.max(0, Math.min(1, share)) * (points.length - 1);
		const i = Math.min(points.length - 2, Math.floor(at));
		const t = at - i;
		const [a, b, c, d] = [-1, 0, 1, 2].map((step) => {
			const n = i + step;
			// Carries on straight past both ends.
			if (n < 0) return add(points[0], minus(points[1], points[0]), -1);
			if (n >= points.length) return add(points[n - 1], minus(points[n - 1], points[n - 2]));
			return points[n];
		});
		return b.map(
			(value, n) =>
				value +
				(t * (c[n] - a[n])) / 2 +
				t * t * (a[n] - 2.5 * value + 2 * c[n] - d[n] / 2) +
				t * t * t * ((d[n] - a[n]) / 2 + 1.5 * (value - c[n]))
		) as Point;
	};
	const facing = (span: number): Point => {
		const [a, b] = [Math.max(0, span - 0.02), Math.min(1, span + 0.02)];
		const outward = minus(along(front, b), along(front, a));
		const outwardBack = minus(along(back, b), along(back, a));
		const reach = minus(along(front, span), along(back, span));
		return unit(cross(unit(add(outward, outwardBack)), reach));
	};
	/** A spot on it, on the side it faces (1) or behind (-1). */
	const on = (span: number, chord: number, lift = 0, side = 1): Point => {
		const [a, b] = [along(front, span), along(back, span)];
		const c = Math.max(0, Math.min(1, chord));
		// Fullest a third of the way back, then thinning to its back edge.
		const tall = 2.6 * Math.sqrt(c) * (1 - c) ** 0.95 + 0.06 * c * (1 - c);
		return add(
			add(a, minus(b, a), chord),
			facing(span),
			side * (blend(thick[0], thick[1], span) * tall + lift)
		);
	};
	const place =
		([inner, outer]: Span, [fore, aft]: Span, side: number): Place =>
		(row, column, lift) =>
			on(
				side > 0 ? blend(outer, inner, column) : blend(inner, outer, column),
				blend(fore, aft, row),
				lift,
				side
			);

	/** All of it, or a stretch of its span. */
	const body = (color: Paint, [from, to]: Span = [0, 1], lift = 0, more: More = {}): ModelPart => {
		const count = fit(far(along(front, from), along(front, to)), 0.05, 2);
		const chords = steps(12).map((share) => 0.5 - 0.5 * Math.cos(share * Math.PI));
		const section = (span: number): Point[] => {
			const top = chords.map((chord) => on(span, chord, chord % 1 ? lift : 0));
			const under = chords.map((chord) => on(span, chord, chord % 1 ? lift : 0, -1)).reverse();
			return [...top, ...under.slice(1, -1), top[0]];
		};
		const sections = steps(count).map((share) => section(blend(from, to, share)));
		const cap = (loop: Point[]) => {
			const middle = add(loop[0], minus(loop[12], loop[0]), 0.5);
			return loop.map(() => middle);
		};
		const last = sections[sections.length - 1];
		return skin(
			color,
			[...(from ? [cap(sections[0]), sections[0]] : []), ...sections, last, cap(last)],
			{ ...twin, ...more }
		);
	};
	const patch = (
		color: Paint,
		spans: Span,
		chords: Span,
		lift = 0.003,
		side = 1,
		more: More = {}
	) => flush(color, place(spans, chords, side), lift, { ...twin, ...more });
	const plate = (
		color: Paint,
		spans: Span,
		chords: Span,
		lift = 0.006,
		side = 1,
		more: More = {}
	) => raised(color, place(spans, chords, side), lift, { ...twin, ...more });
	/** Paint on both sides between two curves, each giving a chord at a span. */
	const swath = (
		color: Paint,
		[from, to]: Span,
		fore: (span: number) => number,
		aft: (span: number) => number,
		lift = 0.002,
		more: More = {}
	): ModelPart[] =>
		[1, -1].map((side) =>
			flush(
				color,
				(row, column, height) => {
					const span = side > 0 ? blend(to, from, column) : blend(from, to, column);
					return on(span, blend(fore(span), aft(span), row ** 1.8), height, side);
				},
				lift,
				{ ...twin, ...more }
			)
		);
	/** The gap ahead of a flap, on both sides. */
	const flap = (spans: Span, chord: number): ModelPart[] =>
		[1, -1].flatMap((side) => [
			patch('nozzles', spans, [chord - 0.012, chord + 0.012], 0.002, side, near),
			plate('plating', spans, [chord + 0.03, 0.97], 0.003, side)
		]);
	/** Plates across a stretch of it. */
	const plates = (seed: number, [inner, outer]: Span, [fore, aft]: Span, [wide, long]: Span) => {
		const random = dice(seed);
		return Array.from({ length: wide * long }, (_, i): ModelPart[] => {
			const [n, row] = [i % wide, Math.floor(i / wide)];
			const pick = random();
			const lift = 0.003 + random() * 0.003;
			if (pick < 0.2) return [];
			const color: Paint = pick < 0.3 ? 'trim' : pick < 0.45 ? 'plating' : 'hull';
			const spans: Span = [
				blend(inner, outer, (n + 0.04) / wide),
				blend(inner, outer, (n + 0.96) / wide)
			];
			const chords: Span = [
				blend(fore, aft, (row + 0.04) / long),
				blend(fore, aft, (row + 0.96) / long)
			];
			return [1, -1].map((side) => plate(color, spans, chords, lift, side, near));
		}).flat();
	};
	return { on, body, patch, plate, swath, flap, plates };
}

/** A smooth hose or pipe through some points. */
export function hose(color: Paint, points: Point[], r: number, more: More = nearBoth): ModelPart {
	const at = (share: number): Point => {
		const spot = Math.max(0, Math.min(1, share)) * (points.length - 1);
		const i = Math.min(points.length - 2, Math.floor(spot));
		const t = spot - i;
		const [a, b, c, d] = [-1, 0, 1, 2].map(
			(step) => points[Math.max(0, Math.min(points.length - 1, i + step))]
		);
		return b.map(
			(value, n) =>
				value +
				(t * (c[n] - a[n])) / 2 +
				t * t * (a[n] - 2.5 * value + 2 * c[n] - d[n] / 2) +
				t * t * t * ((d[n] - a[n]) / 2 + 1.5 * (value - c[n]))
		) as Point;
	};
	return skin(
		color,
		steps((points.length - 1) * 5).map((share) => {
			const along = unit(minus(at(share + 0.01), at(share - 0.01)));
			const side = unit(cross(Math.abs(along[2]) > 0.95 ? [0, 1, 0] : [0, 0, 1], along));
			const up = cross(along, side);
			return Array.from({ length: 9 }, (_, i) => {
				const angle = ((i % 8) / 8) * Math.PI * 2;
				return add(add(at(share), side, Math.cos(angle) * r), up, Math.sin(angle) * r);
			});
		}),
		more
	);
}

/** Navigation lights in small housings on both sides. */
export function lamps(x: number, y: number, z: number, size = 1): ModelPart[] {
	const lamp = (side: number, color: Paint, scale: number, more: More = {}): ModelPart =>
		skin(
			color,
			steps(6).map((share) => {
				const angle = share * Math.PI;
				return Array.from({ length: 11 }, (_, i): Point => {
					const turn = ((i % 10) / 10) * Math.PI * 2;
					const r = Math.sin(angle) * 0.017 * size * scale;
					return [
						side * x + Math.cos(turn) * r,
						y + Math.cos(angle) * 0.04 * size * scale - (scale > 1 ? 0.012 * size : 0),
						z + Math.sin(turn) * r
					];
				});
			}),
			more
		);
	return [
		lamp(-1, 'leftLight', 1, LIT),
		lamp(1, 'rightLight', 1, LIT),
		lamp(-1, 'plating', 1.05),
		lamp(1, 'plating', 1.05)
	];
}

/** A wing or fin with a flap, plates and its tip in the faction's color. */
export function dressed(
	shape: BladeShape,
	{
		marked = 0.18,
		seed = 1,
		flap = [0.12, 0.72],
		color = 'hull'
	}: {
		marked?: number;
		seed?: number;
		/** The stretch of its span that has a flap, or none. */
		flap?: Span | null;
		color?: Paint;
	} = {}
): ModelPart[] {
	const wing = blade(shape);
	return [
		wing.body(color),
		...(marked ? [wing.body('faction', [1 - marked, 1], 0.002)] : []),
		...(flap ? wing.flap(flap, 0.76) : []),
		...wing.plates(seed, [0.06, 0.94 - marked], [0.14, 0.7], [3, 2])
	];
}

/** A fin that sweeps back, with a fairing at its foot. `rear` and `front` are at its foot. */
export function tailFin(
	height: number,
	{
		x = 0,
		z,
		rear,
		front,
		sweep = 0.12,
		lean = 0,
		thick = 0.02,
		seed = 3
	}: {
		x?: number;
		z: number;
		rear: number;
		front: number;
		sweep?: number;
		lean?: number;
		thick?: number;
		seed?: number;
	}
): ModelPart[] {
	if (!height) return [];
	const long = front - rear;
	const point = (share: number, y: number): Point => [
		x + lean * height * share,
		y,
		z + height * share
	];
	const foot = [
		[front + long * 0.12, 0.004, 0.004],
		[front - long * 0.15, thick * 1.5, 0.022],
		[rear + long * 0.3, thick * 1.7, 0.026],
		[rear - sweep * 0.1, thick * 0.9, 0.016]
	].map(([y, wide, tall]) =>
		height > 0 ? [y, wide, z + tall, z - 0.02, z - 0.03] : [y, wide, z + 0.03, z + 0.02, z - tall]
	);
	return [
		...dressed(
			{
				front: [
					point(-0.12, front),
					point(0.25, front - long * 0.24),
					point(0.65, rear + long * 0.42 - sweep * 0.3),
					point(1, rear + long * 0.24 - sweep * 0.55)
				],
				back: [
					point(-0.12, rear),
					point(0.25, rear - sweep * 0.12),
					point(0.65, rear - sweep * 0.36),
					point(1, rear - sweep * 0.6)
				],
				thick: [thick, thick * 0.45],
				mirror: x !== 0
			},
			{ marked: 0.24, seed, flap: Math.abs(height) > 0.12 ? [0.24, 0.68] : null }
		),
		...form(foot, x).body('plating')
	];
}

/** A drum, tank or engine pod through slices of y and radius from the front back. */
export const drum = ([x, z]: Span, profile: Span[], squash = 1, round = 1) =>
	form(
		profile.map(([y, r]) => [y, r, z + r * squash, z, z - r * squash, round]),
		x
	);

/** A long gun with a sleeve, a slim barrel and a muzzle. `y` is its back end. */
export function barrel([x, y, z]: Point, length: number, size: number): ModelPart[] {
	const r = size / 2;
	const at = (share: number) => y + length * share;
	const gun = drum(
		[x, z],
		[
			[at(1), r * 0.95],
			[at(0.88), r * 1.05],
			[at(0.86), r * 0.72],
			[at(0.45), r * 0.85],
			[at(0.42), r * 1.35],
			[at(0.1), r * 1.6],
			[at(0), r * 1.3]
		]
	);
	return [
		...gun.body('trim', { front: 0.6, depth: length * 0.12 }),
		gun.hoop('plating', [at(0.87), at(0.98)], r * 0.18),
		gun.hoop('nozzles', [at(0.3), at(0.37)], r * 0.14),
		gun.hoop('plating', [at(0.06), at(0.26)], r * 0.14)
	];
}

/**
 * A low cab of flat panes in thick frames, sitting on a hull. Each station from the windscreen's
 * foot back has its y, the angle on the hull where its side starts, half its roof's width and the
 * roof's height. `open` is how many stretches behind the windscreen have glass in the roof.
 */
export function cab(
	hull: Form,
	stations: number[][],
	{ frame = 'hull', edge = 0.008, open = 0 }: { frame?: Paint; edge?: number; open?: number } = {}
): ModelPart[] {
	const spots = stations.map(([y, angle, wide, z]) => ({
		sill: hull.on(y, angle, edge * 0.7),
		roof: [wide, y, z] as Point,
		ridge: [0, y, z + wide * 0.1] as Point
	}));
	/** A spot inside, to tell which way each face looks. */
	const middle: Point = [0, blend(stations[0][0], stations[stations.length - 1][0], 0.6), 0];
	/** A flat face with its corners in order around it, and a pane set into it if it has one. */
	const face = (corners: Point[], pane?: Paint): ModelPart[] => {
		const [a, b, c, d] = corners;
		const normal = unit(cross(minus(b, a), minus(d, a)));
		const center = corners.reduce((sum, corner) => add(sum, corner)).map((v) => v / 4) as Point;
		const outward = minus(center, middle).reduce((sum, v, i) => sum + v * normal[i], 0) > 0;
		const [p, q, r, t] = outward ? corners : [b, a, d, c];
		const out = (outward ? normal : normal.map((v) => -v)) as Point;
		const across = (Math.max(far(p, q), 0.001) + Math.max(far(t, r), 0.001)) / 2;
		const down = (far(p, t) + far(q, r)) / 2;
		const sheet = (color: Paint, inset: number, lift: number, more: More = {}) => {
			const [u, v] = [Math.min(0.4, inset / across), Math.min(0.4, inset / down)];
			const spot = (x: number, y: number) =>
				[0, 1, 2].map(
					(i) => blend(blend(p[i], q[i], x), blend(t[i], r[i], x), y) + out[i] * lift
				) as Point;
			return skin(
				color,
				[
					[spot(u, v), spot(1 - u, v)],
					[spot(u, 1 - v), spot(1 - u, 1 - v)]
				],
				{ ...MIRROR, ...more }
			);
		};
		return [
			sheet(frame, 0, 0),
			...(pane === 'glass'
				? [sheet('nozzles', edge * 0.7, 0.0015, near), sheet('glass', edge, 0.003, { gloss: 0.45 })]
				: pane
					? [sheet(pane, edge, 0.003, near)]
					: [])
		];
	};
	const last = spots.length - 2;
	const shade = Math.max(62, stations[0][1] - 4);
	const end = spots[spots.length - 1];
	return [
		...spots.slice(1).flatMap((b, i): ModelPart[] => {
			const a = spots[i];
			return [
				...face([a.sill, b.sill, b.roof, a.roof], i < last || !i ? 'glass' : 'plating'),
				...face([a.roof, b.roof, b.ridge, a.ridge], i <= open ? 'glass' : 'plating')
			];
		}),
		...face([end.sill, [0, end.sill[1], end.sill[2]], end.ridge, end.roof]),
		// The dark panel that keeps glare off the windscreen.
		hull.patch('nozzles', [stations[0][0], stations[0][0] + edge * 6], [shade, 180 - shade], 0.0035)
	];
}
