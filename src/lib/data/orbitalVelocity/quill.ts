import { dressed } from './hullForms';
import { prismHull, stationAt, type Station } from './prismHull';
import { block, engineType, MIRROR, type ShipDesign } from './shipParts';
import { type Point } from './solidParts';
import { yard } from './sund';

/** One of the two long blades, side by side. */
const BLADE: Station[] = [
	[1, 0.008, 0.003, -0.003, 0.5],
	[0.8, 0.036, 0.016, -0.014, 0.5],
	[0.3, 0.062, 0.03, -0.024, 0.46],
	[-0.5, 0.08, 0.042, -0.032, 0.42],
	[-0.84, 0.07, 0.036, -0.03, 0.42]
];
const APART = 0.084;
/** The keel between the blades. */
const KEEL: Station[] = [
	[0.56, 0.012, 0.004, -0.012, 0.4],
	[0.2, 0.03, 0.02, -0.026, 0.35],
	[-0.4, 0.04, 0.036, -0.034, 0.3],
	[-0.86, 0.04, 0.034, -0.034, 0.3]
];
/** The bridge on its tower between the blades. */
const BRIDGE: Station[] = [
	[-0.3, 0.02, 0.06, 0.03, 0.4],
	[-0.34, 0.04, 0.094, 0.03, 0.3],
	[-0.6, 0.05, 0.1, 0.03, 0.3],
	[-0.66, 0.04, 0.08, 0.03, 0.3]
];

export const quill: ShipDesign = {
	id: 'quill',
	name: 'Quill',
	maker: 'corran',
	tier: 6,
	special: true,
	description:
		'A fleet relay ship. The long aerials fold back for transit and spread out to listen.',
	model: {
		colors: {
			hull: [0.58, 0.63, 0.68],
			trim: [0.8, 0.82, 0.84],
			plating: [0.17, 0.19, 0.23],
			nozzles: [0.025, 0.027, 0.03],
			glass: [0.02, 0.04, 0.06],
			crates: [0.6, 0.14, 0.1],
			otherCrates: [0.12, 0.26, 0.5],
			windows: [0.7, 0.88, 1]
		},
		details: { engine: engineType('Bells') },
		build: ({ engine }) => {
			const k = yard();
			const { parts, box, station, battery, finish } = k;
			const blade = prismHull(BLADE, APART);
			const keel = prismHull(KEEL);
			const bridge = prismHull(BRIDGE);
			parts.push(...blade.body('hull'), ...keel.body('plating'), ...bridge.body('trim'));

			// Long ridges and plating down each blade, with decks of ports along the outer faces.
			parts.push(
				blade.panel('trim', [-0.8, 0.9], 0, [0.4, 0.6], 0.003),
				blade.panel('plating', [-0.78, 0.2], 1, [0.15, 0.85], 0.003),
				blade.panel('otherCrates', [0.5, 0.7], 1, [0.2, 0.8], 0.003),
				blade.panel('plating', [-0.8, 0.6], 4, [0.15, 0.85], 0.003),
				...blade.windows(40, [-0.76, 0.6], 2, [0.2, 0.36]),
				...blade.windows(40, [-0.76, 0.6], 2, [0.56, 0.72]),
				...blade.ribs('plating', 20, [-0.76, 0.4], 0, [0.05, 0.38], 0.006, 0.003),
				...blade.ribs('plating', 20, [-0.76, 0.4], 0, [0.62, 0.95], 0.006, 0.003),
				blade.band('crates', [0.72, 0.735], 0.002)
			);

			// The bridge: a narrow strip of glass at the front of the tower.
			parts.push(
				bridge.panel('glass', [-0.36, -0.342], 0, [0.1, 0.9], 0.003, { gloss: 1 }),
				bridge.panel('glass', [-0.36, -0.344], 1, [0.1, 0.9], 0.003, { gloss: 1, ...MIRROR }),
				...bridge.windows(10, [-0.6, -0.38], 2, [0.2, 0.5], MIRROR),
				bridge.panel('plating', [-0.6, -0.38], 0, [0.2, 0.8], 0.003),
				block('trim', [0, -0.5, 0.13], [0.004, 0.004, 0.06], { round: true }),
				block('plating', [0, -0.46, 0.104], [0.03, 0.04, 0.008], { bevel: 0.002 })
			);
			box('plating', 0, 0.1, 0.03, 0.04, 0.5, 0.012, 0.003);

			// A fan of thin vanes spreading back from the stern, each with a lit tip.
			for (let i = 0; i < 4; i++) {
				const root = -0.52 - i * 0.08;
				const tip: Point = [0.26 + i * 0.05, -0.92 - i * 0.025, 0.14 - i * 0.09];
				parts.push(
					...dressed(
						{
							front: [[APART + 0.06, root, 0], tip],
							back: [
								[APART + 0.06, root - 0.1, 0],
								[tip[0], tip[1] - 0.03, tip[2]]
							],
							thick: [0.008, 0.004]
						},
						{ marked: 0, flap: null, seed: 60 + i, color: i % 2 ? 'trim' : 'hull' }
					),
					block('windows', tip, [0.008, 0.008, 0.008], { ...MIRROR, light: 'steady' })
				);
			}
			box('plating', APART, -0.87, 0, 0.1, 0.04, 0.07, 0.008);

			battery(APART, 1.0, 0, 0.007);
			for (let i = 0; i < 8; i++) {
				const y = 0.36 - i * 0.12;
				station(APART, y, stationAt(BLADE, y)[2] + 0.026, 0.016);
			}
			return finish(
				engine,
				[
					[APART, -0.89, 0, 0.034],
					[0, -0.88, 0, 0.03]
				],
				[[APART + 0.03, 0.9, 0, 0.008]],
				[0.41, -1, -0.13]
			);
		}
	}
};
