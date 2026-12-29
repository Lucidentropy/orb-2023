import { capitalDrive, haulerDeck, freightRing } from './capitalParts';
import type { BlockPart, ModelPart, RingPart } from '$lib/types/orbitalVelocity';
import {
	band,
	block,
	bridge,
	engineType,
	lathe,
	mast,
	MIRROR,
	pair,
	pipes,
	retroDrive,
	ROUND,
	sideLights,
	vents,
	type ShipDesign
} from './shipParts';
import { clutter } from './kitParts';
import { CARGO, manifest, type Slot } from './loads';
import { beam, solid, type Paint, type Point } from './solidParts';
import { house, panes } from './structures';
import { yard } from './sund';

/** A hoop around the ship's middle line. */
const hoop = (
	color: ModelPart['color'],
	y: number,
	ring: number,
	tube: RingPart['tube'],
	more: Partial<RingPart> = {}
): RingPart => ({ color, at: [0, y, 0], ring, tube, ...more });

export { PATHFINDER } from './pathfinder';

/** Everything on the Bulk hauler's cab: decks of tiny windows, a flat bridge, aerials and docking gear. */
function haulerCab(): ModelPart[] {
	const k = yard();
	const { parts, box, link } = k;
	const pane = 0.0046;
	const roof = house(k, 0.915, 0.062, [0.13, 0.17, 0.072], 5, pane, { seed: 101, narrows: 0.09 });
	box('hull', 0.082, 0.872, 0.106, 0.05, 0.026, 0.013, 0.002);
	box('plating', 0.082, 0.872, 0.114, 0.054, 0.03, 0.004, 0.001);
	parts.push(
		...panes([0.105, 0.8854, 0.1025], [0.06, 0.8854, 0.1025], [0, 0, 0.007], [7, 1], {
			seed: 103,
			dark: 0,
			mirror: true
		}),
		// Cabins along the sides, which close in toward the nose.
		...[0.018, 0.0085, -0.001, -0.0105, -0.02].flatMap((z, i) =>
			panes(
				[0.1012, 0.715, z + 0.012],
				[0.0535, 0.978, z * 0.55 - 0.008],
				[0, 0, 0.0068],
				[46, 1],
				{
					seed: 105 + i,
					dark: 0.35,
					mirror: true
				}
			)
		),
		...panes([0.03, 0.9915, -0.03], [-0.03, 0.9915, -0.03], [0, 0, 0.014], [11, 2], {
			seed: 111,
			dark: 0.1
		}),
		mast([0.022, 0.79, roof], 0.055, MIRROR),
		mast([0, 0.775, roof], 0.085),
		mast([0.045, 0.765, roof - 0.014], 0.03, MIRROR)
	);
	box('trim', 0, 0.8, roof + 0.012, 0.05, 0.008, 0.012, 0.002);
	box('plating', 0, 0.8, roof + 0.003, 0.016, 0.02, 0.008);
	box('faction', 0, 0.845, roof + 0.003, 0.05, 0.012, 0.004);
	// Shuttle ports, handrails and machinery at the same scale.
	for (const y of [0.74, 0.775, 0.81]) {
		box('plating', 0.1 - (y - 0.72) * 0.18, y, -0.036, 0.01, 0.02, 0.02, 0.002);
		box('windows', 0.106 - (y - 0.72) * 0.18, y, -0.036, 0.003, 0.012, 0.011);
	}
	link([0.07, 0.72, 0.082], [0.066, 0.76, 0.078], 0.0016, 'trim');
	clutter(k, 379, [0.02, 0.07], [0.71, 0.745], 0.074, 0.009, 16);
	clutter(k, 383, [0.01, 0.045], [0.925, 0.97], 0.028, 0.006, 10);
	clutter(k, 389, [0.01, 0.07], [0.72, 0.92], -0.056, 0.01, 22, -1);
	return parts;
}

