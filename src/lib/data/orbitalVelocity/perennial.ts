import type { ModelPart, SkinPart } from '$lib/types/orbitalVelocity';
import { design } from './catalogKit';
import { emitters, EXPLORER_PAINT, hexagons, inward, radiator, sensorBall } from './explorerParts';
import { dice, drum, form, LIT, near, nearBoth, steps } from './hullForms';
import { block, mast, MIRROR, type ShipDesign } from './shipParts';
import { beam, blend, solid, type Paint, type Point } from './solidParts';
import { house, truss } from './structures';

type Span = [number, number];

const RADIANS = Math.PI / 180;
/** How many model units a meter is. */
const M = 1 / 450;

/** The drum people live in: its length, and the radius of its glass and of the ground inside. */
const DRUM: Span = [-0.42, 0.14];
const GLASS_R = 0.25;
const GROUND_R = 0.236;
/** Three strips of ground around the inside of the drum, with glass between them. */
const STRIPS = [30, 150, 270];
const STRIP = 27;

/** Glasshouses in pairs along the spine: how far along, how far out, and their radius. */
const DOMES: Point[] = [
	[0.62, 0.17, 0.095],
	[0.4, 0.21, 0.115],
	[0.22, 0.13, 0.06]
];

/** A ball cut into flat faces, as rows of points from the top down. */
const facets = ([x, y, z]: Point, r: number, [from, to]: Span, sides: number, rows: number) =>
	steps(rows).map((share) => {
		const down = blend(from, to, share) * RADIANS;
		return Array.from({ length: sides + 1 }, (_, i): Point => {
			const turn = ((i % sides) / sides) * Math.PI * 2;
			return [
				x + Math.cos(turn) * Math.sin(down) * r,
				y + Math.sin(turn) * Math.sin(down) * r,
				z + Math.cos(down) * r
			];
		});
	});

