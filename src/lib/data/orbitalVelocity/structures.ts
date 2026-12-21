import type { BlockPart, ModelPart } from '$lib/types/orbitalVelocity';
import { dice } from './hullForms';
import type { Kit, Span } from './kitParts';
import { block, plate } from './shipParts';
import {
	add,
	beam,
	between,
	cross,
	minus,
	solid,
	unit,
	type More,
	type Paint,
	type Point
} from './solidParts';

/** A frame of a hard-edged body: its y, left and right edges, and bottom and top. */
export type Section = [y: number, left: number, right: number, low: number, high: number];

/** A hard-edged body with cut corners through frames from the bow back, with a twin on the other side. */
export function husk(
	color: Paint,
	rows: Section[],
	{ cut = 0.32, ...more }: More & { cut?: number } = {}
): ModelPart[] {
	const rings = rows.map(([y, l, r, b, t]): Point[] => {
		const [w, h] = [((r - l) / 2) * cut, ((t - b) / 2) * cut];
		return [
			[l + w, y, t],
			[r - w, y, t],
			[r, y, t - h],
			[r, y, b + h],
			[r - w, y, b],
			[l + w, y, b],
			[l, y, b + h],
			[l, y, t - h]
		];
	});
	return rings.slice(1).map((ring, i) => solid(color, ring, rings[i], { mirror: true, ...more }));
}

/** The frame of a body at any y between its first and last. */
export function sectionAt(rows: Section[], y: number): Section {
	const i = Math.max(
		1,
		rows.findIndex((row, n) => row[0] <= y || n === rows.length - 1)
	);
	const [a, b] = [rows[i - 1], rows[i]];
	const share = (a[0] - y) / (a[0] - b[0]);
	return a.map((value, n) => value + (b[n] - value) * share) as Section;
}

/** Armor in separate lengths around a body, `lift` out from it, so the body shows as dark seams between. */
export function armored(
	colors: Paint[],
	rows: Section[],
	count: number,
	lift: number,
	{ gap = 0.1, ...more }: More & { cut?: number; gap?: number } = {}
): ModelPart[] {
	const [front, back] = [rows[0][0], rows[rows.length - 1][0]];
	const at = (share: number): Section => {
		const [y, l, r, b, t] = sectionAt(rows, front + (back - front) * share);
		return [y, l - lift, r + lift, b - lift, t + lift];
	};
	return Array.from({ length: count }, (_, i) =>
		husk(
			colors[i % colors.length],
			[at((i + gap / 2) / count), at((i + 1 - gap / 2) / count)],
			more
		)
	).flat();
}

/** A hard-edged body through frames of y, half width, half height and middle height, from the bow back. */
export const prism = (
	color: Paint,
	rows: number[][],
	{ x = 0, ...more }: More & { x?: number; cut?: number } = {}
): ModelPart[] =>
	husk(
		color,
		rows.map(([y, w, h, z = 0]) => [y, x - w, x + w, z - h, z + h]),
		{ mirror: !!x, ...more }
	);

/** A disc lying flat, or a ring if a share of it is cut out of the middle with `inner`. */
export function disc(
	color: Paint,
	[x, y]: Span,
	r: number,
	z: Span,
	{
		sides = 16,
		inner = 0,
		turn = 0,
		...more
	}: More & { sides?: number; inner?: number; turn?: number; top?: number } = {}
): ModelPart[] {
	const at = (i: number, size: number): Span => {
		const angle = ((i + turn) / sides) * Math.PI * 2;
		return [x + Math.cos(angle) * size, y + Math.sin(angle) * size];
	};
	const rest = { mirror: !!x, ...more };
	const around = Array.from({ length: sides }, (_, i) => i);
	if (!inner)
		return [
			plate(
				color,
				around.map((i) => at(i, r)),
				z,
				rest
			)
		];
	return around.map((i) =>
		plate(color, [at(i, r * inner), at(i, r), at(i + 1, r), at(i + 1, r * inner)], z, rest)
	);
}

/**
 * Rows of small panes in a flat wall. `a` and `b` are its bottom corners, left to right as seen from
 * outside, and `rise` goes up its height. Some panes are dark, as if nobody's in.
 */
export function panes(
	a: Point,
	b: Point,
	rise: Point,
	[columns, rows]: Span,
	{
		seed = 1,
		dark = 0.25,
		gap = 0.24,
		color = 'windows',
		frame = 'nozzles',
		mirror = false
	}: {
		seed?: number;
		/** The share of panes with no light on. */
		dark?: number;
		gap?: number;
		color?: Paint;
		frame?: Paint;
		mirror?: boolean;
	} = {}
): ModelPart[] {
	const random = dice(seed);
	const out = unit(cross(minus(b, a), rise));
	const size = Math.hypot(...rise);
	const at = (u: number, v: number, lift: number) =>
		add(add(between(a, b, u), rise, v), out, lift * size);
	const sheet = (paint: Paint, [l, r]: Span, [low, high]: Span, lift: number, more = {}) => ({
		color: paint,
		mirror,
		skin: [
			[at(l, low, lift), at(r, low, lift)],
			[at(l, high, lift), at(r, high, lift)]
		],
		...more
	});
	return [
		sheet(frame, [0, 1], [0, 1], 0.015),
		...Array.from({ length: columns * rows }, (_, i) => {
			const [u, v] = [i % columns, Math.floor(i / columns)];
			const shut = random() < dark;
			return sheet(
				shut ? 'glass' : color,
				[(u + gap / 2) / columns, (u + 1 - gap / 2) / columns],
				[(v + gap / 2) / rows, (v + 1 - gap / 2) / rows],
				0.03,
				shut ? { gloss: 0.7, closeUp: true } : { light: 'steady' }
			);
		})
	];
}

