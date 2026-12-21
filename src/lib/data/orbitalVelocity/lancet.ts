import { frameKit } from './facetShips';
import { belly, canopy, clutter, portholes, ribs, type Span } from './kitParts';
import { block, mast, MIRROR, slab } from './shipParts';
import { solid, type Point } from './solidParts';
import { disc, husk } from './structures';
import { design } from './sund';

export const LANCET = design(
	'lancet',
	'Lancet',
	4,
	'A long gun with a ship built around it. The fans in its shoulders hold it dead still while the pilot, sitting right over the breech, lines up the shot.',
	'Slots',
	(_kit, engine) => {
		const k = frameKit(163);
		const { parts, box, link, panel, battery, station } = k;

		k.hull(
			[
				[0.9, 0.03, 0.026, -0.012],
				[0.62, 0.052, 0.04, -0.008],
				[0.14, 0.09, 0.062],
				[-0.3, 0.156, 0.098],
				[-0.7, 0.172, 0.116],
				[-0.87, 0.124, 0.082]
			],
			0,
			'plating',
			15
		);

		// The gun: two rails with a lit gap between them, in coils that get heavier toward the breech.
		const bore = 0.074;
		parts.push(
			...husk('trim', [
				[0.985, 0.012, 0.03, bore - 0.016, bore + 0.016],
				[0.3, 0.012, 0.034, bore - 0.02, bore + 0.02],
				[-0.12, 0.012, 0.036, bore - 0.022, bore + 0.022]
			]),
			block('windows', [0, 0.42, bore], [0.022, 1.06, 0.012], { light: 'steady' }),
			block('nozzles', [0, 0.42, bore - 0.016], [0.026, 1.06, 0.014])
		);
		for (let i = 0; i < 12; i++) {
			const y = 0.86 - i * 0.076;
			const size = 0.086 + i * 0.0034;
			const at = bore - 0.004;
			box('plating', 0, y, at, size, 0.028, size * 0.76, size * 0.16);
			box(i % 3 ? 'nozzles' : 'crates', 0, y, at, size * 1.05, 0.009, size * 0.8, size * 0.17);
			box('hull', size * 0.36, y, bore + size * 0.36, size * 0.2, 0.02, 0.008, 0, true);
			link([0.034, y - 0.02, bore + 0.02], [0.034, y - 0.056, bore + 0.02], 0.005, 'crates');
			box('trim', size * 0.42, y - 0.038, bore - 0.03, 0.018, 0.044, 0.014, 0.003, true);
		}
		// The muzzle brake.
		box('plating', 0, 0.945, bore, 0.096, 0.07, 0.064, 0.012);
		box('hull', 0, 0.985, bore, 0.086, 0.02, 0.056, 0.01);
		box('nozzles', 0, 0.99, bore, 0.03, 0.02, 0.026);
		for (const y of [0.925, 0.945, 0.965]) box('nozzles', 0, y, bore, 0.1, 0.008, 0.05);
		// A sight on a rail above the coils.
		const sight = bore + 0.084;
		const tube = (color: Parameters<typeof block>[0], y: number, l: number, r: number, gloss = 0) =>
			block(color, [0, y, sight], [r, l, r], { round: true, gloss });
		box('trim', 0, 0.3, bore + 0.056, 0.016, 0.3, 0.01);
		for (const y of [0.2, 0.4]) box('plating', 0, y, bore + 0.062, 0.03, 0.026, 0.026, 0.004);
		parts.push(
			tube('plating', 0.3, 0.24, 0.032),
			tube('hull', 0.43, 0.06, 0.044),
			tube('glass', 0.461, 0.006, 0.034, 1),
			tube('crates', 0.35, 0.012, 0.036),
			tube('nozzles', 0.17, 0.03, 0.038)
		);

		// Armor along both sides of the barrel in long laps, like the vanes of a dart.
		for (let i = 0; i < 6; i++) {
			const y = 0.9 - i * 0.165;
			const inner = 0.046 + i * 0.007;
			const outer = 0.086 + i * 0.047;
			const lift = i * 0.006;
			const lap = (a: number, b: number): Span[] => [
				[inner + a, y - 0.02],
				[outer - a - 0.024, y + 0.012 - a],
				[outer + 0.004 - a, y - 0.05],
				[outer + 0.052 - a * 1.6, y - 0.2 + b * 1.5],
				[outer + 0.03 - a * 1.6, y - 0.21 + b],
				[inner + 0.012 + a, y - 0.135 - i * 0.012 + b]
			];
			panel('plating', lap(0, 0), -0.012 - lift, 0.02 + lift);
			panel('hull', lap(0.007, 0.012), 0.016 + lift, 0.034 + lift, 0.95);
			panel('hull', lap(0.012, 0.016), -0.018 - lift, -0.01 - lift);
			for (const share of [0.3, 0.62]) {
				const x = inner + (outer - inner) * share;
				box('trim', x, y - 0.09, -0.021 - lift, 0.008, 0.09, 0.008);
				box('nozzles', x + 0.014, y - 0.09, -0.019 - lift, 0.012, 0.06, 0.004, 0, true);
			}
			panel(
				i % 2 ? 'crates' : 'plating',
				[
					[outer - 0.03, y - 0.05],
					[outer - 0.012, y - 0.07],
					[outer + 0.034, y - 0.172],
					[outer + 0.012, y - 0.172]
				],
				0.03 + lift,
				0.037 + lift
			);
			if (i > 1) {
				const x = (inner + outer) / 2 - 0.012;
				const wide = 0.036 + i * 0.005;
				box('nozzles', x, y - 0.1, 0.035 + lift, wide, 0.07, 0.006);
				ribs(k, 'trim', x, [y - 0.13, y - 0.07], 0.038 + lift, wide, 0.005, 5, 0.005, true);
			}
			box('trim', inner + 0.012, y - 0.1, 0.037 + lift, 0.008, 0.12, 0.008);
		}

		// The breech, fed by a bank of capacitors on each side.
		box('hull', 0, -0.2, 0.108, 0.13, 0.19, 0.07, 0.016);
		box('crates', 0, -0.275, 0.108, 0.134, 0.016, 0.074, 0.017);
		box('plating', 0, -0.33, 0.112, 0.11, 0.09, 0.06, 0.014);
		const round = { ...MIRROR, round: true };
		for (let i = 0; i < 4; i++) {
			const y = -0.13 - i * 0.056;
			parts.push(
				block('trim', [0.108, y, 0.1], [0.05, 0.044, 0.05], round),
				block('windows', [0.108, y, 0.1], [0.053, 0.008, 0.053], { ...round, light: 'steady' }),
				block('nozzles', [0.108, y - 0.026, 0.1], [0.04, 0.01, 0.04], round)
			);
			link([0.066, y, 0.124], [0.1, y, 0.122], 0.007, 'crates');
		}
		canopy(k, -0.13, 0.142, 0.066, 0.07, 0.034);

		// Shoulders that carry the fans.
		panel(
			'hull',
			[
				[0.12, -0.1],
				[0.44, -0.47],
				[0.33, -0.75],
				[0.13, -0.7]
			],
			-0.056,
			0.05,
			0.92
		);
		panel(
			'plating',
			[
				[0.17, -0.24],
				[0.385, -0.49],
				[0.3, -0.69],
				[0.17, -0.655]
			],
			0.046,
			0.058
		);
		for (const x of [0.2, 0.25, 0.3]) {
			const y = -0.29 - (x - 0.2) * 1.15;
			panel(
				'crates',
				[
					[x, y],
					[x + 0.026, y - 0.03],
					[x + 0.026, y - 0.08],
					[x, y - 0.05]
				],
				0.05,
				0.062
			);
		}
		k.grille(0.23, -0.44, 0.06, 0.09, 0.12);
		clutter(k, 331, [0.18, 0.28], [-0.66, -0.55], 0.056, 0.016, 10);
		box('trim', 0.186, -0.42, 0.062, 0.01, 0.36, 0.01);

		// Each fan turns in an armored ring that sticks out past the shoulder.
		const fan: Span = [0.46, -0.652];
		parts.push(
			...disc('hull', fan, 0.168, [-0.062, 0.066], { sides: 20, inner: 0.76, turn: 0.5 }),
			...disc('plating', fan, 0.176, [-0.03, 0.034], { sides: 20, inner: 0.9, turn: 0.5 }),
			...disc('trim', fan, 0.136, [0.06, 0.074], { sides: 20, inner: 0.92, turn: 0.5 }),
			...disc('trim', fan, 0.136, [-0.07, -0.058], { sides: 20, inner: 0.92, turn: 0.5 }),
			...disc('nozzles', fan, 0.13, [-0.02, -0.012], { sides: 20 }),
			...disc('plating', fan, 0.036, [-0.05, 0.06], { sides: 12 }),
			...disc('windows', fan, 0.026, [0.058, 0.066], { sides: 12, inner: 0.6, light: 'steady' }),
			...disc('crates', fan, 0.014, [0.06, 0.07], { sides: 8 })
		);
		const around = (angle: number, r: number, z: number): Point => [
			fan[0] + Math.cos(angle) * r,
			fan[1] + Math.sin(angle) * r,
			z
		];
		for (let i = 0; i < 16; i++) {
			const a = (i / 16) * Math.PI * 2;
			for (const [z, way] of [
				[0.014, 1],
				[-0.036, -1]
			]) {
				const vane = (height: number): Point[] => [
					around(a, 0.034, z + height + way * 0.012),
					around(a + 0.02, 0.124, z + height + way * 0.01),
					around(a + 0.24, 0.124, z + height - way * 0.01),
					around(a + 0.36, 0.034, z + height - way * 0.012)
				];
				parts.push(solid('trim', vane(0), vane(0.005), MIRROR));
			}
		}
		for (const a of [0.4, 0.4 + Math.PI / 2])
			for (const z of [0.07, -0.066])
				link(around(a, 0.14, z), around(a + Math.PI, 0.14, z), 0.007, 'plating');
		box('crates', fan[0] + 0.17, fan[1], 0.002, 0.014, 0.1, 0.05, 0.004);
		const lean = { ...MIRROR, lean: 0.22, foot: 0.04 };
		parts.push(
			slab(
				'hull',
				[
					[-0.53, 0.05],
					[-0.8, 0.2],
					[-0.88, 0.2],
					[-0.82, 0.03]
				],
				0.6,
				0.02,
				lean
			),
			slab(
				'crates',
				[
					[-0.764, 0.18],
					[-0.8, 0.202],
					[-0.881, 0.202],
					[-0.872, 0.18]
				],
				0.6,
				0.023,
				lean
			)
		);

		// The stern: radiators for all that heat, and a mast.
		for (const x of [0.052, 0.12]) {
			box('nozzles', x, -0.62, 0.116, 0.054, 0.22, 0.012);
			ribs(k, 'plating', x, [-0.72, -0.52], 0.124, 0.05, 0.012, 12, 0.007);
		}
		box('crates', 0, -0.6, 0.124, 0.03, 0.26, 0.012);
		parts.push(mast([0, -0.76, 0.1], 0.12));
		portholes(k, 0.17, [-0.68, -0.4], 0, 9, 0.014);

		belly(k, [-0.76, 0.02], 0.12, -0.092, 0.045, 337);
		box('plating', 0, 0.4, -0.05, 0.05, 0.7, 0.022, 0.006);
		ribs(k, 'trim', 0, [0.08, 0.72], -0.056, 0.06, 0.018, 12, 0.01);
		clutter(k, 341, [0.18, 0.32], [-0.62, -0.3], -0.054, 0.018, 14, -1);

		box('plating', 0.071, 0.84, -0.016, 0.026, 0.2, 0.026, 0.005);
		battery(0.071, 0.97, -0.016, 0.013);
		box('plating', 0.27, 0.02, -0.05, 0.034, 0.16, 0.034, 0.006);
		battery(0.27, 0.15, -0.05, 0.014);
		station(0, -0.42, 0.13);
		station(0.225, -0.575, 0.082);
		return k.finish(
			engine,
			[
				[0.46, -0.838, 0, 0.055],
				[0, -0.87, 0, 0.075]
			],
			[
				[0.12, 0.6, -0.03, 0.014],
				[0.63, -0.7, 0, 0.015, true]
			],
			[0.63, -0.76, 0.02]
		);
	}
);
