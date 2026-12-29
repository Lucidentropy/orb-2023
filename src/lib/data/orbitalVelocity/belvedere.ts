import type { ModelPart } from '$lib/types/orbitalVelocity';
import { design } from './catalogKit';
import { form, LIT, near, steps } from './hullForms';
import {
	backWorks,
	cabinDeck,
	collars,
	framedGlass,
	glassHall,
	longNose,
	PASSENGER_PAINT,
	ringedPod,
	stripedWing,
	trussJoint
} from './passengerLook';
import { block, mast, MIRROR, type ShipDesign } from './shipParts';
import { beam } from './solidParts';

type Span = [number, number];

/** How many meters a unit of the model is. */
const UNIT = 170;
const [X, R] = [0.27, 0.082];
/** The stretches of the two long hulls that the cabins are in, each joined to the next by a truss. */
const FORE = [...longNose(0.98, 0.3, R), [0.3, R, R, 0, -R]];
const WAIST = [
	[0.23, R, R, 0, -R],
	[-0.24, R, R, 0, -R]
];
const AFT = [
	[-0.31, R, R, 0, -R],
	[-0.8, R, R, 0, -R],
	[-0.87, R * 0.84, R * 0.84, 0, -R * 0.84]
];
const HALL: Span = [-0.4, 0.4];
const HALL_R = 0.15;
const BOW = [...longNose(0.84, 0.32, HALL_R, 0.085), [0.46, HALL_R, 0.085, 0, -0.085]];
const STERN = [
	[-0.46, HALL_R, 0.085, 0, -0.085],
	[-0.6, 0.11, 0.075, 0, -0.075],
	[-0.74, 0.06, 0.055, 0, -0.055]
];

