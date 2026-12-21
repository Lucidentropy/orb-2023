import type { ModelPart } from '$lib/types/orbitalVelocity';
import { dressed, form, near, tailFin } from './hullForms';
import { ribs } from './kitParts';
import { block, engineType, MIRROR, type ShipDesign } from './shipParts';
import { beam } from './solidParts';
import { yard } from './sund';

/** The cabin: a fat tube whose nose slopes down to a blunt beak. Slices are y, half width, top, waist, underside, roundness. */
const CABIN = [
	[1, 0.12, -0.04, -0.09, -0.14, 0.62],
	[0.97, 0.165, 0.0, -0.07, -0.175, 0.68],
	[0.9, 0.19, 0.05, -0.05, -0.192, 0.76],
	[0.75, 0.2, 0.11, -0.02, -0.2, 0.84],
	[0.55, 0.205, 0.165, 0, -0.2, 0.88],
	[0.35, 0.205, 0.195, 0, -0.2, 0.9],
	[0.13, 0.2, 0.196, 0, -0.196, 0.9]
];
/** The drive section behind the waist, a little fatter, ending in one big nozzle. */
const DRIVE = [
	[0.1, 0.196, 0.196, 0, -0.196, 1],
	[0.06, 0.222, 0.222, 0, -0.222, 1],
	[-0.7, 0.232, 0.232, 0, -0.232, 1],
	[-0.86, 0.226, 0.226, 0, -0.226, 1],
	[-0.93, 0.205, 0.205, 0, -0.205, 1]
];

