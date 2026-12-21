import { drum, dressed, form, near, nearBoth, tailFin } from './hullForms';
import { canopy, ribs } from './kitParts';
import { block, engineType, mast, MIRROR, type ShipDesign } from './shipParts';
import { beam } from './solidParts';
import { panes } from './structures';
import { yard } from './sund';

/** A long round hull behind a needle nose. Slices are y, half width, top, waist, underside, roundness. */
const HULL = [
	[1, 0.006, 0.006, 0, -0.006, 1],
	[0.93, 0.012, 0.012, 0, -0.012, 1],
	[0.9, 0.024, 0.024, 0, -0.024, 1],
	[0.78, 0.05, 0.05, 0, -0.05, 1],
	[0.6, 0.072, 0.072, 0, -0.072, 1],
	[0.42, 0.078, 0.078, 0, -0.078, 1],
	[0.08, 0.078, 0.078, 0, -0.078, 1],
	[-0.04, 0.09, 0.09, 0, -0.09, 1],
	[-0.7, 0.094, 0.094, 0, -0.094, 1],
	[-0.86, 0.084, 0.084, 0, -0.084, 1],
	[-0.9, 0.072, 0.072, 0, -0.072, 1]
];
/** The engine at each wingtip. */
const TIP: [number, number] = [0.47, -0.045];