const belvedereDesign = design(
	'belvedere',
	'Belvedere',
	'nightjar',
	4,
	'Drums',
	'Two hulls of cabins with a park between them, all of it under glass. Seats 420, and every one of them has something to look at. The best view is from the lounge at the front, so get there early.',
	(k, e) => {
		const { parts, station, finish } = k;
		const [fore, waist, aft] = [FORE, WAIST, AFT].map((table) => form(table, X));
		const [bow, stern] = [form(BOW), form(STERN)];
		const hall = glassHall(UNIT, HALL, HALL_R, {
			high: 0.115,
			under: 0.085,
			lodges: 9,
			pools: 0,
			seed: 431
		});
		parts.push(
			...fore.body('hull', { back: 0.86, depth: 0.03 }),
			...waist.body('hull', { front: 0.86, back: 0.86, depth: 0.03 }),
			...aft.body('hull', { front: 0.86, back: 0.86, depth: 0.04 }),
			...collars(fore, [0.3, 0.67], 0.014),
			...collars(waist, [-0.24, 0.23], 0.014),
			...collars(aft, [-0.79, -0.31], 0.014),
			...trussJoint([X, 0], R, [0.23, 0.3]),
			...trussJoint([X, 0], R, [-0.31, -0.24])
		);
		const decks = [0.036, 0.013, -0.01, -0.033, -0.056];
		for (const [i, z] of decks.entries()) {
			const more = i > 3 ? near : {};
			parts.push(
				...cabinDeck(fore, UNIT, z, [0.33, 0.64], 411 + i, more),
				...cabinDeck(waist, UNIT, z, [-0.21, 0.19], 421 + i, more),
				...cabinDeck(aft, UNIT, z, [i > 2 ? -0.74 : -0.52, -0.35], 431 + i, more)
			);
		}

		// Glazed noses, and skylights along the backs.
		parts.push(
			...framedGlass(fore, [0.885, 0.93], [38, 84], [2, 3], { edge: 0.004 }),
			...framedGlass(fore, [0.82, 0.872], [24, 82], [4, 5], { edge: 0.004 }),
			...framedGlass(fore, [0.75, 0.806], [22, 54], [4, 3], { edge: 0.004 }),
			...framedGlass(fore, [0.69, 0.736], [20, 48], [4, 3], { edge: 0.004 }),
			...[0.74, 0.68].map((y) => fore.seam(y, [0, 360])),
			...[0.36, 0.46, 0.56].flatMap((y) =>
				framedGlass(fore, [y, y + 0.06], [72, 108], [4, 2], { edge: 0.004 })
			),
			...[-0.18, -0.06, 0.06].flatMap((y) =>
				framedGlass(waist, [y, y + 0.08], [72, 108], [5, 2], { edge: 0.004 })
			),
			...backWorks(aft, [-0.74, -0.36], 443, 0.011),
			...[-0.55, -0.68].map((y) => aft.seam(y, [0, 360]))
		);

		// The hall between them, with the lounge ahead of it and the ship's own rooms behind.
		parts.push(
			...hall.parts,
			...bow.body('hull', { back: 0.9, depth: 0.02 }),
			...stern.body('hull', { front: 0.9, back: 0.8, depth: 0.02 }),
			bow.hoop('hull', [0.46, 0.475], 0.006),
			stern.hoop('hull', [-0.475, -0.46], 0.006),
			block('plating', [0, 0.43, 0], [HALL_R * 1.7, 0.07, 0.12]),
			block('plating', [0, -0.43, 0], [HALL_R * 1.7, 0.07, 0.12]),
			...steps(6).flatMap((at): ModelPart[] => {
				const x = HALL_R * 0.9 * (at * 2 - 1);
				return [0.4, -0.46].map((y) =>
					beam('trim', [x, y, 0.06], [x + 0.02, y + 0.06, 0.06], 0.005, 0.005)
				);
			}),
			...framedGlass(bow, [0.735, 0.785], [30, 86], [2, 5], { edge: 0.004 }),
			...framedGlass(bow, [0.665, 0.722], [18, 86], [3, 8], { edge: 0.004 }),
			...framedGlass(bow, [0.595, 0.652], [14, 86], [3, 9], { edge: 0.004 }),
			bow.hoop('faction', [0.57, 0.577], 0.003),
			bow.seam(0.55, [0, 360]),
			bow.line(4, [0.48, 0.76], MIRROR),
			...bow.louvre(5, [0.49, 0.54], [74, 106]),
			...bow.works(445, 14, [0.48, 0.55], [40, 70], 0.01, MIRROR),
			...stern.works(447, 22, [-0.62, -0.49], [50, 130], 0.013),
			...stern.louvre(5, [-0.7, -0.63], [60, 120]),
			mast([0, -0.5, 0.082], 0.08),
			...cabinDeck(hall.hull, UNIT, -0.036, [-0.36, 0.36], 451),
			...cabinDeck(hall.hull, UNIT, -0.059, [-0.36, 0.36], 453, near)
		);
		for (const y of [0.36, 0.12, -0.12, -0.36]) {
			const [a, b] = [HALL_R - 0.01, X - R + 0.012];
			parts.push(
				block('hull', [(a + b) / 2, y, -0.012], [b - a, 0.032, 0.026], { ...MIRROR, bevel: 0.003 }),
				block('windows', [(a + b) / 2, y, -0.008], [(b - a) * 0.8, 0.0335, 0.009], {
					...MIRROR,
					...LIT,
					surface: 'ports'
				}),
				...[-1, 1].flatMap((way) => [
					beam('trim', [a, y, -0.03], [b, y + way * 0.09, -0.03], 0.0045, 0.0045, MIRROR),
					beam('trim', [a, y + way * 0.09, 0], [b, y, 0], 0.0045, 0.0045, { ...MIRROR, ...near })
				])
			);
		}
		parts.push(
			beam('trim', [0.07, -0.62, 0], [X - R, -0.5, 0], 0.009, 0.009, MIRROR),
			beam('trim', [0.05, -0.7, 0], [X - R, -0.66, 0], 0.009, 0.009, MIRROR),
			...stripedWing(
				[
					[X + 0.06, -0.38, 0],
					[X + 0.17, -0.52, -0.02],
					[X + 0.27, -0.66, -0.09]
				],
				[
					[X + 0.06, -0.78, 0],
					[X + 0.17, -0.83, -0.02],
					[X + 0.27, -0.89, -0.09]
				],
				[0.02, 0.008],
				{ mark: 0.55 }
			),
			...ringedPod([X + 0.14, 0.042], [-0.87, -0.56], 0.034),
			beam('plating', [X + 0.14, -0.66, 0.02], [X + 0.13, -0.66, -0.01], 0.012, 0.012, MIRROR),
			beam('plating', [X + 0.14, -0.79, 0.02], [X + 0.13, -0.77, -0.01], 0.012, 0.012, MIRROR)
		);
		station(X, -0.275, R * 0.62, 0.02);
		return finish(
			e,
			[
				[X, -0.86, 0, 0.056],
				[X + 0.14, -0.86, 0.042, 0.025],
				[0, -0.73, 0, 0.036]
			],
			[
				[X, 0.99, -0.024, 0.006],
				[X + R, 0.32, 0, 0.01, true]
			],
			[X + 0.27, -0.77, -0.09]
		);
	}
);

export const BELVEDERE: ShipDesign = {
	...belvedereDesign,
	model: {
		...belvedereDesign.model,
		finish: 2,
		colors: { ...belvedereDesign.model.colors, ...PASSENGER_PAINT }
	}
};