export const hall_pass: ShipDesign = {
	id: 'hall-pass',
	name: 'Hall Pass',
	maker: 'sund',
	tier: 3,
	special: true,
	description:
		'School crews practice docking in these. The red stripe marks the section the instructor can take home separately.',
	model: {
		colors: {
			hull: [0.8, 0.8, 0.77],
			trim: [0.6, 0.61, 0.6],
			plating: [0.34, 0.35, 0.36],
			nozzles: [0.03, 0.033, 0.04],
			glass: [0.015, 0.02, 0.03],
			crates: [0.6, 0.06, 0.03],
			otherCrates: [0.9, 0.62, 0.12],
			windows: [1, 0.78, 0.38]
		},
		details: { engine: engineType('Drums') },
		build: ({ engine }) => {
			const k = yard();
			const { parts, box, station, battery, finish } = k;
			const cabin = form(CABIN);
			const drive = form(DRIVE);
			parts.push(...cabin.body('hull'), ...drive.body('hull', { back: 0.84, depth: 0.1 }));

			// The visor: one narrow slit of dark glass wrapped around the nose, in small panes.
			const [low, high] = [0.835, 0.9];
			parts.push(
				cabin.patch('plating', [low - 0.016, high + 0.012], [-8, 188], 0.004),
				cabin.patch('glass', [low, high], [-4, 184], 0.007, { gloss: 1 })
			);
			for (let i = 0; i <= 4; i++) {
				const angle = 32 + i * 29;
				parts.push(
					cabin.plate(
						'plating',
						[low - 0.004, high + 0.004],
						[angle - 0.7, angle + 0.7],
						0.01,
						near
					)
				);
			}
			// A hood over the visor, and the lamps on the beak below it.
			parts.push(cabin.plate('hull', [high + 0.008, high + 0.028], [8, 172], 0.012));
			for (const x of [0.03, 0.068]) {
				const at = cabin.on(0.985, x === 0.03 ? -70 : -48, -0.004);
				parts.push(
					block('plating', [x, at[1] + 0.006, -0.105], [0.03, 0.012, 0.03], {
						...MIRROR,
						round: true
					}),
					block('windows', [x, at[1] + 0.012, -0.105], [0.022, 0.006, 0.022], {
						...MIRROR,
						round: true,
						light: 'steady'
					})
				);
			}
			parts.push(cabin.plate('plating', [0.95, 0.985], [-120, -60], 0.006));

			// Side windows for the cadets, and a round hatch.
			parts.push(...cabin.windows(6, [0.3, 0.6], [20, 30], MIRROR));
			const hatch = cabin.on(0.42, 2, 0);
			parts.push(
				{
					ring: 0.05,
					tube: [0.007, 0.012],
					at: [hatch[0] + 0.004, 0.42, hatch[2]],
					color: 'plating',
					mirror: true
				},
				block('trim', [hatch[0] - 0.004, 0.42, hatch[2]], [0.012, 0.09, 0.09], {
					...MIRROR,
					round: true
				})
			);
			for (const y of [0.25, 0.68]) parts.push(cabin.seam(y, [-90, 270]));
			parts.push(cabin.line(55, [0.2, 0.8], MIRROR), cabin.line(-40, [0.2, 0.8], MIRROR));

			// The waist: gray, then red, where the drive section is bolted on.
			parts.push(
				cabin.hoop('plating', [0.17, 0.2], 0.008),
				drive.hoop('crates', [0.0, 0.07], 0.006),
				drive.hoop('plating', [-0.06, -0.005], 0.006),
				drive.hoop('trim', [-0.065, -0.06], 0.01)
			);

			// Ribs run the length of the drive section, with a ring of fittings over them.
			for (let i = 0; i < 24; i++) {
				const angle = i * 15 + 7.5;
				if (Math.abs(angle - 90) < 20) continue;
				parts.push(drive.plate('trim', [-0.83, -0.07], [angle - 1.6, angle + 1.6], 0.012, near));
			}
			parts.push(
				drive.hoop('trim', [-0.86, -0.835], 0.016),
				drive.hoop('plating', [-0.4, -0.375], 0.016),
				drive.plate('plating', [-0.66, -0.08], [80, 100], 0.01),
				...drive.louvre(6, [-0.62, -0.42], [-28, -6], MIRROR),
				...drive.works(912, 18, [-0.8, -0.1], [130, 170], 0.02),
				block('otherCrates', [0, -0.9, 0], [0.3, 0.01, 0.3], { round: true, light: 'steady' })
			);
			const port = drive.on(-0.25, 18, 0);
			parts.push(
				block('plating', [port[0], -0.25, port[2]], [0.02, 0.07, 0.07], { ...MIRROR, round: true }),
				block('glass', [port[0] + 0.006, -0.25, port[2]], [0.014, 0.05, 0.05], {
					...MIRROR,
					round: true,
					gloss: 1
				})
			);

			// One tall fin, and low skids along the belly.
			parts.push(
				...tailFin(0.2, { rear: -0.87, front: -0.42, z: 0.22, sweep: 0.14, thick: 0.03, seed: 12 })
			);
			parts.push(
				...dressed(
					{
						front: [
							[0.17, -0.42, -0.13],
							[0.26, -0.62, -0.2],
							[0.31, -0.78, -0.24]
						],
						back: [
							[0.17, -0.8, -0.13],
							[0.26, -0.84, -0.2],
							[0.31, -0.88, -0.24]
						],
						thick: [0.026, 0.01]
					},
					{ marked: 0.2, seed: 41, flap: null }
				),
				beam('plating', [0.06, -0.2, -0.205], [0.06, -0.78, -0.205], 0.012, 0.012, MIRROR)
			);
			ribs(k, 'plating', 0, [-0.15, 0.55], -0.2, 0.08, 0.008, 6, 0.006);
			box('plating', 0, 0.62, -0.198, 0.12, 0.14, 0.01, 0.004);

			battery(0, 0.985, -0.16, 0.014);
			station(0, 0.36, 0.2, 0.03);
			station(0, -0.62, 0.232, 0.03);
			const nozzleRing: ModelPart = {
				ring: 0.19,
				tube: [0.014, 0.04],
				at: [0, -0.935, 0],
				color: 'plating'
			};
			parts.push(nozzleRing);
			return finish(engine, [[0, -0.86, 0, 0.17]], [[0.15, 0.6, -0.12, 0.016]], [0.2, -0.7, 0]);
		}
	}
};
