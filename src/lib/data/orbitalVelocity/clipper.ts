import type { ModelPart } from '$lib/types/orbitalVelocity';
import { capitalDrive } from './capitalParts';
import { barrel, blade, bubble, drum, form, lamps, near, nearBoth, reshape } from './hullForms';
import { block, engineType, FINS, MIRROR, pair, WINGS, type ShipDesign } from './shipParts';
import { solid, type Point } from './solidParts';

const HULL = [
	[1, 0.004, 0.004, 0, -0.004],
	[0.985, 0.034, 0.03, 0, -0.03],
	[0.94, 0.064, 0.056, 0, -0.056],
	[0.85, 0.094, 0.08, 0, -0.08],
	[0.7, 0.126, 0.104, 0, -0.104],
	[0.45, 0.162, 0.122, 0, -0.122],
	[0.24, 0.17, 0.122, 0, -0.128],
	[0.1, 0.162, 0.104, 0, -0.13],
	[-0.1, 0.15, 0.09, 0, -0.13],
	[-0.4, 0.15, 0.1, 0, -0.13],
	[-0.62, 0.15, 0.13, 0, -0.13],
	[-0.8, 0.128, 0.124, 0, -0.12],
	[-0.88, 0.112, 0.112, 0, -0.11]
];
const SHOULDER_X = 0.106;
const SHOULDER = [
	[0.1, 0.08, 0.142, 0.052, -0.036, 0.8],
	[0, 0.086, 0.15, 0.05, -0.046, 0.9],
	[-0.2, 0.09, 0.152, 0.046, -0.06],
	[-0.4, 0.088, 0.148, 0.04, -0.06],
	[-0.6, 0.07, 0.126, 0.03, -0.05],
	[-0.78, 0.036, 0.09, 0.02, -0.03]
];
const CANOPY = [
	[0.69, 0.004, 0.1, 0.09, 0.08],
	[0.682, 0.026, 0.114, 0.09, 0.08],
	[0.65, 0.05, 0.137, 0.09, 0.08],
	[0.55, 0.074, 0.176, 0.09, 0.08],
	[0.44, 0.078, 0.192, 0.09, 0.08]
];
const SPINE = [
	[0.445, 0.08, 0.196, 0.08, 0.06],
	[0.34, 0.08, 0.198, 0.08, 0.06],
	[0.2, 0.068, 0.188, 0.08, 0.06],
	[0.08, 0.044, 0.178, 0.08, 0.06],
	[-0.1, 0.026, 0.172, 0.08, 0.06],
	[-0.4, 0.018, 0.168, 0.08, 0.06],
	[-0.6, 0.016, 0.152, 0.08, 0.06]
];

