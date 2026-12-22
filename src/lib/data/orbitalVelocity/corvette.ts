import { dressed } from './hullForms';
import { prismHull, type Station } from './prismHull';
import { block, engineType, mast, MIRROR, type ShipDesign } from './shipParts';
import { beam, fineBoth } from './solidParts';
import { yard } from './sund';

/** The keel the rest hangs off, a chiseled six-sided beam. */
const SPINE: Station[] = [
	[0.66, 0.09, 0.08, -0.09, 0.4],
	[0.56, 0.135, 0.11, -0.12, 0.38],
	[-0.6, 0.15, 0.12, -0.13, 0.38],
	[-0.66, 0.15, 0.12, -0.13, 0.38]
];

/** The deckhouse amidships, with the bridge on top of it. */
const DECKHOUSE: Station[] = [
	[0.42, 0.05, 0.145, 0.1, 0.3],
	[0.36, 0.1, 0.19, 0.1, 0.25],
	[0.02, 0.1, 0.19, 0.1, 0.25],
	[-0.04, 0.07, 0.165, 0.1, 0.3]
];
const BRIDGE: Station[] = [
	[0.31, 0.045, 0.21, 0.18, 0.35],
	[0.27, 0.078, 0.236, 0.18, 0.28],
	[0.12, 0.078, 0.236, 0.18, 0.28],
	[0.07, 0.05, 0.22, 0.18, 0.35]
];

/** The engine room across the stern. */
const STERN: Station[] = [
	[-0.58, 0.17, 0.11, -0.12, 0.35],
	[-0.64, 0.25, 0.115, -0.125, 0.3],
	[-0.82, 0.25, 0.11, -0.12, 0.3],
	[-0.87, 0.21, 0.085, -0.095, 0.35]
];

