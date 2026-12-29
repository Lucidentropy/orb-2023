import { dice } from './hullForms';
import type { Span } from './kitParts';
import { add, between, blend, solid, type More, type Paint, type Point } from './solidParts';
import { sectionAt, type Section } from './structures';

/** Extra frames between those of a table, about `step` apart, so its outline curves instead of bending. */
export function smoothed(rows: Section[], step = 0.05): Section[] {
	const slope = rows.map((_, i) => {
		const [a, b] = [rows[Math.max(0, i - 1)], rows[Math.min(rows.length - 1, i + 1)]];
		return a.map((value, n) => (b[n] - value) / (b[0] - a[0]));
	});
	return rows.flatMap((row, i): Section[] => {
		const next = rows[i + 1];
		if (!next) return [row];
		const size = next[0] - row[0];
		const count = Math.max(1, Math.round(Math.abs(size) / step));
		return Array.from({ length: count }, (_, j) => {
			const t = j / count;
			const [t2, t3] = [t * t, t * t * t];
			return row.map((value, n) =>
				n
					? value * (2 * t3 - 3 * t2 + 1) +
						slope[i][n] * size * (t3 - 2 * t2 + t) +
						next[n] * (3 * t2 - 2 * t3) +
						slope[i + 1][n] * size * (t3 - t2)
					: value + size * t
			) as Section;
		});
	});
}

/** The same frames as `prism` takes: y, half width, half height and middle height, around `x`. */
export const framesOf = (rows: number[][], x = 0): Section[] =>
	rows.map(([y, w, h, z = 0]) => [y, x - w, x + w, z - h, z + h]);

/**
 * Small plates over a stretch, in staggered courses `pitch` long. `lanes` gives the faces to
 * cover and how many plates go across each. Some are cut in two, and a few are hatches or vents.
 */
export const tilesOver =
	(
		plate: (
			color: Paint,
			ys: Span,
			face: number,
			across: Span,
			lift: number,
			more: More
		) => ReturnType<typeof solid>
	) =>
	(
		seed: number,
		[aft, fore]: Span,
		lanes: Record<number, number>,
		color: Paint = 'hull',
		pitch = 0.036
	) => {
		const random = dice(seed);
		const near: More = { closeUp: true };
		const out: ReturnType<typeof solid>[] = [];
		const count = Math.max(1, Math.round((fore - aft) / pitch));
		const step = (fore - aft) / count;
		const gap = Math.min(0.0009, step * 0.03);
		const course = (face: number, [l, r]: Span, a: number, b: number) => {
			const pick = random();
			const lift = 0.0012 + random() * 0.0014;
			if (pick < 0.07) return;
			const across = (from: number, to: number): Span => [blend(l, r, from), blend(l, r, to)];
			const along = (from: number, to: number): Span => [blend(a, b, from), blend(a, b, to)];
			const paint = pick < 0.08 ? 'trim' : pick < 0.13 ? 'plating' : color;
			if (pick > 0.975) {
				out.push(plate('nozzles', [a, b], face, [l, r], 0.001, near));
				for (let n = 0; n < 4; n++)
					out.push(
						plate(paint, along(n / 4 + 0.05, n / 4 + 0.17), face, across(0.08, 0.92), 0.003, near)
					);
			} else if (pick > 0.8) {
				const at = 0.35 + random() * 0.3;
				out.push(
					plate(paint, along(0, at - 0.015), face, [l, r], lift, near),
					plate(color, along(at + 0.015, 1), face, [l, r], lift * 0.7, near)
				);
			} else {
				out.push(plate(paint, [a, b], face, [l, r], lift, near));
				if (pick > 0.74)
					out.push(plate('plating', along(0.3, 0.7), face, across(0.3, 0.7), lift + 0.0016, near));
			}
		};
		for (const [face, wide] of Object.entries(lanes))
			for (let lane = 0; lane < wide; lane++) {
				const shift = (lane % 2) * 0.5;
				for (let i = 0; i < count + (shift ? 1 : 0); i++)
					course(
						Number(face),
						[(lane + 0.015) / wide, (lane + 0.985) / wide],
						Math.max(aft, aft + step * (i - shift)) + gap,
						Math.min(fore, aft + step * (i + 1 - shift)) - gap
					);
			}
		return out;
	};

/**
 * A plated hull through frames from the bow back, with rounded corners of two facets each. Its
 * twelve faces count clockwise from the top: 0 top, 3 outer side, 6 underside, 9 inner side, with
 * the corners between them.
 */
export function platedHull(rows: Section[], cut = 0.32, mirror = true) {
	const ring = ([y, l, r, b, t]: Section): Point[] => {
		const [w, h] = [((r - l) / 2) * cut, ((t - b) / 2) * cut];
		const [dw, dh] = [w * 0.3, h * 0.3];
		return [
			[l + w, y, t],
			[r - w, y, t],
			[r - dw, y, t - dh],
			[r, y, t - h],
			[r, y, b + h],
			[r - dw, y, b + dh],
			[r - w, y, b],
			[l + w, y, b],
			[l + dw, y, b + dh],
			[l, y, b + h],
			[l, y, t - h],
			[l + dw, y, t - dh]
		];
	};
	const body = (color: Paint, more: More = {}) =>
		rows.slice(1).map((row, i) => solid(color, ring(row), ring(rows[i]), { mirror, ...more }));
	const spot = (y: number, face: number, u: number, lift: number): Point => {
		const loop = ring(sectionAt(rows, y));
		const [p, q] = [loop[face], loop[(face + 1) % 12]];
		const [ex, ez] = [q[0] - p[0], q[2] - p[2]];
		const size = Math.hypot(ex, ez) || 1;
		return add(between(p, q, u), [(-ez / size) * lift, 0, (ex / size) * lift]);
	};
	/** A flat plate on one face, between two distances along it and two shares across it. */
	const plate = (
		color: Paint,
		[a, b]: Span,
		face: number,
		[l, r]: Span = [0, 1],
		lift = 0.002,
		more: More = {}
	) => {
		const loop = (h: number) => [
			spot(b, face, l, h),
			spot(b, face, r, h),
			spot(a, face, r, h),
			spot(a, face, l, h)
		];
		return solid(color, loop(-0.001), loop(lift), { mirror, ...more });
	};
	/** A band all the way round, for the joints between lengths of armor. */
	const band = (color: Paint, [a, b]: Span, lift = 0.003, more: More = {}) => {
		const at = (y: number): Section => {
			const [, l, r, low, high] = sectionAt(rows, y);
			return [y, l - lift, r + lift, low - lift, high + lift];
		};
		return solid(color, ring(at(a)), ring(at(b)), { mirror, ...more });
	};
	const tiles = tilesOver(plate);
	return { body, plate, band, tiles, spot };
}