function pressureRing(
	y: number,
	row: number,
	r: number,
	thick: number,
	pitch: number
): ModelPart[] {
	const edge = r + thick / 2;
	return [
		hoop('crates', y, r, [thick, pitch * 0.94], { round: true }),
		...[-1, 1].flatMap((side) =>
			Array.from({ length: 24 }, (_, i) => {
				const start = (i + (side > 0 ? 0.5 : 0)) / 24;
				const paint =
					row % 2 === 0 && i % 6 === 2 ? 'faction' : i % 5 === 3 ? 'plating' : 'otherCrates';
				return hoop(paint, y + side * pitch * 0.12, edge - 0.004, [0.026, pitch * 0.22], {
					arc: [start + 0.003, start + 1 / 24 - 0.003]
				});
			})
		),
		hoop('nozzles', y, edge + 0.004, [0.008, pitch * 0.03]),
		...Array.from({ length: 64 }, (_, i) =>
			hoop('windows', y, edge + 0.007, [0.004, pitch * 0.018], {
				arc: [(i + 0.2) / 64, (i + 0.7) / 64],
				light: 'steady',
				closeUp: true
			})
		),
		...[-1, 1].flatMap((side) =>
			Array.from({ length: 16 }, (_, i) =>
				hoop('plating', y + side * pitch * 0.33, edge - 0.03, [0.03, pitch * 0.1], {
					arc: [(i + 0.15) / 16, (i + 0.85) / 16],
					closeUp: true
				})
			)
		),
		...[-1, 1].flatMap((side): ModelPart[] => {
			const face = y + side * pitch * 0.44;
			return [
				hoop('plating', face, r + thick * 0.18, [thick * 0.22, 0.012]),
				hoop('trim', face + side * 0.004, r - thick * 0.2, [thick * 0.08, 0.01]),
				hoop('nozzles', face + side * 0.003, r + thick * 0.34, [0.006, 0.01], {
					closeUp: true
				}),
				...Array.from({ length: 32 }, (_, i) =>
					hoop('trim', face + side * 0.006, r + thick * 0.05, [thick * 0.56, 0.008], {
						arc: [i / 32 - 0.0025, i / 32 + 0.0025],
						closeUp: true
					})
				),
				...Array.from({ length: 12 }, (_, i) =>
					hoop('windows', face + side * 0.008, r - thick * 0.02, [0.008, 0.006], {
						arc: [(i + 0.4) / 12, (i + 0.6) / 12],
						light: 'steady',
						closeUp: true
					})
				)
			];
		})
	];
}

function openRing(y: number, r: number, edge: number, pitch: number): ModelPart[] {
	return [-1, 1].flatMap((side) => {
		const at = y + side * pitch * 0.42;
		return [
			hoop('trim', at, edge - 0.004, [0.02, 0.014]),
			hoop('plating', at, r * 0.5, [0.03, 0.02]),
			...Array.from({ length: 8 }, (_, i) => {
				const turn = ((i + 0.5) / 8) * Math.PI * 2;
				const [c, s] = [Math.cos(turn), Math.sin(turn)];
				return beam('plating', [c * 0.1, at, s * 0.1], [c * edge, at, s * edge], 0.009, 0.006);
			})
		];
	});
}

