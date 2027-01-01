import { design } from './catalogKit';
import { cockpit } from './catalogParts';
import { burstDrum, mineRack } from './fighterGear';
import { nearBoth } from './hullForms';
import { belly } from './kitParts';
import { prismHull, stationAt, type Station } from './prismHull';
import { block, lathe, MIRROR, slab } from './shipParts';
import { beam, type Point } from './solidParts';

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
	'A bomber slung between two launch rails as long as itself, which throw bombs far faster than it will ever fly. It is the slowest ship in its class and does not much mind being shot at.',
	(k, e, length) => {
		const { parts, link, battery, finish } = k;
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
		parts.push(...burstDrum([0, -0.12, stationAt(BODY, -0.12)[2] + 0.02], 0.13, 'windows'));

		// The tubes: a cradle of heavy rings, a muzzle door, a loading hatch and a feed line.
		for (const [i, y] of [0.42, 0.12, -0.18, -0.48, -0.78].entries()) {
			// Jointed legs arch up over the gap and clamp each ring.
			const lean = (1 - i * 0.5) * 0.07;
			const [hip, knee, foot]: Point[] = [
				[0.19, y - 0.018 - lean * 0.6, 0.13],
				[0.375, y - 0.018 + lean, 0.215],
				[TUBE_X + 0.115, y - 0.018, 0.01]
			];
			parts.push(
				beam('plating', hip, knee, 0.026, 0.02, MIRROR),
				beam('hull', knee, foot, 0.024, 0.015, MIRROR),
				beam('crates', [0.33, y - 0.018 + lean * 0.7, 0.194], [0.345, y - 0.018 + lean * 0.8, 0.201], 0.024, 0.024, nearBoth),
				block('trim', knee, [0.04, 0.05, 0.04], { ...MIRROR, bevel: 0.01 }),
				block('trim', foot, [0.036, 0.05, 0.06], { ...MIRROR, bevel: 0.008 })
			);
			parts.push(
				tube.band('nozzles', [y - 0.035, y], 0.012),
				tube.band('trim', [y - 0.02, y - 0.015], 0.016)
			);
			link([0.24, y - 0.02, 0.02], [TUBE_X - 0.06, y - 0.02, 0.0], 0.03, 'hull');
		}
		parts.push(
			tube.band('crates', [0.56, 0.6], 0.006),
			tube.band('nozzles', [0.62, 0.64], 0.01),
			block('nozzles', [TUBE_X, 0.72, -0.015], [0.14, 0.16, 0.14], {
				...MIRROR,
				round: true,
				hollow: 0.76
			}),
			...[0.66, 0.71, 0.76].flatMap((y) => [
				block('trim', [TUBE_X, y, -0.015], [0.18, 0.014, 0.18], { ...MIRROR, round: true }),
				block('windows', [TUBE_X, y + 0.015, -0.015], [0.158, 0.01, 0.158], {
					...MIRROR,
					round: true,
					light: 'steady'
				})
			]),
			...[-1, 1].flatMap((way) => [
				block('plating', [TUBE_X + way * 0.07, 0.76, -0.015], [0.03, 0.3, 0.06], {
					...MIRROR,
					bevel: 0.008
				}),
				block('crates', [TUBE_X + way * 0.07, 0.9, -0.015], [0.032, 0.024, 0.062], {
					...MIRROR,
					bevel: 0.008
				})
			]),
			lathe(
				'crates',
				[TUBE_X, -0.015],
				[
					[0.64, 0.048],
					[0.8, 0.046],
					[0.87, 0.006]
				],
				MIRROR
			),
			...mineRack([0.1, -0.36, 0.215], 4, 0.036),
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
