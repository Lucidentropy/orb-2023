import { blade, dressed, form, near, tailFin } from './hullForms';
import { prismHull } from './prismHull';
import { block, engineType, GLASS, MIRROR, type ShipDesign } from './shipParts';
import { beam, type Point } from './solidParts';
import { yard } from './sund';

const PIVOT_X = 0.3;
const PIVOT_Y = 0.075;
const SWEEP = (48 * Math.PI) / 180;

function swingWing(side: -1 | 1) {
	const at = (x: number, y: number, z = 0.008): Point => [side * x, y, z];
	const shape = {
		front: [at(0.254, 0.133), at(0.4, 0.069), at(0.98, -0.153)],
		back: [at(0.254, -0.24), at(0.4, -0.241), at(0.98, -0.269)],
		thick: [0.024, 0.008] as [number, number],
		mirror: false
	};
	return {
		at: [side * PIVOT_X, PIVOT_Y] as [number, number],
		sweep: side * SWEEP,
		parts: [
			...dressed(shape, { marked: 0, seed: 41, flap: [0.18, 0.9] }),
			blade(shape).patch('faction', [0.76, 0.85], [0.25, 0.66], 0.003, side),
			block(side < 0 ? 'leftLight' : 'rightLight', at(0.974, -0.189), [0.016, 0.038, 0.014], {
				bevel: 0.003,
				light: 'steady'
			})
		]
	};
}

export const BOBCAT: ShipDesign = {
	id: 'bobcat',
	name: 'Bobcat',
	maker: 'corran',
	tier: 3,
	description:
		'A tandem-seat fleet interceptor with widely spaced twin drives and wings that sweep aft at speed.',
	reference: 'Grumman F-14 Tomcat',
	model: {
		colors: {
			hull: [0.5, 0.52, 0.52],
			plating: [0.25, 0.28, 0.31],
			trim: [0.69, 0.71, 0.7],
			glass: [0.027, 0.075, 0.088],
			nozzles: [0.04, 0.048, 0.051]
		},
		details: { engine: engineType('Bells') },
		build: ({ engine }) => {
			const { parts, finish } = yard();
			const fuselage = form(
				[
					[1, 0.003, 0.027, 0.021, 0.014],
					[0.92, 0.022, 0.048, 0.017, -0.015],
					[0.73, 0.062, 0.077, 0.009, -0.069],
					[0.54, 0.086, 0.09, 0, -0.104],
					[0.33, 0.112, 0.094, 0, -0.11],
					[0.13, 0.153, 0.095, -0.014, -0.102],
					[-0.15, 0.171, 0.088, -0.016, -0.084],
					[-0.49, 0.155, 0.056, -0.018, -0.065],
					[-0.72, 0.108, 0.028, -0.012, -0.036],
					[-0.98, 0.041, 0.009, -0.011, -0.026]
				],
				0,
				2
			);
			const canopy = form(
				[
					[0.681, 0.024, 0.081, 0.068, 0.058],
					[0.607, 0.049, 0.136, 0.079, 0.066],
					[0.521, 0.06, 0.152, 0.085, 0.067],
					[0.397, 0.062, 0.155, 0.087, 0.069],
					[0.301, 0.056, 0.139, 0.087, 0.069],
					[0.238, 0.052, 0.094, 0.078, 0.064]
				],
				0,
				2
			);
			const nacelle = prismHull(
				[
					[0.321, 0.072, 0.002, -0.127, 0.17],
					[0.27, 0.092, 0.037, -0.151, 0.24],
					[0.06, 0.103, 0.05, -0.146, 0.39],
					[-0.38, 0.101, 0.055, -0.144, 0.56],
					[-0.64, 0.091, 0.042, -0.134, 0.82],
					[-0.81, 0.074, 0.021, -0.124, 1]
				],
				0.164
			);

			parts.push(
				...fuselage.body('hull'),
				fuselage.hoop('plating', [0.747, 0.758], 0.002),
				...fuselage.plates(14, [-0.69, 0.56], [20, 155], [8, 4]),
				...canopy.body('glass', {}, GLASS),
				canopy.hoop('plating', [0.584, 0.598], 0.004),
				canopy.hoop('plating', [0.44, 0.452], 0.004),
				canopy.hoop('hull', [0.253, 0.289], 0.003),
				...nacelle.body('hull'),
				// Recessed dark intake faces, with a sloped upper lip and an interior splitter.
				block('nozzles', [0.164, 0.325, -0.067], [0.128, 0.005, 0.108], {
					...MIRROR,
					bevel: 0.007
				}),
				beam('trim', [0.095, 0.369, -0.01], [0.234, 0.369, -0.02], 0.016, 0.015, MIRROR),
				beam('hull', [0.093, 0.365, -0.068], [0.093, 0.31, -0.068], 0.012, 0.116, MIRROR),
				beam('hull', [0.235, 0.365, -0.068], [0.235, 0.31, -0.068], 0.012, 0.116, MIRROR),
				beam('plating', [0.099, 0.368, -0.093], [0.228, 0.368, -0.089], 0.009, 0.007, MIRROR),
				nacelle.panel('plating', [-0.53, 0.19], 4, [0.19, 0.8], 0.003),
				nacelle.panel('trim', [-0.73, -0.59], 0, [0.12, 0.88], 0.004, near),
				// Fixed wing gloves cover the hinges throughout the sweep.
				...dressed(
					{
						front: [
							[0.082, 0.49, 0.041],
							[0.227, 0.26, 0.061],
							[0.367, 0.113, 0.036]
						],
						back: [
							[0.082, -0.53, 0.044],
							[0.227, -0.46, 0.066],
							[0.367, -0.091, 0.036]
						],
						thick: [0.059, 0.016]
					},
					{ marked: 0, flap: null, seed: 9 }
				),
				...dressed(
					{
						front: [
							[0.156, -0.59, 0.038],
							[0.29, -0.594, 0.041],
							[0.519, -0.772, 0.047]
						],
						back: [
							[0.156, -0.972, 0.038],
							[0.29, -0.963, 0.041],
							[0.519, -0.953, 0.047]
						],
						thick: [0.023, 0.008]
					},
					{ marked: 0, flap: null, seed: 17 }
				),
				...tailFin(0.244, {
					x: 0.211,
					z: 0.056,
					front: -0.48,
					rear: -0.897,
					sweep: 0.2,
					lean: 0.09,
					thick: 0.021
				}),
				...tailFin(-0.057, {
					x: 0.175,
					z: -0.131,
					front: -0.577,
					rear: -0.838,
					sweep: 0.044,
					lean: -0.29,
					thick: 0.014
				}),
				beam('plating', [0, -0.54, -0.057], [0, -0.952, -0.064], 0.017, 0.018),
				block('plating', [0, 0.722, -0.064], [0.039, 0.122, 0.03], {
					bevel: 0.012,
					front: [0.71, 0.68]
				}),
				block('glass', [0, 0.779, -0.063], [0.025, 0.009, 0.019], GLASS)
			);

			// Fixed weapon stations keep their alignment as the wings move.
			const shape = finish(engine, [[0.164, -0.77, -0.052, 0.069]], [], [0.207, -0.824, 0.241]);
			return {
				...shape,
				hardpoints: {
					turrets: [],
					guns: [
						[-0.067, 0.694, -0.018],
						[0.095, 0.45, -0.06],
						[-0.231, 0.244, -0.119],
						[0.231, 0.244, -0.119]
					]
				},
				turning: [swingWing(-1), swingWing(1)],
				panels: 1.35,
				bellyShade: true
			};
		}
	}
};
