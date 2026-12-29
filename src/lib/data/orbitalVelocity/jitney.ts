import { design } from './catalogKit';
import { cockpit } from './catalogParts';
import { PASSENGER_PAINT } from './passengerLook';
import { prismHull, stationAt, type Station } from './prismHull';
import { block, MIRROR, plate } from './shipParts';

/** A long, narrow cabin like a bus, with a short sloping nose. */
const CABIN: Station[] = [
	[0.99, 0.05, 0.02, -0.06, 0.5],
	[0.92, 0.13, 0.07, -0.12, 0.45],
	[0.78, 0.19, 0.14, -0.16, 0.42],
	[0.6, 0.21, 0.18, -0.17, 0.4],
	[-0.5, 0.21, 0.18, -0.17, 0.4],
	[-0.7, 0.19, 0.16, -0.15, 0.42],
	[-0.84, 0.14, 0.12, -0.11, 0.45]
];
const POD_X = 0.38;
const CIRCLE = Array.from({ length: 12 }, (_, i) => [
	0.042 * Math.cos((i * Math.PI) / 6),
	0.042 * Math.sin((i * Math.PI) / 6)
]);
const POD: Station[] = [
	[-0.32, 0.03, 0.03, -0.03, 0.5],
	[-0.38, 0.07, 0.06, -0.06, 0.45],
	[-0.78, 0.08, 0.07, -0.07, 0.4],
	[-0.86, 0.07, 0.06, -0.06, 0.45]
];

export const jitney = design(
	'jitney',
	'Jitney',
	'vey',
	2,
	'Drums',
	'A shuttle stretched to seat thirty, or twelve and their luggage. It runs between a port and whatever is parked in orbit above it.',
	(k, e, length) => {
		const { parts, box, battery, station, finish } = k;
		const cabin = prismHull(CABIN);
		const pod = prismHull(POD, POD_X);
		parts.push(...cabin.body('hull'), ...pod.body('hull'));

		// Two pilots up front, behind a wide windscreen.
		parts.push(...cockpit(0.86, stationAt(CABIN, 0.74)[2], length, { seats: 2 }));

		// Thirty seats: a long row of windows down each side, broken by two doors.
		for (const face of [2, 6]) {
			parts.push(
				...cabin.windows(6, [0.22, 0.6], face, [0.08, 0.44]),
				...cabin.windows(9, [-0.48, 0.08], face, [0.08, 0.44]),
				cabin.panel('plating', [0.09, 0.21], face, [0.04, 0.94], 0.004),
				cabin.panel('hull', [0.1, 0.2], face, [0.08, 0.9], 0.007),
				cabin.panel('windows', [0.13, 0.17], face, [0.12, 0.34], 0.009, { light: 'steady' }),
				cabin.panel('crates', [-0.5, 0.62], face, [0.56, 0.64], 0.004),
				cabin.panel('plating', [-0.66, -0.52], face, [0.1, 0.9], 0.004),
				...cabin.ribs('nozzles', 5, [-0.64, -0.54], face, [0.2, 0.8], 0.008, 0.006)
			);
			parts.push(...cabin.windows(10, [-0.44, 0.56], face === 2 ? 1 : 7, [0.3, 0.7]));
		}
		parts.push(
			cabin.band('crates', [0.64, 0.665], 0.004),
			cabin.band('plating', [-0.53, -0.51], 0.004),
			cabin.panel('plating', [-0.7, 0.8], 4, [0.1, 0.9], 0.004),
			...cabin.ribs('trim', 16, [-0.6, 0.6], 4, [0.15, 0.85], 0.012, 0.007),
			cabin.panel('nozzles', [0.94, 0.99], 3, [0.1, 0.9], 0.006),
			cabin.panel('nozzles', [0.94, 0.99], 5, [0.1, 0.9], 0.006)
		);

		const roof = stationAt(CABIN, 0)[2];
		parts.push(
			cabin.panel('plating', [-0.5, 0.24], 0, [0.12, 0.88], 0.012),
			cabin.panel('hull', [-0.48, 0.22], 0, [0.17, 0.83], 0.02),
			cabin.panel('plating', [-0.16, 0.2], 0, [0.36, 0.64], 0.024),
			...Array.from({ length: 6 }, (_, i) =>
				cabin.panel('windows', [-0.15 + i * 0.058, -0.102 + i * 0.058], 0, [0.4, 0.6], 0.027, {
					light: 'steady'
				})
			)
		);
		for (const y of [-0.25, -0.4]) {
			box('plating', 0, y, roof + 0.028, 0.15, 0.12, 0.022, 0.008);
			parts.push(
				plate(
					'nozzles',
					CIRCLE.map(([x, away]) => [x, y + away]),
					[roof + 0.036, roof + 0.044]
				)
			);
		}

		for (const face of [2, 6])
			for (const y of [-0.42, -0.14, 0.32])
				parts.push(
					cabin.panel('plating', [y, y + 0.2], face, [0.7, 0.97], 0.004),
					cabin.panel('hull', [y + 0.01, y + 0.19], face, [0.73, 0.94], 0.007),
					cabin.panel('nozzles', [y + 0.08, y + 0.12], face, [0.77, 0.81], 0.009, { closeUp: true })
				);

		// Side engines on swept pylons, each with an intake ring and a radiator.
		k.panel(
			'plating',
			[
				[0.1, -0.3],
				[POD_X, -0.42],
				[POD_X, -0.72],
				[0.1, -0.64]
			],
			-0.03,
			0.03
		);
		k.panel(
			'crates',
			[
				[0.12, -0.36],
				[POD_X - 0.04, -0.46],
				[POD_X - 0.04, -0.5],
				[0.12, -0.4]
			],
			0.029,
			0.034
		);
		parts.push(
			pod.band('crates', [-0.46, -0.42], 0.004),
			pod.band('faction', [-0.79, -0.775], 0.005),
			pod.band('plating', [-0.84, -0.8], 0.006),
			...pod.ribs('nozzles', 8, [-0.74, -0.5], 0, [0.15, 0.85], 0.01, 0.008),
			pod.panel('plating', [-0.76, -0.48], 4, [0.1, 0.9], 0.004),
			block('nozzles', [POD_X, -0.33, 0], [0.045, 0.012, 0.045], { ...MIRROR, round: true })
		);

		battery(0, 0.985, -0.06, 0.016);
		station(0, 0.36, stationAt(CABIN, 0.36)[2] + 0.025, 0.04);
		return finish(
			e,
			[
				[POD_X, -0.86, 0, 0.06],
				[0, -0.84, 0, 0.09]
			],
			[],
			[POD_X + 0.08, -0.6, 0]
		);
	}
);

jitney.model.colors = { ...jitney.model.colors, ...PASSENGER_PAINT };
