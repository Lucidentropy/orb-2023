import type { ModelPart } from '$lib/types/orbitalVelocity';
import { near } from './hullForms';
import { block, lathe, MIRROR } from './shipParts';
import { add, beam, solid, type More, type Paint, type Point } from './solidParts';

const TURN = Math.PI * 2;
const sides = (x: number) => (x ? MIRROR : {});
const LIGHT = { light: 'steady' } as const;

/** A flat ring of `count` blocks around a point, each from `r0` out to `r1` and `share` of its slot wide. */
function segments(
	color: Paint,
	[x, y, z]: Point,
	count: number,
	[r0, r1]: [number, number],
	[low, high]: [number, number],
	share = 1,
	more: More = {}
): ModelPart[] {
	return Array.from({ length: count }, (_, i) => {
		const [a, b] = [i + 0.5 - share / 2, i + 0.5 + share / 2].map((at) => (at / count) * TURN);
		const loop = (h: number): Point[] =>
			[
				[a, r0],
				[a, r1],
				[b, r1],
				[b, r0]
			].map(([angle, r]) => [x + Math.sin(angle) * r, y + Math.cos(angle) * r, z + h]);
		return solid(color, loop(low), loop(high), { ...sides(x), ...more });
	});
}

/** The coil that throws ships and shots back: a lit ring under copper-wound clamps. */
export function repelCoil(at: Point, r: number, glow: Paint = 'windows'): ModelPart[] {
	const high = r * 0.22;
	return [
		...segments('plating', at, 12, [0, r * 1.06], [-high * 0.4, high * 0.5]),
		...segments(glow, at, 12, [r * 0.56, r * 0.86], [0, high * 0.8], 1, LIGHT),
		...segments('nozzles', at, 12, [r * 0.84, r], [0, high * 0.95]),
		...segments('hull', at, 6, [r * 0.48, r * 1.14], [0, high * 1.25], 0.42),
		...segments('trim', at, 6, [r * 0.62, r * 0.98], [high, high * 1.45], 0.2, near),
		...segments('hull', at, 6, [0, r * 0.44], [0, high]),
		...segments(glow, at, 6, [0, r * 0.2], [high, high * 1.3], 1, LIGHT)
	];
}

/** The drum that bursts: launch tubes pointing out all the way around under an armored cap. */
export function burstDrum(at: Point, r: number, glow: Paint = 'crates'): ModelPart[] {
	const high = r * 0.55;
	const count = 12;
	return [
		...segments('nozzles', at, count, [0, r * 0.86], [-high * 0.4, high * 0.84]),
		...Array.from({ length: count }, (_, i): ModelPart[] => {
			const angle = ((i + 0.5) / count) * TURN;
			const out = (far: number): Point =>
				add(at, [Math.sin(angle) * far, Math.cos(angle) * far, high * 0.42]);
			return [
				beam('plating', out(r * 0.7), out(r * 1.08), r * 0.17, r * 0.15, sides(at[0])),
				beam(glow, out(r), out(r * 1.11), r * 0.085, r * 0.085, { ...sides(at[0]), ...LIGHT })
			];
		}).flat(),
		...segments('hull', at, 6, [0, r * 0.88], [high * 0.8, high * 1.15], 0.97),
		...segments('plating', at, 6, [0, r * 0.52], [high * 1.1, high * 1.36]),
		...segments('trim', at, 6, [r * 0.66, r * 0.78], [high * 1.1, high * 1.24], 0.3, near),
		...segments(glow, at, 6, [0, r * 0.18], [high * 1.3, high * 1.5], 1, LIGHT)
	];
}

/** The mast that stops others from jumping: a lit core held by claws that lean in over it. */
export function antiwarpMast(at: Point, r: number, glow: Paint = 'windows'): ModelPart[] {
	const [x, y, z] = at;
	const claws = 5;
	return [
		...segments('plating', at, 10, [0, r], [-r * 0.2, r * 0.14]),
		...segments(glow, at, 10, [r * 0.5, r * 0.62], [0, r * 0.19], 1, LIGHT),
		...segments('hull', at, 10, [r * 0.68, r * 0.94], [0, r * 0.22], 0.8),
		...Array.from({ length: claws }, (_, i): ModelPart[] => {
			const angle = (i / claws) * TURN;
			const spot = (far: number, up: number): Point => [
				x + Math.sin(angle) * r * far,
				y + Math.cos(angle) * r * far,
				z + r * up
			];
			const joints = [spot(0.82, 0.1), spot(1.06, 0.5), spot(0.84, 0.98), spot(0.36, 1.2)];
			return [
				beam('plating', joints[0], joints[1], r * 0.15, r * 0.13),
				beam('hull', joints[1], joints[2], r * 0.13, r * 0.1),
				beam('hull', joints[2], joints[3], r * 0.1, r * 0.03),
				beam('trim', spot(1.03, 0.44), spot(1.06, 0.56), r * 0.16, r * 0.16, near),
				beam(glow, spot(0.95, 0.56), spot(0.76, 0.96), r * 0.045, r * 0.04, LIGHT)
			];
		}).flat(),
		block('trim', [x, y, z + r * 0.28], [r * 0.5, r * 0.5, r * 0.3], { round: true }),
		lathe(
			glow,
			[x, z + r * 0.66],
			[
				[y - r * 0.3, 0],
				[y - r * 0.16, r * 0.25],
				[y + r * 0.16, r * 0.25],
				[y + r * 0.3, 0]
			],
			LIGHT
		)
	];
}

