import { dressed, drum, form, near, nearBoth } from './hullForms';
import { clutter, ribs } from './kitParts';
import { engineType, mast, MIRROR, type ShipDesign } from './shipParts';
import { beam, chain } from './solidParts';
import { yard } from './sund';

/** A fat, rounded hull with a bulbous bow. Slices are y, half width, top, waist, underside, roundness. */
const HULL = [
	[1, 0.07, 0.03, -0.01, -0.06, 0.9],
	[0.94, 0.18, 0.11, 0, -0.13, 0.86],
	[0.78, 0.27, 0.18, 0, -0.19, 0.82],
	[0.45, 0.31, 0.21, 0, -0.2, 0.8],
	[0.0, 0.3, 0.2, 0, -0.2, 0.8],
	[-0.4, 0.27, 0.18, 0, -0.18, 0.8],
	[-0.68, 0.21, 0.145, 0, -0.145, 0.8],
	[-0.8, 0.17, 0.12, 0, -0.12, 0.8]
];

export const hazard_pay: ShipDesign = {
	id: 'hazard-pay',
	name: 'Hazard Pay',
	maker: 'hallam',
	tier: 5,
	special: true,
	description:
		'Bright yard stripes once warned workers away from the pressure cells. Now the colors advertise the towing company.',
	model: {
		colors: {
			hull: [0.86, 0.64, 0.08],
			trim: [0.6, 0.6, 0.58],
			plating: [0.05, 0.05, 0.055],
			nozzles: [0.025, 0.025, 0.03],
			glass: [0.02, 0.03, 0.04],
			crates: [0.72, 0.16, 0.05],
			otherCrates: [0.3, 0.3, 0.32],
			windows: [1, 0.85, 0.5]
		},
		details: { engine: engineType('Drums') },
		build: ({ engine }) => {
			const k = yard();
			const { parts, box, link, station, battery, finish } = k;
			const hull = form(HULL);
			parts.push(...hull.body('hull'));

			// Checks over the bow.
			const [rows, columns] = [7, 8];
			for (let r = 0; r < rows; r++)
				for (let c = 0; c < columns; c++) {
					if ((r + c) % 2) continue;
					const [y, angle] = [0.5 + r * 0.055, 28 + c * 15.5];
					parts.push(hull.patch('plating', [y, y + 0.055], [angle, angle + 15.5], 0.004));
				}
			// Chevrons down the flanks, meeting on the back.
			for (let s = 0; s < 6; s++) {
				const start = 0.38 - s * 0.19;
				for (let j = 0; j < 11; j++) {
					const angle = -84 + j * 16;
					const y = start - j * 0.016;
					if (y < -0.76) continue;
					parts.push(
						hull.patch('plating', [y - 0.042, y + 0.042], [angle, angle + 16.4], 0.004, MIRROR)
					);
				}
			}

			// A dark slit of a windscreen across the bow, and rows of small ports behind it.
			parts.push(
				hull.patch('nozzles', [0.86, 0.905], [20, 160], 0.006),
				hull.patch('glass', [0.868, 0.897], [24, 156], 0.008, { gloss: 1 }),
				...hull.windows(16, [0.45, 0.8], [8, 16], MIRROR),
				...hull.windows(12, [-0.3, 0.2], [-12, -4], MIRROR)
			);

			// One tall fin, off to one side, and a stub below the other.
			parts.push(
				...dressed(
					{
						front: [
							[-0.11, -0.3, 0.16],
							[-0.2, -0.52, 0.34],
							[-0.24, -0.66, 0.44]
						],
						back: [
							[-0.11, -0.72, 0.13],
							[-0.2, -0.78, 0.34],
							[-0.24, -0.82, 0.44]
						],
						thick: [0.03, 0.012],
						mirror: false
					},
					{ marked: 0.18, seed: 4, flap: null, color: 'plating' }
				),
				...dressed(
					{
						front: [
							[0.2, -0.36, -0.12],
							[0.32, -0.56, -0.22],
							[0.36, -0.7, -0.27]
						],
						back: [
							[0.2, -0.72, -0.12],
							[0.32, -0.78, -0.22],
							[0.36, -0.82, -0.27]
						],
						thick: [0.026, 0.01],
						mirror: false
					},
					{ marked: 0.2, seed: 6, flap: null, color: 'hull' }
				)
			);

			// Drive pods on short pylons either side.
			const pod = drum(
				[0.34, -0.02],
				[
					[-0.2, 0.01],
					[-0.26, 0.06],
					[-0.34, 0.08],
					[-0.74, 0.08],
					[-0.82, 0.07]
				]
			);
			parts.push(
				...pod.body('hull'),
				pod.hoop('plating', [-0.5, -0.42], 0.006),
				pod.hoop('plating', [-0.66, -0.6], 0.006),
				...pod.louvre(5, [-0.4, -0.28], [70, 110], MIRROR),
				beam('plating', [0.24, -0.4, 0], [0.3, -0.48, -0.01], 0.04, 0.03, MIRROR, 0.4),
				beam('plating', [0.22, -0.66, 0], [0.3, -0.66, -0.01], 0.03, 0.03, MIRROR, 0.4)
			);

			// The tow gear: a winch, a boom and a hook hanging under the stern.
			box('plating', 0, -0.62, -0.17, 0.16, 0.16, 0.04, 0.01);
			parts.push(
				...drum(
					[0, -0.2],
					[
						[-0.56, 0.01],
						[-0.57, 0.04],
						[-0.69, 0.04],
						[-0.7, 0.01]
					]
				)
					.body('trim')
					.map((part) => ({ ...part, mirror: false })),
				beam('plating', [0.05, -0.62, -0.2], [0.03, -0.96, -0.24], 0.012, 0.01, MIRROR),
				beam('trim', [0, -0.9, -0.23], [0, -0.96, -0.24], 0.02, 0.02),
				...chain([0, -0.63, -0.24], [0, -0.96, -0.3], 0.02, 0.008, near),
				beam('crates', [0, -0.96, -0.3], [0, -0.97, -0.36], 0.016, 0.006)
			);
			ribs(k, 'plating', 0, [-0.5, 0.6], -0.2, 0.22, 0.012, 9, 0.01);

			// Plant on the back, and a mast.
			clutter(k, 386, [0.02, 0.12], [-0.4, 0.3], 0.205, 0.022, 20, 1);
			parts.push(mast([0.05, 0.1, 0.21], 0.1), mast([-0.07, 0.25, 0.21], 0.06));
			link([0.1, 0.0, 0.19], [0.1, -0.4, 0.17], 0.008, 'trim');

			battery(0.1, 0.97, -0.05, 0.012);
			station(0.16, 0.3, 0.18, 0.03);
			station(0.16, -0.25, 0.16, 0.03);
			parts.push(beam('plating', [0, -0.8, 0], [0, -0.84, 0], 0.13, 0.12, nearBoth));
			return finish(
				engine,
				[
					[0, -0.84, 0.02, 0.09],
					[0.34, -0.84, -0.02, 0.06]
				],
				[[0.16, 0.86, -0.1, 0.016]],
				[0.36, -0.3, 0]
			);
		}
	}
};
