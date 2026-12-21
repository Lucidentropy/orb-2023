import { dressed } from './hullForms';
import { prismHull, type Station } from './prismHull';
import { engineType, MIRROR, type ShipDesign } from './shipParts';
import { fineBoth, type Point } from './solidParts';
import { yard } from './sund';

/** A long neck that drops a little to the cockpit, then the deep box of the main hull. */
const HULL: Station[] = [
	[1, 0.008, -0.004, -0.018, 0.5],
	[0.95, 0.026, 0.014, -0.03, 0.4],
	[0.84, 0.038, 0.026, -0.034, 0.35],
	[0.5, 0.046, 0.034, -0.036, 0.3],
	[0.26, 0.064, 0.048, -0.044, 0.3],
	[0.16, 0.112, 0.082, -0.07, 0.22],
	[-0.76, 0.12, 0.088, -0.076, 0.22],
	[-0.86, 0.104, 0.074, -0.064, 0.25]
];
const VANE = { root: 0.11, rise: 0.05, reach: 0.5, angle: 34, front: -0.18, back: -0.66 };

/** A point out along a vane, `share` of its reach, `up` 1 for the upper pair and -1 for the lower. */
function along(share: number, up: number, y: number): Point {
	const a = (VANE.angle * Math.PI) / 180;
	return [
		VANE.root + Math.cos(a) * VANE.reach * share,
		y,
		up * (VANE.rise + Math.sin(a) * VANE.reach * share)
	];
}

