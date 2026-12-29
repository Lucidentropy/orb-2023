import { seededRandom, type Random } from '$lib/orbitalVelocity/random';
import type { BlockPart, LathePart, ModelPart, ShipModel } from '$lib/types/orbitalVelocity';
import { heap } from './miningParts';
import { block, lathe, plate } from './shipParts';
import { beam, solid, type Paint, type Point } from './solidParts';

type Span = [number, number];

export const STAGES = 5;

export const CARGO = {
	details: {
		load: {
			label: 'Cargo aboard',
			min: 0,
			max: STAGES,
			step: 1,
			start: STAGES,
			usual: [5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 4, 4, 4, 4, 4, 4, 4, 4, 3, 1]
		},
		seed: { label: 'Mix of cargo', min: 0, max: 999, step: 1, start: 0 }
	},
	capacity: { of: 'cargo', detail: 'load', mix: 'seed' }
} satisfies Pick<ShipModel, 'details' | 'capacity'>;

export type Kind =
	| 'own'
	| 'container'
	| 'pair'
	| 'stack'
	| 'reefer'
	| 'tank'
	| 'spheres'
	| 'crates'
	| 'pipes'
	| 'hopper'
	| 'tarp'
	| 'drums'
	| 'machine'
	| 'cabin'
	| 'rover';

const ALL: Kind[] = [
	'container',
	'pair',
	'stack',
	'reefer',
	'tank',
	'spheres',
	'crates',
	'pipes',
	'hopper',
	'tarp',
	'drums',
	'machine',
	'cabin',
	'rover'
];
export const UNLIT: Paint[] = ['crates', 'plating', 'hull', 'trim', 'hull'];
const PAINTS: Paint[] = ['crates', 'otherCrates', 'hull', 'trim', 'crates', 'otherCrates'];

export interface Slot {
	aboard: boolean;
	kind: Kind;
	paint: Paint;
	paints: Paint[];
	random: Random;
}

type Manifest = Record<string, number>;

const shuffled = <T>(all: T[], random: Random): T[] =>
	all
		.map((item): [number, T] => [random(), item])
		.sort(([a], [b]) => a - b)
		.map(([, item]) => item);

export function manifest(
	{ load, seed }: Manifest,
	count: number,
	{
		own = 0.3,
		kinds = ALL,
		paints = PAINTS
	}: { own?: number; kinds?: Kind[]; paints?: Paint[] } = {}
): Slot[] {
	const random = seededRandom(seed * 7919 + count);
	const mixed = seed > 0;
	const theme = shuffled(kinds, random).slice(0, 2 + Math.floor(random() * 4));
	const places = Array.from({ length: count }, (_, i) => i);
	const order = random();
	const filled =
		!mixed || order < 0.3 ? places : order < 0.55 ? places.toReversed() : shuffled(places, random);
	const aboard = new Set(filled.slice(0, Math.ceil((count * load) / STAGES - 0.001)));
	return places.map((i) => {
		const pick = seededRandom(seed * 4801 + i * 131 + 7);
		const kind = mixed && pick() >= own ? theme[Math.floor(pick() * theme.length)] : 'own';
		const paint = paints[Math.floor(pick() * paints.length)];
		return { aboard: aboard.has(i), kind, paint, paints, random: pick };
	});
}

export function levels({ load, seed }: Manifest, count: number): number[] {
	const places = Array.from({ length: count }, (_, i) => i);
	const order = seed ? shuffled(places, seededRandom(seed * 7919 + count)) : places;
	return places.map((i) => Math.max(0, Math.min(1, (count * load) / STAGES - order.indexOf(i))));
}

export const onSide = (parts: ModelPart[], side: number): ModelPart[] =>
	parts.map((part) => ({ ...part, mirror: side < 0 ? 'only' : false }));

export function taken(parts: ModelPart[], make: () => void): ModelPart[] {
	const before = parts.length;
	make();
	return parts.splice(before);
}

const fine = { closeUp: true } as const;
const lit = { light: 'steady' } as const;

