import { barrel, drum, form, LIT, near } from './hullForms';
import { type Edges, wingAt } from './kestrel';
import { engineType, WINGS, type ShipDesign } from './shipParts';
import { yard } from './sund';

type Span = [number, number];

/** The cabin, a pod like the Kestrel's bridge but most of the ship. */
const CABIN: number[][] = [
	[1, 0.008, -0.03, -0.038, -0.046],
	[0.95, 0.045, 0.012, -0.034, -0.076],
	[0.82, 0.098, 0.072, -0.022, -0.116],
	[0.62, 0.142, 0.13, -0.01, -0.146],
	[0.42, 0.156, 0.156, 0, -0.15],
	[0.24, 0.142, 0.142, 0, -0.134],
	[0.14, 0.114, 0.114, 0, -0.108]
];
/** The engine, a drum widest in the middle like the Kestrel's stern. */
const STERN: Span[] = [
	[0.02, 0.112],
	[-0.12, 0.15],
	[-0.34, 0.178],
	[-0.56, 0.17],
	[-0.74, 0.142],
	[-0.82, 0.132]
];
const LOWER: Edges = [
	[0.13, -0.02, -0.68],
	[0.45, 0.16, -0.34],
	[0.78, 0.36, 0.04]
];
const UPPER: Edges = [
	[0.13, -0.24, -0.72],
	[0.3, -0.5, -0.86],
	[0.46, -0.72, -0.97]
];
const DEGREE = Math.PI / 180;

export const picket: ShipDesign = {
	id: 'picket',
	name: 'Windhover',
	maker: 'corran',
	tier: 3,
	description:
		'A carrier fighter with wings that fold to fit a launch rack. It has fuel for two jumps and nowhere to sleep, so it never strays far from its deck. Yards only build them for carriers.',
	model: {
		finish: 3,
		colors: {
			plating: [0.055, 0.058, 0.066],
			trim: [0.32, 0.32, 0.315],
			nozzles: [0.022, 0.024, 0.03],
			windows: [1, 0.055, 0.03],
			crates: [0.3, 0.155, 0.085]
		},
		details: { engine: engineType('Bells'), wings: WINGS },
		build: ({ engine, wings }) => {
			const { parts, box, link, finish } = yard();
			const cabin = form(CABIN);
			const stern = drum([0, 0], STERN);
			const thick: Span = [0.05, 0.02];
			const lower = wingAt(-16 * DEGREE, LOWER, { wings, mirror: true, seed: 41, thick });
			const upper = wingAt(58 * DEGREE, UPPER, { wings, mirror: true, seed: 7, thick });
			parts.push(...lower.parts, ...upper.parts);

			// The cabin: dark armor over the brow and a red slit of glass down each side.
			parts.push(
				...cabin.body('hull'),
				cabin.plate('plating', [0.3, 0.84], [62, 118], 0.008),
				cabin.plate('hull', [0.36, 0.52], [70, 110], 0.014, near),
				cabin.plate('hull', [0.56, 0.72], [70, 110], 0.014, near),
				cabin.hoop('trim', [0.16, 0.23], 0.012),
				cabin.patch('plating', [0.93, 0.998], [0, 360], 0.003),
				cabin.patch('faction', [0.25, 0.29], [-60, 54], 0.005),
				cabin.patch('faction', [0.25, 0.29], [126, 240], 0.005)
			);
			for (const flip of [false, true]) {
				const span = (a: number, b: number): Span => (flip ? [180 - b, 180 - a] : [a, b]);
				parts.push(
					cabin.plate('nozzles', [0.34, 0.86], span(16, 52), 0.007),
					cabin.patch('windows', [0.38, 0.83], span(28, 38), 0.01, LIT)
				);
			}

			// The engine: ribs where it meets the cabin, plating, and bare hot metal at the back.
			parts.push(
				...stern.body('hull'),
				...stern.plates(61, [-0.6, -0.14], [0, 360], [3, 7]),
				...Array.from({ length: 24 }, (_, i) =>
					stern.plate('plating', [-0.1, 0], [i * 15 + 3, i * 15 + 10], 0.01, near)
				),
				stern.hoop('plating', [0.01, 0.13], 0.004),
				stern.hoop('faction', [-0.66, -0.625], 0.01),
				stern.hoop('crates', [-0.81, -0.69], 0.008)
			);

			// The folds in the lower wings, a hinge from front to back on both faces.
			for (const off of [0.02, -0.02])
				link(lower.at(0.46, 0.12, off), lower.at(0.46, -0.28, off), 0.02, 'plating');

			// The catch for the launch rack.
			box('plating', 0, -0.1, -0.16, 0.11, 0.5, 0.05, 0.012);
			box('trim', 0, 0.06, -0.19, 0.05, 0.12, 0.03);

			// A long gun on each wingtip.
			const [gunX, , gunZ] = lower.at(lower.tip, 0);
			parts.push(...barrel([gunX, 0.1, gunZ], 0.56, 0.05));

			const out = finish(engine, [[0, -0.79, 0, 0.115]], [], [gunX + 0.03, 0.12, gunZ]);
			return {
				...out,
				hardpoints: {
					...out.hardpoints,
					guns: [
						[gunX, 0.68, gunZ],
						[-gunX, 0.68, gunZ]
					]
				}
			};
		}
	}
};
