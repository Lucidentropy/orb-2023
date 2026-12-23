import { design as catalogDesign } from './catalogKit';
import { LIT } from './hullForms';
import { belly, clutter, portholes, ribs } from './kitParts';
import { framesOf, platedHull, smoothed } from './platedHull';
import { block, mast, MIRROR, slab, type ShipDesign } from './shipParts';
import { beam, fineBoth, solid, type Point } from './solidParts';
import { house, husk, prism, sectionAt, truss, type Section } from './structures';

/** One jaw: tall and arched, cut back above a chin that reaches ahead of the rest. */
const JAW: Section[] = smoothed([
	[0.95, 0.105, 0.165, -0.165, -0.105],
	[0.87, 0.09, 0.205, -0.185, -0.035],
	[0.74, 0.08, 0.235, -0.185, 0.045],
	[0.54, 0.075, 0.245, -0.165, 0.105],
	[0.3, 0.075, 0.225, -0.135, 0.135],
	[0.08, 0.065, 0.185, -0.105, 0.135],
	[-0.14, 0.05, 0.155, -0.09, 0.115]
]);

/** The painted shell over the top of a jaw, from the brow back. */
const SHELL: Section[] = smoothed([
	[0.88, 0.1, 0.205, -0.07, -0.025],
	[0.74, 0.088, 0.245, -0.03, 0.057],
	[0.54, 0.083, 0.256, 0.0, 0.118],
	[0.3, 0.083, 0.236, 0.025, 0.148],
	[0.14, 0.078, 0.206, 0.04, 0.149]
]);

/** The gun gallery on a jaw's outer side. */
const GALLERY: Section[] = [
	[0.86, 0.2, 0.255, -0.12, -0.05],
	[0.8, 0.2, 0.315, -0.135, -0.03],
	[0.46, 0.2, 0.33, -0.13, -0.015],
	[0.36, 0.19, 0.25, -0.115, -0.03]
];

/** The drive block, as y, half width, half height and middle height. */
const STERN = [
	[-0.36, 0.13, 0.085, 0.015],
	[-0.46, 0.2, 0.12, 0.01],
	[-0.8, 0.215, 0.125, 0.01],
	[-0.9, 0.17, 0.1, 0.01]
];