/**
 * Stacked decks with flat walls of panes toward the bow and along both sides, each set back from the
 * one below. `y` is the foot of its front wall, `z` the hull, and `pane` the height of a pane, which
 * is what tells how big the ship is. Returns the height of its roof.
 */
export function house(
	k: Kit,
	y: number,
	z: number,
	[wide, long, high]: Point,
	decks: number,
	pane: number,
	{
		seed = 5,
		color = 'hull',
		narrows = 0.14
	}: { seed?: number; color?: Paint; narrows?: number } = {}
): number {
	const tall = high / decks;
	const fit = (length: number) => Math.max(2, Math.round(length / (pane * 1.35)));
	for (let i = 0; i < decks; i++) {
		const w = (wide / 2) * (1 - narrows * i);
		const front = y - long * 0.13 * i;
		const back = y - long * (1 - 0.06 * i);
		const foot = z + tall * i;
		const lean = tall * 0.3;
		const loop = (x: number, fore: number, height: number): Point[] => [
			[-x, back, height],
			[-x, fore - x * 0.25, height],
			[-x * 0.72, fore, height],
			[x * 0.72, fore, height],
			[x, fore - x * 0.25, height],
			[x, back, height]
		];
		k.parts.push(
			solid(color, loop(w, front, foot - tall * 0.1), loop(w, front - lean, foot + tall)),
			// A roof that hangs over the panes.
			solid(
				'plating',
				loop(w * 1.05, front - lean + tall * 0.1, foot + tall * 0.94),
				loop(w * 1.03, front - lean, foot + tall * 1.06)
			)
		);
		const rows = Math.max(1, Math.floor((tall * 0.62) / (pane * 1.3)));
		const from = foot + tall * 0.2;
		const up = tall * 0.62;
		const face = front - lean * 0.27;
		const side: Span = [back + long * 0.06, front - w * 0.25 - lean];
		k.parts.push(
			...panes(
				[w * 0.7, face, from],
				[-w * 0.7, face, from],
				[0, -lean * 0.56, up],
				[fit(w * 1.4), rows],
				{ seed: seed + i, dark: 0.12 }
			),
			...panes([w, side[0], from], [w, side[1], from], [0, 0, up], [fit(side[1] - side[0]), rows], {
				seed: seed + i + 9,
				dark: 0.4,
				mirror: true
			})
		);
	}
	return z + high;
}

/** A sunken bay in an underside: a lit rim, ribs across it and a door folded open along each side. */
export function underBay(
	k: Kit,
	x: number,
	[aft, fore]: Span,
	z: number,
	w: number,
	deep: number
): void {
	const [y, l] = [(aft + fore) / 2, fore - aft];
	const more: Partial<BlockPart> = { mirror: !!x };
	k.box('nozzles', x, y, z - deep * 0.1, w, l, deep * 0.2);
	for (const s of [-1, 1])
		k.parts.push(
			block('hull', [x, y + s * l * 0.52, z - deep * 0.5], [w * 1.16, l * 0.05, deep], more),
			block('plating', [x + s * w * 0.55, y, z - deep * 0.5], [w * 0.1, l, deep], more),
			block(
				'crates',
				[x + s * w * 0.55, y, z - deep * 1.02],
				[w * 0.05, l * 0.94, deep * 0.1],
				more
			),
			...Array.from({ length: 6 }, (_, i) =>
				block(
					'windows',
					[x + s * w * 0.47, aft + (l * (i + 0.5)) / 6, z - deep * 0.45],
					[w * 0.04, (l / 6) * 0.6, deep * 0.3],
					{ ...more, light: 'steady', closeUp: true }
				)
			)
		);
	for (let i = 1; i < 5; i++)
		k.box('trim', x, aft + (l * i) / 5, z - deep * 0.35, w * 0.94, l * 0.02, deep * 0.25, 0, true);
}

/** An open frame: four rails with braces zigzagging along every side. `r` is how thick a rail is. */
export function truss(
	k: Kit,
	x: number,
	[aft, fore]: Span,
	z: number,
	[w, h]: Span,
	bays: number,
	r: number
): void {
	const more = { mirror: !!x };
	const step = (fore - aft) / bays;
	const corners: Span[] = [
		[-w, -h],
		[w, -h],
		[w, h],
		[-w, h]
	];
	corners.forEach(([cx, cz], n) => {
		const [nx, nz] = corners[(n + 1) % 4];
		k.parts.push(beam('trim', [x + cx, aft, z + cz], [x + cx, fore, z + cz], r, r, more));
		for (let i = 0; i < bays; i++) {
			const y = aft + step * i;
			const [a, b] = i % 2 ? [y + step, y] : [y, y + step];
			k.parts.push(
				beam('plating', [x + cx, a, z + cz], [x + nx, b, z + nz], r * 0.6, r * 0.6, more)
			);
		}
	});
}

/** Slabs in a row along the ship with gaps between them, for armor and doors. */
export function slabs(
	k: Kit,
	color: Paint,
	x: number,
	[aft, fore]: Span,
	z: number,
	[w, h]: Span,
	count: number
): void {
	const step = (fore - aft) / count;
	for (let i = 0; i < count; i++)
		k.box(color, x, aft + step * (i + 0.5), z, w, step * 0.88, h, Math.min(w, h) * 0.2);
}
