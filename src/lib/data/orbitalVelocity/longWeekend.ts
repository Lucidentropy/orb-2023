import { form, near, nearBoth, steps } from './hullForms';
import { clutter } from './kitParts';
import { block, engineType, mast, MIRROR, type ShipDesign } from './shipParts';
import { sheet, type Paint, type Point } from './solidParts';
import type { Kit } from './kitParts';
import { yard } from './sund';

const tau = 2 * Math.PI;

// A ribbed cupola with a continuous sill, individual panes and a lantern cap.
// Keep the shell at distance, omit the raised glazing bars and window frames.
function dome(
	{ parts }: Kit,
	x: number,
	y: number,
	z: number,
	r: number,
	height: number,
	glass: Paint,
	small = false
) {
	const mirror = x !== 0,
		count = small ? 12 : 32;
	const point = (t: number, s: number, lift = 0): Point => [
		x + (r + lift) * Math.cos(t) * Math.cos(s),
		y + (r + lift) * Math.cos(t) * Math.sin(s),
		z + (height + lift) * Math.sin(t)
	];
	const loop = (t: number, lift = 0) => steps(count).map((s) => point(t, s * tau, lift));
	parts.push({
		color: glass,
		mirror,
		gloss: 1,
		skin: steps(small ? 5 : 12).map((t) => loop(t * 1.57))
	});
	for (const [t, color] of [
		[0, 'plating'],
		[0.54, 'trim'],
		[1.09, 'hull']
	] as const) {
		const lip = r * (t ? 0.018 : 0.055);
		parts.push({
			color,
			mirror,
			closeUp: small || t !== 0,
			skin: [loop(t - 0.065), loop(t - 0.036, lip), loop(t + 0.022, lip), loop(t + 0.033)]
		});
	}
	for (let i = 0; i < (small ? 6 : 16); i++) {
		const a = (tau * i) / (small ? 6 : 16);
		parts.push({
			color: 'trim',
			mirror,
			closeUp: true,
			skin: steps(small ? 4 : 10).map((t) => [
				point(t * 1.49, a - 0.021),
				point(t * 1.49, a, 0.025 * r),
				point(t * 1.49, a + 0.021)
			])
		});
	}
	if (!small)
		parts.push({
			color: 'plating',
			mirror,
			skin: [loop(1.39), loop(1.43, 0.008), loop(1.57, 0.008)]
		});
}

/** A long flat board, pointed at the bow and blunt at the stern. Slices are y, half width, top, waist, underside, roundness. */
const BOARD = [
	[1, 0.012, -0.002, -0.012, -0.022, 0.5],
	[0.9, 0.05, 0.02, -0.004, -0.032, 0.42],
	[0.6, 0.12, 0.048, 0, -0.045, 0.36],
	[0.2, 0.19, 0.068, 0, -0.054, 0.32],
	[-0.3, 0.245, 0.082, 0, -0.06, 0.3],
	[-0.75, 0.262, 0.086, 0, -0.062, 0.3],
	[-0.9, 0.255, 0.084, 0, -0.06, 0.3],
	[-0.94, 0.24, 0.076, 0, -0.054, 0.3]
];