export const crossjack: ShipDesign = {
	id: 'crossjack',
	name: 'Crossjack',
	maker: 'corran',
	tier: 4,
	special: true,
	description: 'Two pairs of folding vanes let this patrol ship squeeze into a tender berth.',
	model: {
		colors: {
			hull: [0.56, 0.56, 0.55],
			trim: [0.82, 0.82, 0.8],
			plating: [0.22, 0.22, 0.23],
			nozzles: [0.025, 0.025, 0.03],
			glass: [0.02, 0.035, 0.05],
			crates: [0.27, 0.15, 0.08],
			otherCrates: [0.68, 0.1, 0.07],
			windows: [1, 0.85, 0.55]
		},
		details: { engine: engineType('Bells') },
		build: ({ engine }) => {
			const k = yard();
			const { parts, box, station, battery, finish } = k;
			const hull = prismHull(HULL);
			parts.push(...hull.body('hull'));

			// The cockpit: a short canopy on the neck, with a red flash ahead of it.
			parts.push(
				hull.panel('glass', [0.86, 0.9], 0, [0.22, 0.78], 0.004, { gloss: 1 }),
				hull.panel('glass', [0.86, 0.895], 1, [0.1, 0.8], 0.004, { gloss: 1, ...MIRROR }),
				hull.panel('trim', [0.855, 0.862], 0, [0.15, 0.85], 0.006),
				hull.panel('otherCrates', [0.92, 0.95], 1, [0.1, 0.9], 0.002, MIRROR),
				hull.panel('otherCrates', [0.6, 0.64], 2, [0.1, 0.9], 0.002, MIRROR)
			);

			// Brown inlays along the neck and the hull, and a row of ports.
			for (const [a, b, face, l, r] of [
				[0.3, 0.8, 2, 0.15, 0.85],
				[0.36, 0.7, 0, 0.3, 0.7],
				[-0.1, 0.12, 2, 0.2, 0.8],
				[-0.55, -0.2, 2, 0.45, 0.85],
				[-0.3, 0.1, 0, 0.12, 0.38],
				[-0.72, -0.4, 0, 0.6, 0.88],
				[-0.7, 0.1, 4, 0.2, 0.8]
			] as const)
				parts.push(hull.panel('crates', [a, b], face, [l, r], 0.003, MIRROR));
			parts.push(
				...hull.windows(12, [-0.66, 0.1], 2, [0.12, 0.32], MIRROR),
				...hull.ribs('plating', 6, [0.2, 0.6], 0, [0.1, 0.9], 0.006, 0.004),
				...hull.ribs('trim', 9, [-0.74, 0.1], 1, [0.2, 0.8], 0.01, 0.004, fineBoth)
			);
			box('plating', 0, -0.1, 0.1, 0.1, 0.16, 0.026, 0.006);
			box('trim', 0.04, -0.4, 0.096, 0.04, 0.12, 0.022, 0.004);
			box('plating', 0, 0.18, -0.08, 0.08, 0.1, 0.03, 0.006);

			// Four vanes in an X, each with a pod and a tip that hooks forward.
			for (const up of [1, -1]) {
				const sweep = (share: number) => VANE.front - share * 0.24;
				const chord = (share: number) => (VANE.back - VANE.front) * (1 - share * 0.55);
				const leading = [0, 1].map((t) => along(t, up, sweep(t)));
				const trailing = [0, 1].map((t) => along(t, up, sweep(t) + chord(t)));
				parts.push(
					...dressed(
						{ front: leading, back: trailing, thick: [0.022, 0.012] },
						{ marked: 0, seed: 30 + up, flap: [0.15, 0.85], color: 'hull' }
					),
					...dressed(
						{
							front: [0.1, 0.85].map((t) => along(t, up, sweep(t) + chord(t) * 0.12)),
							back: [0.1, 0.85].map((t) => along(t, up, sweep(t) + chord(t) * 0.42)),
							thick: [0.028, 0.017]
						},
						{ marked: 0, flap: null, color: 'crates' }
					)
				);
				const tip = along(1, up, sweep(1));
				const hook: Point = [tip[0] + 0.03, tip[1] + 0.16, tip[2] + up * 0.03];
				parts.push(
					...dressed(
						{
							front: [tip, hook],
							back: [
								[tip[0], tip[1] + chord(1), tip[2]],
								[hook[0] + 0.004, hook[1] - 0.05, hook[2]]
							],
							thick: [0.012, 0.008]
						},
						{ marked: 0, flap: null, color: 'trim' }
					)
				);
				const [px, , pz] = along(0.5, up, 0);
				const pod = prismHull(
					[
						[sweep(0.5) + 0.08, 0.012, pz + 0.012, pz - 0.012, 0.4],
						[sweep(0.5) + 0.04, 0.026, pz + 0.026, pz - 0.026, 0.3],
						[sweep(0.5) - 0.2, 0.026, pz + 0.026, pz - 0.026, 0.3],
						[sweep(0.5) - 0.22, 0.02, pz + 0.02, pz - 0.02, 0.3]
					],
					px
				);
				parts.push(
					...pod.body('trim'),
					pod.panel('otherCrates', [sweep(0.5) - 0.02, sweep(0.5) + 0.01], 0, [0, 1], 0.003),
					pod.panel('crates', [sweep(0.5) - 0.18, sweep(0.5) - 0.06], 2, [0.1, 0.9], 0.003)
				);
			}

			// The drive block: three bells in a dark housing.
			box('plating', 0, -0.88, 0, 0.2, 0.05, 0.13, 0.012);
			box('nozzles', 0, -0.91, 0, 0.18, 0.02, 0.11, 0.004);

			battery(0.02, 1.0, -0.016, 0.008);
			const gun = along(0.5, 1, 0);
			battery(gun[0], VANE.front - 0.12 + 0.11, gun[2], 0.01);
			station(0, -0.02, 0.112, 0.02);
			station(0, -0.6, 0.112, 0.02);
			const turret = along(0.28, 1, 0);
			station(turret[0], -0.4, turret[2] + 0.04, 0.016);
			station(turret[0], -0.4, -turret[2] - 0.003, 0.016);
			return finish(
				engine,
				[
					[0, -0.92, 0.02, 0.045],
					[0.06, -0.92, -0.02, 0.036]
				],
				[[0.03, 0.82, -0.03, 0.01]],
				[along(1, 1, 0)[0] + 0.03, -0.3, along(1, 1, 0)[2] + 0.03]
			);
		}
	}
};
