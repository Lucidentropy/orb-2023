import type { ModelPart } from '$lib/types/orbitalVelocity';
import { design } from './catalogKit';
import { drum, steps } from './hullForms';
import { belly, clutter, lit, portholes, type Span } from './kitParts';
import { CARGO, levels } from './loads';
import { bins, conveyor, DUSTY, hazard, heap, lookout, roller } from './miningParts';
import { block, mast, type ShipDesign } from './shipParts';
import { beam, solid, type Paint, type Point } from './solidParts';
import { disc, truss } from './structures';

const TURN = Math.PI * 2;

const base = design(
	'overburden',
	'Overburden',
	'hallam',
	5,
	'Clusters',
	'A quarry that goes to the rock. Lasers crack it, two rows of crushers drag it in, and twenty-eight bins carry away whatever was worth having. The noise is worst in the bunks.',
	(k, e, _length, details) => {
		const { parts, hull, box, link, grille, battery, station, finish } = k;

		const crusher = (x: number, y: number, low: number, high: number, r: number): ModelPart[] => {
			const ring = (size: number, z: number): Point[] =>
				steps(11).map((t) => {
					const angle = (t * 11 * TURN) / 12;
					return [x + Math.cos(angle) * size, y + Math.sin(angle) * size, z];
				});
			const [rows, teeth] = [7, 7];
			return [
				solid('plating', ring(r, low), ring(r, high)),
				...[low, high - 0.016].map((z) =>
					solid('hull', ring(r * 1.1, z), ring(r * 1.1, z + 0.016))
				),
				solid('crates', ring(r * 0.72, high), ring(r * 0.6, high + 0.014)),
				...Array.from({ length: rows * teeth }, (_, i) => {
					const row = Math.floor(i / teeth);
					const z = low + 0.02 + ((high - low - 0.024) * (row + 0.5)) / rows;
					const angle = ((i % teeth) / teeth + row * 0.045) * TURN;
					const at = (size: number): Point => [
						x + Math.cos(angle) * size,
						y + Math.sin(angle) * size,
						z
					];
					return beam('trim', at(r * 0.9), at(r * 1.55), 0.017, 0.005, { closeUp: row % 2 > 0 });
				})
			];
		};
		const jaws: [number, number][] = [
			[0.33, 0.93],
			[0.32, 0.782],
			[0.302, 0.634],
			[0.278, 0.486],
			[0.25, 0.338]
		];
		const [low, high] = [-0.17, 0.12];
		const turning = jaws.flatMap(([x, y], i) =>
			[-1, 1].map((side) => ({
				parts: crusher(x * side, y, low, high, 0.053),
				at: [x * side, y] as [number, number],
				speed: -side * (0.9 + i * 0.12)
			}))
		);

		for (const [z, h] of [
			[0.1, 0.05],
			[-0.185, 0.04]
		]) {
			box('hull', 0.415, 0.63, z, 0.06, 0.72, h, 0.008);
			for (const [x, y] of jaws) {
				const way = z > 0 ? 1 : -1;
				const [reach, at] = [0.415 - x, z + way * (h / 2 + 0.008)];
				box('plating', x + reach / 2, y, at, reach + 0.05, 0.036, 0.02, 0.004);
				box('trim', x, y, at + way * 0.012, 0.034, 0.034, 0.012, 0.004);
			}
		}
		box('nozzles', 0.436, 0.6, -0.04, 0.012, 0.74, 0.05);
		for (const y of [0.4, 0.56, 0.708, 0.856]) {
			box('hull', 0.42, y, -0.04, 0.036, 0.034, 0.26, 0.004);
			parts.push(lit(0.44, y, 0.02, 0.006, 0.014, 0.03));
		}
		hazard(k, 0.392, [0.66, 0.98], 0.126, 0.012, 14);
		box('crates', 0.415, 0.965, -0.04, 0.075, 0.07, 0.34, 0.014);
		box('plating', 0.415, 0.99, -0.04, 0.05, 0.03, 0.2, 0.006);

		const floor = (y: number) => -0.21 + 0.1 * Math.max(0, (0.86 - y) / 0.52);
		const half = (y: number) => 0.155 + 0.2 * Math.max(0, y - 0.36);
		const across = (y: number, out: number, lift: number): Point[] => [
			[-half(y) - out, y, floor(y) + lift],
			[half(y) + out, y, floor(y) + lift]
		];
		const tray = (color: Paint, [aft, fore]: Span, out: number, [under, over]: Span) => {
			const loop = (lift: number) => [
				...across(aft, out, lift),
				...across(fore, out, lift).reverse()
			];
			return solid(color, loop(under), loop(over));
		};
		parts.push(
			tray('plating', [0.32, 0.86], 0.02, [-0.03, 0]),
			...steps(6).map((t) => tray('trim', [0.65 + t * 0.19, 0.659 + t * 0.19], -0.012, [0, 0.012])),
			tray('nozzles', [0.36, 0.61], -0.016, [0, 0.006]),
			...steps(5).map((t) => ({
				...tray('windows', [0.485 + t * 0.105, 0.492 + t * 0.105], -0.028, [0, 0.012]),
				light: 'steady' as const
			})),
			...[0.045, 0.1].flatMap((x) =>
				[-1, 1].map((side) =>
					beam(
						'plating',
						[side * x, 0.37, floor(0.37) + 0.014],
						[side * x, 0.615, floor(0.615) + 0.014],
						0.007
					)
				)
			),
			tray('crates', [0.612, 0.628], -0.004, [0, 0.016]),
			tray('crates', [0.86, 0.885], 0.02, [-0.03, 0.006]),
			...steps(8).map((t) => {
				const x = (t * 2 - 1) * 0.24;
				return beam('trim', [x, 0.88, -0.215], [x, 0.93, -0.215], 0.018, 0.005);
			}),
			...[-1, 1].flatMap((side) => {
				const wall = (y: number, out: number, z: number): Point => [side * (half(y) + out), y, z];
				return [
					solid(
						'hull',
						[
							wall(0.32, 0, -0.17),
							wall(0.32, 0.02, -0.17),
							wall(0.84, 0.02, -0.22),
							wall(0.84, 0, -0.22)
						],
						[
							wall(0.32, 0, 0.02),
							wall(0.32, 0.02, 0.02),
							wall(0.84, 0.02, -0.17),
							wall(0.84, 0, -0.17)
						]
					),
					...steps(6).map((t) => {
						const y = 0.4 + t * 0.36;
						const z = 0.018 - ((y - 0.32) * 0.19) / 0.52;
						return beam(
							'windows',
							wall(y, 0.01, z),
							wall(y + 0.03, 0.01, z - 0.011),
							0.008,
							0.008,
							{
								light: 'steady'
							}
						);
					})
				];
			}),
			...heap(83, [-0.15, 0.15], [0.62, 0.76], -0.155, 0.015, 0.027, 9),
			...heap(85, [-0.17, 0.17], [0.72, 0.85], -0.185, 0.01, 0.03, 7)
		);

		const laser = drum(
			[0.415, 0.158],
			[
				[0.58, 0.026],
				[0.56, 0.034],
				[0.37, 0.034],
				[0.35, 0.026]
			]
		);
		parts.push(
			...laser.body('trim'),
			block('plating', [0.415, 0.62, 0.158], [0.04, 0.1, 0.04], { round: true, mirror: true }),
			...steps(3).map((t) => laser.hoop('nozzles', [0.41 + t * 0.1, 0.424 + t * 0.1], 0.006)),
			...steps(2).map((t) => ({
				...laser.hoop('windows', [0.434 + t * 0.067, 0.441 + t * 0.067], 0.003),
				light: 'steady' as const
			})),
			laser.hoop('crates', [0.36, 0.395], 0.004)
		);
		battery(0.415, 1.02, 0.02, 0.014);
		battery(0.415, 1.02, -0.1, 0.014);
		battery(0.415, 0.7, 0.158, 0.018);
		station(0.42, 0.91, 0.152, 0.024);
		station(0.42, 0.79, 0.152, 0.024);

		box('hull', 0.375, 0.27, -0.035, 0.12, 0.14, 0.33, 0.016);
		box('plating', 0, 0.28, -0.14, 0.5, 0.36, 0.05, 0.01);
		box('nozzles', 0, 0.3, -0.02, 0.42, 0.12, 0.2);
		parts.push(...roller([0.34, 0.1], 0.21, 0.03, 13), ...roller([0.275, 0.11], 0.21, 0.03, 13));

		hull(
			[
				[0.244, 0.36, 0.055, -0.08],
				[0.204, 0.38, 0.06, -0.08],
				[-0.6, 0.38, 0.06, -0.08]
			],
			0,
			'plating',
			20
		);
		const { load, seed } = details;
		const full = levels(details, 28);
		for (let i = 0; i < 7; i++) {
			const y = 0.179 - i * 0.112;
			const [a, b, c, d] = full.slice(i * 4);
			const ys: Span = [y - 0.05, y + 0.05];
			bins(k, 31 + i + seed, [0.062, 0.225], ys, [-0.03, 0.085], 0.007, 0.019, [a, b]);
			bins(k, 47 + i + seed, [0.235, 0.385], ys, [-0.03, 0.06], 0.007, 0.019, [c, d]);
		}
		conveyor(k, 61, [-0.6, 0.254], 0.09, 0.034, 0.013, load > 0);
		portholes(k, 0.383, [-0.58, 0.19], -0.07, 62, 0.007);
		portholes(k, 0.383, [-0.58, 0.19], -0.095, 62, 0.007);
		truss(k, 0.415, [-0.6, 0.21], -0.02, [0.014, 0.022], 21, 0.004);

		for (const y of [-0.235, -0.205]) box('crates', 0, y, 0.21, 0.86, 0.01, 0.018);
		for (let i = 0; i < 14; i++)
			link([i * 0.03, -0.235, 0.21], [i * 0.03 + 0.028, -0.205, 0.21], 0.003, 'trim');
		for (const y of [-0.25, -0.19])
			link([0.42, y, 0.0], [0.42, y + (y < -0.22 ? 0.015 : -0.015), 0.21], 0.008, 'crates');
		parts.push(
			block('hull', [-0.16, -0.22, 0.228], [0.06, 0.06, 0.026], { bevel: 0.004 }),
			beam('trim', [-0.16, -0.22, 0.2], [-0.16, -0.22, 0.13], 0.003),
			block('plating', [-0.16, -0.22, 0.12], [0.036, 0.036, 0.03], { bevel: 0.006 }),
			block('windows', [-0.125, -0.22, 0.224], [0.004, 0.03, 0.01], { light: 'steady' })
		);

		box('hull', 0, -0.76, -0.03, 0.72, 0.3, 0.22, 0.02);
		box('plating', 0, -0.62, 0.05, 0.72, 0.04, 0.1, 0.006);
		box('plating', 0, -0.92, -0.03, 0.66, 0.05, 0.18, 0.012);
		box('plating', 0.38, -0.77, -0.05, 0.07, 0.24, 0.12, 0.01);
		portholes(k, 0.362, [-0.89, -0.65], 0.045, 22, 0.007);
		portholes(k, 0.362, [-0.89, -0.65], 0.065, 22, 0.007);
		parts.push(
			...lookout([0.24, -0.7, 0.08], [0.15, 0.13, 0.17], 5, 0.012, 13),
			mast([0.2, -0.73, 0.255], 0.12),
			mast([0.27, -0.75, 0.255], 0.07),
			block('crates', [0.24, -0.735, 0.262], [0.16, 0.02, 0.01]),
			block('hull', [0.25, -0.69, 0.262], [0.1, 0.05, 0.016], { bevel: 0.004 }),
			block('nozzles', [0.25, -0.69, 0.272], [0.07, 0.03, 0.004]),
			block('trim', [0.19, -0.7, 0.262], [0.02, 0.02, 0.02], { round: true }),
			...[-0.655, -0.735].flatMap((y) =>
				[-0.29, -0.2].flatMap((x) =>
					[
						...disc('trim', [0, 0], 0.036, [0.08, 0.17], { sides: 14 }),
						...disc('crates', [0, 0], 0.0375, [0.13, 0.142], { sides: 14 }),
						...disc('plating', [0, 0], 0.024, [0.17, 0.178], { sides: 14 })
					].map((part) =>
						'plan' in part
							? { ...part, plan: part.plan.map(([a, b]): [number, number] => [a + x, b + y]) }
							: part
					)
				)
			),
			block('nozzles', [-0.08, -0.7, 0.084], [0.07, 0.16, 0.012]),
			block('windows', [-0.08, -0.7, 0.09], [0.04, 0.14, 0.004], { light: 'steady' }),
			...Array.from({ length: 9 }, (_, i) =>
				block('plating', [-0.08, -0.765 + i * 0.016, 0.094], [0.066, 0.005, 0.005])
			),
			...[-0.27, -0.2, -0.13].flatMap((x) => [
				block('plating', [x, -0.83, 0.15], [0.036, 0.036, 0.15], { bevel: 0.006 }),
				block('crates', [x, -0.83, 0.2], [0.038, 0.038, 0.014]),
				block('windows', [x, -0.83, 0.226], [0.022, 0.022, 0.003], { light: 'steady' })
			])
		);
		grille(0.09, -0.85, 0.084, 0.1, 0.07);
		box('faction', 0, -0.905, 0.082, 0.56, 0.012, 0.006);
		clutter(k, 73, [0.05, 0.34], [-0.9, -0.62], 0.08, 0.011, 34);
		for (const [i, aft] of [-0.9, -0.52, -0.14].entries())
			belly(k, [aft, aft + 0.36], 0.26, -0.14, 0.045, 101 + i);

		station(0.37, 0.27, 0.148, 0.024);
		box('hull', 0.405, -0.4, 0.01, 0.07, 0.09, 0.1, 0.012);
		station(0.41, -0.4, 0.088, 0.024);
		station(0.34, -0.8, 0.108, 0.024);
		return {
			...finish(
				e,
				[
					[0.105, -0.935, -0.03, 0.055],
					[0.26, -0.935, -0.03, 0.055]
				],
				[
					[0.415, 1.01, -0.04, 0.01],
					[0.43, 0.27, -0.04, 0.009, true],
					[0.415, -0.7, -0.05, 0.009, true],
					[0.415, -0.84, -0.05, 0.009, true]
				],
				[0.445, 0.965, 0.06]
			),
			turning,
			sparks: [[-0.08, -0.62, 0.1]],
			bellyShade: true,
			panels: 4
		};
	},
	CARGO
);

export const OVERBURDEN: ShipDesign = {
	...base,
	model: { ...base.model, colors: { ...base.model.colors, ...DUSTY } }
};