function wheel(slot: Slot, y: number, r: number, thick: number, pitch: number): ModelPart[] {
	const { kind, paint, random } = slot;
	const count = 14;
	const half = Math.min(thick * 0.46, r * Math.sin(Math.PI / count) * 0.94);
	const long = pitch * 0.38;
	const second: Paint = paint === 'crates' ? 'hull' : 'trim';
	return Array.from({ length: count }, (_, i): ModelPart[] => {
		const turn = ((i + 0.5) / count) * Math.PI * 2;
		const [c, s] = [Math.cos(turn), Math.sin(turn)];
		const [x, z] = [c * r, s * r];
		const color = random() < 0.65 ? paint : second;
		const belt = (
			paint: Paint,
			along: number,
			out: number,
			long: number,
			more: Partial<BlockPart> = {}
		) =>
			block(paint, [x, y + along, z], [half * 2 * out, long, half * 2 * out], {
				...ROUND,
				segments: 18,
				...more
			});
		if (kind === 'tank' || kind === 'spheres') {
			const [balls, size] = kind === 'spheres' ? [2, Math.min(half, long * 0.5)] : [1, half];
			const reach = kind === 'spheres' ? size : long;
			const cap = kind === 'spheres' ? size : size * 0.7;
			return Array.from({ length: balls }, (_, n): ModelPart[] => {
				const off = (n + 0.5 - balls / 2) * long;
				const ends = [0, 0.13, 0.37, 0.66, 1].map((share): [number, number] => [
					cap * share,
					size * Math.sqrt(1 - (1 - share) ** 2)
				]);
				return [
					lathe(
						color,
						[x, z],
						[
							...ends.map(([a, wide]): [number, number] => [y + off - reach + a, wide]),
							...ends.toReversed().map(([a, wide]): [number, number] => [y + off + reach - a, wide])
						]
					),
					belt('plating', off, size / half + 0.02, long * 0.1),
					belt('crates', off + long * 0.12, size / half + 0.03, long * 0.03, {
						closeUp: true
					}),
					...(balls > 1
						? []
						: [-0.55, 0.55].map((at) => belt('trim', at * long, 1.02, long * 0.05)))
				];
			}).flat();
		}
		const loop = (along: number, wide: number, tall: number, out = 0): Point[] =>
			[
				[-1, -1],
				[1, -1],
				[1, 1],
				[-1, 1]
			].map(([a, b]) => {
				const [across, up] = [a * wide, b * tall + out];
				return [x - s * across + c * up, y + along, z + c * across + s * up];
			});
		const [wide, tall] = [half * 0.94, half * 0.98];
		const bar = (paint: Paint, from: number, to: number, grow: number, more = {}) =>
			solid(paint, loop(from, wide * grow, tall * grow), loop(to, wide * grow, tall * grow), {
				surface: undefined,
				...more
			});
		return [
			bar(color, -long, long, 0.97),
			...[-1, 1].map((end) => bar('plating', end * long - 0.004, end * long + 0.004, 1.01)),
			bar('plating', -0.003, 0.003, 1),
			...[-0.8, -0.6, -0.4, -0.2, 0.2, 0.4, 0.6, 0.8].map((at) =>
				bar(color, at * long - 0.004, at * long + 0.004, 0.995, { closeUp: true })
			),
			solid(
				'nozzles',
				loop(long * 0.55, wide * 0.5, 0.001, tall),
				loop(long * 0.75, wide * 0.5, 0.001, tall),
				{
					closeUp: true
				}
			)
		];
	}).flat();
}

