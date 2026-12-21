import type { ModelPart, RingPart } from '$lib/types/orbitalVelocity';
import { capitalDrive } from './capitalParts';
import { tower } from './escorts';
import { blade, bubble, drum, form, hose, lamps, near, steps } from './hullForms';
import { block, engineType, mast, MIRROR, pair, retroDrive, type ShipDesign } from './shipParts';
import { beam } from './solidParts';

type Span = [number, number];

export const PATHFINDER: ShipDesign = {
	id: 'pathfinder',
	name: 'Pathfinder',
	maker: 'tessaly',
	tier: 4,
	description:
		'Built to go and look. The ring is an antenna the size of a house, and hums a little.',
	model: {
		colors: {
			hull: [0.5, 0.5, 0.48],
			plating: [0.2, 0.205, 0.215],
			trim: [0.24, 0.24, 0.24]
		},
		finish: 2,
		details: {
			engine: engineType('Bells'),
			ring: { label: 'Ring size', min: 0.7, max: 1.2, step: 0.05, start: 1 },
			reach: { label: 'How far around it goes', min: 0.5, max: 1, step: 0.05, start: 0.75 },
			depth: { label: 'Ring depth', min: 0.5, max: 1.5, step: 0.05, start: 1 }
		},
		build: ({ engine, ring, reach, depth }) => {
			const r = 0.52 * ring;
			const long = 0.28 * depth;
			const half = reach / 4;
			const MID = -0.56;
			const bow = form([
				[0.99, 0.012, -0.03, -0.042, -0.054],
				[0.93, 0.034, -0.008, -0.036, -0.062, 0.92],
				[0.78, 0.072, 0.034, -0.022, -0.082, 0.82],
				[0.58, 0.108, 0.07, -0.01, -0.098, 0.74],
				[0.4, 0.13, 0.094, 0, -0.105, 0.7],
				[0.28, 0.132, 0.1, 0, -0.105, 0.7],
				[0.21, 0.1, 0.082, 0, -0.085, 0.78],
				[0.16, 0.066, 0.06, 0, -0.06, 0.9]
			]);
			const neck = drum(
				[0, 0],
				[
					[0.24, 0.066],
					[0.12, 0.058],
					[0, 0.066]
				],
				0.94
			);
			const body = form([
				[0.08, 0.07, 0.066, 0, -0.066, 0.85],
				[0.02, 0.105, 0.1, 0, -0.1, 0.74],
				[-0.1, 0.126, 0.118, 0, -0.118, 0.66],
				[-0.4, 0.126, 0.118, 0, -0.118, 0.64],
				[-0.6, 0.118, 0.112, 0, -0.11, 0.68],
				[-0.74, 0.092, 0.09, 0, -0.088, 0.85]
			]);
			const shoulder = form(
				[
					[0.14, 0.022, 0.022, -0.01, -0.042, 0.8],
					[0.06, 0.046, 0.05, -0.01, -0.07, 0.66],
					[-0.12, 0.056, 0.062, -0.01, -0.082, 0.6],
					[-0.24, 0.036, 0.04, -0.01, -0.06, 0.7]
				],
				0.168
			);
			const hoop = (
				color: ModelPart['color'],
				y: number,
				radius: number,
				tube: Span,
				more: Partial<RingPart> = {}
			): RingPart => ({ color, at: [0, y, 0], ring: radius, tube, ...more });
			const main = capitalDrive(engine, [
				[0, -0.78, 0, 0.085],
				[r, MID - long / 2, 0, 0.036],
				[r * 0.8, MID - long / 2, r * 0.6, 0.026]
			]);
			const slowing = retroDrive([
				[0.17, 0.15, -0.045, 0.014],
				[0.222, -0.1, -0.01, 0.014, true]
			]);
			/** How many plates cover each half of the ring. */
			const segments = Math.round(10 + reach * 8);
			const around = (share: number) => half * share;
			return {
				parts: [
					...bow.body('hull'),
					...bow.plates(201, [0.26, 0.84], [10, 74], [6, 2], MIRROR),
					bow.patch('plating', [0.25, 0.95], [210, 330], 0.003),
					bow.hoop('faction', [0.9, 0.985], 0.003),
					bow.hoop('faction', [0.76, 0.78], 0.005),
					bow.hoop('trim', [0.235, 0.265], 0.006),
					...bow.windows(12, [0.3, 0.6], [18, 24], MIRROR),
					// An observation dome behind the nose, and the bridge farther back.
					...bubble(
						[
							[0.72, 0.012, 0.044, 0.02, 0],
							[0.67, 0.036, 0.08, 0.03, 0, 0.92],
							[0.59, 0.046, 0.104, 0.04, 0, 0.88],
							[0.51, 0.04, 0.112, 0.05, 0, 0.9],
							[0.46, 0.02, 0.1, 0.06, 0]
						],
						[0.52, 0.6, 0.67],
						{ frame: 'hull', collar: [0.009, 0.34], width: 0.004 }
					),
					...bubble(
						[
							[0.445, 0.034, 0.108, 0.08, 0.05, 0.8],
							[0.42, 0.058, 0.134, 0.085, 0.05, 0.7],
							[0.36, 0.064, 0.148, 0.09, 0.05, 0.66],
							[0.3, 0.058, 0.142, 0.09, 0.05, 0.7],
							[0.27, 0.036, 0.122, 0.09, 0.05, 0.8]
						],
						[0.3, 0.36, 0.415],
						{ frame: 'hull', collar: [0.01, 0.3], width: 0.005 }
					),
					block('plating', [0, 0.335, 0.147], [0.06, 0.07, 0.012], { bevel: 0.004 }),
					// Long probes beside the nose.
					...[0.03, 0.05].map((x, i) =>
						beam(
							'trim',
							[x, 0.8 - i * 0.06, -0.05],
							[x + 0.01, 1.03 - i * 0.09, -0.052],
							0.005,
							0.0018,
							MIRROR
						)
					),
					...neck.body('plating'),
					...steps(4).map((share) => {
						const y = 0.05 + share * 0.14;
						return neck.hoop('trim', [y - 0.006, y + 0.006], 0.008);
					}),
					...[35, 60, 120, 145].map((angle) =>
						hose(
							'nozzles',
							[
								body.on(0, angle, 0.002),
								neck.on(0.08, angle, 0.02),
								neck.on(0.16, angle, 0.02),
								bow.on(0.24, angle, 0.002)
							],
							0.006,
							near
						)
					),
					...body.body('hull'),
					...body.plates(203, [-0.68, -0.02], [0, 56], [7, 2], MIRROR),
					body.hoop('faction', [-0.035, -0.005], 0.006),
					body.hoop('trim', [-0.7, -0.665], 0.008),
					...form([
						[-0.23, 0.03, 0.124, 0.06, 0, 0.8],
						[-0.29, 0.062, 0.144, 0.06, 0, 0.66],
						[-0.5, 0.06, 0.144, 0.06, 0, 0.66],
						[-0.56, 0.03, 0.12, 0.06, 0, 0.8]
					]).body('plating'),
					...body.louvre(5, [-0.48, -0.32], [40, 60], MIRROR),
					...body.works(205, 18, [-0.6, -0.04], [58, 70], 0.02, MIRROR),
					...tower(-0.13, 0.105, [0.13, 0.17, 0.09]),
					...shoulder.body('hull'),
					shoulder.hoop('trim', [0, 0.018], 0.005),
					...shoulder.plates(207, [-0.18, 0.06], [-50, 70], [3, 3]),

					// The antenna ring is in two halves, in plates over a core, held by arms and thin hoops.
					...[MID, MID + long * 0.3, MID - long * 0.3].map((y) =>
						hoop('trim', y, r - 0.02, [0.014, 0.018], { round: true })
					),
					hoop('plating', MID, r - 0.002, [0.03, long * 0.94], {
						arc: [-half, half],
						mirror: true
					}),
					...Array.from({ length: segments }, (_, i) => {
						const at = (step: number) => around(-1 + (2 * step) / segments);
						const end = i === 0 || i === segments - 1;
						const gap = 0.0016;
						return hoop(
							end ? 'faction' : i % 5 === 2 ? 'plating' : 'hull',
							MID,
							r + 0.013 + (i % 3) * 0.002,
							[0.012, long],
							{ arc: [at(i) + gap, at(i + 1) - gap], mirror: true }
						);
					}),
					// Antenna strips around it, lit, with a rail along each edge.
					...[-0.24, 0.24].map((share) =>
						hoop('nozzles', MID + long * share, r + 0.022, [0.006, long * 0.09], {
							arc: [-half * 0.86, half * 0.86],
							mirror: true
						})
					),
					hoop('windows', MID, r + 0.021, [0.005, long * 0.022], {
						arc: [-half * 0.7, half * 0.7],
						mirror: true,
						light: 'steady'
					}),
					...[-0.5, 0.5].map((share) =>
						hoop('trim', MID + long * share, r + 0.004, [0.034, 0.012], {
							arc: [-half, half],
							mirror: true,
							round: true
						})
					),
					// Coils on the inside.
					...Array.from({ length: segments }, (_, i) => {
						const angle = around(-0.92 + (1.84 * (i + 0.5)) / segments) * Math.PI * 2;
						const [c, s] = [Math.cos(angle), Math.sin(angle)];
						return beam(
							'trim',
							[c * (r - 0.024), MID - long * 0.36, s * (r - 0.024)],
							[c * (r - 0.024), MID + long * 0.36, s * (r - 0.024)],
							0.009,
							0.009,
							{ ...MIRROR, ...near }
						);
					}),
					// The arms, swept forward to the body.
					blade({
						front: [
							[0.09, -0.42, 0],
							[r * 0.55, -0.49, 0],
							[r, -0.5, 0]
						],
						back: [
							[0.09, -0.66, 0],
							[r * 0.55, -0.62, 0],
							[r, -0.62, 0]
						],
						thick: [0.034, 0.024]
					}).body('hull'),
					...drum(
						[r * 0.62, 0.005],
						[
							[-0.42, 0.012],
							[-0.45, 0.04],
							[-0.52, 0.054],
							[-0.6, 0.052],
							[-0.68, 0.03],
							[-0.7, 0.012]
						],
						0.9
					).body('plating'),
					...[-0.5, -0.61].map((y) =>
						hoop('trim', y, 0.055, [0.008, 0.012], { mirror: true, at: [r * 0.62, y, 0.005] })
					),
					hose(
						'nozzles',
						[
							[0.1, -0.52, 0.05],
							[r * 0.35, -0.55, 0.046],
							[r * 0.75, -0.55, 0.04],
							[r - 0.02, -0.55, 0.03]
						],
						0.008
					),
					mast([0.05, -0.36, 0.14], 0.12, MIRROR),
					...main.nozzles,
					...slowing.nozzles,
					...lamps(r + 0.028, MID, 0, 0.6)
				],
				engines: main.engines,
				retros: slowing.retros,
				hardpoints: {
					guns: pair(0.17, 0.16, -0.01),
					turrets: [[0, 0.335, 0.153], ...pair(0.17, -0.1, 0.053), [0, -0.6, body.on(-0.6, 90)[2]]]
				}
			};
		}
	}
};
