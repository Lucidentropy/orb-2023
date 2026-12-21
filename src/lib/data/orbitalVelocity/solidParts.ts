import type { ModelPart, SolidPart } from '$lib/types/orbitalVelocity';
import { MIRROR } from './shipParts';

export type Paint = ModelPart['color'];
export type Point = [number, number, number];
export type More = Partial<Omit<SolidPart, 'low' | 'high' | 'color'>>;

export const both = { ...MIRROR };
export const fine = { closeUp: true };
export const fineBoth = { ...MIRROR, closeUp: true };

export const add = (a: Point, b: Point, share = 1): Point => [
	a[0] + b[0] * share,
	a[1] + b[1] * share,
	a[2] + b[2] * share
];
export const minus = (a: Point, b: Point) => add(a, b, -1);
export const between = (a: Point, b: Point, share: number) => add(a, minus(b, a), share);
export const blend = (a: number, b: number, share: number) => a + (b - a) * share;
export const cross = (a: Point, b: Point): Point => [
	a[1] * b[2] - a[2] * b[1],
	a[2] * b[0] - a[0] * b[2],
	a[0] * b[1] - a[1] * b[0]
];
export const unit = (a: Point): Point => add([0, 0, 0], a, 1 / (Math.hypot(...a) || 1));

/** A piece between two outlines. The crate colors have no panels, for bone, hide, wood and sailcloth. */
export const solid = (color: Paint, low: Point[], high: Point[], more: More = {}): SolidPart => ({
	color,
	low,
	high,
	surface: color === 'crates' || color === 'otherCrates' ? 'rough' : undefined,
	...more
});

/** Four corners around a point, across the way from `a` to `b`: `w` to the sides, `h` up and down. */
export function diamond(at: Point, a: Point, b: Point, w: number, h: number): Point[] {
	const along = unit(minus(b, a));
	const side = unit(cross(along, Math.abs(along[2]) > 0.95 ? [0, 1, 0] : [0, 0, 1]));
	const up = cross(side, along);
	return [add(at, side, w), add(at, up, h), add(at, side, -w), add(at, up, -h)];
}

/** A sharp four-sided spike from `a` to a point at `b`. */
export const spike = (color: Paint, a: Point, b: Point, w: number, h = w, more: More = {}) =>
	solid(color, diamond(a, a, b, w, h), [b, b, b, b], more);

export const beam = (
	color: Paint,
	a: Point,
	b: Point,
	from: number,
	to = from,
	more: More = {},
	flat = 1
) => solid(color, diamond(a, a, b, from, from * flat), diamond(b, a, b, to, to * flat), more);

/** A flat piece through some corners, `thick` along the way it faces. */
export function sheet(color: Paint, corners: Point[], thick: number, more: More = {}): SolidPart {
	const facing = unit(cross(minus(corners[1], corners[0]), minus(corners[2], corners[0])));
	return solid(
		color,
		corners.map((corner) => add(corner, facing, -thick / 2)),
		corners.map((corner) => add(corner, facing, thick / 2)),
		more
	);
}

/** Links that lie flat and stand up by turns, hanging `sag` below a straight line. */
export function chain(
	a: Point,
	b: Point,
	sag: number,
	size: number,
	more: More = fineBoth
): SolidPart[] {
	const count = Math.max(3, Math.round(Math.hypot(...minus(b, a)) / (size * 2.3)));
	const at = (i: number): Point => {
		const share = i / count;
		return add(between(a, b, share), [0, 0, -sag * 4 * share * (1 - share)]);
	};
	return Array.from({ length: count }, (_, i) =>
		beam('trim', at(i), at(i + 1), size * (i % 2 ? 0.75 : 0.3), undefined, more, i % 2 ? 0.4 : 2.5)
	);
}
