import { design, twinFins } from './catalogKit';
import { cockpit } from './catalogParts';
import { dressed } from './hullForms';
import { prismHull, stationAt, type Station } from './prismHull';
import { block, MIRROR } from './shipParts';

/** A slim fuselage with a long, sharp nose, widening to carry the wing roots. */
const BODY: Station[] = [
	[0.99, 0.008, 0.004, -0.006, 0.5],
	[0.86, 0.045, 0.035, -0.035, 0.45],
	[0.64, 0.085, 0.07, -0.06, 0.42],
	[0.3, 0.13, 0.1, -0.08, 0.36],
	[-0.2, 0.16, 0.115, -0.09, 0.32],
	[-0.66, 0.16, 0.11, -0.09, 0.32],
	[-0.84, 0.12, 0.085, -0.075, 0.38]
];
/** A wing-root intake on each side. */
const INTAKE: Station[] = [
	[0.22, 0.045, 0.045, -0.05, 0.25],
	[0.12, 0.06, 0.055, -0.06, 0.22],
	[-0.46, 0.06, 0.05, -0.06, 0.22],
	[-0.6, 0.04, 0.035, -0.045, 0.3]
];
const INTAKE_X = 0.19;

export const azimuth = design(
	'azimuth',
	'Azimuth',
	'meridian',
	3,
	'Bells',
	'The smallest ship in the Meridian catalog, and the first armed ship most pilots own. Parts for it are sold in every port.',
	(k, e, length) => {
		const { parts, box, battery, finish } = k;
		const body = prismHull(BODY);
		const intake = prismHull(INTAKE, INTAKE_X);
		parts.push(...body.body('hull'), ...intake.body('hull'));

		// One seat under a bubble canopy, well forward.
		parts.push(...cockpit(0.6, stationAt(BODY, 0.52)[2], length, { bubble: true }));

		// The nose: a dark radome tip, a faction ring and a sensor window.
		parts.push(
			body.band('plating', [0.9, 0.99], 0.002),
			body.band('faction', [0.72, 0.74], 0.003),
			body.panel('nozzles', [0.8, 0.86], 4, [0.25, 0.75], 0.004),
			body.panel('glass', [0.81, 0.85], 4, [0.32, 0.68], 0.006, { gloss: 1 })
		);
		// Spine, panel lines and access hatches.
		parts.push(
			body.panel('plating', [-0.7, 0.3], 0, [0.32, 0.68], 0.004),
			...body.ribs('trim', 12, [-0.66, 0.24], 0, [0.36, 0.64], 0.01, 0.007),
			body.panel('plating', [-0.8, 0.4], 4, [0.15, 0.85], 0.004),
			...body.ribs('nozzles', 7, [-0.6, 0.2], 4, [0.25, 0.75], 0.014, 0.006)
		);
		for (const face of [1, 7, 2, 6])
			parts.push(body.panel('plating', [-0.78, -0.72], face, [0.05, 0.95], 0.004));
		for (const face of [2, 6])
			parts.push(
				body.panel('crates', [0.36, 0.42], face, [0.3, 0.7], 0.004),
				...body.ribs('nozzles', 5, [-0.7, -0.5], face, [0.2, 0.8], 0.008, 0.006)
			);

		// Intakes with dark mouths and splitter plates.
		parts.push(
			intake.panel('nozzles', [0.205, 0.225], 0, [0, 1], 0.004),
			intake.band('plating', [0.12, 0.15], 0.004),
			intake.panel('plating', [-0.4, 0.1], 0, [0.15, 0.85], 0.004),
			...intake.ribs('trim', 5, [-0.3, 0.0], 0, [0.25, 0.75], 0.01, 0.007),
			block('nozzles', [INTAKE_X, 0.222, 0], [0.09, 0.008, 0.08], MIRROR)
		);

		// Swept wings from the intakes, with a store under each.
		parts.push(
			...dressed(
				{
					front: [
						[0.24, -0.02, -0.02],
						[0.74, -0.5, -0.045]
					],
					back: [
						[0.24, -0.58, -0.02],
						[0.74, -0.68, -0.045]
					],
					thick: [0.04, 0.012]
				},
				{ marked: 0.14, seed: 11 }
			),
			...twinFins(0.13, -0.38, 0.1, 0.26)
		);
		box('plating', 0.48, -0.4, -0.055, 0.016, 0.16, 0.03);
		parts.push(
			block('trim', [0.48, -0.36, -0.085], [0.04, 0.3, 0.04], { ...MIRROR, round: true }),
			block('crates', [0.48, -0.25, -0.085], [0.044, 0.02, 0.044], { ...MIRROR, round: true }),
			block('plating', [0.48, -0.52, -0.085], [0.05, 0.02, 0.05], { ...MIRROR, round: true })
		);

		// The engine: a ribbed collar around one bell.
		parts.push(
			body.band('plating', [-0.84, -0.8], 0.006),
			body.band('trim', [-0.79, -0.775], 0.004)
		);

		// A gun in each intake lip.
		battery(INTAKE_X, 0.24, -0.035, 0.014);
		return finish(e, [[0, -0.85, 0, 0.085]], [], [0.74, -0.64, -0.045]);
	}
);
