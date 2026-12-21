import { dressed, LIT, tailFin } from './hullForms';
import { prismHull, type Station } from './prismHull';
import { block, engineType, MIRROR, type ShipDesign } from './shipParts';
import { fineBoth } from './solidParts';
import { yard } from './sund';

/** The lifting body at the bow: blunt, broad and silver. */
const NOSE: Station[] = [
	[1, 0.12, 0.034, -0.054, 0.3],
	[0.982, 0.138, 0.056, -0.07, 0.3],
	[0.74, 0.14, 0.062, -0.072, 0.3],
	[0.72, 0.124, 0.056, -0.066, 0.3]
];
/** The long box of the main hull. */
const SPINE: Station[] = [
	[0.74, 0.092, 0.086, -0.05, 0.18],
	[-0.74, 0.096, 0.088, -0.054, 0.18],
	[-0.84, 0.086, 0.076, -0.048, 0.2]
];
/** A drive pod slung under each wing. */
const POD = (y: number, z: number): Station[] => [
	[y + 0.15, 0.006, z + 0.006, z - 0.006, 0.5],
	[y + 0.11, 0.026, z + 0.024, z - 0.024, 0.45],
	[y - 0.08, 0.028, z + 0.026, z - 0.026, 0.45],
	[y - 0.12, 0.024, z + 0.022, z - 0.022, 0.45]
];
const WINGS = [
	{ y: 0.42, span: 0.42, chord: 0.2, tipChord: 0.13, sweep: 0.07, z: -0.004, fins: [0.2, 0.33] },
	{ y: -0.3, span: 0.58, chord: 0.3, tipChord: 0.16, sweep: 0.12, z: 0.004, fins: [0.26, 0.46] }
];

