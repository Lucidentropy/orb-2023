import { design, twinFins } from './catalogKit';
import { cockpit } from './catalogParts';
import { dressed } from './hullForms';
import { belly } from './kitParts';
import { prismHull, stationAt, type Station } from './prismHull';
import { block, MIRROR } from './shipParts';

/** The Meridian hull lines again, narrower and longer than the Transit's. */
const BODY: Station[] = [
	[0.985, 0.025, 0.02, -0.025, 0.45],
	[0.9, 0.08, 0.05, -0.05, 0.4],
	[0.72, 0.14, 0.085, -0.08, 0.34],
	[0.4, 0.2, 0.115, -0.1, 0.28],
	[0.0, 0.24, 0.13, -0.11, 0.24],
	[-0.5, 0.25, 0.13, -0.11, 0.24],
	[-0.74, 0.22, 0.12, -0.1, 0.28],
	[-0.87, 0.16, 0.09, -0.075, 0.34]
];
/** A gun boom along each side of the bow, armored, with a magazine at its root. */
const BOOM: Station[] = [
	[0.8, 0.02, 0.02, -0.02, 0.5],
	[0.72, 0.045, 0.04, -0.04, 0.4],
	[0.2, 0.05, 0.045, -0.045, 0.35],
	[0.14, 0.07, 0.06, -0.055, 0.3],
	[-0.16, 0.07, 0.06, -0.055, 0.3],
	[-0.26, 0.04, 0.035, -0.035, 0.4]
];
const BOOM_X = 0.33;
/** A dorsal citadel over the crew decks. */
const CITADEL: Station[] = [
	[0.3, 0.06, 0.15, 0.08, 0.35],
	[0.2, 0.1, 0.18, 0.08, 0.3],
	[-0.4, 0.1, 0.18, 0.08, 0.3],
	[-0.5, 0.07, 0.15, 0.08, 0.35]
];

export const sextant = design(
	'sextant',
	'Sextant',
	'meridian',
	4,
	'Bells',
	'The top of the Meridian catalog: the same hull lines as its smaller ships, with a gun boom along each side of the bow. Militias and bounty hunters buy most of them.',
	(k, e, length) => {
		const { parts, box, link, battery, station, finish } = k;
		const body = prismHull(BODY);
		const boom = prismHull(BOOM, BOOM_X);
		const citadel = prismHull(CITADEL);
		parts.push(...body.body('hull'), ...boom.body('plating'), ...citadel.body('hull'));

		parts.push(...cockpit(0.66, stationAt(BODY, 0.56)[2], length, { seats: 2 }));
		parts.push(
			body.band('plating', [0.94, 0.985], 0.002),
			body.band('faction', [0.76, 0.775], 0.003),
			body.panel('plating', [-0.84, 0.3], 0, [0.06, 0.2], 0.004),
			body.panel('plating', [-0.84, 0.3], 0, [0.8, 0.94], 0.004)
		);
		for (const face of [2, 6])
			parts.push(
				...body.windows(14, [-0.44, 0.44], face, [0.1, 0.32]),
				body.panel('plating', [-0.84, 0.6], face, [0.54, 0.9], 0.004),
				...body.ribs('nozzles', 20, [-0.8, 0.5], face, [0.6, 0.86], 0.008, 0.006)
			);

		// The citadel: a band of windows, armored hatches and the sensor mast.
		for (const face of [2, 6])
			parts.push(
				...citadel.windows(8, [-0.34, 0.16], face, [0.25, 0.6]),
				citadel.panel('plating', [-0.46, -0.38], face, [0.1, 0.9], 0.004)
			);
		parts.push(
			citadel.panel('plating', [-0.44, 0.24], 0, [0.12, 0.88], 0.004),
			...citadel.ribs('trim', 10, [-0.38, -0.06], 0, [0.2, 0.8], 0.01, 0.007)
		);

		// The booms: braced to the hull, ringed with armor, with a red magazine band.
		for (const y of [0.42, 0.16, -0.08])
			link([0.2, y - 0.03, -0.01], [BOOM_X - 0.04, y, 0], 0.024, 'hull');
		parts.push(
			boom.band('crates', [0.08, 0.12], 0.004),
			boom.band('nozzles', [0.66, 0.7], 0.006),
			boom.panel('hull', [-0.14, 0.12], 0, [0.1, 0.9], 0.008),
			...boom.ribs('trim', 9, [0.24, 0.64], 0, [0.25, 0.75], 0.012, 0.006),
			...boom.ribs('nozzles', 6, [-0.12, 0.08], 2, [0.2, 0.8], 0.01, 0.006),
			...boom.ribs('nozzles', 6, [-0.12, 0.08], 6, [0.2, 0.8], 0.01, 0.006)
		);

		// Wings, twin fins and an engine pod each side.
		parts.push(
			...dressed(
				{
					front: [
						[0.24, -0.26, 0],
						[0.62, -0.56, -0.01]
					],
					back: [
						[0.24, -0.76, 0],
						[0.62, -0.84, -0.01]
					],
					thick: [0.045, 0.014]
				},
				{ marked: 0.14, seed: 77 }
			),
			...twinFins(0.17, -0.42, stationAt(BODY, -0.5)[2] - 0.01, 0.22)
		);
		k.pod(0.17, -0.88, 0, 0.075, 0.3);
		parts.push(
			block('trim', [0.46, -0.5, -0.055], [0.04, 0.3, 0.04], { ...MIRROR, round: true }),
			block('crates', [0.46, -0.38, -0.055], [0.044, 0.02, 0.044], { ...MIRROR, round: true })
		);
		box('plating', 0, -0.66, stationAt(BODY, -0.66)[2] + 0.02, 0.18, 0.2, 0.04, 0.012);
		belly(k, [-0.72, 0.56], 0.18, -0.105, 0.045, 83);

		// Guns at the end of each boom, then a pair in the nose.
		battery(BOOM_X, 0.82, 0, 0.018);
		battery(0.07, 0.92, -0.03, 0.012);
		station(0, 0.36, stationAt(BODY, 0.36)[2] + 0.025, 0.036);
		station(0, -0.18, stationAt(CITADEL, -0.18)[2] + 0.025, 0.036);
		return finish(
			e,
			[
				[0.17, -0.88, 0, 0.07],
				[0, -0.87, 0, 0.06]
			],
			[
				[0.13, 0.66, -0.03, 0.016],
				[0.33, -0.5, 0, 0.013, true]
			],
			[0.62, -0.7, -0.01]
		);
	}
);