/** A tree or a small clump of them, standing the way `up` points. */
function tree(foot: Point, up: Point, tall: number, more: object): ModelPart {
	const side: Point = Math.abs(up[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
	const across: Point = [
		up[1] * side[2] - up[2] * side[1],
		up[2] * side[0] - up[0] * side[2],
		up[0] * side[1] - up[1] * side[0]
	];
	const ring = (r: number, height: number) =>
		Array.from({ length: 5 }, (_, i): Point => {
			const turn = (i / 5) * Math.PI * 2;
			const [c, s] = [Math.cos(turn) * r, Math.sin(turn) * r];
			return [0, 1, 2].map((n) => foot[n] + side[n] * c + across[n] * s + up[n] * height) as Point;
		});
	return solid('otherCrates', ring(tall * 0.42, 0), ring(tall * 0.1, tall), more);
}

/** A glasshouse on each side: a wood under a dome of flat panes, on a dark bowl. */
function dome([y, x, r]: Point, seed: number): ModelPart[] {
	const random = dice(seed);
	const at: Point = [x, y, 0.02];
	const [sides, rows] = [16, 4];
	const glass = facets(at, r, [8, 90], sides, rows);
	const bowl = form(
		[0.998, 0.93, 0.75, 0.45, 0, -0.45, -0.75, -0.93, -0.998].map((share) => {
			const wide = r * 0.985 * Math.sqrt(1 - share ** 2);
			return [y + share * r * 0.985, wide, at[2] + 0.002, at[2], at[2] - wide * 0.8, 1];
		}),
		x
	);
	const ground = (size: number, z: number) =>
		Array.from({ length: 20 }, (_, i): Point => {
			const turn = (i / 20) * Math.PI * 2;
			return [x + Math.cos(turn) * r * size, y + Math.sin(turn) * r * size, z];
		});
	const parts: ModelPart[] = [
		...bowl.body('hull'),
		...bowl.windows(14, [y - r * 0.6, y + r * 0.6], [-22, -15], MIRROR),
		...bowl.plates(seed, [y - r * 0.7, y + r * 0.7], [-70, -28], [6, 2], MIRROR),
		solid('trim', ground(1.05, at[2] - 0.008), ground(1.05, at[2] + 0.006), MIRROR),
		solid('faction', ground(1.06, at[2] - 0.003), ground(1.06, at[2] + 0.001), MIRROR),
		solid('otherCrates', ground(0.95, at[2]), ground(0.92, at[2] + 0.012), MIRROR),
		solid('glass', ground(0.24, at[2] + 0.01), ground(0.24, at[2] + 0.0135), {
			...MIRROR,
			gloss: 1
		}),
		beam('hull', [x, y, at[2]], [x, y, at[2] + r * 0.62], r * 0.05, r * 0.035, MIRROR),
		beam('windows', [x, y, at[2] + r * 0.62], [x, y, at[2] + r * 0.72], r * 0.07, r * 0.07, {
			...MIRROR,
			...LIT
		})
	];
	for (let i = 0; i < 64; i++) {
		const turn = random() * Math.PI * 2;
		const out = r * blend(0.3, 0.84, Math.sqrt(random()));
		parts.push(
			tree(
				[x + Math.cos(turn) * out, y + Math.sin(turn) * out, at[2] + 0.01],
				[0, 0, 1],
				r * blend(0.12, 0.24, random()),
				nearBoth
			)
		);
	}
	// Ribs along the edges of the panes, some leaning, so they read as triangles.
	for (let row = 0; row < rows; row++)
		for (let i = 0; i < sides; i++) {
			const [a, b, c] = [glass[row][i], glass[row][i + 1], glass[row + 1][i]];
			const more = row > 1 ? MIRROR : nearBoth;
			parts.push(
				beam('trim', a, b, r * 0.011, r * 0.011, more),
				beam('trim', a, c, r * 0.011, r * 0.011, more),
				beam('trim', b, c, r * 0.008, r * 0.008, nearBoth)
			);
		}
	parts.push({ color: 'glass', skin: glass, clear: true, ...MIRROR });
	return parts;
}

/** What turns inside the glass: three valleys facing each other around a line of light. */
function valleys(): ModelPart[] {
	const random = dice(907);
	const [back, front] = DRUM;
	const shell = drum(
		[0, 0],
		[
			[front, GROUND_R],
			[back, GROUND_R]
		]
	);
	const on = (y: number, angle: number, up = 0): Point => {
		const turn = angle * RADIANS;
		return [Math.cos(turn) * (GROUND_R - 0.004 - up), y, Math.sin(turn) * (GROUND_R - 0.004 - up)];
	};
	const ground = (color: Paint, ys: Span, angles: Span, up: number, more = {}) =>
		inward({ ...(shell.patch(color, ys, angles, -0.004 - up) as SkinPart), ...more });
	const parts: ModelPart[] = [];
	for (const [n, middle] of STRIPS.entries()) {
		const [from, to] = [middle - STRIP, middle + STRIP];
		parts.push(
			shell.patch('hull', DRUM, [from, to], 0),
			...shell.plates(911 + n, [back + 0.02, front - 0.02], [from + 2, to - 2], [16, 6]),
			...[5, 7.5, 10].flatMap((edge) => [
				...shell.windows(64, [back + 0.03, front - 0.03], [from + edge, from + edge + 1.6], near),
				...shell.windows(64, [back + 0.03, front - 0.03], [to - edge - 1.6, to - edge], near)
			]),
			shell.patch('crates', [back + 0.03, front - 0.03], [middle - 2, middle + 2], 0.009),
			...[from, to].map((angle) => shell.plate('trim', DRUM, [angle - 1.2, angle + 1.2], 0.006)),
			ground('otherCrates', DRUM, [from, to], 0),
			// A river that wanders, and fields beside it.
			...steps(13)
				.slice(1)
				.map((share, i) => {
					const y = blend(back, front, share);
					const bend = Math.sin(i * 0.9 + n * 2) * 9;
					return ground('glass', [y - 0.044, y], [middle + bend - 4, middle + bend + 4], 0.002, {
						gloss: 1
					});
				})
		);
		for (let i = 0; i < 90; i++) {
			const y = blend(back + 0.02, front - 0.02, random());
			const angle = middle + (random() < 0.5 ? -1 : 1) * blend(12, STRIP - 3, random());
			const turn = angle * RADIANS;
			const up: Point = [-Math.cos(turn), 0, -Math.sin(turn)];
			if (random() < 0.3) {
				// A house with its lights on.
				const [w, l] = [2.6, 0.011];
				const foot = (height: number): Point[] => [
					on(y - l, angle - w, height),
					on(y - l, angle + w, height),
					on(y + l, angle + w, height),
					on(y + l, angle - w, height)
				];
				const tall = blend(0.008, 0.024, random());
				parts.push(
					solid('trim', foot(0), foot(tall), near),
					solid('windows', foot(tall * 0.45), foot(tall * 0.62), { ...near, ...LIT })
				);
			} else parts.push(tree(on(y, angle), up, blend(0.014, 0.026, random()), near));
		}
	}
	parts.push(
		block('trim', [0, (back + front) / 2, 0], [0.02, front - back, 0.02], { round: true }),
		...steps(6)
			.slice(0, -1)
			.map((share) =>
				block(
					'windows',
					[0, blend(back, front, share + 1 / 12), 0],
					[0.034, ((front - back) / 6) * 0.8, 0.034],
					{ round: true, ...LIT }
				)
			)
	);
	return parts;
}

const perennialDesign = design(
	'perennial',
	'Perennial',
	'tessaly',
	6,
	'Drums',
	'A town, three valleys and six woods, built to leave and not come back for a few hundred years. Nobody has gone that far yet, so for now it’s the best-stocked survey ship there is. The drum turns once every forty seconds, and the river mostly stays in it.',
	(k, e) => {
		const { parts, box, station, battery, finish } = k;

		// The shield that takes the dust, with a survey spindle through the middle of it.
		parts.push(
			...hexagons([0, 0.9, 0], [0, 1, 0], 0.062, 3, {
				curve: -1.15,
				thick: 0.012,
				paint: (ring, i) =>
					!ring ? null : ring === 3 && i % 3 === 0 ? 'plating' : i % 4 ? 'hull' : 'crates'
			}),
			...Array.from({ length: 12 }, (_, i) => {
				const turn = (i / 12) * Math.PI * 2;
				return beam(
					'trim',
					[Math.cos(turn) * 0.06, 0.74, Math.sin(turn) * 0.06],
					[Math.cos(turn) * 0.25, 0.815, Math.sin(turn) * 0.25],
					0.006,
					0.004
				);
			}),
			block('trim', [0, 0.9, 0], [0.022, 0.18, 0.022], { round: true }),
			block('windows', [0, 0.994, 0], [0.012, 0.012, 0.012], { round: true, light: 'blink' }),
			...emitters([0, 0], [0.91, 0.932, 0.954, 0.976], (i) => 0.036 - i * 0.006, [0.012, 0.008])
		);

		// The spine, and the bridge standing on the front of it.
		truss(k, 0, [0.14, 0.76], 0, [0.05, 0.04], 16, 0.006);
		const bow = form([
			[0.8, 0.05, 0.045, 0, -0.045, 0.45],
			[0.77, 0.085, 0.07, 0, -0.07, 0.4],
			[0.52, 0.085, 0.07, 0, -0.07, 0.4],
			[0.49, 0.06, 0.05, 0, -0.05, 0.45]
		]);
		parts.push(
			...bow.body('hull'),
			...bow.plates(921, [0.53, 0.75], [-64, 60], [7, 5], MIRROR),
			...[-20, -8, 4, 16].flatMap((angle) =>
				bow.windows(30, [0.53, 0.755], [angle, angle + 4], MIRROR)
			),
			bow.hoop('faction', [0.755, 0.766], 0.005),
			bow.hoop('trim', [0.518, 0.53], 0.006)
		);
		const roof = house(k, 0.735, 0.068, [0.105, 0.11, 0.05], 4, 2.6 * M, { seed: 923 });
		parts.push(
			mast([0.02, 0.655, roof], 0.07, MIRROR),
			mast([0, 0.64, roof], 0.11),
			...sensorBall([0, 0.545, 0.105], 0.026, 80, 0.066, 2)
		);
		for (const [i, spot] of DOMES.entries()) {
			const [y, x, r] = spot;
			parts.push(
				...dome(spot, 931 + i * 7),
				beam('plating', [0.03, y, 0], [x - r * 0.6, y, -0.01], 0.022, 0.026, MIRROR),
				beam(
					'crates',
					[0.03, y + 0.03, 0.01],
					[x - r * 0.7, y + 0.02, 0.005],
					0.006,
					0.006,
					nearBoth
				),
				beam('trim', [0.03, y - 0.05, 0], [x - r * 0.5, y - 0.02, -0.01], 0.008, 0.008, nearBoth)
			);
		}

		// The drum's glass and the frame that holds it, which stand still.
		const [back, front] = DRUM;
		const sleeve = drum(
			[0, 0],
			[
				[front, GLASS_R],
				[back, GLASS_R]
			]
		);
		const cap = ([y0, y1]: Span, wide: number) =>
			drum(
				[0, 0],
				y1 > y0
					? [
							[y1, wide],
							[y0 + 0.02, GLASS_R + 0.012],
							[y0, GLASS_R + 0.012]
						]
					: [
							[y0, GLASS_R + 0.012],
							[y0 - 0.02, GLASS_R + 0.012],
							[y1, wide]
						]
			);
		const [fore, aft] = [cap([front, front + 0.085], 0.075), cap([back, back - 0.085], 0.11)];
		parts.push(
			{ ...(sleeve.patch('glass', DRUM, [0, 360], 0) as SkinPart), clear: true },
			...fore.body('hull'),
			...aft.body('hull'),
			...fore.plates(941, [front + 0.024, front + 0.075], [0, 360], [2, 18]),
			...aft.plates(943, [back - 0.075, back - 0.024], [0, 360], [2, 18]),
			fore.hoop('faction', [front + 0.012, front + 0.02], 0.004),
			aft.hoop('crates', [back - 0.02, back - 0.012], 0.004),
			...steps(6).map((share) =>
				sleeve.hoop(
					'trim',
					[blend(back, front - 0.008, share), blend(back + 0.008, front, share)],
					0.007
				)
			),
			...Array.from({ length: 12 }, (_, i) =>
				sleeve.plate('trim', DRUM, [i * 30 + 14.4, i * 30 + 15.6], 0.005)
			)
		);
		// Walkways along the outside, each with a tram in it.
		for (const angle of [48, -48]) {
			const [c, s] = [Math.cos(angle * RADIANS), Math.sin(angle * RADIANS)];
			const r = GLASS_R + 0.03;
			parts.push(
				beam(
					'plating',
					[c * r, back - 0.03, s * r],
					[c * r, front + 0.03, s * r],
					0.017,
					0.017,
					MIRROR
				),
				beam(
					'windows',
					[c * (r + 0.013), back, s * (r + 0.013)],
					[c * (r + 0.013), front, s * (r + 0.013)],
					0.0055,
					0.0055,
					{
						...MIRROR,
						...LIT
					}
				),
				...[back - 0.02, (back + front) / 2, front + 0.02].map((y) =>
					beam(
						'hull',
						[c * (r - 0.03), y, s * (r - 0.03)],
						[c * (r + 0.02), y, s * (r + 0.02)],
						0.024,
						0.024,
						MIRROR
					)
				)
			);
		}

		// The stern: tanks, a ring that speeds the exhaust up, and long radiators.
		const stern = form([
			[-0.48, 0.1, 0.09, 0, -0.09, 0.45],
			[-0.52, 0.13, 0.11, 0, -0.11, 0.4],
			[-0.84, 0.13, 0.11, 0, -0.11, 0.4],
			[-0.89, 0.1, 0.085, 0, -0.085, 0.5]
		]);
		parts.push(
			...stern.body('hull'),
			...stern.plates(951, [-0.84, -0.53], [-60, 60], [12, 8], MIRROR),
			...[-12, 0, 12].flatMap((angle) =>
				stern.windows(16, [-0.62, -0.535], [angle, angle + 4], MIRROR)
			),
			stern.plate('plating', [-0.84, -0.54], [74, 106], 0.008),
			...stern.works(953, 40, [-0.83, -0.55], [72, 108], 0.018),
			stern.hoop('faction', [-0.535, -0.525], 0.005),
			...[-0.68, -0.76].map((y) => stern.hoop('crates', [y - 0.01, y + 0.01], 0.006))
		);
		const ring = 0.29;
		parts.push(
			...[-0.7, -0.74].map(
				(y): ModelPart => ({
					ring,
					tube: [0.036, 0.024],
					at: [0, y, 0],
					color: 'plating',
					round: true
				})
			),
			{ ring: ring + 0.012, tube: [0.02, 0.01], at: [0, -0.72, 0], color: 'windows', ...LIT },
			...Array.from({ length: 24 }, (_, i): ModelPart => {
				const [from, to] = [i / 24 + 0.004, i / 24 + 0.02];
				return {
					ring,
					tube: [0.058, 0.086],
					at: [0, -0.72, 0],
					color: i % 3 ? 'hull' : 'crates',
					arc: [from, to]
				};
			}),
			...[30, 90, 150, 210, 270, 330].flatMap((angle) => {
				const [c, s] = [Math.cos(angle * RADIANS), Math.sin(angle * RADIANS)];
				return [
					beam('trim', [c * 0.1, -0.66, s * 0.1], [c * ring, -0.715, s * ring], 0.012, 0.009),
					beam('trim', [c * 0.1, -0.8, s * 0.1], [c * ring, -0.725, s * ring], 0.009, 0.007)
				];
			}),
			...radiator(
				[
					[0.12, -0.545, 0],
					[0.12, -0.645, 0],
					[0.5, -0.72, 0.03],
					[0.5, -0.59, 0.03]
				],
				0.006,
				12
			),
			...sensorBall([0.5, -0.655, 0.035], 0.03, 60, 0.0, 2)
		);
		const pod = drum(
			[0.2, 0],
			[
				[-0.78, 0.03],
				[-0.8, 0.048],
				[-0.9, 0.048],
				[-0.92, 0.04]
			]
		);
		parts.push(
			...pod.body('hull'),
			pod.hoop('crates', [-0.85, -0.835], 0.004),
			...pod.louvre(4, [-0.89, -0.86], [60, 120])
		);
		box('plating', 0.14, -0.85, 0, 0.1, 0.07, 0.04, 0.008);

		battery(0.075, 0.8, -0.055, 0.008);
		station(0, 0.6, 0.082, 0.02);
		station(0.06, 0.32, 0.05, 0.018);
		station(0, -0.58, 0.13, 0.022);
		station(0.075, -0.8, 0.12, 0.02);
		station(0.187, (back + front) / 2, 0.25, 0.02);
		station(0, 0.26, 0.05, 0.018);
		station(0, -0.88, 0.1, 0.02);
		const shape = finish(
			e,
			[
				[0, -0.88, 0, 0.066],
				[0.2, -0.915, 0, 0.034]
			],
			[
				[0.09, 0.7, -0.03, 0.008],
				[0.088, 0.6, 0, 0.008, true],
				[0.128, -0.6, 0, 0.01, true]
			],
			[0.5, -0.6, 0.035]
		);
		return { ...shape, panels: 3, spinning: { parts: valleys(), speed: 0.157 } };
	}
);

export const PERENNIAL: ShipDesign = {
	...perennialDesign,
	model: {
		...perennialDesign.model,
		colors: {
			...perennialDesign.model.colors,
			...EXPLORER_PAINT,
			otherCrates: [0.05, 0.19, 0.045]
		}
	}
};
