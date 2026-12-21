import type { SolidPart } from '$lib/types/orbitalVelocity';
import { LIT } from './hullForms';
import { add, between, blend, solid, type More, type Paint, type Point } from './solidParts';

/** A frame across a hull: y, half width, top, bottom, and how deep its corners are cut. */
export type Station = [y: number, halfWidth: number, top: number, bottom: number, cut?: number];
type Span = [number, number];

/** Eight corners around a frame: top left, then clockwise seen from the bow. */
export function section([y, w, top, bottom, cut = 0.25]: Station, x = 0): Point[] {
	const c = Math.min(w, (top - bottom) / 2) * cut;
	return [
		[x - w + c, y, top],
		[x + w - c, y, top],
		[x + w, y, top - c],
		[x + w, y, bottom + c],
		[x + w - c, y, bottom],
		[x - w + c, y, bottom],
		[x - w, y, bottom + c],
		[x - w, y, top - c]
	];
}

/** The frame at `y`, between the two either side of it. */
export function stationAt(rows: Station[], y: number): Station {
	for (let i = 1; i < rows.length; i++) {
		const [fore, aft] = [rows[i - 1], rows[i]];
		if (y <= fore[0] && y >= aft[0]) {
			const t = (fore[0] - y) / (fore[0] - aft[0] || 1);
			return [
				y,
				blend(fore[1], aft[1], t),
				blend(fore[2], aft[2], t),
				blend(fore[3], aft[3], t),
				blend(fore[4] ?? 0.25, aft[4] ?? 0.25, t)
			];
		}
	}
	return y > rows[0][0] ? rows[0] : rows[rows.length - 1];
}

/**
 * A straight-sided hull through frames from bow to stern, with paint, panels and windows laid
 * flat on its eight faces. Faces count clockwise from the top: 0 top, 2 right side, 4 keel.
 */
export function prismHull(rows: Station[], x = 0) {
	const mirror = { mirror: x !== 0 };
	const grown = ([y, w, top, bottom, cut]: Station, lift: number): Station => [
		y,
		w + lift,
		top + lift,
		bottom - lift,
		cut
	];
	const body = (color: Paint, more: More = {}): SolidPart[] => {
		const rings = rows.map((row) => section(row, x));
		return rings.slice(1).map((aft, i) => solid(color, aft, rings[i], { ...mirror, ...more }));
	};
	/** A band all the way round between two places along it. */
	const band = (color: Paint, [a, b]: Span, lift = 0.003, more: More = {}): SolidPart =>
		solid(
			color,
			section(grown(stationAt(rows, a), lift), x),
			section(grown(stationAt(rows, b), lift), x),
			{ ...mirror, ...more }
		);
	/** A corner of one face, `u` across it from its first edge, standing `lift` off it. */
	const spot = (y: number, face: number, u: number, lift: number): Point => {
		const ring = section(stationAt(rows, y), x);
		const [p, q] = [ring[face % 8], ring[(face + 1) % 8]];
		const [ex, ez] = [q[0] - p[0], q[2] - p[2]];
		const size = Math.hypot(ex, ez) || 1;
		return add(between(p, q, u), [(-ez / size) * lift, 0, (ex / size) * lift]);
	};
	/** A flat panel on one face. */
	const panel = (
		color: Paint,
		[a, b]: Span,
		face: number,
		[l, r]: Span = [0, 1],
		lift = 0.002,
		more: More = {}
	): SolidPart => {
		const loop = (h: number) => [
			spot(b, face, l, h),
			spot(b, face, r, h),
			spot(a, face, r, h),
			spot(a, face, l, h)
		];
		return solid(color, loop(-0.001), loop(lift), { ...mirror, ...more });
	};
	/** A row of lit windows set in a dark strip on one face. */
	const windows = (
		count: number,
		[a, b]: Span,
		face: number,
		[l, r]: Span,
		more: More = {}
	): SolidPart[] => {
		const pitch = (b - a) / count;
		return [
			panel('nozzles', [a - pitch * 0.3, b + pitch * 0.3], face, [l, r], 0.002, more),
			...Array.from({ length: count }, (_, i) =>
				panel(
					'windows',
					[a + pitch * (i + 0.2), a + pitch * (i + 0.8)],
					face,
					[blend(l, r, 0.18), blend(l, r, 0.82)],
					0.003,
					{ ...LIT, ...more }
				)
			)
		];
	};
	/** Raised ribs across one face at even steps. */
	const ribs = (
		color: Paint,
		count: number,
		[a, b]: Span,
		face: number,
		[l, r]: Span = [0, 1],
		width = 0.006,
		lift = 0.004,
		more: More = {}
	): SolidPart[] =>
		Array.from({ length: count }, (_, i) => {
			const y = count > 1 ? blend(a, b, i / (count - 1)) : a;
			return panel(color, [y - width / 2, y + width / 2], face, [l, r], lift, more);
		});
	return { body, band, panel, windows, ribs, spot };
}
