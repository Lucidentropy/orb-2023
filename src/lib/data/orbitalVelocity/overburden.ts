import { design } from './catalogKit';
import { barrel, drum, steps } from './hullForms';
import { belly, clutter, lit, portholes, ribs } from './kitParts';
import { bins, conveyor, DUSTY, hazard, lookout, roller } from './miningParts';
import { block, mast, MIRROR, slab, type ShipDesign } from './shipParts';
import { beam, type Point } from './solidParts';
import { disc, truss } from './structures';

const TURN = Math.PI * 2;

const base = design(
	'overburden',
	'Overburden',
	'hallam',
	5,
	'Clusters',
	'A quarry that goes to the rock. Two booms hold it, the drum chews it, and ten bins carry away whatever was worth having. The noise is worst in the bunks.',
	(k, e) => {
		const { parts, hull, box, link, grille, battery, station, finish } = k;

		const picks: Point[][] = [0, 1, 2, 3].flatMap((start) =>
			steps(26).map((t) => {
				const angle = (start / 4 + t * 0.9) * TURN;
				const r = 0.075 + 0.085 * Math.min(1, t * 1.7);
				const at = (size: number): Point => [
					Math.cos(angle) * size,
					0.5 - t * 0.33,
					Math.sin(angle) * size
				];
				return [at(r * 0.95), at(r + 0.034)];
			})
		);
		const head = drum(
			[0, 0],
			[
				[0.53, 0.03],
				[0.5, 0.075],
				[0.31, 0.16],
				[0.16, 0.16],
				[0.14, 0.12]
			]
		);
		const cutter = [
			...head.body('plating'),
			...[0.29, 0.22].map((y) => head.hoop('hull', [y, y + 0.014], 0.006)),
			...picks.map(([a, b]) => beam('trim', a, b, 0.014, 0.005))
		];

		truss(k, 0.33, [0.08, 0.93], 0, [0.032, 0.036], 15, 0.007);
		box('hull', 0.33, 0.5, 0.044, 0.05, 0.86, 0.014, 0.003);
		box('plating', 0.33, 0.5, -0.044, 0.05, 0.86, 0.014, 0.003);
		box('nozzles', 0.33, 0.5, 0, 0.03, 0.84, 0.05);
		hazard(k, 0.312, [0.3, 0.9], 0.052, 0.012, 22);
		for (let i = 0; i < 8; i++) {
			const y = 0.36 + i * 0.072;
			box('plating', 0.29, y, 0, 0.02, 0.044, 0.075, 0.004);
			parts.push(
				beam('trim', [0.282, y - 0.012, 0.015], [0.258, y - 0.014, 0.015], 0.011, 0.003, MIRROR),
				beam('trim', [0.282, y + 0.012, -0.015], [0.258, y + 0.01, -0.015], 0.011, 0.003, MIRROR),
				lit(0.285, y + 0.036, 0.03, 0.006, 0.012, 0.008)
			);
		}
		box('crates', 0.33, 0.93, 0, 0.085, 0.09, 0.12, 0.012);
		box('plating', 0.33, 0.93, 0.064, 0.05, 0.06, 0.012, 0.003);
		parts.push(
			slab(
				'hull',
				[
					[0.97, -0.05],
					[1, -0.02],
					[1, 0.02],
					[0.97, 0.05]
				],
				0.3,
				0.03,
				MIRROR
			),
			beam('trim', [0.295, 0.97, 0], [0.235, 0.95, 0], 0.026, 0.006, MIRROR)
		);
		for (const y of [0.88, 0.64, 0.42]) {
			box('plating', 0.345, y, 0.056, 0.06, 0.06, 0.024, 0.006);
			station(0.345, y, 0.088, 0.024);
		}
		battery(0.205, 0.48, 0.09, 0.012);
		battery(0.352, 1, -0.03, 0.01);
		battery(0.352, 1, 0.03, 0.01);
		link([0.4, 0.06, 0.02], [0.362, 0.34, 0.02], 0.014, 'plating');
		link([0.395, 0.1, 0.02], [0.36, 0.36, 0.02], 0.008, 'trim');

		box('hull', 0.235, 0.17, 0, 0.09, 0.26, 0.24, 0.016);
		box('crates', 0.235, 0.2, 0.123, 0.06, 0.16, 0.008);
		box('hull', 0.35, 0.06, 0, 0.16, 0.14, 0.2, 0.016);
		box('plating', 0, 0.06, -0.14, 0.5, 0.36, 0.05, 0.01);
		box('nozzles', 0, 0.07, -0.02, 0.38, 0.1, 0.2);
		parts.push(...roller([0.1, 0.1], 0.18, 0.028, 11), ...roller([0.04, 0.11], 0.18, 0.028, 11));
		ribs(k, 'nozzles', 0.235, [0.06, 0.1], 0.122, 0.07, 0.008, 3, 0.008);
		parts.push(...barrel([0.205, 0.26, 0.09], 0.2, 0.034));
		for (const y of [0.16, 0.24]) parts.push(lit(0.188, y, 0.09, 0.006, 0.03, 0.012));

		hull(
			[
				[0.02, 0.36, 0.055, -0.08],
				[-0.02, 0.38, 0.06, -0.08],
				[-0.6, 0.38, 0.06, -0.08]
			],
			0,
			'plating',
			20
		);
		for (let i = 0; i < 5; i++) {
			const y = -0.045 - i * 0.112;
			bins(k, 31 + i, [0.062, 0.225], [y - 0.05, y + 0.05], [-0.03, 0.085], 0.007, 0.019);
			bins(k, 47 + i, [0.235, 0.385], [y - 0.05, y + 0.05], [-0.03, 0.06], 0.007, 0.019);
		}
		conveyor(k, 61, [-0.6, 0.03], 0.09, 0.034, 0.013);
		portholes(k, 0.383, [-0.58, -0.02], -0.07, 46, 0.007);
		portholes(k, 0.383, [-0.58, -0.02], -0.095, 46, 0.007);
		truss(k, 0.415, [-0.6, 0.02], -0.02, [0.014, 0.022], 16, 0.004);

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
		for (const [i, aft] of [-0.9, -0.44].entries())
			belly(k, [aft, aft + 0.44], 0.26, -0.14, 0.045, 101 + i);

		station(0.4, 0.06, 0.13, 0.024);
		station(0.34, -0.8, 0.108, 0.024);
		return {
			...finish(
				e,
				[
					[0.105, -0.935, -0.03, 0.055],
					[0.26, -0.935, -0.03, 0.055]
				],
				[
					[0.4, 0.13, -0.05, 0.01],
					[0.4, 0.05, -0.05, 0.009, true],
					[0.415, -0.7, -0.05, 0.009, true],
					[0.415, -0.84, -0.05, 0.009, true]
				],
				[0.375, 0.93, 0]
			),
			spinning: { parts: cutter, speed: 0.7 },
			sparks: [[-0.08, -0.62, 0.1]],
			bellyShade: true,
			panels: 4
		};
	}
);

export const OVERBURDEN: ShipDesign = {
	...base,
	model: { ...base.model, colors: { ...base.model.colors, ...DUSTY } }
};