const base = catalogDesign(
	'nutcracker',
	'Nutcracker',
	'corran',
	6,
	'Drums',
	'Eight guns in two jaws, and a crew that would like you to stop asking whether they close. They don’t. They have never needed to.',
	(k, e, length) => {
		const { parts, box, link, grille, battery, station, finish } = k;
		const pane = 1.6 / length;

		// The jaws, with a dark frame inside and the painted shell over the top.
		const jaw = platedHull(JAW, 0.3);
		const shell = platedHull(SHELL, 0.42);
		parts.push(
			...jaw.body('plating'),
			...shell.body('hull'),
			...jaw.tiles(311, [-0.12, 0.84], { 3: 2, 4: 1, 5: 1, 6: 2, 8: 1, 9: 2 }, 'plating', 0.05),
			...shell.tiles(
				313,
				[0.15, 0.86],
				{ 0: 3, 1: 1, 2: 1, 3: 2, 9: 1, 10: 1, 11: 1 },
				'hull',
				0.047
			)
		);
		// Heavier joints split the shell into lengths, with a conduit along each shoulder.
		for (const y of [0.29, 0.43, 0.58, 0.72])
			parts.push(
				shell.band('plating', [y - 0.004, y + 0.004], 0.0045),
				shell.band('trim', [y + 0.006, y + 0.0085], 0.0035, { closeUp: true })
			);
		for (const face of [2, 10])
			for (let i = 0; i < 12; i++) {
				const [a, b] = [0.17 + i * 0.055, 0.225 + i * 0.055];
				parts.push(
					beam(
						'trim',
						shell.spot(a, face, 0.5, 0.005),
						shell.spot(b, face, 0.5, 0.005),
						0.002,
						0.002,
						fineBoth
					),
					shell.plate('plating', [a - 0.003, a + 0.003], face, [0.3, 0.7], 0.008, fineBoth)
				);
			}
		// The open mouth of each jaw: a dark recess under the brow, with lit works inside.
		for (const [i, y] of [0.9, 0.84, 0.78].entries()) {
			const [, left, right, low, high] = sectionAt(JAW, y);
			box(
				'nozzles',
				(left + right) / 2,
				y + 0.02,
				(low + high) / 2,
				right - left + 0.004,
				0.018,
				0.05
			);
			box('trim', (left + right) / 2, y, high + 0.004, (right - left) * 0.6, 0.012, 0.012, 0.003);
			parts.push(
				block('windows', [left - 0.002, y - 0.02, low + 0.05 + i * 0.012], [0.003, 0.03, 0.008], {
					...MIRROR,
					...LIT
				})
			);
		}
		// The chins, each a wedge with a blade along its lower edge.
		parts.push(
			slab(
				'trim',
				[
					[0.985, -0.158],
					[0.93, -0.125],
					[0.72, -0.175],
					[0.74, -0.198],
					[0.93, -0.182]
				],
				0.135,
				0.03,
				MIRROR
			),
			...[0.625, 0.67, 0.735, 0.78].flatMap((y) =>
				[0.12, 0.52].map((l) => shell.plate('faction', [y, y + 0.041], 0, [l, l + 0.36], 0.0055))
			)
		);
		// The inner walls face each other across the gap, so they carry rails, ducts and lights.
		for (const [z, r] of [
			[-0.09, 0.008],
			[-0.045, 0.006],
			[0.0, 0.008]
		])
			parts.push(beam('trim', [0.072, 0.76, z - 0.02], [0.062, 0.1, z], r, r, MIRROR));
		ribs(k, 'nozzles', 0.076, [0.1, 0.72], -0.05, 0.014, 0.13, 15, 0.012);
		ribs(k, 'trim', 0.076, [0.08, 0.74], -0.05, 0.01, 0.12, 46, 0.003, true);
		for (const z of [0.022, 0.032]) portholes(k, 0.066, [0.12, 0.7], z, 58, 0.005);
		for (const z of [-0.105, -0.075, -0.06, -0.025, -0.012])
			parts.push(beam('plating', [0.07, 0.74, z - 0.02], [0.06, 0.1, z], 0.0025, 0.0025, fineBoth));

		// Gun galleries: a long housing outside each jaw under a comb of cooling fins.
		const gallery = platedHull(GALLERY, 0.4);
		parts.push(
			...gallery.body('hull'),
			...gallery.tiles(
				317,
				[0.37, 0.47],
				{ 0: 2, 1: 1, 2: 1, 3: 2, 4: 1, 5: 1, 6: 2 },
				'hull',
				0.022
			),
			...gallery.tiles(331, [0.81, 0.855], { 0: 2, 1: 1, 2: 1, 3: 2, 4: 1, 5: 1 }, 'hull', 0.022)
		);
		// Thin fins stand between the thick ones.
		for (let i = 0; i < 18; i++) {
			const y = 0.475 + i * 0.0185;
			parts.push(
				gallery.band(i % 3 ? 'plating' : 'nozzles', [y, y + 0.005], 0.008, { closeUp: true })
			);
		}
		for (let i = 0; i < 7; i++) {
			const y = 0.49 + i * 0.05;
			const [, , right, low, high] = sectionAt(GALLERY, y);
			parts.push(
				...husk(
					i % 3 === 1 ? 'trim' : 'plating',
					[
						[y + 0.014, 0.21, right + 0.004, low - 0.006, high + 0.006],
						[y - 0.012, 0.21, right + 0.022, low - 0.012, high + 0.016]
					],
					{ cut: 0.45 }
				)
			);
		}
		for (const z of [-0.03, -0.018, -0.006]) portholes(k, 0.232, [0.2, 0.34], z, 18, 0.005);

		// Smaller tanks behind the galleries, where the ship narrows.
		parts.push(
			...prism(
				'hull',
				[
					[0.12, 0.018, 0.022, -0.05],
					[0.07, 0.036, 0.04, -0.05],
					[-0.13, 0.036, 0.04, -0.05],
					[-0.18, 0.022, 0.026, -0.05]
				],
				{ x: 0.222, cut: 0.6 }
			),
			...[0.04, -0.03, -0.1].map((y) =>
				block('trim', [0.222, y, -0.05], [0.078, 0.012, 0.086], { ...MIRROR, bevel: 0.022 })
			)
		);
		const tank = platedHull(
			framesOf(
				[
					[0.07, 0.036, 0.04, -0.05],
					[-0.13, 0.036, 0.04, -0.05]
				],
				0.222
			),
			0.6
		);
		parts.push(
			...tank.tiles(337, [-0.128, 0.068], { 0: 1, 1: 1, 2: 1, 3: 1, 4: 1, 5: 1 }, 'hull', 0.02)
		);
		for (const y of [0.05, -0.1]) link([0.15, y, -0.02], [0.215, y, -0.045], 0.014, 'plating');

		// The neck runs forward between the jaws and stops well short of their tips.
		parts.push(
			...prism('plating', [
				[0.2, 0.026, 0.03, 0.0],
				[0.13, 0.055, 0.06, 0.005],
				[-0.1, 0.075, 0.09, 0.015],
				[-0.4, 0.12, 0.095, 0.015]
			]),
			...prism('hull', [
				[0.1, 0.03, 0.02, 0.07],
				[0.04, 0.05, 0.03, 0.09],
				[-0.36, 0.075, 0.035, 0.1],
				[-0.44, 0.06, 0.025, 0.1]
			])
		);
		const neck = platedHull(
			framesOf([
				[0.04, 0.05, 0.03, 0.09],
				[-0.36, 0.075, 0.035, 0.1]
			]),
			0.32,
			false
		);
		const over = { 0: 4, 1: 1, 2: 1, 3: 1, 9: 1, 10: 1, 11: 1 };
		parts.push(...neck.tiles(347, [-0.35, 0.035], over, 'hull', 0.042));
		// Shoulder plates overlap from the jaws onto the drive block.
		const shoulder = platedHull(
			smoothed([
				[0.02, 0.1, 0.17, 0.02, 0.135],
				[-0.08, 0.09, 0.2, 0.0, 0.142],
				[-0.26, 0.09, 0.205, -0.01, 0.13],
				[-0.38, 0.1, 0.18, 0.0, 0.11]
			]),
			0.45
		);
		parts.push(
			...shoulder.body('hull'),
			...shoulder.tiles(
				349,
				[-0.37, 0.01],
				{ 1: 1, 2: 1, 3: 3, 4: 1, 9: 2, 10: 1, 11: 1 },
				'hull',
				0.042
			)
		);
		// Pale armor along their crests, in short lengths.
		for (let i = 0; i < 11; i++) {
			const y = -0.32 + i * 0.0275;
			parts.push(
				shoulder.plate('trim', [y, y + 0.024], 0, [0.04, 0.96], 0.008),
				shoulder.plate('plating', [y + 0.007, y + 0.017], 0, [0.3, 0.7], 0.0095, fineBoth)
			);
		}
		truss(k, 0.17, [-0.42, -0.14], -0.045, [0.022, 0.03], 5, 0.007);

		// The drive block, plated in belts with radiators let into its back.
		const stern = platedHull(framesOf(STERN), 0.4, false);
		const belt = platedHull(
			smoothed(
				framesOf([
					[-0.44, 0.19, 0.06, 0.082],
					[-0.52, 0.212, 0.064, 0.086],
					[-0.68, 0.216, 0.064, 0.086],
					[-0.72, 0.2, 0.056, 0.082]
				])
			),
			0.5,
			false
		);
		const apron = platedHull(
			framesOf([
				[-0.76, 0.21, 0.09, 0.05],
				[-0.84, 0.2, 0.086, 0.048],
				[-0.88, 0.18, 0.07, 0.045]
			]),
			0.5,
			false
		);
		const around = { 0: 7, 1: 1, 2: 1, 3: 2, 9: 2, 10: 1, 11: 1 };
		const under = { 3: 3, 4: 2, 5: 2, 6: 6, 7: 2, 8: 2, 9: 3 };
		parts.push(
			...stern.body('plating'),
			...belt.body('hull'),
			...apron.body('hull'),
			...stern.tiles(353, [-0.89, -0.38], under, 'plating', 0.055),
			...belt.tiles(359, [-0.71, -0.45], around, 'hull', 0.043),
			...apron.tiles(367, [-0.87, -0.77], around, 'hull', 0.04),
			belt.band('plating', [-0.582, -0.576], 0.004),
			belt.band('trim', [-0.574, -0.5715], 0.003, { closeUp: true })
		);
		grille(0.09, -0.6, 0.152, 0.1, 0.12);
		for (const z of [0.066, 0.054, 0.042]) portholes(k, 0.2185, [-0.68, -0.52], z, 22, 0.005);
		// Outrigger drives on short pylons, low on each side.
		parts.push(
			...prism(
				'hull',
				[
					[-0.4, 0.02, 0.026, -0.035],
					[-0.46, 0.036, 0.046, -0.035],
					[-0.74, 0.038, 0.05, -0.035],
					[-0.79, 0.032, 0.042, -0.035]
				],
				{ x: 0.295, cut: 0.5 }
			),
			...prism(
				'plating',
				[
					[-0.5, 0.04, 0.052, -0.035],
					[-0.53, 0.042, 0.054, -0.035],
					[-0.66, 0.042, 0.054, -0.035],
					[-0.69, 0.04, 0.052, -0.035]
				],
				{ x: 0.295, cut: 0.5 }
			)
		);
		const drum = platedHull(
			framesOf(
				[
					[-0.46, 0.036, 0.046, -0.035],
					[-0.74, 0.038, 0.05, -0.035]
				],
				0.295
			),
			0.5
		);
		const sides = { 0: 2, 1: 1, 2: 1, 3: 2, 4: 1, 5: 1, 9: 1, 10: 1, 11: 1 };
		parts.push(
			...drum.tiles(373, [-0.498, -0.462], sides, 'hull', 0.018),
			...drum.tiles(379, [-0.738, -0.692], sides, 'hull', 0.02)
		);
		ribs(k, 'nozzles', 0.295, [-0.67, -0.51], -0.035, 0.086, 0.11, 16, 0.003, true);
		ribs(k, 'trim', 0.295, [-0.66, -0.52], -0.035, 0.088, 0.112, 5, 0.008, true);
		box('faction', 0.295, -0.72, 0.012, 0.05, 0.03, 0.012, 0.003);
		for (const y of [-0.52, -0.68]) box('plating', 0.24, y, -0.025, 0.09, 0.05, 0.045, 0.01);

		// The bridge stands on the shoulders, and a sensor tower on the stern.
		house(k, -0.16, 0.13, [0.13, 0.17, 0.06], 3, pane, { seed: 23, color: 'plating' });
		const foot: Point[] = [
			[-0.022, -0.84, 0.13],
			[0.022, -0.84, 0.13],
			[0.022, -0.74, 0.13],
			[-0.022, -0.74, 0.13]
		];
		const head: Point[] = [
			[-0.014, -0.86, 0.235],
			[0.014, -0.86, 0.235],
			[0.014, -0.8, 0.235],
			[-0.014, -0.8, 0.235]
		];
		parts.push(
			solid('plating', foot, head),
			...prism(
				'hull',
				[
					[-0.77, 0.018, 0.014, 0.24],
					[-0.81, 0.034, 0.022, 0.244],
					[-0.89, 0.03, 0.02, 0.246]
				],
				{ cut: 0.5 }
			),
			// Two swept receivers, like a pair of ears.
			solid(
				'plating',
				[
					[0.03, -0.88, 0.236],
					[0.03, -0.8, 0.236],
					[0.115, -0.75, 0.262],
					[0.115, -0.79, 0.262]
				],
				[
					[0.03, -0.88, 0.248],
					[0.03, -0.8, 0.248],
					[0.115, -0.75, 0.268],
					[0.115, -0.79, 0.268]
				],
				MIRROR
			),
			beam('trim', [0.115, -0.72, 0.265], [0.115, -0.82, 0.265], 0.007, 0.005, MIRROR),
			mast([0, -0.84, 0.262], 0.06),
			mast([0.05, -0.27, 0.185], 0.07, MIRROR)
		);

		// Aerials reach out of the jaws, past the chins.
		parts.push(beam('trim', [0.1, 0.86, -0.07], [0.1, 0.995, -0.085], 0.004, 0.002, fineBoth));

		clutter(k, 211, [0.01, 0.045], [-0.02, 0.08], 0.115, 0.012, 8);
		clutter(k, 223, [0.02, 0.17], [-0.86, -0.78], 0.135, 0.012, 14);
		clutter(k, 227, [0.1, 0.2], [0.14, 0.7], -0.16, 0.014, 16, -1);
		// Smaller machinery and pipe runs, to the same scale as the bridge.
		clutter(k, 383, [0.02, 0.17], [-0.7, -0.45], 0.151, 0.006, 40);
		clutter(k, 389, [0.02, 0.15], [-0.87, -0.77], 0.135, 0.005, 24);
		clutter(k, 397, [0.005, 0.045], [-0.42, -0.34], 0.136, 0.006, 14);
		for (const [x, z] of [
			[0.175, 0.15],
			[0.182, 0.148],
			[0.03, 0.152]
		])
			parts.push(beam('trim', [x, -0.7, z], [x, -0.46, z], 0.002, 0.002, fineBoth));
		belly(k, [-0.82, 0.04], 0.12, -0.075, 0.05, 229);

		// Two guns in each chin and two in the front of each gallery.
		battery(0.118, 0.985, -0.14, 0.008);
		battery(0.152, 0.985, -0.14, 0.008);
		battery(0.236, 0.895, -0.07, 0.009);
		battery(0.236, 0.895, -0.1, 0.009);
		station(0.165, 0.42, 0.155, 0.024);
		station(0.155, 0.2, 0.176, 0.022);
		station(0, -0.5, 0.176, 0.024);
		station(0, -0.68, 0.176, 0.024);
		const shape = finish(
			e,
			[
				[0.1, -0.9, 0.035, 0.058],
				[0.1, -0.9, -0.062, 0.03],
				[0, -0.9, -0.02, 0.034],
				[0.295, -0.79, -0.035, 0.032]
			],
			[
				[0.18, 0.9, -0.16, 0.009],
				[0.335, 0.62, -0.07, 0.009, true],
				[0.335, -0.6, -0.035, 0.009, true]
			],
			[0.335, -0.45, -0.035]
		);
		return { ...shape, panels: 1.5 };
	}
);

export const NUTCRACKER: ShipDesign = {
	...base,
	model: {
		...base.model,
		finish: 1,
		colors: {
			...base.model.colors,
			hull: [0.13, 0.215, 0.175],
			plating: [0.12, 0.13, 0.135],
			trim: [0.36, 0.39, 0.38],
			windows: [1, 0.84, 0.55]
		}
	}
};