export function stow({ kind, paint, paints, random }: Slot, at: Point, size: Point): ModelPart[] {
	const [x, y, z] = at;
	const [w, l, h] = size;
	const thin = Math.min(w, l, h);
	const floor = z - h / 2;
	const box = (color: Paint, [u, v, t]: Point, [a, b, c]: Point, more: Partial<BlockPart> = {}) =>
		block(color, [x + u * w, y + v * l, z + t * h], [a * w, b * l, c * h], more);
	const cube = (color: Paint, [u, v, t]: Point, s: number, more: Partial<BlockPart> = {}) =>
		block(color, [x + u * w, y + v * l, z + t * h], [s * thin, s * thin, s * thin], more);
	const part = (kind: Kind, paint: Paint, [u, v, t]: Point, [a, b, c]: Point) =>
		stow(
			{ aboard: true, kind, paint, paints, random },
			[x + u * w, y + v * l, z + t * h],
			[a * w, b * l, c * h]
		);
	const other = () => paints[Math.floor(random() * paints.length)];
	const signs = [-1, 1];
	const corners = signs.flatMap((u) => signs.map((v): Span => [u, v]));
	const cylinder = (color: Paint, [u, t]: Span, profile: Span[], more: Partial<LathePart> = {}) =>
		lathe(
			color,
			[x + u * w, z + t * h],
			profile.map(([v, r]) => [y + v, r]),
			more
		);
	const belt = (
		color: Paint,
		[v, t]: Span,
		r: number,
		long: number,
		more: Partial<BlockPart> = {}
	) =>
		block(color, [x, y + v * l, z + t * h], [r * 2, long, r * 2], {
			round: true,
			segments: 20,
			...more
		});
	const upright = (
		color: Paint,
		[u, v]: Span,
		r: number,
		[low, high]: Span,
		more: { top?: number; closeUp?: boolean } = {}
	) =>
		plate(
			color,
			Array.from({ length: 10 }, (_, i): Span => {
				const turn = (i / 10) * Math.PI * 2;
				return [x + u * w + Math.cos(turn) * r, y + v * l + Math.sin(turn) * r];
			}),
			[z + low * h, z + high * h],
			more
		);

	switch (kind) {
		case 'own':
		case 'container':
			return [
				box(paint, [0, 0, 0], [0.94, 0.95, 0.95], { container: true }),
				...signs.map((v) => box('plating', [0, v * 0.475, 0], [0.97, 0.035, 0.98])),
				box('hull', [0, 0.27, 0.476], [0.5, 0.12, 0.012], fine),
				box('nozzles', [0, 0.27, 0.482], [0.34, 0.03, 0.012], fine),
				box('trim', [0, -0.3, 0.478], [0.94, 0.03, 0.02], fine),
				...corners.map(([u, v]) => cube('trim', [u * 0.455, v * 0.47, 0.455], 0.12, fine)),
				...signs.flatMap((u) =>
					[0.16, 0.34].map((off) => box('trim', [u * off, -0.496, 0], [0.025, 0.012, 0.86], fine))
				)
			];
		case 'pair':
			return [
				...part('container', paint, [0, 0.255, 0], [1, 0.485, 1]),
				...part(random() < 0.3 ? 'reefer' : 'container', other(), [0, -0.255, 0], [1, 0.485, 1])
			];
		case 'stack':
			return [
				...part('container', other(), [0, 0, -0.25], [1, 1, 0.48]),
				...part('container', paint, [0, 0, 0.25], [0.98, 0.98, 0.48])
			];
		case 'reefer':
			return [
				box('trim', [0, 0.04, 0], [0.94, 0.88, 0.95], { container: true }),
				box('plating', [0, 0.475, 0], [0.97, 0.035, 0.98]),
				box('nozzles', [0, -0.44, 0], [0.92, 0.1, 0.92]),
				box('hull', [0, -0.4, 0.44], [0.94, 0.17, 0.14], { bevel: thin * 0.03 }),
				...signs.flatMap((u) => [
					upright('nozzles', [u * 0.22, -0.4], Math.min(w * 0.19, l * 0.075), [0.5, 0.53]),
					upright('plating', [u * 0.22, -0.4], Math.min(w * 0.07, l * 0.028), [0.53, 0.55], fine)
				]),
				box('crates', [0, 0.2, 0.478], [0.95, 0.06, 0.014]),
				box('windows', [0.3, -0.497, 0.3], [0.2, 0.012, 0.08], { ...fine, ...lit }),
				...[-0.2, -0.05, 0.1, 0.32].map((v) =>
					box('plating', [0, v, 0.478], [0.92, 0.012, 0.016], fine)
				),
				...corners.map(([u, v]) => cube('plating', [u * 0.455, v * 0.47, 0.455], 0.12, fine))
			];
		case 'tank': {
			const r = Math.min(w, h) * 0.43;
			const cap = Math.min(l * 0.14, r * 0.7);
			const end = l * 0.45;
			return [
				cylinder(
					paint,
					[0, 0],
					[
						[-end, 0],
						[-end + cap * 0.12, r * 0.5],
						[-end + cap * 0.45, r * 0.84],
						[-end + cap, r],
						[end - cap, r],
						[end - cap * 0.45, r * 0.84],
						[end - cap * 0.12, r * 0.5],
						[end, 0]
					]
				),
				...[-0.22, 0.22].map((v) => belt('plating', [v, 0], r * 1.05, l * 0.035)),
				belt('crates', [0, 0], r * 1.02, l * 0.05),
				...corners.map(([u, v]) => box('trim', [u * 0.46, v * 0.47, 0], [0.07, 0.04, 0.96])),
				...signs.flatMap((s) => [
					box('trim', [s * 0.46, 0, -0.46], [0.07, 0.96, 0.07]),
					box('trim', [s * 0.46, 0, 0.46], [0.05, 0.96, 0.05]),
					box('trim', [0, s * 0.47, 0.46], [0.96, 0.04, 0.06])
				]),
				block('plating', [x, y, z + r], [r * 0.42, l * 0.42, thin * 0.05]),
				upright('trim', [0, 0.1], r * 0.2, [r / h, r / h + 0.07], { top: 0.8 }),
				upright('crates', [0, -0.12], r * 0.11, [r / h, r / h + 0.09], fine),
				...[-0.3, 0.3].map((v) =>
					block('nozzles', [x, y + v * l, z + r * 0.98], [r * 0.5, l * 0.012, thin * 0.04], fine)
				)
			];
		}
		case 'spheres': {
			const count = Math.max(1, Math.min(4, Math.round(l / Math.min(w, h))));
			const r = Math.min(w, h, l / count) * 0.46;
			return [
				box('plating', [0, 0, -0.44], [0.9, 0.96, 0.12]),
				...Array.from({ length: count }, (_, i): ModelPart[] => {
					const v = (i + 0.5) / count - 0.5;
					const middle: Point = [x, y + v * l, floor + h * 0.05 + r];
					const top = (middle[2] + r - z) / h;
					return [
						lathe(
							i % 2 ? 'hull' : paint,
							[x, middle[2]],
							Array.from({ length: 11 }, (_, n): Span => {
								const angle = (n / 10 - 0.5) * Math.PI;
								return [middle[1] + Math.sin(angle) * r, n % 10 ? Math.cos(angle) * r : 0];
							})
						),
						belt('plating', [v, (middle[2] - z) / h], r * 1.05, r * 0.16),
						belt('windows', [v + (r * 0.17) / l, (middle[2] - z) / h], r * 1.03, r * 0.03, {
							...lit,
							...fine
						}),
						upright('plating', [0, v], r * 0.34, [top - 0.06, top + 0.02]),
						upright('trim', [0, v], r * 0.2, [top + 0.02, top + 0.05], { top: 0.8, closeUp: true })
					];
				}).flat()
			];
		}
		case 'crates': {
			const [columns, rows] = [2, Math.max(2, Math.min(5, Math.round((l / w) * 2)))];
			return [
				box('plating', [0, 0, -0.46], [0.98, 0.98, 0.08]),
				...Array.from({ length: columns * rows }, (_, i): ModelPart[] => {
					const u = (Math.floor(i / rows) + 0.5) / columns - 0.5;
					const v = ((i % rows) + 0.5) / rows - 0.5;
					const tall = [0.42, 0.62, 0.86][Math.floor(random() * 3)];
					const color = random() < 0.5 ? paint : other();
					const [a, b] = [0.86 / columns, 0.9 / rows];
					return [
						box(color, [u * 0.96, v * 0.96, tall / 2 - 0.42], [a, b, tall], {
							bevel: thin * 0.02
						}),
						box('plating', [u * 0.96, v * 0.96, tall - 0.42], [a * 0.24, b * 1.01, 0.02], fine),
						box('trim', [u * 0.96, v * 0.96, tall - 0.412], [a * 0.5, b * 0.34, 0.02], fine)
					];
				}).flat(),
				...signs.map((s) => box('trim', [s * 0.49, 0, -0.3], [0.02, 0.98, 0.04], fine))
			];
		}
		case 'pipes': {
			const r = Math.min(w / 6, h / 4.7);
			const across = Math.max(2, Math.floor(w / (r * 2)));
			const high = Math.max(2, Math.floor((h - r * 2) / (r * 1.74)) + 1);
			return [
				...Array.from({ length: high }, (_, tier) =>
					Array.from({ length: across - (tier % 2) }, (_, i): ModelPart[] => {
						const u = (i - (across - (tier % 2) - 1) / 2) * r * 2;
						const long = l * (0.9 + random() * 0.08);
						const spot: Point = [x + u, y, floor + r + tier * r * 1.74];
						return [
							block(
								tier === high - 1 && i % 3 === 1 ? 'trim' : paint,
								spot,
								[r * 1.94, long, r * 1.94],
								{
									round: true,
									segments: 14
								}
							),
							block('nozzles', spot, [r * 1.45, long * 1.004, r * 1.45], { round: true, ...fine })
						];
					}).flat()
				).flat(),
				...[-0.32, 0, 0.32].map((v) =>
					block(
						'plating',
						[x, y + v * l, floor + (r * 1.74 * high) / 2 + r * 0.2],
						[across * r * 2.06, l * 0.028, r * 1.74 * high + r * 0.4]
					)
				),
				...signs.flatMap((u) =>
					[-0.32, 0.32].map((v) => box('crates', [u * 0.49, v, 0], [0.05, 0.05, 1]))
				)
			];
		}
		case 'hopper': {
			const seed = Math.floor(random() * 1000);
			const [half, long] = [w * 0.42, l * 0.44];
			return [
				box('nozzles', [0, 0, -0.18], [0.86, 0.9, 0.6]),
				...signs.flatMap((s) => [
					box(paint, [s * 0.455, 0, 0], [0.07, 0.96, 0.92]),
					box(paint, [0, s * 0.465, 0], [0.96, 0.06, 0.92]),
					box('trim', [s * 0.46, 0, 0.45], [0.1, 0.98, 0.07]),
					box('trim', [0, s * 0.47, 0.45], [0.98, 0.07, 0.07])
				]),
				...[-0.3, 0, 0.3].flatMap((v) =>
					signs.map((s) => box('plating', [s * 0.495, v, 0], [0.02, 0.04, 0.84], fine))
				),
				...heap(
					seed,
					[x - half, x + half],
					[y - long, y + long],
					z + h * 0.18,
					h * 0.24,
					thin * 0.17,
					Math.min(26, Math.round((w * l) / (thin * thin * 0.05)))
				)
			];
		}
		case 'tarp': {
			const outline = (a: number, b: number, t: number): Point[] =>
				[
					[-a, -b],
					[a, -b],
					[a, b],
					[-a, b]
				].map(([u, v]) => [x + u * w, y + v * l, z + t * h]);
			const [a, b, top] = [0.3 + random() * 0.08, 0.34 + random() * 0.08, 0.36 + random() * 0.12];
			const cloth = paint === 'trim' || paint === 'hull' ? paints[0] : paint;
			const [low, high] = [outline(0.47, 0.47, -0.3), outline(a, b, top)];
			return [
				box('plating', [0, 0, -0.43], [0.98, 0.98, 0.14]),
				solid(cloth, outline(0.485, 0.485, -0.38), low),
				solid(cloth, low, outline(0.45, 0.45, top * 0.5)),
				solid(cloth, outline(0.45, 0.45, top * 0.5), high),
				...[-0.6, 0, 0.6].map((v) =>
					box('trim', [0, v * b, top + 0.005], [a * 2, 0.02, 0.025], fine)
				),
				box('trim', [0, 0, top + 0.008], [0.03, b * 2, 0.025], fine),
				...low.map((corner, i) => beam('trim', corner, high[i], thin * 0.018, undefined, fine)),
				...[-0.3, 0, 0.3].flatMap((v) =>
					signs.map((s) =>
						beam(
							'trim',
							[x + s * w * 0.49, y + v * l, floor + h * 0.08],
							[x + s * w * a, y + v * l, z + h * top],
							thin * 0.014,
							undefined,
							fine
						)
					)
				)
			];
		}
		case 'drums': {
			const [columns, rows] = [2, Math.max(2, Math.min(4, Math.round((l / w) * 2)))];
			const r = Math.min(w / columns, l / rows) * 0.42;
			return [
				box('plating', [0, 0, -0.45], [0.98, 0.98, 0.1]),
				...Array.from({ length: columns * rows }, (_, i): ModelPart[] => {
					const spot: Span = [
						((Math.floor(i / rows) + 0.5) / columns - 0.5) * 0.96,
						(((i % rows) + 0.5) / rows - 0.5) * 0.96
					];
					const top = 0.24 + Math.floor(random() * 2) * 0.16;
					return [
						upright(random() < 0.75 ? paint : other(), spot, r, [-0.4, top]),
						upright('trim', spot, r * 1.05, [top - 0.05, top + 0.01]),
						upright('plating', spot, r * 0.8, [top, top + 0.02]),
						upright('crates', spot, r * 0.24, [top + 0.02, top + 0.07], fine),
						upright('nozzles', spot, r * 1.03, [-0.12, -0.08], fine)
					];
				}).flat(),
				...signs.map((s) => box('trim', [s * 0.48, 0, 0], [0.03, 0.96, 0.05], fine))
			];
		}
		case 'machine': {
			const r = Math.min(w, h * 0.9) * 0.42;
			const lift = (floor + h * 0.14 + r - z) / h;
			return [
				box('plating', [0, 0, -0.43], [0.9, 0.98, 0.14]),
				...signs.map((s) => box('crates', [s * 0.4, 0, -0.38], [0.08, 0.98, 0.12])),
				cylinder(
					'trim',
					[0, lift],
					[
						[-l * 0.46, r * 0.98],
						[-l * 0.3, r * 0.62],
						[-l * 0.2, r * 0.5],
						[-l * 0.16, r * 0.8],
						[l * 0.12, r * 0.86],
						[l * 0.2, r * 0.66],
						[l * 0.36, r * 0.6],
						[l * 0.44, r * 0.3]
					]
				),
				cylinder(
					'nozzles',
					[0, lift],
					[
						[-l * 0.464, r * 0.88],
						[-l * 0.45, r * 0.86]
					]
				),
				...[-0.12, -0.04, 0.04].map((v) =>
					belt(v === -0.04 ? paint : 'plating', [v, lift], r * 0.92, l * 0.03)
				),
				...Array.from({ length: 8 }, (_, i) => {
					const turn = (i / 8) * Math.PI * 2;
					const to = (v: number, far: number): Point => [
						x + Math.cos(turn) * r * far,
						y + v * l,
						z + lift * h + Math.sin(turn) * r * far
					];
					return beam('plating', to(-0.44, 0.98), to(-0.2, 0.56), r * 0.035, undefined, fine);
				}),
				...[-0.26, 0.26].map((v) => box('plating', [0, v, -0.24], [0.72, 0.05, 0.3])),
				box(paint, [0, 0.27, lift + r / h], [0.26, 0.14, 0.08], { bevel: thin * 0.02 }),
				...[-0.2, 0.2].map((u) =>
					box('crates', [u, 0.05, lift + (r * 0.8) / h], [0.05, 0.32, 0.05], {
						round: true,
						...fine
					})
				)
			];
		}
		case 'cabin':
			return [
				box('plating', [0, 0, -0.43], [0.9, 0.9, 0.12]),
				box(paint, [0, 0, -0.02], [0.92, 0.94, 0.72], { bevel: thin * 0.16 }),
				box('hull', [0, 0, 0.33], [0.7, 0.8, 0.12], { bevel: thin * 0.05 }),
				...[-0.3, -0.1, 0.1, 0.3].flatMap((v) => [
					box('nozzles', [0, v, 0.02], [0.935, 0.12, 0.2]),
					box('windows', [0, v, 0.02], [0.945, 0.085, 0.13], lit)
				]),
				...signs.map((s) => box('trim', [0, s * 0.47, -0.02], [0.72, 0.03, 0.56])),
				box('nozzles', [0, 0.18, 0.395], [0.36, 0.22, 0.03]),
				...[0.11, 0.18, 0.25].map((v) =>
					box('windows', [0, v, 0.41], [0.3, 0.035, 0.02], { ...lit, ...fine })
				),
				upright('trim', [0, -0.2], Math.min(w, l) * 0.13, [0.39, 0.45], { top: 0.86 }),
				upright('nozzles', [0, -0.2], Math.min(w, l) * 0.08, [0.45, 0.46]),
				cube('crates', [0.26, -0.3, 0.4], 0.12, fine)
			];
		case 'rover': {
			const wheel = thin * 0.3;
			return [
				box('plating', [0, 0, -0.44], [0.98, 0.98, 0.1]),
				...signs.flatMap((u) =>
					[-0.32, 0, 0.32].flatMap((v) => [
						box(
							'nozzles',
							[u * 0.38, v, -0.39 + (wheel / h) * 0.5],
							[0.18, Math.min(0.26, wheel / l), wheel / h],
							{ bevel: wheel * 0.28 }
						),
						box(
							'trim',
							[u * 0.475, v, -0.39 + (wheel / h) * 0.5],
							[0.02, Math.min(0.12, wheel / l / 2), wheel / h / 2],
							fine
						)
					])
				),
				box(paint, [0, -0.04, -0.02], [0.6, 0.84, 0.3], { bevel: thin * 0.05 }),
				box('hull', [0, 0.24, 0.24], [0.56, 0.3, 0.28], { front: [0.9, 0.6], bevel: thin * 0.03 }),
				box('glass', [0, 0.33, 0.24], [0.5, 0.14, 0.16], { front: [0.9, 0.5], gloss: 1 }),
				box('nozzles', [0, -0.2, 0.15], [0.46, 0.4, 0.06]),
				...[-0.32, -0.2, -0.08].map((v) => box('trim', [0, v, 0.19], [0.44, 0.03, 0.05], fine)),
				...signs.map((u) =>
					box('windows', [u * 0.2, 0.395, 0], [0.1, 0.02, 0.08], { ...lit, ...fine })
				),
				...corners.map(([u, v]) =>
					beam(
						'trim',
						[x + u * w * 0.48, y + v * l * 0.47, floor + h * 0.1],
						[x + u * w * 0.28, y + v * l * 0.36, z],
						thin * 0.014,
						undefined,
						fine
					)
				)
			];
		}
	}
}