export const CORVETTE: ShipDesign = {
	id: 'corvette',
	name: 'Corvette',
	maker: 'corran',
	tier: 4,
	description: 'A small warship: armored sides, a hammer-shaped bow and a crew of a dozen.',
	model: {
		details: {
			engine: engineType('Bells'),
			armor: { label: 'Side armor', min: 0.6, max: 1.5, step: 0.05, start: 1 },
			bow: { label: 'Bow width', min: 0.6, max: 1.5, step: 0.05, start: 1 }
		},
		build: ({ engine, armor, bow }) => {
			const k = yard();
			const { parts, box, link, battery, station, finish } = k;
			const spine = prismHull(SPINE);
			const stern = prismHull(STERN);
			parts.push(...spine.body('hull'), ...stern.body('hull'));

			// The hammer: a flat, wide head with a gun at each end and torpedo doors between them.
			const tip = 0.34 * bow;
			const hammer = prismHull([
				[0.985, tip - 0.07, 0.03, -0.06, 0.5],
				[0.955, tip, 0.06, -0.085, 0.45],
				[0.86, tip, 0.07, -0.092, 0.45],
				[0.82, tip * 0.86, 0.074, -0.096, 0.42],
				[0.74, 0.17, 0.085, -0.102, 0.4],
				[0.6, 0.11, 0.1, -0.11, 0.4]
			]);
			parts.push(
				...hammer.body('hull'),
				hammer.panel('plating', [0.82, 0.95], 0, [0.06, 0.94], 0.003),
				...hammer.ribs('trim', 9, [0.835, 0.935], 0, [0.12, 0.88], 0.006, 0.006),
				hammer.panel('accent', [0.955, 0.972], 0, [0.04, 0.96], 0.005),
				hammer.panel('nozzles', [0.958, 0.985], 1, [0.1, 0.9], 0.003, MIRROR),
				hammer.panel('plating', [0.87, 0.955], 2, [0.05, 0.95], 0.003, MIRROR),
				hammer.panel('faction', [0.88, 0.94], 1, [0.15, 0.85], 0.004, MIRROR),
				hammer.panel('plating', [0.66, 0.96], 4, [0.12, 0.88], 0.003),
				...hammer.ribs('hull', 4, [0.7, 0.92], 4, [0.2, 0.8], 0.012, 0.006)
			);
			for (let i = 0; i < 3; i++) {
				const x = (0.05 + i * 0.075) * bow;
				box('nozzles', x, 0.984, -0.03, 0.04 * bow, 0.008, 0.034, 0.004);
				box('trim', x, 0.987, -0.03, 0.044 * bow, 0.004, 0.006);
			}
			// Sensor slits under the brow, and the mantlets the bow guns sit in.
			for (const x of [0.06, 0.16]) {
				parts.push(
					block('windows', [x * bow, 0.975, 0.03], [0.05 * bow, 0.006, 0.008], {
						...MIRROR,
						light: 'steady'
					})
				);
			}
			box('plating', tip - 0.05, 0.95, -0.01, 0.06, 0.05, 0.06, 0.008);
			battery(tip - 0.05, 1.05, -0.01, 0.024);

			// The neck between the hammer and the hull, ringed and run with pipes.
			for (let i = 0; i < 4; i++)
				parts.push(spine.band('trim', [0.6 - i * 0.04, 0.612 - i * 0.04], 0.008));
			for (const z of [0.05, -0.06]) link([0.1, 0.72, z], [0.15, 0.4, z], 0.01, 'nozzles');

			// Armored casemates down both sides, sloped like an ironclad's, with a gun in each face.
			const side = 0.14 + 0.08 * armor;
			const half = 0.08 * armor;
			const casemate = prismHull(
				[
					[0.36, half * 0.4, 0.06, -0.07, 0.5],
					[0.28, half, 0.105, -0.125, 0.5],
					[-0.54, half, 0.105, -0.125, 0.5],
					[-0.62, half * 0.7, 0.08, -0.1, 0.5]
				],
				side
			);
			parts.push(
				...casemate.body('plating'),
				...casemate.ribs('hull', 8, [-0.5, 0.24], 2, [0.04, 0.96], 0.012, 0.007, MIRROR),
				...casemate.ribs('hull', 8, [-0.5, 0.24], 1, [0.04, 0.96], 0.012, 0.007, MIRROR),
				casemate.panel('faction', [0.1, 0.22], 2, [0.12, 0.88], 0.009, MIRROR),
				casemate.panel('trim', [-0.52, 0.26], 0, [0.15, 0.85], 0.003, MIRROR),
				casemate.panel('accent', [0.27, 0.3], 0, [0.05, 0.95], 0.004, MIRROR),
				...casemate.windows(5, [-0.38, -0.04], 6, [0.3, 0.6], MIRROR)
			);
			battery(side, 0.41, -0.01, 0.022);

			// Deckhouse and bridge, sized for a crew of a dozen: a band of small panes and rows of portholes.
			const house = prismHull(DECKHOUSE);
			const bridge = prismHull(BRIDGE);
			parts.push(
				...house.body('hull'),
				...bridge.body('plating'),
				...house.windows(7, [0.06, 0.32], 2, [0.28, 0.5], MIRROR),
				house.panel('accent', [0.02, 0.36], 2, [0.7, 0.78], 0.004, MIRROR),
				house.panel('plating', [0.05, 0.33], 0, [0.15, 0.85], 0.003),
				bridge.panel('nozzles', [0.27, 0.31], 0, [0.04, 0.96], 0.002),
				bridge.panel('glass', [0.274, 0.306], 0, [0.08, 0.92], 0.004, { gloss: 1 }),
				bridge.panel('nozzles', [0.13, 0.27], 2, [0.12, 0.62], 0.002, MIRROR),
				bridge.panel('glass', [0.14, 0.265], 2, [0.18, 0.56], 0.004, { ...MIRROR, gloss: 1 }),
				bridge.panel('hull', [0.08, 0.28], 0, [0.15, 0.85], 0.003),
				...bridge.ribs('plating', 6, [0.15, 0.26], 2, [0.1, 0.66], 0.004, 0.006, MIRROR)
			);
			parts.push(
				mast([0, 0.04, 0.236], 0.15),
				block('plating', [0, 0.04, 0.33], [0.09, 0.016, 0.03], { bevel: 0.004 }),
				block('trim', [0, 0.047, 0.33], [0.08, 0.004, 0.022]),
				beam('plating', [0.05, 0.14, 0.236], [0.05, 0.14, 0.3], 0.004, 0.003, MIRROR),
				block('windows', [0, 0.04, 0.388], [0.012, 0.012, 0.012], { round: true, light: 'blink' })
			);

			// The deck: plating, hatches and vents between the turrets.
			parts.push(
				spine.panel('plating', [0.44, 0.56], 0, [0.15, 0.85], 0.003),
				spine.panel('plating', [-0.56, -0.06], 0, [0.12, 0.88], 0.003),
				...spine.ribs('trim', 10, [-0.54, -0.1], 0, [0.25, 0.75], 0.008, 0.007),
				spine.panel('plating', [-0.58, 0.58], 4, [0.15, 0.85], 0.003),
				...spine.ribs('hull', 9, [-0.5, 0.5], 4, [0.25, 0.75], 0.016, 0.007),
				spine.panel('accent', [0.5, 0.53], 0, [0, 1], 0.005)
			);
			for (const y of [-0.18, -0.3]) {
				box('plating', 0.06, y, 0.125, 0.05, 0.05, 0.012, 0.004, true);
				box('nozzles', 0.06, y, 0.13, 0.036, 0.036, 0.006, 0, true);
			}

			// The engine room: radiator louvres on top, a thruster pair and a big drive between them.
			parts.push(
				...stern.ribs('trim', 7, [-0.8, -0.66], 0, [0.1, 0.9], 0.01, 0.008),
				stern.panel('nozzles', [-0.81, -0.65], 0, [0.06, 0.94], 0.003),
				stern.panel('plating', [-0.84, -0.62], 2, [0.12, 0.88], 0.003, MIRROR),
				stern.panel('faction', [-0.74, -0.66], 2, [0.2, 0.8], 0.005, MIRROR),
				stern.band('accent', [-0.62, -0.6], 0.005),
				stern.band('plating', [-0.85, -0.83], 0.006)
			);
			parts.push(
				...dressed(
					{
						front: [
							[0.25, -0.62, -0.03],
							[0.42, -0.72, -0.035],
							[0.54, -0.8, -0.04]
						],
						back: [
							[0.25, -0.84, -0.03],
							[0.42, -0.86, -0.035],
							[0.54, -0.88, -0.04]
						],
						thick: [0.05, 0.018]
					},
					{ marked: 0.2, seed: 151, flap: null }
				),
				beam('plating', [0, 0.5, -0.13], [0, -0.82, -0.13], 0.016, 0.016, fineBoth)
			);

			station(0, 0.48, 0.135, 0.042);
			station(side, -0.36, 0.13, 0.036);
			return finish(
				engine,
				[
					[0, -0.9, 0, 0.09],
					[0.17, -0.9, 0, 0.06]
				],
				[],
				[0.54, -0.86, -0.04]
			);
		}
	}
};