export const long_weekend: ShipDesign = {
	id: 'long-weekend',
	name: 'Long Weekend',
	maker: 'vey',
	tier: 3,
	special: true,
	description:
		'A fast cartography tender. The observation blister has a better view than the flight deck.',
	model: {
		colors: {
			hull: [0.8, 0.8, 0.78],
			trim: [0.66, 0.66, 0.64],
			plating: [0.2, 0.21, 0.22],
			nozzles: [0.03, 0.032, 0.036],
			glass: [0.04, 0.07, 0.09],
			crates: [0.72, 0.42, 0.1],
			otherCrates: [0.3, 0.32, 0.3],
			windows: [1, 0.86, 0.6]
		},
		details: { engine: engineType('Drums') },
		build: ({ engine }) => {
			const k = yard();
			const { parts, box, station, battery, grille, finish } = k;
			const hull = form(BOARD);
			parts.push(...hull.body('hull'));

			// The channel down each side, with a lip over it and the crew's windows inside.
			parts.push(
				hull.patch('plating', [-0.92, 0.86], [-14, 6], 0.003, MIRROR),
				hull.plate('trim', [-0.9, 0.84], [7, 12], 0.007, MIRROR),
				hull.plate('trim', [-0.9, 0.8], [-20, -15], 0.006, MIRROR),
				...hull.windows(12, [0.18, 0.62], [-6, 1], MIRROR),
				...hull.works(57, 26, [-0.88, -0.1], [-12, 4], 0.016, nearBoth)
			);

			// A raised strip along the top, with hatches, vents and seams across.
			parts.push(
				hull.plate('trim', [-0.88, 0.58], [84, 96], 0.01),
				...hull.louvre(7, [-0.86, -0.7], [70, 110]),
				...hull.plates(83, [-0.68, 0.5], [30, 78], [9, 2], nearBoth)
			);
			for (let i = 0; i < 10; i++) parts.push(hull.seam(-0.82 + i * 0.16, [-20, 200]));
			for (const y of [-0.16, 0.12, 0.38])
				parts.push(hull.plate('plating', [y, y + 0.05], [86, 94], 0.016, near));

			// The flight deck: a small windscreen near the bow, in four panes.
			parts.push(hull.patch('plating', [0.66, 0.76], [48, 132], 0.004));
			for (let i = 0; i < 4; i++) {
				const [a, b] = [56 + i * 17.5, 70 + i * 17.5];
				parts.push(hull.patch('glass', [0.675, 0.745], [a, b], 0.007, { gloss: 1 }));
			}

			// The blister, where somebody is always sitting.
			const top = hull.on(-0.56, 90)[2];
			dome(k, 0, -0.56, top + 0.002, 0.055, 0.05, 'glass');
			box('plating', 0, -0.56, top - 0.002, 0.13, 0.13, 0.014, 0.004);

			// The bomb bay: doors hanging open, and the next bomb waiting on its rack.
			const belly = hull.on(-0.2, -90)[2];
			parts.push(hull.patch('nozzles', [-0.38, -0.02], [-118, -62], 0.004));
			for (const x of [0.065])
				parts.push(
					sheet(
						'hull',
						[
							[x, -0.36, belly - 0.004],
							[x + 0.03, -0.36, belly - 0.06],
							[x + 0.03, -0.04, belly - 0.06],
							[x, -0.04, belly - 0.004]
						],
						0.006,
						MIRROR
					)
				);
			box('trim', 0, -0.2, belly - 0.012, 0.03, 0.26, 0.012, 0.003);
			box('plating', 0, -0.2, belly - 0.045, 0.06, 0.1, 0.05, 0.01);
			box('nozzles', 0.031, -0.2, belly - 0.04, 0.002, 0.03, 0.016);
			parts.push(
				block('windows', [0.033, -0.2, belly - 0.04], [0.003, 0.022, 0.01], {
					...MIRROR,
					light: 'steady'
				})
			);
			for (const y of [-0.27, -0.13]) box('trim', 0, y, belly - 0.028, 0.012, 0.012, 0.036);

			// The stern: a flat face with two drives and the exhaust grille between them.
			const stern = -0.94;
			box('plating', 0, stern - 0.004, 0.012, 0.46, 0.012, 0.11, 0.01);
			grille(0, -0.9, 0.088, 0.1, 0.07);
			box('trim', 0, stern - 0.008, 0.014, 0.1, 0.01, 0.07, 0.004);
			for (let i = 0; i < 5; i++)
				box('nozzles', 0, stern - 0.012, -0.012 + i * 0.013, 0.09, 0.004, 0.005);
			clutter(k, 77, [0.04, 0.2], [-0.92, -0.64], 0.084, 0.014, 12, 1);
			parts.push(mast([0.06, -0.78, 0.082], 0.06), mast([-0.09, -0.72, 0.084], 0.035));

			battery(0.05, 0.9, -0.012, 0.009);
			station(0.15, -0.3, 0.07, 0.024);
			return finish(
				engine,
				[[0.13, -0.93, 0.012, 0.05]],
				[[0.1, 0.62, -0.03, 0.012]],
				[0.24, -0.86, 0]
			);
		}
	}
};
