import type { ModelPart, RingPart, ShipColors, SkinPart } from '$lib/types/orbitalVelocity';
import { form, LIT, near } from './hullForms';
import { block, MIRROR } from './shipParts';
import {
	add,
	beam,
	between,
	cross,
	solid,
	unit,
	type More,
	type Paint,
	type Point
} from './solidParts';

type Span = [number, number];

/** What the explorers share: pale shells, black machinery, gold foil and ice-blue instruments. */
export const EXPLORER_PAINT: Partial<ShipColors> = {
	hull: [0.62, 0.63, 0.62],
	trim: [0.74, 0.74, 0.7],
	plating: [0.085, 0.1, 0.12],
	nozzles: [0.026, 0.034, 0.044],
	glass: [0.01, 0.045, 0.085],
	windows: [0.41, 0.86, 1],
	crates: [0.72, 0.36, 0.055]
};

/** A ball as slices for `form`. */
export const ball = (y: number, z: number, r: number) =>
	[0.998, 0.96, 0.85, 0.65, 0.38, 0, -0.38, -0.65, -0.85, -0.96, -0.998].map((share) => {
		const wide = r * Math.sqrt(1 - share ** 2);
		return [y + share * r, wide, z + wide, z, z - wide];
	});

/** The same sheet facing the other way, for the inside of something hollow. */
export const inward = (part: SkinPart): SkinPart => ({ ...part, skin: part.skin.toReversed() });

/**
 * A dish or shield of six-sided tiles. `r` is the size of one and `rings` how many go around the
 * middle one. Its edge bends toward `facing` by `curve`, or away from it below 0. `paint` picks a
 * tile's color by its ring and place, or leaves it out with null.
 */
export function hexagons(
	at: Point,
	facing: Point,
	r: number,
	rings: number,
	{
		curve = 0,
		thick = 0.01,
		gap = 0.06,
		paint = () => 'crates',
		more = {}
	}: {
		curve?: number;
		thick?: number;
		gap?: number;
		paint?: (ring: number, i: number) => Paint | null;
		more?: More;
	} = {}
): ModelPart[] {
	const out = unit(facing);
	const side: Point = [1, 0, 0];
	const up = cross(out, side);
	const place = (u: number, v: number, lift: number): Point =>
		add(add(add(at, side, u), up, v), out, curve * (u * u + v * v) + lift);
	const tile = (
		[u, v]: Span,
		size: number,
		[low, high]: Span,
		color: Paint,
		look: More
	): ModelPart => {
		const loop = (lift: number, share: number) =>
			Array.from({ length: 6 }, (_, i) => {
				const turn = (i / 6) * Math.PI * 2;
				return place(u + Math.cos(turn) * size * share, v + Math.sin(turn) * size * share, lift);
			});
		return solid(color, loop(low, 1), loop(high, 0.94), look);
	};
	const parts: ModelPart[] = [];
	let count = 0;
	for (let q = -rings; q <= rings; q++)
		for (let s = Math.max(-rings, -q - rings); s <= Math.min(rings, -q + rings); s++) {
			const color = paint(Math.max(Math.abs(q), Math.abs(s), Math.abs(q + s)), count++);
			if (!color) continue;
			const spot: Span = [r * 1.5 * q, r * Math.sqrt(3) * (s + q / 2)];
			parts.push(
				tile(spot, r * (1 - gap), [0, thick], color, { gloss: 0.55, surface: undefined, ...more }),
				tile(spot, r * 0.8, [-thick * 1.4, 0], 'plating', near)
			);
		}
	return parts;
}

/** Rings around a line along the ship at each y, every one with a lit edge. */
export function emitters(
	[x, z]: Span,
	ys: number[],
	size: (i: number) => number,
	tube: Span,
	more: Partial<RingPart> = {}
): ModelPart[] {
	return ys.flatMap((y, i): RingPart[] => {
		const at: Point = [x, y, z];
		return [
			{ ring: size(i), tube, at, color: i % 2 ? 'crates' : 'plating', ...more },
			{
				ring: size(i) + tube[0] * 0.5,
				tube: [tube[0] * 0.3, tube[1] * 0.45],
				at,
				color: 'windows',
				...LIT,
				...more
			}
		];
	});
}

/** A sensor ball that looks at `look` degrees, held in hoops on a post. `foot` is what the post stands on. */
export function sensorBall(
	[x, y, z]: Point,
	r: number,
	look: number,
	foot: number,
	hoops = 1
): ModelPart[] {
	const twin = x ? MIRROR : {};
	const eye = form(ball(y, z, r), x);
	const post = Math.max(0.004, z - r - foot) + r * 0.3;
	return [
		...eye.body('trim'),
		eye.hoop('nozzles', [y - r * 0.07, y + r * 0.07], r * 0.05),
		...[-0.62, 0.52].map((at) => eye.hoop('crates', [y + r * at, y + r * (at + 0.1)], r * 0.05)),
		eye.patch('plating', [y - r * 0.44, y + r * 0.44], [look - 38, look + 38], r * 0.05),
		eye.patch('glass', [y - r * 0.34, y + r * 0.34], [look - 30, look + 30], r * 0.09, {
			gloss: 1
		}),
		eye.patch('windows', [y - r * 0.09, y + r * 0.09], [look - 8, look + 8], r * 0.13, LIT),
		...Array.from(
			{ length: hoops },
			(_, i): RingPart => ({
				ring: r * (1.17 + i * 0.16),
				tube: [r * 0.08, r * 0.17],
				at: [x, y, z],
				color: i ? 'plating' : 'hull',
				...twin
			})
		),
		block('plating', [x, y, foot + post / 2], [r * 0.5, r * 0.6, post], twin)
	];
}

/** A flat panel with pipes across it on each side, between two corners at its root and two at its tip. */
export function radiator(
	[a, b, c, d]: [Point, Point, Point, Point],
	thick: number,
	pipes: number
): ModelPart[] {
	const sheet = (lift: number) => [a, b, c, d].map((corner) => add(corner, [0, 0, lift]));
	return [
		solid('plating', sheet(-thick / 2), sheet(thick / 2), MIRROR),
		...[
			[a, d],
			[b, c],
			[d, c]
		].map(([from, to]) => beam('hull', from, to, thick * 1.3, thick * 1.3, MIRROR)),
		...Array.from({ length: pipes }, (_, i) => {
			const share = (i + 0.5) / pipes;
			return beam(
				i % 4 === 1 ? 'crates' : 'trim',
				between(a, b, share),
				between(d, c, share),
				thick * 0.75,
				thick * 0.75,
				{ ...MIRROR, ...near }
			);
		})
	];
}
