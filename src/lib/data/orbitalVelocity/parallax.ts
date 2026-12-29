import { ball, EXPLORER_PAINT, hexagons, sensorBall } from './explorerParts';
import { form, hose, near, nearBoth } from './hullForms';
import { mast, MIRROR, type ShipDesign } from './shipParts';
import { beam, solid, type Point } from './solidParts';
import { truss } from './structures';
import { design, flightDeck } from './sund';

type Span = [number, number];

/** The middle of the mirror, and the way it looks: up, and a little ahead. */
const MIRROR_AT: Point = [0, -0.2, 0.15];
const FACING: Point = [0, 0.34, 1];
/** Where the small mirror hangs that looks back into the big one. */
const FOCUS: Point = [0, 0.05, 0.5];
/** The right half of the sunshield, from the bow around to the stern. */
const SHADE: Span[] = [
	[0, 0.38],
	[0.3, 0.2],
	[0.66, -0.2],
	[0.3, -0.62],
	[0, -0.74]
];
const SHEETS = 5;
const EYES = 0.53;

const parallaxDesign = design(
	'parallax',
	'Parallax',
	3,
	'A telescope with a ship attached. The foil keeps the engines from cooking the mirror, and the two eyes out on the booms work out how far away everything is. Please don’t touch the mirror.',
	'Drums',
	(k, e) => {
		const { parts, box, link, station, battery, finish } = k;

		// The cabin: a short pressure hull for three, with foil around its waist.
		const cabin = form([
			[0.985, 0.05, 0.02, -0.02, -0.06, 0.6],
			[0.94, 0.092, 0.05, -0.02, -0.09, 0.5],
			[0.84, 0.122, 0.082, -0.01, -0.112, 0.44],
			[0.6, 0.13, 0.092, 0, -0.116, 0.42],
			[0.47, 0.13, 0.092, 0, -0.116, 0.42],
			[0.42, 0.098, 0.07, 0, -0.09, 0.5]
		]);
		parts.push(
			...cabin.body('hull'),
			...cabin.plates(401, [0.6, 0.86], [-40, 62], [3, 3], MIRROR),
			cabin.hoop('crates', [0.485, 0.55], 0.006, { surface: 'rough' }),
			cabin.hoop('trim', [0.552, 0.566], 0.01),
			cabin.hoop('faction', [0.572, 0.59], 0.006),
			cabin.hoop('plating', [0.925, 0.945], 0.006),
			...cabin.windows(3, [0.62, 0.78], [2, 24], MIRROR),
			...cabin.louvre(4, [0.49, 0.54], [74, 106]),
			...flightDeck(cabin, 0.88, 96),
			cabin.patch('glass', [0.95, 0.975], [20, 160], 0.004, { gloss: 1 }),
			mast([0.07, 0.6, 0.08], 0.13, MIRROR)
		);

		// The spine under the shield, with round tanks along it.
		truss(k, 0, [-0.8, 0.44], -0.05, [0.06, 0.05], 9, 0.009);
		for (const [i, y] of [0.31, 0.1, -0.5].entries()) {
			const tank = form(ball(y, -0.12, 0.085), 0.15);
			parts.push(
				...tank.body(i === 1 ? 'crates' : 'hull', {}, i === 1 ? { surface: 'rough' } : {}),
				tank.hoop('plating', [y - 0.008, y + 0.008], 0.005),
				tank.hoop('trim', [y + 0.04, y + 0.052], 0.004)
			);
			link([0.05, y, -0.08], [0.09, y, -0.11], 0.012, 'trim');
		}

		// Sheets of foil, each a little smaller than the one below it.
		const middle = -0.18;
		const outline: Span[] = [
			...SHADE,
			...SHADE.slice(1, -1)
				.reverse()
				.map(([x, y]): Span => [-x, y])
		];
		for (let i = 0; i < SHEETS; i++) {
			const [size, z] = [1 - i * 0.045, -0.02 + i * 0.022];
			const loop = (lift: number) =>
				outline.map(([x, y]): Point => [x * size, middle + (y - middle) * size, z + lift]);
			const color = i === SHEETS - 1 ? 'trim' : i % 2 ? 'hull' : 'crates';
			parts.push(solid(color, loop(0), loop(0.004), { surface: undefined, gloss: 0.4 }));
		}
		for (const [x, y] of SHADE.slice(1, -1))
			parts.push(
				beam('plating', [0, middle, -0.035], [x * 1.02, y, -0.028], 0.012, 0.007, MIRROR),
				beam('trim', [x, y, -0.036], [x * 0.96, y, 0.08], 0.007, 0.004, nearBoth)
			);

		// The mirror on its cradle, with the instruments in the hole in the middle of it.
		parts.push(
			...hexagons(MIRROR_AT, FACING, 0.088, 2, {
				curve: 0.24,
				thick: 0.014,
				paint: (ring) => (ring ? 'crates' : null)
			}),
			beam('plating', [0, -0.2, 0.06], [0, -0.2, 0.16], 0.09, 0.07),
			beam('trim', [0.2, -0.34, 0.07], [0.16, -0.2, 0.15], 0.012, 0.012, MIRROR),
			beam('trim', [0, -0.52, 0.19], FOCUS, 0.009, 0.006),
			beam('trim', [0.34, -0.02, 0.13], FOCUS, 0.009, 0.006, MIRROR),
			...hexagons(FOCUS, [0, -0.62, -1], 0.05, 0, { thick: 0.012, paint: () => 'plating' }),
			beam('crates', FOCUS, [0, 0.062, 0.535], 0.026, 0.012),
			beam('plating', [0, -0.2, 0.15], [0, -0.165, 0.25], 0.042, 0.026),
			beam('windows', [0, -0.165, 0.25], [0, -0.163, 0.256], 0.022, 0.018, { light: 'steady' })
		);

		// Two eyes on long booms.
		const rails: Span[] = [
			[0.028, 0.018],
			[-0.028, 0.018],
			[0, -0.026]
		];
		for (const [dy, dz] of rails)
			parts.push(
				beam('trim', [0.12, EYES + dy, dz], [0.68, EYES + dy * 0.6, dz * 0.6], 0.007, 0.006, MIRROR)
			);
		for (let i = 0; i < 9; i++) {
			const x = 0.12 + i * 0.062;
			const dy = i % 2 ? 0.026 : -0.026;
			parts.push(
				beam(
					'plating',
					[x, EYES + dy, 0.016],
					[x + 0.062, EYES - dy, 0.016],
					0.004,
					0.004,
					nearBoth
				)
			);
		}
		parts.push(
			...sensorBall([0.72, EYES, 0.01], 0.07, 62, -0.09, 2),
			hose(
				'crates',
				[
					[0.13, 0.5, 0.03],
					[0.35, 0.49, 0.032],
					[0.66, 0.51, 0.022]
				],
				0.006,
				nearBoth
			)
		);

		// The engines, well behind the foil.
		const stern = form([
			[-0.74, 0.1, 0.07, -0.02, -0.12, 0.45],
			[-0.78, 0.13, 0.09, -0.02, -0.14, 0.4],
			[-0.87, 0.13, 0.09, -0.02, -0.14, 0.4],
			[-0.9, 0.1, 0.07, -0.02, -0.12, 0.5]
		]);
		const pod = form(
			[
				[-0.68, 0.034, 0.02, -0.02, -0.06, 0.6],
				[-0.72, 0.056, 0.036, -0.02, -0.076, 0.5],
				[-0.85, 0.056, 0.036, -0.02, -0.076, 0.5],
				[-0.88, 0.045, 0.026, -0.02, -0.066, 0.6]
			],
			0.24
		);
		parts.push(
			...stern.body('plating'),
			stern.hoop('faction', [-0.79, -0.775], 0.006),
			...stern.louvre(4, [-0.86, -0.8], [50, 130]),
			...pod.body('hull', { front: 0.7, depth: 0.05 }),
			pod.hoop('crates', [-0.78, -0.75], 0.004),
			pod.plate('trim', [-0.84, -0.8], [60, 120], 0.006, near)
		);
		box('trim', 0.16, -0.8, -0.02, 0.1, 0.05, 0.03, 0.006);
		battery(0.09, 0.985, -0.075, 0.014);
		station(0, 0.7, 0.11, 0.03);
		return finish(
			e,
			[
				[0, -0.89, -0.02, 0.072],
				[0.24, -0.875, -0.02, 0.04]
			],
			[
				[0.13, 0.8, -0.05, 0.012],
				[0.13, 0.66, -0.05, 0.012, true]
			],
			[0.72, 0.62, 0.01]
		);
	}
);

export const PARALLAX: ShipDesign = {
	...parallaxDesign,
	model: {
		...parallaxDesign.model,
		colors: { ...parallaxDesign.model.colors, ...EXPLORER_PAINT }
	}
};
