import { design, twinFins } from './catalogKit';
import { cockpit, container } from './catalogParts';
import { dressed } from './hullForms';
import { belly } from './kitParts';
import { prismHull, stationAt, type Station } from './prismHull';
import { block, MIRROR } from './shipParts';

/** A wide lifting body: a sharp Meridian nose that spreads into a flat-topped hold. */
const BODY: Station[] = [
	[0.98, 0.03, 0.02, -0.03, 0.45],
	[0.9, 0.11, 0.055, -0.06, 0.4],
	[0.74, 0.2, 0.09, -0.09, 0.34],
	[0.48, 0.28, 0.12, -0.11, 0.28],
	[0.1, 0.33, 0.13, -0.12, 0.24],
	[-0.46, 0.34, 0.13, -0.12, 0.24],
	[-0.72, 0.3, 0.12, -0.11, 0.28],
	[-0.86, 0.22, 0.09, -0.08, 0.34]
];
/** The raised flight deck at the front of the hold. */
const DECK: Station[] = [
	[0.66, 0.06, 0.12, 0.06, 0.4],
	[0.56, 0.13, 0.175, 0.06, 0.3],
	[0.4, 0.15, 0.185, 0.06, 0.3],
	[0.34, 0.15, 0.18, 0.06, 0.3]
];
/** The hold, sunk into the back, with its doors open just enough to see the cargo. */
const HOLD: [number, number] = [-0.5, 0.18];

export const transit = design(
	'transit',
	'Transit',
	'meridian',
	4,
	'Bells',
	'The middle of the Meridian catalog and its best seller. It hauls a fair load, holds its own in a fight and does neither well enough to annoy a specialist.',
	(k, e, length) => {
		const { parts, box, link, battery, station, finish } = k;
		const body = prismHull(BODY);
		const deck = prismHull(DECK);
		parts.push(...body.body('hull'), ...deck.body('hull'));

		// Two pilots up on the flight deck, with crew windows below.
		parts.push(...cockpit(0.6, stationAt(DECK, 0.5)[2], length, { seats: 2 }));
		for (const face of [2, 6]) parts.push(...deck.windows(5, [0.36, 0.56], face, [0.2, 0.5]));
		parts.push(
			body.band('plating', [0.93, 0.98], 0.002),
			body.band('faction', [0.8, 0.815], 0.003)
		);
		for (const face of [2, 6])
			parts.push(
				...body.windows(8, [0.36, 0.7], face, [0.12, 0.36]),
				body.panel('plating', [-0.8, 0.3], face, [0.5, 0.88], 0.004),
				...body.ribs('nozzles', 18, [-0.76, 0.26], face, [0.56, 0.84], 0.008, 0.006),
				body.panel('crates', [-0.2, -0.1], face, [0.08, 0.42], 0.006),
				body.panel('hull', [-0.42, -0.24], face, [0.1, 0.44], 0.007)
			);

		// The hold: a well in the top, two rows of boxes and a door folded back each side.
		const top = stationAt(BODY, 0)[2];
		box('nozzles', 0, (HOLD[0] + HOLD[1]) / 2, top - 0.01, 0.4, HOLD[1] - HOLD[0], 0.03);
		for (let i = 0; i < 4; i++) {
			const y = HOLD[0] + 0.09 + i * 0.165;
			container(k, i % 2 ? 'otherCrates' : 'plating', [0.1, y, top + 0.02], [0.17, 0.15, 0.08]);
		}
		for (const x of [0.25, -0.25]) {
			parts.push(
				block('hull', [x, (HOLD[0] + HOLD[1]) / 2, top + 0.03], [0.1, HOLD[1] - HOLD[0], 0.012], {
					bevel: 0.003
				}),
				...Array.from({ length: 7 }, (_, i) =>
					block('plating', [x, HOLD[0] + 0.05 + i * 0.096, top + 0.038], [0.09, 0.02, 0.006], {
						closeUp: true
					})
				)
			);
		}
		for (let i = 0; i < 5; i++)
			parts.push(
				block('windows', [0.18, HOLD[0] + 0.04 + i * 0.15, top + 0.003], [0.008, 0.02, 0.006], {
					...MIRROR,
					light: 'steady'
				})
			);
		// Machinery behind the hold.
		box('plating', 0, -0.64, top + 0.02, 0.24, 0.2, 0.04, 0.012);
		for (let i = 0; i < 6; i++)
			box('nozzles', 0, -0.72 + i * 0.03, top + 0.045, 0.2, 0.01, 0.014, 0, true);

		// Swept wings, twin fins and an engine pod each side.
		parts.push(
			...dressed(
				{
					front: [
						[0.32, -0.12, 0],
						[0.7, -0.5, -0.01]
					],
					back: [
						[0.32, -0.72, 0],
						[0.7, -0.8, -0.01]
					],
					thick: [0.045, 0.014]
				},
				{ marked: 0.14, seed: 57 }
			),
			...twinFins(0.2, -0.36, top, 0.24)
		);
		k.pod(0.2, -0.88, 0, 0.08, 0.3);
		parts.push(
			block('trim', [0.52, -0.46, -0.06], [0.04, 0.3, 0.04], { ...MIRROR, round: true }),
			block('crates', [0.52, -0.34, -0.06], [0.044, 0.02, 0.044], { ...MIRROR, round: true })
		);
		link([0.52, -0.46, -0.04], [0.52, -0.46, -0.01], 0.012, 'plating');
		belly(k, [-0.7, 0.6], 0.24, -0.12, 0.045, 71);

		battery(0.12, 0.88, -0.04, 0.014);
		station(0, 0.27, stationAt(BODY, 0.27)[2] + 0.025, 0.036);
		station(0, -0.62, top + 0.07, 0.036);
		return finish(
			e,
			[
				[0.2, -0.88, 0, 0.075],
				[0, -0.86, 0, 0.065]
			],
			[[0.2, 0.74, -0.03, 0.018]],
			[0.7, -0.65, -0.01]
		);
	}
);