/** One finned bomb with a colored band, nose forward. `y` is the tip of its nose. */
export function bomb([x, y, z]: Point, long: number, r: number, band: Paint = 'crates'): ModelPart[] {
	const at = (share: number) => y - long * share;
	const shell = (color: Paint, points: [number, number][], more = {}) =>
		lathe(
			color,
			[x, z],
			points.map(([share, size]): [number, number] => [at(share), r * size]).reverse(),
			{ ...sides(x), ...more }
		);
	return [
		shell('plating', [
			[0, 0.1],
			[0.05, 0.5],
			[0.18, 0.94],
			[0.3, 1],
			[0.62, 1],
			[0.86, 0.6],
			[0.96, 0.42]
		]),
		shell(band, [
			[0.3, 1.04],
			[0.38, 1.04]
		]),
		shell('trim', [
			[0, 0.16],
			[0.04, 0.42],
			[0.075, 0.64]
		]),
		...[1, -1].flatMap((way) => [
			block('trim', [x + way * r * 0.66, at(0.88), z], [r * 0.9, long * 0.2, r * 0.12], sides(x)),
			block('trim', [x, at(0.88), z + way * r * 0.66], [r * 0.12, long * 0.2, r * 0.9], sides(x))
		])
	];
}

/** The launcher that throws bombs: a square-shouldered tube with coils and a bomb waiting in it. */
export function bombTube(
	[x, y, z]: Point,
	long: number,
	r: number,
	{ coils = 3, glow = 'crates' as Paint } = {}
): ModelPart[] {
	const round = { round: true, ...sides(x) };
	return [
		block('plating', [x, y - long / 2, z], [r * 2, long, r * 2], { ...round, hollow: 0.72 }),
		block('hull', [x, y - long * 0.68, z], [r * 2.5, long * 0.6, r * 2.1], {
			...sides(x),
			bevel: r * 0.4
		}),
		...Array.from({ length: coils }, (_, i) => {
			const at = y - long * (0.1 + (0.3 * i) / Math.max(1, coils - 1));
			return [
				block('trim', [x, at, z], [r * 2.5, long * 0.055, r * 2.5], round),
				block(glow, [x, at - long * 0.045, z], [r * 2.2, long * 0.03, r * 2.2], {
					...round,
					...LIGHT
				})
			];
		}).flat(),
		lathe(
			'crates',
			[x, z],
			[
				[y - long * 0.3, r * 0.62],
				[y - long * 0.09, r * 0.58],
				[y - long * 0.01, r * 0.12]
			],
			sides(x)
		)
	];
}

/** A rack with a row of spiked mines lying in it. `y` is its front end. */
export function mineRack(
	[x, y, z]: Point,
	count: number,
	r: number,
	glow: Paint = 'windows'
): ModelPart[] {
	const pitch = r * 2.5;
	const long = count * pitch + r * 0.6;
	const more = sides(x);
	return [
		block('plating', [x, y - long / 2, z - r * 0.7], [r * 2.3, long, r * 0.5], more),
		...[-1, 1].map((way) =>
			block('hull', [x + way * r * 1.25, y - long / 2, z - r * 0.2], [r * 0.3, long, r * 1.3], more)
		),
		...Array.from({ length: count }, (_, i): ModelPart[] => {
			const at: Point = [x, y - r * 0.3 - pitch * (i + 0.5), z + r * 0.15];
			return [
				lathe(
					'nozzles',
					[at[0], at[2]],
					[
						[at[1] - r * 0.85, r * 0.3],
						[at[1] - r * 0.45, r * 0.82],
						[at[1] + r * 0.45, r * 0.82],
						[at[1] + r * 0.85, r * 0.3]
					],
					more
				),
				block('trim', at, [r * 2.1, r * 0.3, r * 0.3], more),
				block('trim', at, [r * 0.3, r * 2.1, r * 0.3], more),
				block(glow, add(at, [0, 0, r * 0.82]), [r * 0.42, r * 0.42, r * 0.3], { ...more, ...LIGHT })
			];
		}).flat()
	];
}

/** The two side barrels of a gun that fires a fan, turned out from the one in the middle. */
export function fanBarrels(
	[x, y, z]: Point,
	long: number,
	r: number,
	spread = 0.2,
	glow: Paint = 'windows'
): ModelPart[] {
	return [-1, 1].flatMap((way) => {
		const at = (share: number): Point => [
			x + way * (r * 1.5 + Math.sin(spread) * long * share),
			y + Math.cos(spread) * long * share,
			z
		];
		const more = sides(x);
		return [
			beam('plating', at(-0.12), at(0.34), r * 1.6, r * 1.3, more, 0.9),
			beam('trim', at(0.3), at(0.9), r * 0.85, r * 0.7, more),
			beam('nozzles', at(0.34), at(0.39), r * 1.35, r * 1.35, { ...more, ...near }),
			beam('plating', at(0.86), at(1), r * 1.1, r * 1.05, more),
			beam(glow, at(0.98), at(1.01), r * 0.6, r * 0.6, { ...more, ...LIGHT })
		];
	});
}
