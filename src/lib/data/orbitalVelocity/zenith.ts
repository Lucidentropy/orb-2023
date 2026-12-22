import { design, twinFins } from './catalogKit';
import { cockpit } from './catalogParts';
import { dressed } from './hullForms';
import { prismHull, stationAt, type Station } from './prismHull';
import { block, MIRROR } from './shipParts';

/** The nose and cockpit, a narrow blade out in front of the intakes. */
const NOSE: Station[] = [
	[0.99, 0.006, 0.004, -0.004, 0.5],
	[0.84, 0.035, 0.03, -0.03, 0.45],
	[0.56, 0.065, 0.06, -0.05, 0.42],
	[0.3, 0.08, 0.075, -0.06, 0.38],
	[-0.3, 0.08, 0.07, -0.06, 0.38],
	[-0.6, 0.06, 0.05, -0.05, 0.4]
];
/** Each half of the drive: a big square intake running back into an engine. */
const NACELLE: Station[] = [
	[0.36, 0.1, 0.08, -0.09, 0.14],
	[0.24, 0.12, 0.1, -0.1, 0.14],
	[-0.62, 0.12, 0.1, -0.1, 0.16],
	[-0.8, 0.105, 0.09, -0.09, 0.22],
	[-0.87, 0.095, 0.085, -0.085, 0.3]
];
const NACELLE_X = 0.2;

export const zenith = design(
	'zenith',
	'Zenith',
	'meridian',
	3,
	'Bells',
	'An interceptor that is mostly intake and drive. It reaches a contact before anything else in the catalog, and has to turn wide once it gets there.',
	(k, e, length) => {
		const { parts, box, battery, finish } = k;
		const nose = prismHull(NOSE);
		const nacelle = prismHull(NACELLE, NACELLE_X);
		parts.push(...nose.body('hull'), ...nacelle.body('hull'));

		parts.push(...cockpit(0.64, stationAt(NOSE, 0.56)[2], length, { bubble: true }));
		parts.push(
			nose.band('plating', [0.92, 0.99], 0.002),
			nose.band('faction', [0.76, 0.775], 0.003),
			nose.panel('plating', [-0.5, 0.3], 0, [0.25, 0.75], 0.004),
			...nose.ribs('trim', 8, [-0.46, 0.26], 0, [0.32, 0.68], 0.01, 0.007),
			nose.panel('plating', [0.2, 0.84], 4, [0.2, 0.8], 0.004)
		);

		// The intakes: dark square mouths with a splitter, ramps inside and a lip all round.
		parts.push(
			block('plating', [NACELLE_X, 0.362, 0], [0.2, 0.012, 0.165], MIRROR),
			block('nozzles', [NACELLE_X, 0.366, 0], [0.17, 0.012, 0.135], MIRROR),
			block('plating', [NACELLE_X, 0.368, 0], [0.012, 0.014, 0.14], MIRROR),
			block('trim', [NACELLE_X, 0.368, -0.03], [0.17, 0.012, 0.01], MIRROR),
			nacelle.band('plating', [0.3, 0.36], 0.004),
			nacelle.band('crates', [0.16, 0.175], 0.003),
			nacelle.band('plating', [-0.86, -0.8], 0.006),
			nacelle.band('trim', [-0.79, -0.775], 0.004)
		);
		for (const face of [0, 4])
			parts.push(
				nacelle.panel('plating', [-0.76, 0.2], face, [0.12, 0.88], 0.004),
				...nacelle.ribs('nozzles', 14, [-0.7, 0.1], face, [0.2, 0.8], 0.012, 0.006),
				nacelle.panel('hull', [-0.72, -0.52], face, [0.25, 0.75], 0.009)
			);
		for (const face of [1, 2, 3])
			parts.push(
				nacelle.panel('plating', [-0.6, -0.1], face, [0.1, 0.9], 0.004),
				...nacelle.ribs('trim', 6, [-0.56, -0.16], face, [0.2, 0.8], 0.008, 0.006)
			);
		// Spill doors on the inboard faces, and a heat shield over the nozzle.
		parts.push(
			nacelle.panel('nozzles', [0.0, 0.2], 6, [0.15, 0.85], 0.004),
			...nacelle.ribs('plating', 5, [0.02, 0.18], 6, [0.2, 0.8], 0.01, 0.006)
		);
		box('plating', 0, -0.2, 0, 0.2, 0.7, 0.06, 0.01);

		// Short wings and canards, and a fin on each engine.
		parts.push(
			...dressed(
				{
					front: [
						[NACELLE_X + 0.11, -0.16, 0],
						[0.66, -0.6, -0.01]
					],
					back: [
						[NACELLE_X + 0.11, -0.74, 0],
						[0.66, -0.82, -0.01]
					],
					thick: [0.035, 0.01]
				},
				{ marked: 0.16, seed: 23 }
			),
			...dressed(
				{
					front: [
						[0.07, 0.62, 0],
						[0.25, 0.48, 0.01]
					],
					back: [
						[0.07, 0.44, 0],
						[0.25, 0.42, 0.01]
					],
					thick: [0.018, 0.007]
				},
				{ marked: 0, flap: null, seed: 5 }
			),
			...twinFins(NACELLE_X, -0.36, 0.09, 0.24)
		);
		parts.push(
			block('trim', [0.5, -0.5, -0.05], [0.036, 0.26, 0.036], { ...MIRROR, round: true }),
			block('crates', [0.5, -0.38, -0.05], [0.04, 0.016, 0.04], { ...MIRROR, round: true }),
			block('plating', [0.5, -0.5, -0.025], [0.012, 0.12, 0.03], MIRROR)
		);

		// Two guns in the nose, two in the intake shoulders.
		battery(0.045, 0.82, -0.02, 0.011);
		battery(NACELLE_X + 0.1, 0.3, -0.06, 0.014);
		return finish(e, [[NACELLE_X, -0.88, 0, 0.085]], [], [0.66, -0.74, -0.01]);
	}
);
