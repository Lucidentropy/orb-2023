import { prismHull, type Station } from './prismHull';
import { engineType, MIRROR, type ShipDesign } from './shipParts';
import { fineBoth, solid, type Point } from './solidParts';
import { yard } from './sund';

/** The inner shell: a broad, flat box with clipped corners. */
const CORE: Station[] = [
	[0.96, 0.15, 0.05, -0.07, 0.35],
	[0.9, 0.2, 0.07, -0.09, 0.3],
	[-0.8, 0.22, 0.08, -0.09, 0.3],
	[-0.86, 0.2, 0.07, -0.08, 0.3]
];
/** The bridge block on the bow. */
const HEAD: Station[] = [
	[1, 0.1, 0.07, -0.05, 0.3],
	[0.97, 0.13, 0.1, -0.06, 0.3],
	[0.76, 0.14, 0.11, -0.06, 0.3],
	[0.72, 0.12, 0.1, -0.05, 0.3]
];
/** Four armor slabs lying like shingles, each a little higher than the one ahead. */
const SLABS = [0, 1, 2, 3].map((i): Station[] => {
	const [front, back, top] = [0.72 - i * 0.38, 0.72 - i * 0.38 - 0.42, 0.094 + i * 0.008];
	return [
		[front, 0.2, top - 0.012, top - 0.04, 0.5],
		[front - 0.03, 0.245, top, top - 0.06, 0.35],
		[back + 0.02, 0.245, top, top - 0.06, 0.35],
		[back, 0.235, top - 0.01, top - 0.05, 0.4]
	];
});

/** A flat six-sided plate. */
function hexagon(x: number, y: number, z: number, r: number, stretch = 1): [Point[], Point[]] {
	const loop = (h: number) =>
		Array.from({ length: 6 }, (_, i): Point => {
			const a = ((i + 0.5) / 6) * Math.PI * 2;
			return [x + Math.cos(a) * r, y + Math.sin(a) * r * stretch, z + h];
		});
	return [loop(-0.002), loop(0.004)];
}

export const lockbox: ShipDesign = {
	id: 'lockbox',
	name: 'Lockbox',
	maker: 'sund',
	tier: 4,
	special: true,
	description:
		'A customs cutter with a double shell. The boarding party rides between the two layers.',
	model: {
		colors: {
			hull: [0.8, 0.81, 0.8],
			trim: [0.6, 0.62, 0.64],
			plating: [0.2, 0.21, 0.23],
			nozzles: [0.025, 0.027, 0.03],
			glass: [0.02, 0.04, 0.06],
			crates: [0.7, 0.12, 0.08],
			otherCrates: [0.86, 0.66, 0.14],
			windows: [1, 0.86, 0.56]
		},
		details: { engine: engineType('Bells') },
		build: ({ engine }) => {
			const k = yard();
			const { parts, box, station, battery, finish } = k;
			const core = prismHull(CORE);
			const head = prismHull(HEAD);
			parts.push(
				...core.body('plating'),
				...head.body('hull'),
				...core.windows(14, [-0.7, 0.6], 2, [0.2, 0.5], MIRROR),
				core.panel('trim', [-0.78, 0.86], 4, [0.15, 0.85], 0.003)
			);

			// The bridge: a wide band of windows across the face of the bow block.
			parts.push(
				head.panel('glass', [0.955, 0.985], 1, [0.05, 0.95], 0.004, { gloss: 1, ...MIRROR }),
				head.panel('glass', [0.94, 0.975], 0, [0.05, 0.95], 0.004, { gloss: 1 }),
				head.panel('crates', [0.78, 0.94], 2, [0.15, 0.85], 0.003, MIRROR),
				head.panel('plating', [0.78, 0.92], 0, [0.2, 0.8], 0.003),
				...head.ribs('trim', 5, [0.8, 0.9], 0, [0.3, 0.7], 0.008, 0.005, fineBoth)
			);
			box('glass', 0, 1.002, 0.03, 0.18, 0.006, 0.04, 0.004);
			box('trim', 0, 1.004, 0.012, 0.2, 0.006, 0.006, 0, true);

			// The outer shell: overlapping slabs, red insets at their shoulders and gold plates on top.
			for (const [i, rows] of SLABS.entries()) {
				const slab = prismHull(rows);
				const [front, top] = [rows[0][0], rows[1][2]];
				parts.push(
					...slab.body('hull'),
					slab.panel('crates', [front - 0.16, front - 0.04], 1, [0.08, 0.92], 0.003, MIRROR),
					slab.panel('crates', [front - 0.14, front - 0.04], 2, [0.15, 0.85], 0.003, MIRROR),
					slab.panel('plating', [front - 0.38, front - 0.16], 2, [0.2, 0.8], 0.003, MIRROR),
					...slab.ribs(
						'trim',
						4,
						[front - 0.36, front - 0.18],
						2,
						[0.25, 0.75],
						0.006,
						0.005,
						fineBoth
					),
					slab.panel('trim', [front - 0.4, front - 0.04], 0, [0.04, 0.12], 0.003, MIRROR),
					slab.band('plating', [front - 0.035, front - 0.025], 0.002)
				);
				if (i === 1) {
					parts.push(
						solid('plating', ...hexagon(0, front - 0.2, top - 0.002, 0.116, 1.1)),
						solid('otherCrates', ...hexagon(0, front - 0.2, top, 0.1, 1.1))
					);
				}
				if (i === 2)
					parts.push(
						solid('plating', ...hexagon(0.13, front - 0.2, top - 0.002, 0.072, 1.3), MIRROR),
						solid('otherCrates', ...hexagon(0.13, front - 0.2, top, 0.06, 1.3), MIRROR)
					);
			}

			// Two drive blocks astern, and a third between them.
			box('hull', 0.15, -0.88, 0.02, 0.14, 0.1, 0.13, 0.012);
			box('plating', 0.15, -0.93, 0.02, 0.13, 0.012, 0.12, 0.004);
			box('crates', 0.15, -0.84, 0.088, 0.1, 0.03, 0.004, 0);
			box('plating', 0, -0.88, -0.02, 0.12, 0.06, 0.08, 0.01);

			battery(0.1, 1.04, -0.03, 0.012);
			battery(0.25, 0.52, -0.02, 0.012);
			station(0, 0.84, 0.137, 0.02);
			station(0, -0.2, 0.13, 0.022);
			station(0.17, 0.36, 0.13, 0.018);
			station(0.17, -0.52, 0.138, 0.018);
			return finish(
				engine,
				[
					[0.15, -0.94, 0.02, 0.05],
					[0, -0.92, -0.02, 0.04]
				],
				[[0.12, 0.92, -0.05, 0.012]],
				[0.25, -0.2, 0.06]
			);
		}
	}
};
