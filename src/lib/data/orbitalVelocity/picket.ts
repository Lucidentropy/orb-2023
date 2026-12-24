import { design } from './catalogKit';
import { cockpit } from './catalogParts';
import { dressed, tailFin } from './hullForms';
import { prismHull, stationAt, type Station } from './prismHull';
import { block, MIRROR } from './shipParts';
import { beam } from './solidParts';

/** A short, square-shouldered fuselage, deep enough to take a launch catapult under it. */
const BODY: Station[] = [
	[0.97, 0.03, 0.025, -0.03, 0.45],
	[0.84, 0.09, 0.07, -0.08, 0.35],
	[0.6, 0.15, 0.11, -0.12, 0.28],
	[0.2, 0.19, 0.13, -0.13, 0.22],
	[-0.5, 0.19, 0.13, -0.13, 0.22],
	[-0.72, 0.16, 0.11, -0.11, 0.28],
	[-0.84, 0.12, 0.085, -0.085, 0.35]
];
/** The fixed inner wings, ending in the fold. */
const ROOT: Station[] = [
	[0.12, 0.13, 0.02, -0.03, 0.3],
	[-0.08, 0.2, 0.03, -0.04, 0.3],
	[-0.62, 0.2, 0.03, -0.04, 0.3],
	[-0.68, 0.16, 0.025, -0.035, 0.3]
];
const FOLD = 0.42;

export const picket = design(
	'picket',
	'Picket',
	'corran',
	3,
	'Slots',
	'A carrier fighter with wings that fold to fit a launch rack. It has fuel for two jumps and nowhere to sleep, so it never strays far from its deck. Yards only build them for carriers.',
	(k, e, length) => {
		const { parts, box, link, battery, finish } = k;
		const body = prismHull(BODY);
		const root = prismHull(ROOT, 0.22);
		parts.push(...body.body('hull'), ...root.body('hull'));

		parts.push(...cockpit(0.66, stationAt(BODY, 0.56)[2], length, { bubble: true }));

		// Nose, spine and keel panels, with a squadron band and a boarding step.
		parts.push(
			body.band('plating', [0.9, 0.97], 0.002),
			body.band('faction', [0.72, 0.745], 0.003),
			body.panel('plating', [-0.76, 0.3], 0, [0.28, 0.72], 0.004),
			...body.ribs('nozzles', 10, [-0.7, 0.2], 0, [0.34, 0.66], 0.01, 0.007),
			body.panel('plating', [-0.8, 0.8], 4, [0.12, 0.88], 0.004)
		);
		for (const face of [2, 6])
			parts.push(
				body.panel('plating', [0.24, 0.5], face, [0.1, 0.9], 0.004),
				body.panel('crates', [0.44, 0.48], face, [0.2, 0.8], 0.007),
				...body.ribs('nozzles', 6, [-0.7, -0.4], face, [0.2, 0.8], 0.01, 0.006),
				body.panel('hull', [-0.36, -0.1], face, [0.15, 0.85], 0.006)
			);

		// The inner wings and the fold: a hinge with a jack at each end.
		parts.push(
			root.panel('plating', [-0.6, 0.06], 0, [0.1, 0.9], 0.004),
			...root.ribs('trim', 6, [-0.56, 0.0], 0, [0.2, 0.8], 0.01, 0.006),
			block('plating', [FOLD, -0.3, 0], [0.04, 0.6, 0.06], { ...MIRROR, bevel: 0.01 }),
			...Array.from({ length: 6 }, (_, i) =>
				block('trim', [FOLD, -0.56 + i * 0.1, 0], [0.046, 0.04, 0.066], {
					...MIRROR,
					closeUp: true
				})
			),
			block('crates', [FOLD + 0.03, -0.3, 0.03], [0.01, 0.56, 0.01], MIRROR)
		);
		for (const y of [-0.1, -0.54]) link([0.3, y, 0.02], [FOLD + 0.03, y, 0.1], 0.012, 'trim');

		// The outer wings, folded half way up to fit the rack.
		parts.push(
			...dressed(
				{
					front: [
						[FOLD, -0.04, 0.01],
						[0.62, -0.28, 0.26]
					],
					back: [
						[FOLD, -0.6, 0.01],
						[0.62, -0.66, 0.26]
					],
					thick: [0.03, 0.012]
				},
				{ marked: 0.2, seed: 41 }
			),
			...tailFin(0.3, { rear: -0.82, front: -0.36, z: 0.12, sweep: 0.1, thick: 0.02, seed: 7 })
		);

		// The catch for the launch rack, and a hook astern.
		box('plating', 0, 0.2, -0.14, 0.12, 0.5, 0.04, 0.012);
		box('crates', 0, 0.42, -0.165, 0.06, 0.06, 0.03);
		box('trim', 0, 0.0, -0.165, 0.05, 0.1, 0.02);
		parts.push(beam('trim', [0, -0.6, -0.12], [0, -0.86, -0.2], 0.012));
		parts.push(block('crates', [0, -0.87, -0.205], [0.04, 0.02, 0.02], {}));

		// The engine: a square collar around one slot nozzle.
		parts.push(
			body.band('plating', [-0.84, -0.79], 0.006),
			body.band('trim', [-0.78, -0.765], 0.004)
		);

		battery(FOLD, 0.06, 0, 0.02);
		return finish(e, [[0, -0.85, 0, 0.11]], [], [0.62, -0.5, 0.26]);
	}
);