export const far_shore: ShipDesign = {
	id: 'far-shore',
	name: 'Far Shore',
	maker: 'corran',
	tier: 4,
	special: true,
	description:
		'An expedition ship with a ventral boat shed and an unusually long walk from the bridge to the engines.',
	model: {
		colors: {
			hull: [0.78, 0.76, 0.7],
			trim: [0.72, 0.73, 0.74],
			plating: [0.36, 0.36, 0.34],
			nozzles: [0.03, 0.03, 0.035],
			glass: [0.03, 0.06, 0.09],
			crates: [0.62, 0.08, 0.06],
			otherCrates: [0.4, 0.2, 0.45],
			windows: [1, 0.8, 0.45]
		},
		details: { engine: engineType('Drums') },
		build: ({ engine }) => {
			const k = yard();
			const { parts, box, link, station, battery, finish } = k;
			const hull = form(HULL);
			parts.push(...hull.body('hull'));

			// A silver needle on the nose, banded where it joins.
			parts.push(
				hull.patch('trim', [0.9, 1], [-180, 180], 0.002, { gloss: 0.8 }),
				hull.hoop('plating', [0.88, 0.9], 0.004),
				hull.hoop('crates', [0.4, 0.43], 0.004),
				hull.hoop('plating', [-0.05, 0.08], 0.003)
			);
			for (const y of [0.7, 0.55, 0.25, -0.2, -0.4, -0.6]) parts.push(hull.seam(y, [-90, 270]));
			parts.push(...hull.plates(276, [-0.85, 0.75], [12, 168], [16, 4], near));

			// Two rows of cabin windows down each side.
			for (const [ys, angles] of [
				[
					[0.12, 0.6],
					[14, 22]
				],
				[
					[0.12, 0.6],
					[-2, 6]
				],
				[
					[-0.7, -0.08],
					[8, 16]
				]
			] as const)
				parts.push(...hull.windows(ys[1] - ys[0] > 0.5 ? 18 : 22, [...ys], [...angles], MIRROR));

			// The bridge: a low canopy well back on the nose, sized for a crew of six.
			canopy(k, 0.66, 0.06, 0.05, 0.06, 0.022);
			parts.push(mast([0, 0.56, 0.08], 0.05));

			// The hangar roof: a raised block with a grid of doors.
			const roof = 0.094;
			box('hull', 0, -0.28, roof + 0.006, 0.12, 0.42, 0.04, 0.012);
			box('plating', 0, -0.28, roof + 0.027, 0.124, 0.43, 0.004);
			for (let row = 0; row < 3; row++)
				for (const x of [0.03]) {
					const y = -0.42 + row * 0.14;
					box('trim', x, y, roof + 0.03, 0.05, 0.12, 0.006, 0.002, true);
					box('plating', x, y, roof + 0.033, 0.04, 0.004, 0.004, 0, true);
				}
			parts.push(
				...panes(
					[0.061, -0.1, roof - 0.006],
					[0.061, -0.46, roof - 0.006],
					[0, 0, 0.018],
					[14, 2],
					{
						seed: 31,
						mirror: true
					}
				)
			);

			// The boat shed underneath, open, with a launch tucked inside.
			const keel = -0.094;
			box('hull', 0, -0.3, keel - 0.012, 0.13, 0.5, 0.04, 0.012);
			box('nozzles', 0, -0.3, keel - 0.033, 0.1, 0.42, 0.004);
			parts.push(
				block('windows', [0, -0.3, keel - 0.031], [0.09, 0.4, 0.002], { light: 'steady' }),
				...drum(
					[0, keel - 0.024],
					[
						[-0.14, 0.004],
						[-0.17, 0.016],
						[-0.36, 0.018],
						[-0.4, 0.012]
					],
					0.7
				).body('trim')
			);
			for (const y of [-0.52, -0.08]) box('plating', 0, y, keel - 0.03, 0.13, 0.012, 0.012);
			ribs(k, 'plating', 0.06, [-0.5, -0.1], keel - 0.02, 0.012, 0.006, 6, 0.004, true);

			// Wide swept wings, drooping a little, with an engine at each tip.
			parts.push(
				...dressed(
					{
						front: [
							[0.08, -0.16, -0.01],
							[0.28, -0.5, -0.03],
							[TIP[0] - 0.02, -0.72, TIP[1]]
						],
						back: [
							[0.08, -0.84, -0.01],
							[0.28, -0.85, -0.03],
							[TIP[0] - 0.02, -0.86, TIP[1]]
						],
						thick: [0.03, 0.012]
					},
					{ marked: 0.1, seed: 28 }
				)
			);
			const pod = drum(TIP, [
				[-0.48, 0.004],
				[-0.53, 0.024],
				[-0.6, 0.036],
				[-0.88, 0.038],
				[-0.94, 0.032]
			]);
			parts.push(
				...pod.body('hull'),
				pod.hoop('crates', [-0.62, -0.6], 0.004),
				pod.hoop('plating', [-0.84, -0.8], 0.004),
				pod.patch('trim', [-0.53, -0.48], [-180, 180], 0.002, { gloss: 0.8 }),
				...tailFin(0.1, {
					x: TIP[0],
					z: TIP[1] + 0.03,
					rear: -0.92,
					front: -0.66,
					sweep: 0.08,
					lean: 0.5,
					thick: 0.012,
					seed: 3
				})
			);

			// One tall fin over the stern.
			parts.push(
				...tailFin(0.24, { rear: -0.92, front: -0.5, z: 0.09, sweep: 0.16, thick: 0.024, seed: 91 })
			);

			// Fuel lines and an aerial along the spine.
			parts.push(
				beam('plating', [0.03, 0.4, 0.074], [0.03, -0.05, 0.088], 0.005, 0.005, nearBoth),
				beam('plating', [0.05, -0.5, 0.075], [0.2, -0.62, -0.02], 0.006, 0.006, nearBoth)
			);
			link([0.09, -0.86, 0], [TIP[0] - 0.03, -0.9, TIP[1]], 0.008, 'plating');

			battery(0.03, 0.82, -0.03, 0.008);
			station(0.05, 0.3, 0.07, 0.022);
			station(0.24, -0.6, -0.005, 0.022);
			return finish(
				engine,
				[
					[0, -0.88, 0, 0.068],
					[TIP[0], -0.92, TIP[1], 0.03]
				],
				[
					[0.06, 0.62, -0.04, 0.01],
					[TIP[0], -0.52, TIP[1], 0.008, true]
				],
				[TIP[0], -0.7, TIP[1] + 0.03]
			);
		}
	}
};