export const double_lift: ShipDesign = {
	id: 'double-lift',
	name: 'Double Lift',
	maker: 'vey',
	tier: 5,
	special: true,
	description:
		'The two wing crews keep separate logs. On a good crossing they agree to within a minute.',
	model: {
		colors: {
			hull: [0.08, 0.22, 0.48],
			trim: [0.78, 0.79, 0.78],
			plating: [0.09, 0.15, 0.25],
			nozzles: [0.025, 0.028, 0.034],
			glass: [0.02, 0.04, 0.06],
			crates: [0.74, 0.1, 0.06],
			otherCrates: [0.92, 0.93, 0.92],
			windows: [1, 0.86, 0.55]
		},
		details: { engine: engineType('Bells') },
		build: ({ engine }) => {
			const k = yard();
			const { parts, box, station, battery, finish } = k;

			// The bow body, with its wide dark mouth, lamps and a red band.
			const nose = prismHull(NOSE);
			parts.push(
				...nose.body('trim'),
				nose.band('crates', [0.83, 0.845]),
				nose.panel('plating', [0.76, 0.82], 0, [0.12, 0.88], 0.002),
				nose.panel('plating', [0.86, 0.95], 0, [0.12, 0.88], 0.002),
				...nose.windows(4, [0.952, 0.976], 0, [0.36, 0.64]),
				nose.panel('plating', [0.76, 0.96], 4, [0.1, 0.9], 0.002)
			);
			box('nozzles', 0, 1.0, -0.01, 0.2, 0.008, 0.056, 0.003);
			for (const z of [-0.026, -0.013, 0, 0.007])
				box('trim', 0, 1.004, z, 0.19, 0.004, 0.003, 0, true);
			parts.push(
				block('windows', [0.085, 1.003, -0.01], [0.016, 0.004, 0.016], { ...MIRROR, ...LIT })
			);

			// The main hull: blue, flat-sided, with white bands aft and rows of ports.
			const spine = prismHull(SPINE);
			parts.push(
				...spine.body('hull'),
				spine.band('otherCrates', [-0.5, -0.47]),
				spine.band('otherCrates', [-0.43, -0.415]),
				spine.band('crates', [0.3, 0.315]),
				...spine.windows(34, [-0.62, 0.66], 2, [0.12, 0.3], MIRROR),
				...spine.windows(34, [-0.62, 0.66], 6, [0.7, 0.88]),
				spine.panel('glass', [0.715, 0.73], 1, [0.1, 0.9], 0.003, { gloss: 1, ...MIRROR }),
				spine.panel('glass', [0.715, 0.73], 0, [0.38, 0.62], 0.003, { gloss: 1 }),
				...spine.ribs('plating', 24, [-0.7, 0.7], 0, [0.04, 0.96], 0.008, 0.003),
				...spine.ribs('plating', 14, [-0.7, 0.62], 4, [0.06, 0.94], 0.01, 0.003)
			);
			for (let i = 0; i < 6; i++) {
				const y = 0.6 - i * 0.22;
				parts.push(spine.panel('plating', [y - 0.12, y], 2, [0.42, 0.9], 0.003, MIRROR));
				parts.push(spine.panel('plating', [y - 0.08, y - 0.02], 0, [0.2, 0.42], 0.004, fineBoth));
			}

			// Two pairs of straight wings, each with a pair of fins and a pod under it.
			for (const { y, span, chord, tipChord, sweep, z, fins } of WINGS) {
				const tipFront = y - sweep;
				parts.push(
					...dressed(
						{
							front: [
								[0.09, y, z],
								[span, tipFront, z + 0.012]
							],
							back: [
								[0.09, y - chord, z],
								[span, tipFront - tipChord, z + 0.012]
							],
							thick: [0.018, 0.01]
						},
						{ marked: 0, seed: Math.round(span * 100), flap: [0.2, 0.8], color: 'hull' }
					),
					...dressed(
						{
							front: [
								[span - 0.03, tipFront - 0.005, z + 0.013],
								[span + 0.004, tipFront - 0.005, z + 0.013]
							],
							back: [
								[span - 0.03, tipFront - tipChord + 0.005, z + 0.013],
								[span + 0.004, tipFront - tipChord + 0.005, z + 0.013]
							],
							thick: [0.012, 0.012]
						},
						{ marked: 0, flap: null, color: 'otherCrates' }
					)
				);
				for (const [n, x] of fins.entries()) {
					const share = (x - 0.09) / (span - 0.09);
					const lead = y - sweep * share - 0.01;
					const trail = lead - (chord + (tipChord - chord) * share) + 0.02;
					parts.push(
						...tailFin(0.07 + n * 0.015, {
							x,
							z: z + 0.012 * share + 0.008,
							rear: trail,
							front: lead - 0.03,
							sweep: 0.05,
							thick: 0.008,
							seed: 20 + n
						})
					);
				}
				const pod = prismHull(POD(y - chord * 0.6, z - 0.05), 0.3 * span);
				parts.push(
					...pod.body('trim'),
					pod.band('crates', [y - chord * 0.6 + 0.07, y - chord * 0.6 + 0.08]),
					pod.panel('plating', [y - 0.25, y - chord * 0.6 + 0.05], 0, [0.1, 0.9], 0.002)
				);
				box('plating', 0.3 * span, y - chord * 0.55, z - 0.02, 0.012, 0.12, 0.03, 0.003);
			}

			// The tail fin and the drive block.
			parts.push(
				...tailFin(0.22, { z: 0.086, rear: -0.83, front: -0.6, sweep: 0.12, thick: 0.02 })
			);
			box('plating', 0, -0.85, 0.016, 0.2, 0.04, 0.13, 0.01);

			battery(0.09, 1.0, -0.035, 0.012);
			battery(0.11, 0.8, 0.03, 0.01);
			station(0, 0.6, 0.112, 0.022);
			station(0, -0.15, 0.114, 0.022);
			station(0.2, 0.33, 0.02, 0.018);
			station(0.42, -0.42, 0.03, 0.018);
			return finish(
				engine,
				[
					[0, -0.87, 0.02, 0.05],
					[0.06, -0.87, 0.02, 0.034],
					[0.126, 0.17, -0.054, 0.022],
					[0.174, -0.6, -0.046, 0.022]
				],
				[[0.09, 0.95, -0.04, 0.012]],
				[0.6, -0.5, 0.02]
			);
		}
	}
};
