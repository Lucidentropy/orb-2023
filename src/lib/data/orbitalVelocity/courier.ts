import { barrel, tailFin } from './hullForms';
import { prismHull, stationAt, type Station } from './prismHull';
import { block, engineType, FINS, MIRROR, pair, type ShipDesign } from './shipParts';
import { canopy } from './strikeShips';
import { yard } from './sund';

/** A long, narrow hull with a flight deck for two up front. */
const BODY: Station[] = [
	[0.98, 0.01, -0.02, -0.04, 0.35],
	[0.88, 0.05, 0.01, -0.06, 0.36],
	[0.66, 0.088, 0.046, -0.074, 0.32],
	[0.4, 0.1, 0.062, -0.078, 0.3],
	[-0.5, 0.1, 0.066, -0.078, 0.3],
	[-0.72, 0.088, 0.058, -0.07, 0.3],
	[-0.84, 0.07, 0.048, -0.058, 0.3]
];
const POD_X = 0.215;

export const COURIER: ShipDesign = {
	id: 'courier',
	name: 'Courier',
	maker: 'meridian',
	tier: 2,
	description:
		'A long-bodied runner with a cargo pod on each side, for small things that are wanted somewhere else in a hurry.',
	model: {
		details: {
			engine: engineType('Bells'),
			pods: { label: 'Cargo pod length', min: 0.5, max: 1.3, step: 0.05, start: 1 },
			fins: FINS
		},
		build: ({ engine, pods, fins }) => {
			const k = yard();
			const { parts, box, link, station, finish } = k;
			const body = prismHull(BODY);
			const seat = 10 / 70;
			const deck = stationAt(BODY, 0.6)[2];
			const front = 0.36;
			const back = front - 0.9 * pods;
			const pod = prismHull(
				[
					[front, 0.05, 0.02, -0.06, 0.3],
					[front - 0.05, 0.068, 0.04, -0.078, 0.25],
					[back + 0.05, 0.068, 0.04, -0.078, 0.25],
					[back, 0.05, 0.02, -0.06, 0.3]
				],
				POD_X
			);

			// The hull: a sharp prow, the flight deck, and a long spine back to the engines.
			parts.push(
				...body.body('hull'),
				body.panel('plating', [0.6, 0.9], 4, [0.15, 0.85]),
				body.panel('nozzles', [0.72, 0.86], 3, [0.2, 0.8], 0.003, MIRROR),
				body.panel('accent', [0.82, 0.86], 0, [0, 1], 0.003),
				body.panel('accent', [0.82, 0.86], 1, [0, 1], 0.003, MIRROR),
				body.panel('plating', [-0.8, 0.34], 0, [0.12, 0.88]),
				body.panel('hull', [-0.7, 0.26], 0, [0.28, 0.72], 0.006),
				...body.ribs('nozzles', 8, [-0.7, -0.36], 0, [0.32, 0.68], 0.008, 0.008),
				body.panel('plating', [-0.8, 0.6], 2, [0.2, 0.8], 0.003, MIRROR),
				...body.windows(5, [0.2, 0.44], 2, [0.25, 0.55], MIRROR),
				body.panel('faction', [-0.3, -0.06], 2, [0.2, 0.8], 0.005, MIRROR),
				body.panel('plating', [-0.8, 0.5], 4, [0.2, 0.8]),
				...canopy(0.68, seat * 1.5, seat * 0.4, deck, seat * 0.22)
			);

			// A cargo pod on each side on two pylons, banded like a mail sack.
			parts.push(
				...pod.body('plating'),
				pod.panel('crates', [back + 0.06, front - 0.06], 2, [0.08, 0.92], 0.004),
				pod.panel('crates', [back + 0.06, front - 0.06], 0, [0.08, 0.92], 0.004),
				pod.panel('crates', [back + 0.06, front - 0.06], 1, [0, 1], 0.004),
				pod.panel('crates', [back + 0.06, front - 0.06], 3, [0, 1], 0.004),
				...pod.ribs(
					'trim',
					Math.max(3, Math.round(6 * pods)),
					[back + 0.08, front - 0.08],
					2,
					[0, 1],
					0.012,
					0.007
				),
				...pod.ribs(
					'trim',
					Math.max(3, Math.round(6 * pods)),
					[back + 0.08, front - 0.08],
					0,
					[0, 1],
					0.012,
					0.007
				),
				pod.band('otherCrates', [front - 0.05, front - 0.035], 0.004),
				block('windows', [POD_X + 0.07, front - 0.04, 0], [0.006, 0.006, 0.006], {
					...MIRROR,
					round: true,
					light: 'steady'
				})
			);
			for (const y of [front - 0.12, back + 0.12]) {
				box('plating', (POD_X - 0.068 + 0.1) / 2, y, -0.01, POD_X - 0.168, 0.05, 0.03, 0.006);
				link([0.1, y + 0.03, -0.03], [POD_X - 0.068, y + 0.03, -0.04], 0.008, 'trim');
			}

			// The turret on the spine, guns either side of the prow, and the tail.
			station(0, -0.18, stationAt(BODY, -0.18)[2] + 0.024, 0.04);
			parts.push(
				...barrel([0.07, 0.46, -0.04], 0.3, 0.022),
				...tailFin(0.22 * fins, {
					z: 0.06,
					rear: -0.86,
					front: -0.5,
					sweep: 0.14,
					seed: 17,
					thick: 0.016
				}),
				...tailFin(0.1 * fins, {
					x: POD_X,
					z: 0.04,
					rear: back,
					front: back + 0.2,
					lean: 0.3,
					seed: 18,
					thick: 0.012
				})
			);

			const out = finish(
				engine,
				[
					[0, -0.84, -0.006, 0.06],
					[POD_X, back - 0.01, -0.02, 0.04]
				],
				[],
				[POD_X + 0.07, -0.2, -0.02]
			);
			return {
				...out,
				hardpoints: {
					guns: pair(0.07, 0.76, -0.04),
					turrets: [[0, -0.18, stationAt(BODY, -0.18)[2] + 0.024]]
				}
			};
		}
	}
};