export const CLIPPER: ShipDesign = {
	id: 'clipper',
	name: 'Clipper',
	maker: 'nightjar',
	tier: 4,
	description: 'A long, slim trader that outruns most of what it can’t fight.',
	model: {
		finish: 3,
		colors: {
			hull: [0.29, 0.3, 0.31],
			plating: [0.11, 0.115, 0.125],
			trim: [0.2, 0.205, 0.215],
			nozzles: [0.03, 0.031, 0.035],
			glass: [0.012, 0.016, 0.06],
			crates: [0.24, 0.13, 0.06],
			otherCrates: [0.02, 0.075, 0.4]
		},
		details: { engine: engineType('Drums'), wings: WINGS, fins: FINS },
		build: ({ engine, wings, fins }) => {
			const hull = form(HULL);
			const shoulder = form(SHOULDER, SHOULDER_X);
			const spine = form(SPINE);
			const out = (x: number) => 0.14 + (x - 0.14) * wings;
			const tip = out(0.82);
			const wing = blade({
				front: [
					[out(0.14), 0.18, -0.03],
					[out(0.21), -0.02, -0.032],
					[out(0.34), -0.25, -0.036],
					[out(0.56), -0.43, -0.042],
					[tip, -0.53, -0.048]
				],
				back: [0.14, 0.21, 0.34, 0.56, 0.82].map((x): Point => [out(x), -0.87, -0.034 - x * 0.016]),
				thick: [0.03, 0.014]
			});
			const winglet = blade({
				front: [
					[tip - 0.012, -0.525, -0.052],
					[tip + 0.1, -0.56, -0.048 + 0.19 * fins],
					[tip + 0.2, -0.6, -0.048 + 0.38 * fins]
				],
				back: [
					[tip - 0.012, -0.875, -0.052],
					[tip + 0.1, -0.88, -0.048 + 0.19 * fins],
					[tip + 0.2, -0.885, -0.048 + 0.38 * fins]
				],
				thick: [0.013, 0.009]
			});
			const canard = blade({
				front: [
					[0.14, 0.44, -0.035],
					[0.32, 0.4, -0.045]
				],
				back: [
					[0.14, 0.13, -0.035],
					[0.32, 0.19, -0.045]
				],
				thick: [0.013, 0.01]
			});
			const main = capitalDrive(engine, [[0, -0.86, 0, 0.076]]);
			const blueFront = (span: number) => 0.36 + 0.08 * span ** 2;
			const blueBack = (span: number) => Math.min(0.99, 0.62 + 0.62 * span ** 1.3);
			const metal = { gloss: 0.25 };
			const intakeMark = (a: Point, b: Point): ModelPart => {
				const low = [a, b].map(([y, angle]) => hull.on(y, angle, 0.004));
				const high = [a, b].map(([y, angle]) => hull.on(y - 0.026, angle, 0.004));
				const quad = [low[0], low[1], high[1], high[0]];
				return solid(
					'leftLight',
					quad.map(([x, y, z]): Point => [x * 0.99, y, z * 0.99]),
					quad,
					nearBoth
				);
			};
			return {
				parts: [
					wing.body('hull', [0, 1], 0, metal),
					...wing.swath('otherCrates', [0.02, 1], blueFront, blueBack),
					...[0.3, 0.72].map((span) =>
						wing.patch('nozzles', [span - 0.004, span + 0.004], [0.06, 0.98], 0.003, 1, near)
					),
					wing.patch('nozzles', [0.3, 0.98], [0.17, 0.18], 0.003, 1, near),
					wing.patch('nozzles', [0.3, 1], [0.795, 0.81], 0.003, 1, near),
					wing.patch('nozzles', [0.3, 1], [0.795, 0.81], 0.003, -1, near),
					...(fins
						? [
								winglet.body('hull', [0, 1], 0, metal),
								...winglet.swath(
									'otherCrates',
									[0, 1],
									() => 0.46,
									() => 0.995
								),
								winglet.body('faction', [0.95, 1], 0.003)
							]
						: []),
					canard.body('hull', [0, 1], 0, metal),
					canard.patch('trim', [0.1, 0.92], [0.7, 0.92], 0.002),

					...hull.body('hull', {}, metal),
					...[0.79, 0.73, 0.4, 0.18].map((y) => hull.seam(y, [-60, 240])),
					hull.line(14, [0.18, 0.73], MIRROR),
					hull.plate('hull', [0.735, 0.785], [68, 112], 0.004, near),
					hull.plate('plating', [0.64, 0.7], [30, 34], 0.006, nearBoth),
					hull.plate('plating', [0.64, 0.7], [40, 44], 0.006, nearBoth),
					hull.plate('plating', [0.44, 0.5], [22, 32], 0.004, nearBoth),
					hull.patch('windows', [0.35, 0.39], [22, 28], 0.004, nearBoth),
					hull.patch('plating', [-0.8, 0.7], [232, 308], 0.003),
					...hull.louvre(5, [0.22, 0.3], [-20, 2], MIRROR),
					hull.plate('hull', [-0.5, 0.06], [214, 326], 0.012),
					intakeMark([0.27, 33, 0], [0.13, 18, 0]),
					intakeMark([0.27, 33, 0], [0.13, 52, 0]),
					intakeMark([0.175, 26, 0], [0.145, 42, 0]),

					...shoulder.body('hull', { front: 0.86, depth: 0.16 }, metal),
					shoulder.hoop('trim', [0.075, 0.102], 0.004),
					...[-0.02, -0.12, -0.42].map((y) => shoulder.seam(y, [-60, 240])),
					shoulder.line(48, [-0.12, 0.07]),
					shoulder.plate('hull', [-0.39, -0.16], [-14, 26], 0.004, near),
					block('hull', [0.03, 0.09, 0.07], [0.008, 0.16, 0.13], MIRROR),

					...form(
						reshape(
							HULL.filter(([y]) => y <= -0.6),
							([y, ...rest]) => [y, ...rest.slice(0, 1).map((v) => v + 0.004), ...rest.slice(1)]
						)
					).body('crates', {}, { gloss: 0.4 }),
					shoulder.patch('crates', [-0.779, -0.56], [-60, 240], 0.003, { gloss: 0.4 }),
					...[30, 66, 114, 150].map((angle) => hull.line(angle, [-0.835, -0.62])),
					hull.hoop('trim', [-0.88, -0.845], 0.008),
					hull.seam(-0.835, [0, 360]),

					...spine.body('hull', {}, metal),
					spine.seam(0.2),
					spine.hoop('trim', [0.425, 0.445], 0.004),
					...drum(
						[0, 0.162],
						[
							[0.04, 0.004],
							[0, 0.017],
							[-0.56, 0.014],
							[-0.575, 0.01]
						]
					).body('trim'),
					...bubble(CANOPY, [0.585], { frame: 'hull', collar: [0.008, 0.2], width: 0.007 }),

					block('plating', [0.1, 0.44, -0.095], [0.04, 0.16, 0.04], { ...MIRROR, bevel: 0.008 }),
					...barrel([0.1, 0.44, -0.1], 0.2, 0.02),
					...main.nozzles,
					...lamps(tip + 0.2 * Math.min(1, fins), -0.7, -0.048 + 0.38 * fins, 0.5)
				],
				engines: main.engines,
				hardpoints: {
					guns: pair(0.1, 0.64, -0.1),
					turrets: [
						[0, 0.29, 0.196],
						[0, -0.7, 0.13]
					]
				}
			};
		}
	}
};
