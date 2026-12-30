import { ball, EXPLORER_PAINT, hexagons, radiator, sensorBall } from './explorerParts';
import { form, hose, LIT, near, nearBoth, steps } from './hullForms';
import { block, mast, MIRROR, type ShipDesign } from './shipParts';
import { add, beam, between, solid, type Point } from './solidParts';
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
const [SAG, SAG_STEPS] = [0.03, 6];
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
			cabin.seam(0.835, [-180, 180], near),
			cabin.seam(0.7, [-180, 180], near),
			cabin.line(-10, [0.6, 0.93], MIRROR),
			cabin.line(-42, [0.6, 0.93], nearBoth),
			cabin.plate('hull', [0.845, 0.915], [-34, -14], 0.004, nearBoth),
			cabin.plate('hull', [0.845, 0.915], [-4, 28], 0.004, MIRROR),
			cabin.patch('glass', [0.856, 0.904], [4, 20], 0.0055, { ...MIRROR, gloss: 1 }),
			cabin.plate('trim', [0.607, 0.69], [-36, -14], 0.004, MIRROR),
			cabin.plate('hull', [0.613, 0.684], [-34, -16], 0.008, MIRROR),
			cabin.patch('nozzles', [0.64, 0.657], [-27, -22], 0.0095, nearBoth),
			cabin.plate('plating', [0.71, 0.825], [-34, -16], 0.004, MIRROR),
			...cabin.works(411, 9, [0.72, 0.815], [-31, -19], 0.013, MIRROR),
			cabin.plate('hull', [0.61, 0.69], [34, 60], 0.004, nearBoth),
			cabin.plate('crates', [0.62, 0.632], [42, 52], 0.007, nearBoth),
			cabin.hoop('crates', [0.485, 0.55], 0.006, { surface: 'rough' }),
			cabin.hoop('trim', [0.552, 0.566], 0.01),
			cabin.hoop('faction', [0.572, 0.59], 0.006),
			cabin.hoop('plating', [0.925, 0.945], 0.006),
			...[0.637, 0.675, 0.735, 0.773, 0.811].flatMap((y) => [
				cabin.plate('trim', [y - 0.0165, y + 0.0165], [-3, 27], 0.004, MIRROR),
				cabin.patch('nozzles', [y - 0.013, y + 0.013], [0.2, 24], 0.0055, nearBoth),
				cabin.patch('windows', [y - 0.011, y + 0.011], [0.8, 20], 0.009, { ...MIRROR, ...LIT })
			]),
			...cabin.louvre(4, [0.49, 0.54], [74, 106]),
			...flightDeck(cabin, 0.88, 96),
			cabin.patch('glass', [0.95, 0.975], [20, 160], 0.004, { gloss: 1 }),
			cabin.hoop('trim', [0.6, 0.606], 0.004, near),
			cabin.plate('trim', [0.955, 0.972], [-70, -20], 0.005, MIRROR),
			cabin.patch('windows', [0.957, 0.97], [-58, -36], 0.007, { ...MIRROR, ...LIT }),
			mast([0.07, 0.6, 0.08], 0.13, MIRROR),
			mast([0.086, 0.612, 0.078], 0.07, nearBoth)
		);

		// The spine under the shield, with round tanks along it.
		truss(k, 0, [-0.8, 0.44], -0.05, [0.06, 0.05], 9, 0.009);
		for (const [i, y] of [0.31, 0.1, -0.5].entries()) {
			const tank = form(ball(y, -0.12, 0.085), 0.15);
			parts.push(
				...tank.body(i === 1 ? 'crates' : 'hull', {}, i === 1 ? { surface: 'rough' } : {}),
				tank.hoop('plating', [y - 0.008, y + 0.008], 0.005),
				tank.hoop('trim', [y + 0.04, y + 0.052], 0.004),
				tank.hoop('trim', [y - 0.052, y - 0.04], 0.004),
				tank.hoop('plating', [y + 0.068, y + 0.073], 0.006, near),
				...[25, 80].map((angle) =>
					tank.plate('plating', [y - 0.07, y + 0.07], [angle - 3, angle + 3], 0.006, near)
				),
				tank.plate('trim', [y - 0.022, y + 0.022], [44, 62], 0.012, near)
			);
			link([0.05, y, -0.08], [0.09, y, -0.11], 0.012, 'trim');
			link([0.05, y + 0.05, -0.02], [0.13, y + 0.03, -0.05], 0.005, 'plating');
			link([0.05, y - 0.05, -0.02], [0.13, y - 0.03, -0.05], 0.005, 'plating');
		}
		link([0.075, 0.44, -0.03], [0.075, -0.74, -0.03], 0.008, 'crates');
		link([0.075, 0.44, -0.055], [0.075, -0.74, -0.055], 0.006, 'trim');
		parts.push(block('plating', [0, -0.18, -0.045], [0.17, 0.2, 0.04], { bevel: 0.008 }));
		for (let i = 0; i < 4; i++)
			box('trim', 0.05, 0.36 - i * 0.26, 0.012, 0.045, 0.06, 0.018, 0.003, true);

		const middle = -0.18;
		const corners: Span[] = [
			...SHADE,
			...SHADE.slice(1, -1)
				.reverse()
				.map(([x, y]): Span => [-x, y])
		];
		const outline = corners.flatMap(([x, y], i) => {
			const [nx, ny] = corners[(i + 1) % corners.length];
			const long = Math.hypot(nx - x, ny - y);
			return steps(SAG_STEPS)
				.slice(0, -1)
				.map((at): Span => {
					const sag = (SAG * 4 * at * (1 - at)) / long;
					return [x + (nx - x) * at - (y - ny) * sag, y + (ny - y) * at - (nx - x) * sag];
				});
		});
		const sheetAt = (i: number, [x, y]: Span, share = 1, lift = 0): Point => {
			const size = (1 - i * 0.045) * share;
			return [x * size, middle + (y - middle) * size, -0.024 + i * 0.024 + lift];
		};
		for (let i = 0; i < SHEETS; i++) {
			const last = i === SHEETS - 1;
			const color = last ? 'trim' : i % 2 ? 'hull' : 'crates';
			const foil = { surface: undefined, gloss: last ? 0.2 : 0.55 };
			for (const n of corners.keys()) {
				const edge = steps(SAG_STEPS).map(
					(at) => outline[(n * SAG_STEPS + at * SAG_STEPS) % outline.length]
				);
				const wedge = (lift: number) => [
					sheetAt(i, [0, middle], 1, lift),
					...edge.map((spot) => sheetAt(i, spot, 1, lift))
				];
				parts.push(solid(color, wedge(0), wedge(0.004), foil));
			}
			for (const [n, spot] of outline.entries()) {
				const next = outline[(n + 1) % outline.length];
				parts.push(
					beam(
						last ? 'crates' : 'trim',
						sheetAt(i, spot, 0.996, 0.003),
						sheetAt(i, next, 0.996, 0.003),
						0.0035,
						0.0035,
						near
					)
				);
			}
		}
		const top = SHEETS - 1;
		for (const [n, spot] of outline.entries()) {
			const main = n % SAG_STEPS === 0;
			parts.push(
				beam(
					main ? 'crates' : 'plating',
					sheetAt(top, spot, 0.2, 0.005),
					sheetAt(top, spot, 0.985, 0.005),
					main ? 0.006 : 0.0022,
					main ? 0.004 : 0.0022,
					main ? {} : near,
					0.5
				)
			);
		}
		for (const share of [0.62, 0.82])
			for (const [n, spot] of outline.entries())
				parts.push(
					beam(
						'plating',
						sheetAt(top, spot, share, 0.005),
						sheetAt(top, outline[(n + 1) % outline.length], share, 0.005),
						0.0022,
						0.0022,
						near,
						0.5
					)
				);
		for (const [x, y] of SHADE.slice(1, -1)) {
			const foot: Point = [x * 1.02, y, -0.04];
			const head: Point = [x * 0.94, middle + (y - middle) * 0.94, 0.105];
			parts.push(
				beam('plating', [0, middle, -0.045], foot, 0.014, 0.008, MIRROR),
				beam('trim', foot, head, 0.009, 0.005, MIRROR),
				beam('crates', add(foot, [0, 0, -0.008]), add(foot, [0, 0, 0.02]), 0.017, 0.014, MIRROR),
				beam('windows', head, add(head, [0, 0, 0.008]), 0.006, 0.004, { ...nearBoth, ...LIT }),
				...steps(SHEETS).map((at) =>
					beam(
						'plating',
						between(foot, head, 0.1 + at * 0.72),
						between(foot, head, 0.14 + at * 0.72),
						0.013,
						0.013,
						nearBoth
					)
				)
			);
		}

		// The mirror on its cradle, with the instruments in the hole in the middle of it.
		parts.push(
			...hexagons(MIRROR_AT, FACING, 0.088, 2, {
				curve: 0.24,
				thick: 0.014,
				paint: (ring) => (ring ? 'crates' : null)
			}),
			...hexagons(add(MIRROR_AT, FACING, 0.013), FACING, 0.088, 2, {
				curve: 0.24,
				thick: 0.005,
				gap: 0.13,
				paint: (ring) => (ring ? 'crates' : null),
				more: { surface: 'gold', gloss: 0 }
			}),
			...[0, 1, 2, 3, 4, 5].map((i) => {
				const turn = ((i + 0.5) / 6) * Math.PI * 2;
				return beam(
					'plating',
					[0, -0.2, 0.09],
					[Math.cos(turn) * 0.33, -0.2 + Math.sin(turn) * 0.31, 0.16 - Math.sin(turn) * 0.1],
					0.016,
					0.007
				);
			}),
			beam('plating', [0, -0.2, 0.06], [0, -0.2, 0.16], 0.09, 0.07),
			beam('trim', [0.2, -0.34, 0.07], [0.16, -0.2, 0.15], 0.012, 0.012, MIRROR),
			beam('plating', [0, -0.52, 0.19], FOCUS, 0.009, 0.006),
			beam('plating', [0.34, -0.02, 0.13], FOCUS, 0.009, 0.006, MIRROR),
			...[0.02, 0.3, 0.6].flatMap((at) => [
				beam(
					'crates',
					between([0, -0.52, 0.19], FOCUS, at),
					between([0, -0.52, 0.19], FOCUS, at + 0.035),
					0.014,
					0.014,
					near
				),
				beam(
					'crates',
					between([0.34, -0.02, 0.13], FOCUS, at),
					between([0.34, -0.02, 0.13], FOCUS, at + 0.035),
					0.014,
					0.014,
					nearBoth
				)
			]),
			...hexagons(FOCUS, [0, -0.62, -1], 0.05, 0, { thick: 0.012, paint: () => 'plating' }),
			...hexagons(add(FOCUS, [0, -0.62, -1], 0.01), [0, -0.62, -1], 0.04, 0, {
				thick: 0.006,
				paint: () => 'crates',
				more: { surface: 'gold', gloss: 0 }
			}),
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
			stern.hoop('trim', [-0.872, -0.86], 0.006),
			stern.plate('trim', [-0.86, -0.785], [-14, 24], 0.005, MIRROR),
			...stern.works(412, 6, [-0.85, -0.795], [-10, 20], 0.012, MIRROR),
			...pod.body('hull', { front: 0.7, depth: 0.05 }),
			pod.hoop('crates', [-0.78, -0.75], 0.004),
			pod.hoop('trim', [-0.8, -0.795], 0.003, near),
			pod.hoop('plating', [-0.735, -0.722], 0.004),
			...pod.louvre(3, [-0.845, -0.81], [-20, 35], near),
			...radiator(
				[
					[0.3, -0.7, -0.02],
					[0.3, -0.83, -0.02],
					[0.46, -0.88, -0.02],
					[0.46, -0.78, -0.02]
				],
				0.008,
				7
			),
			hose(
				'crates',
				[
					[0.1, -0.76, 0.03],
					[0.16, -0.74, 0.04],
					[0.21, -0.76, 0.02]
				],
				0.007
			),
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
