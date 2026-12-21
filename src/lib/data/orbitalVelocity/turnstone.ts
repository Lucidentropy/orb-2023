import { tailFin } from './hullForms';
import { prismHull, type Station } from './prismHull';
import { block, engineType, MIRROR, type ShipDesign } from './shipParts';
import { beam, fineBoth } from './solidParts';
import { yard } from './sund';

/** A long fish of a hull: a pointed snout, a slim waist and a swollen drive section. */
const HULL: Station[] = [
	[1, 0.006, 0.004, -0.008, 0.5],
	[0.92, 0.042, 0.026, -0.034, 0.46],
	[0.74, 0.074, 0.054, -0.058, 0.46],
	[0.36, 0.09, 0.072, -0.068, 0.46],
	[-0.12, 0.11, 0.09, -0.08, 0.46],
	[-0.36, 0.14, 0.114, -0.098, 0.42],
	[-0.78, 0.14, 0.114, -0.098, 0.42],
	[-0.85, 0.118, 0.096, -0.082, 0.42]
];
/** One drive bank, on a pylon either side of the drive section. */
const BANK = { x: 0.31, z: 0.01, front: -0.3, back: -0.8 };

export const turnstone: ShipDesign = {
	id: 'turnstone',
	name: 'Turnstone',
	maker: 'hallam',
	tier: 4,
	special: true,
	description:
		'The drives pivot on bearings salvaged from an ore mill. Every port stocks the seals.',
	model: {
		colors: {
			hull: [0.33, 0.42, 0.35],
			trim: [0.68, 0.66, 0.58],
			plating: [0.15, 0.17, 0.16],
			nozzles: [0.025, 0.027, 0.03],
			glass: [0.02, 0.04, 0.05],
			crates: [0.66, 0.26, 0.06],
			otherCrates: [0.5, 0.48, 0.42],
			windows: [1, 0.84, 0.5]
		},
		details: { engine: engineType('Bells') },
		build: ({ engine }) => {
			const k = yard();
			const { parts, box, link, station, battery, finish } = k;
			const hull = prismHull(HULL);
			parts.push(...hull.body('hull'));

			// A wide, low windscreen wrapping the top of the snout.
			parts.push(
				hull.panel('glass', [0.8, 0.84], 0, [0.04, 0.96], 0.004, { gloss: 1 }),
				hull.panel('glass', [0.8, 0.838], 1, [0, 0.7], 0.004, { gloss: 1, ...MIRROR }),
				hull.panel('trim', [0.795, 0.802], 0, [0, 1], 0.006),
				hull.panel('trim', [0.795, 0.802], 1, [0, 0.75], 0.006, MIRROR),
				hull.panel('plating', [0.86, 0.97], 0, [0.3, 0.7], 0.003)
			);

			// Tan banding, side vents and long plates down the flanks.
			parts.push(
				hull.band('otherCrates', [0.5, 0.53]),
				hull.band('otherCrates', [-0.32, -0.29]),
				hull.band('plating', [-0.6, -0.585]),
				...hull.windows(14, [-0.2, 0.6], 2, [0.1, 0.34], MIRROR),
				...hull.ribs('plating', 7, [0.1, 0.4], 3, [0.15, 0.85], 0.01, 0.004, fineBoth),
				...hull.ribs('trim', 12, [-0.75, -0.38], 1, [0.15, 0.85], 0.008, 0.005, fineBoth),
				hull.panel('plating', [0.0, 0.42], 0, [0.25, 0.75], 0.003),
				hull.panel('crates', [0.04, 0.38], 0, [0.44, 0.56], 0.005),
				hull.panel('plating', [-0.75, -0.4], 0, [0.15, 0.85], 0.003),
				hull.panel('plating', [-0.72, 0.6], 4, [0.2, 0.8], 0.003),
				hull.panel('otherCrates', [-0.2, 0.25], 3, [0.3, 0.8], 0.003, MIRROR)
			);
			parts.push(
				...tailFin(0.12, { z: 0.112, rear: -0.82, front: -0.56, sweep: 0.12, thick: 0.014 }),
				...tailFin(-0.09, { z: -0.096, rear: -0.82, front: -0.6, sweep: 0.1, thick: 0.012 })
			);

			// Two drive banks on pivots, each a box of three bells with a long whip aerial.
			const { x, z, front, back } = BANK;
			const bank = prismHull(
				[
					[front, 0.05, z + 0.03, z - 0.03, 0.4],
					[front - 0.04, 0.07, z + 0.055, z - 0.055, 0.3],
					[back + 0.04, 0.07, z + 0.055, z - 0.055, 0.3],
					[back, 0.062, z + 0.048, z - 0.048, 0.3]
				],
				x
			);
			parts.push(
				...bank.body('hull'),
				bank.band('crates', [front - 0.1, front - 0.08]),
				bank.panel('plating', [back + 0.06, front - 0.14], 0, [0.1, 0.9], 0.003),
				bank.panel('plating', [back + 0.06, front - 0.14], 2, [0.1, 0.9], 0.003),
				...bank.ribs('trim', 8, [back + 0.08, front - 0.16], 2, [0.2, 0.8], 0.006, 0.005),
				beam(
					'trim',
					[x - 0.02, front - 0.02, z + 0.05],
					[x + 0.08, front + 0.5, z + 0.22],
					0.006,
					0.002,
					MIRROR
				),
				beam(
					'trim',
					[x + 0.05, front - 0.04, z - 0.04],
					[x + 0.16, front + 0.36, z - 0.18],
					0.005,
					0.002,
					MIRROR
				)
			);
			for (const y of [-0.42, -0.64]) {
				link([0.12, y, 0], [x - 0.06, y, z], 0.026, 'hull');
				parts.push(
					block('trim', [x - 0.07, y, z], [0.012, 0.08, 0.08], { ...MIRROR, round: true }),
					block('crates', [x - 0.078, y, z], [0.006, 0.04, 0.04], { ...MIRROR, round: true })
				);
			}

			// A ring of bells round the stern.
			box('plating', 0, -0.87, 0, 0.22, 0.04, 0.18, 0.02);

			battery(0.03, 0.97, -0.03, 0.01);
			station(0, 0.24, 0.1, 0.02);
			station(0, -0.5, 0.14, 0.022);
			station(x, -0.56, z + 0.082, 0.018);
			const bell = 0.04;
			return finish(
				engine,
				[
					[0, -0.89, 0, 0.05],
					[0.07, -0.89, 0.04, bell],
					[0.07, -0.89, -0.04, bell],
					[x, back - 0.01, z + 0.025, 0.024],
					[x + 0.035, back - 0.01, z - 0.02, 0.024],
					[x - 0.035, back - 0.01, z - 0.02, 0.024]
				],
				[[0.05, 0.78, -0.04, 0.01]],
				[x + 0.07, -0.5, z]
			);
		}
	}
};
