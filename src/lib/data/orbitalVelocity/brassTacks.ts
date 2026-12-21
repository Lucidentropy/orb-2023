import { prismHull, type Station } from './prismHull';
import { block, engineType, MIRROR, type ShipDesign } from './shipParts';
import { beam, fineBoth } from './solidParts';
import { yard } from './sund';

/** A long, low wedge, rising toward a cut-off stern. */
const HULL: Station[] = [
	[1, 0.018, 0.004, -0.008, 0.3],
	[0.86, 0.07, 0.016, -0.028, 0.3],
	[0.5, 0.14, 0.036, -0.046, 0.26],
	[0, 0.17, 0.062, -0.058, 0.24],
	[-0.4, 0.18, 0.1, -0.064, 0.22],
	[-0.82, 0.18, 0.11, -0.064, 0.22],
	[-0.87, 0.16, 0.096, -0.056, 0.22]
];
/** The skirt along the lower flanks, wider than the hull at the stern. */
const SKIRT: Station[] = [
	[0.3, 0.12, -0.012, -0.05, 0.3],
	[0.1, 0.2, -0.006, -0.062, 0.3],
	[-0.82, 0.22, -0.004, -0.068, 0.3],
	[-0.88, 0.2, -0.012, -0.06, 0.3]
];
/** The raised flight deck on the back. */
const DECK: Station[] = [
	[0.34, 0.04, 0.05, 0.03, 0.4],
	[0.26, 0.07, 0.084, 0.04, 0.3],
	[-0.3, 0.08, 0.11, 0.06, 0.3],
	[-0.36, 0.07, 0.1, 0.06, 0.3]
];

export const brass_tacks: ShipDesign = {
	id: 'brass-tacks',
	name: 'Brass Tacks',
	maker: 'hallam',
	tier: 3,
	special: true,
	description:
		'An armored dispatch freighter. Its shallow roof conceals a hold wide enough for a locomotive.',
	model: {
		colors: {
			hull: [0.4, 0.22, 0.07],
			trim: [0.62, 0.42, 0.18],
			plating: [0.18, 0.12, 0.07],
			nozzles: [0.03, 0.025, 0.02],
			glass: [0.03, 0.03, 0.03],
			crates: [0.26, 0.14, 0.05],
			otherCrates: [0.8, 0.72, 0.5],
			windows: [1, 0.82, 0.5]
		},
		details: { engine: engineType('Bells') },
		build: ({ engine }) => {
			const k = yard();
			const { parts, box, station, battery, finish } = k;
			const hull = prismHull(HULL);
			const skirt = prismHull(SKIRT);
			const deck = prismHull(DECK);
			parts.push(...hull.body('hull'), ...skirt.body('crates'), ...deck.body('hull'));

			// Cream stripes along the shoulders and a long recessed channel down each side.
			parts.push(
				hull.panel('otherCrates', [-0.3, 0.74], 1, [0.2, 0.55], 0.003, MIRROR),
				hull.panel('otherCrates', [-0.78, -0.36], 1, [0.2, 0.42], 0.003, MIRROR),
				hull.panel('nozzles', [-0.7, 0.4], 2, [0.2, 0.75], 0.002, MIRROR),
				hull.panel('trim', [-0.7, 0.4], 2, [0.12, 0.2], 0.006, MIRROR),
				hull.panel('trim', [-0.7, 0.4], 2, [0.75, 0.85], 0.006, MIRROR),
				...hull.ribs('plating', 22, [-0.68, 0.38], 2, [0.22, 0.73], 0.012, 0.006, fineBoth),
				...hull.windows(10, [-0.1, 0.3], 1, [0.6, 0.85], MIRROR)
			);
			for (let i = 0; i < 7; i++) {
				const y = 0.62 - i * 0.2;
				parts.push(
					hull.panel('crates', [y - 0.14, y], 0, [0.05, 0.3], 0.003),
					hull.panel('plating', [y - 0.1, y - 0.04], 0, [0.62, 0.9], 0.004, fineBoth)
				);
			}

			// The flight deck: a narrow windscreen at its front and a ladder of ports.
			parts.push(
				deck.panel('glass', [0.272, 0.3], 0, [0.1, 0.9], 0.004, { gloss: 1 }),
				deck.panel('glass', [0.272, 0.298], 1, [0.1, 0.9], 0.004, { gloss: 1, ...MIRROR }),
				deck.panel('trim', [0.258, 0.268], 0, [0, 1], 0.006),
				...deck.windows(8, [-0.26, 0.2], 2, [0.2, 0.6], MIRROR),
				deck.panel('plating', [-0.3, 0.2], 0, [0.15, 0.85], 0.003),
				deck.band('trim', [-0.08, -0.06])
			);

			// Mesh vents on the stern quarters and a stepped skirt.
			parts.push(
				skirt.panel('nozzles', [-0.82, -0.46], 2, [0.1, 0.9], 0.003, MIRROR),
				...skirt.ribs('plating', 12, [-0.8, -0.48], 2, [0.1, 0.9], 0.008, 0.005, fineBoth),
				skirt.panel('hull', [-0.4, 0.05], 2, [0.15, 0.85], 0.003, MIRROR),
				skirt.panel('plating', [-0.8, 0.1], 4, [0.15, 0.85], 0.003, MIRROR)
			);

			// The mast on its stalk, with a crossbar and a pair of dishes.
			parts.push(
				beam('plating', [0, -0.5, 0.1], [0, -0.5, 0.26], 0.01, 0.007),
				block('trim', [0, -0.5, 0.264], [0.16, 0.03, 0.018], { bevel: 0.004 }),
				block('plating', [0.08, -0.49, 0.264], [0.022, 0.05, 0.03], { ...MIRROR, round: true })
			);
			box('plating', 0, -0.88, 0.02, 0.26, 0.03, 0.12, 0.01);
			box('trim', 0.12, 0.62, -0.02, 0.02, 0.1, 0.02, 0.004);

			battery(0, 1.0, -0.006, 0.008);
			station(0, 0.08, 0.13, 0.02);
			station(0, -0.68, 0.136, 0.02);
			station(0, 0.5, 0.062, 0.016);
			return finish(
				engine,
				[
					[0.06, -0.9, 0.03, 0.04],
					[0.15, -0.9, -0.03, 0.03]
				],
				[[0.06, 0.85, -0.02, 0.01]],
				[0.2, -0.6, 0]
			);
		}
	}
};