export const BULK_HAULER: ShipDesign = {
	id: 'bulk-hauler',
	name: 'Bulk hauler',
	maker: 'tessaly',
	tier: 5,
	description:
		'A row of pressurized rings, each big enough to get lost in. The crew lives in the small end.',
	model: {
		colors: {
			hull: [0.46, 0.46, 0.44],
			crates: [0.075, 0.077, 0.084],
			otherCrates: [0.36, 0.36, 0.345]
		},
		finish: 1,
		details: {
			engine: engineType('Drums'),
			rings: { label: 'Cargo rings', min: 2, max: 7, step: 1, start: 5 },
			size: { label: 'Ring size', min: 0.75, max: 1.15, step: 0.05, start: 1 },
			...CARGO.details
		},
		capacity: CARGO.capacity,
		build: ({ engine, rings, size, load, seed }) => {
			const cargo = manifest({ load, seed }, rings, {
				own: 0.5,
				kinds: ['tank', 'spheres', 'container']
			});
			const pitch = 1.14 / Math.max(4, rings);
			const r = 0.27 * size;
			const thick = 0.2 * size;
			const edge = r + thick / 2;
			const ys = Array.from({ length: rings }, (_, i) => 0.54 - pitch * (i + 0.5));
			const back = ys[rings - 1] - pitch / 2;
			const cab = block('hull', [0, 0.84, 0.01], [0.2, 0.3, 0.14], {
				front: [0.5, 0.45],
				drop: 0.03,
				bevel: 0.035
			});
			const stern = block('hull', [0, -0.8, 0], [0.5, 0.24, 0.42], {
				front: [0.8, 0.8],
				bevel: 0.12
			});
			const main = capitalDrive(engine, [
				[0, -0.92, 0.02, 0.085],
				[0.2, -0.91, 0, 0.06]
			]);
			const slowing = retroDrive([
				[0.06, 1, -0.01, 0.013],
				[0.085, 0.74, -0.015, 0.012, true]
			]);
			return {
				parts: [
					block('plating', [0, -0.06, 0], [0.22, 1.36, 0.22], ROUND),
					...ys.flatMap((y, row): ModelPart[] => [
						...freightRing(y, edge, pitch),
						...(cargo[row].aboard && cargo[row].kind === 'own'
							? pressureRing(y, row, r, thick, pitch)
							: [
									...openRing(y, r, edge, pitch),
									...(cargo[row].aboard ? wheel(cargo[row], y, r, thick, pitch) : [])
								])
					]),
					...ys.slice(1).flatMap((y) => [
						hoop('trim', y + pitch / 2, r + 0.02, [0.05, 0.018]),
						hoop('plating', y + pitch / 2, r - 0.04, [0.03, pitch * 0.1]),
						...Array.from({ length: 12 }, (_, i) =>
							hoop('nozzles', y + pitch / 2, r + 0.046, [0.008, 0.012], {
								arc: [(i + 0.3) / 12, (i + 0.7) / 12],
								closeUp: true
							})
						)
					]),
					// Rails that hold the rings together: heavy ones above, lighter ones all round.
					...[0.125, 0.375, 0.625, 0.875, 0, 0.25, 0.5, 0.75].map((turn, i): ModelPart => {
						const angle = turn * Math.PI * 2;
						const at = edge + 0.012;
						const w = i < 2 ? 0.022 : i < 4 ? 0.016 : 0.01;
						return block(
							i < 4 ? 'trim' : 'plating',
							[Math.cos(angle) * at, (0.54 + back) / 2, Math.sin(angle) * at],
							[w, 0.54 - back, w],
							{ closeUp: i >= 4 }
						);
					}),
					block('plating', [0, 0.56, 0], [0.4 * size, 0.06, 0.4 * size], {
						...ROUND,
						front: [0.6, 0.6]
					}),
					block('trim', [0, 0.65, 0], [0.1, 0.16, 0.09], { bevel: 0.02 }),
					...pipes(2, 0.02, [0.58, 0.72], 0.05, 0.018),
					cab,
					band(cab, [0.04, 0.14], 'accent', 0.01),
					band(cab, [0.5, 0.56], 'faction', 0.006),
					...haulerCab(),
					stern,
					band(stern, [0.3, 0.4], 'accent', 0.012),
					block('plating', [0.29, -0.8, 0], [0.12, 0.2, 0.2], {
						front: [0.8, 0.8],
						bevel: 0.03,
						mirror: true
					}),
					...bridge([0, -0.76, 0.2], [0.16, 0.12, 0.1]),
					...vents(4, [0.13, 0.08], [-0.88, -0.76], 0.205),

					...haulerDeck(),
					...main.nozzles,
					...slowing.nozzles,
					...sideLights(edge + 0.02, 0.4, 0, 0.5),
					...sideLights(0.36, -0.8, 0, 0.5)
				],
				engines: main.engines,
				retros: slowing.retros,
				hardpoints: {
					guns: pair(0.1, 0.8, 0),
					turrets: [
						[0, 0.67, 0.06],
						[0, ys[0], edge + 0.014],
						[0, ys[rings - 1], edge + 0.014],
						...pair(0.2, -0.82, 0.11)
					]
				}
			};
		}
	}
};
