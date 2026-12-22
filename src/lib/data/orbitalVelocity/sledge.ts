import { design } from './catalogKit';
import { cockpit } from './catalogParts';
import { belly } from './kitParts';
import { prismHull, stationAt, type Station } from './prismHull';
import { block, MIRROR, slab } from './shipParts';

/** A heavy, hump-backed body between the tubes. */
const BODY: Station[] = [
	[0.96, 0.07, 0.03, -0.06, 0.35],
	[0.84, 0.15, 0.08, -0.11, 0.3],
	[0.6, 0.24, 0.13, -0.14, 0.24],
	[0.24, 0.3, 0.17, -0.15, 0.2],
	[-0.4, 0.3, 0.19, -0.15, 0.2],
	[-0.7, 0.27, 0.16, -0.14, 0.24],
	[-0.84, 0.22, 0.12, -0.11, 0.3]
];
/** A launch tube as long as the ship, eight-sided, on each flank. */
const TUBE: Station[] = [
	[0.64, 0.085, 0.07, -0.1, 0.6],
	[-0.88, 0.085, 0.07, -0.1, 0.6]
];
const TUBE_X = 0.43;

export const sledge = design(
	'sledge',
	'Sledge',
	'harrow',
	3,
	'Spikes',
	'A bomber built around two launch tubes as long as itself. It is slow for its size and does not much mind being shot at.',
	(k, e, length) => {
		const { parts, box, link, battery, station, finish } = k;
		const body = prismHull(BODY);
		const tube = prismHull(TUBE, TUBE_X);
		parts.push(...body.body('hull'), ...tube.body('plating'));

		// Pilot and bombardier side by side, under a short armored canopy.
		parts.push(...cockpit(0.76, stationAt(BODY, 0.66)[2], length, { seats: 2, frame: 'nozzles' }));

		// Armor courses over the back, bolted at their front edges.
		[
			[0.36, 0.62],
			[0.0, 0.38],
			[-0.36, 0.02],
			[-0.72, -0.34]
		].forEach(([a, b], i) => {
			const lift = 0.007 + i * 0.003;
			for (const face of [1, 7]) parts.push(body.panel('hull', [a, b], face, [0.05, 0.95], lift));
			parts.push(body.panel('hull', [a, b], 0, [0.04, 0.96], lift));
			for (const face of [0, 1, 7])
				parts.push(body.panel('nozzles', [a - 0.01, a + 0.004], face, [0.02, 0.98], lift + 0.001));
			for (let n = 0; n < 7; n++)
				parts.push(
					body.panel(
						'trim',
						[b - 0.028, b - 0.012],
						0,
						[0.08 + n * 0.14 - 0.015, 0.08 + n * 0.14 + 0.015],
						lift + 0.004
					)
				);
		});
		for (const face of [2, 6])
			parts.push(
				body.panel('plating', [-0.7, 0.6], face, [0.1, 0.5], 0.006),
				...body.ribs('nozzles', 10, [-0.6, 0.4], face, [0.55, 0.9], 0.014, 0.004),
				body.panel('crates', [0.44, 0.5], face, [0.12, 0.45], 0.009)
			);
		// A radiator stack and an exhaust funnel behind the turret.
		box('plating', 0, -0.52, stationAt(BODY, -0.52)[2] + 0.02, 0.16, 0.2, 0.04, 0.01);
		for (let i = 0; i < 7; i++)
			box(
				'nozzles',
				0,
				-0.6 + i * 0.027,
				stationAt(BODY, -0.52)[2] + 0.045,
				0.14,
				0.008,
				0.02,
				0,
				true
			);

		// The tubes: a cradle of heavy rings, a muzzle door, a loading hatch and a feed line.
		for (const y of [0.42, 0.12, -0.18, -0.48, -0.78]) {
			parts.push(
				tube.band('nozzles', [y - 0.035, y], 0.012),
				tube.band('trim', [y - 0.02, y - 0.015], 0.016)
			);
			link([0.24, y - 0.02, 0.02], [TUBE_X - 0.06, y - 0.02, 0.0], 0.03, 'hull');
		}
		parts.push(
			tube.band('crates', [0.56, 0.6], 0.006),
			tube.band('nozzles', [0.62, 0.64], 0.01),
			block('nozzles', [TUBE_X, 0.645, -0.015], [0.15, 0.008, 0.15], { ...MIRROR, round: true }),
			block('plating', [TUBE_X, 0.648, -0.015], [0.1, 0.008, 0.1], { ...MIRROR, round: true }),
			tube.panel('hull', [-0.12, 0.08], 0, [0.1, 0.9], 0.008),
			tube.panel('crates', [-0.04, 0.0], 0, [0.25, 0.75], 0.011),
			...tube.ribs('trim', 12, [-0.72, 0.36], 3, [0.3, 0.7], 0.008, 0.006)
		);
		link([0.33, -0.7, -0.08], [0.33, 0.4, -0.08], 0.012, 'crates');

		// Short fins angled out from the stern.
		parts.push(
			slab(
				'plating',
				[
					[-0.4, 0.14],
					[-0.72, 0.36],
					[-0.86, 0.36],
					[-0.8, 0.14]
				],
				0.2,
				0.03,
				{ ...MIRROR, lean: 0.25 }
			),
			slab(
				'crates',
				[
					[-0.68, 0.33],
					[-0.72, 0.36],
					[-0.86, 0.36],
					[-0.84, 0.33]
				],
				0.2,
				0.034,
				{ ...MIRROR, lean: 0.25 }
			)
		);
		belly(k, [-0.7, 0.5], 0.22, -0.15, 0.05, 53);

		battery(0.08, 0.92, -0.06, 0.02);
		station(0, -0.2, stationAt(BODY, -0.2)[2] + 0.03, 0.055);
		return finish(
			e,
			[
				[0.13, -0.84, 0, 0.1],
				[TUBE_X, -0.88, -0.015, 0.06]
			],
			[],
			[TUBE_X + 0.09, -0.3, -0.015]
		);
	}
);
