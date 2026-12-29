import { design } from './catalogKit';
import type { ModelPart } from '$lib/types/orbitalVelocity';
import { dice, form, LIT, near, nearBoth } from './hullForms';
import {
	backWorks,
	cabinDeck,
	collars,
	framedGlass,
	glassHall,
	longNose,
	PASSENGER_PAINT,
	ringedPod,
	trussJoint
} from './passengerLook';
import { mast, MIRROR, type ShipDesign } from './shipParts';
import { beam, solid, type More, type Paint, type Point } from './solidParts';

type Span = [number, number];

/** How many meters a unit of the model is. */
const UNIT = 95;
const R = 0.122;
const FORE = [...longNose(1, 0.42, R), [0.3, R, R, 0, -R]];
const AFT = [
	[-0.27, R, R, 0, -R],
	[-0.78, R, R, 0, -R],
	[-0.86, R * 0.84, R * 0.84, 0, -R * 0.84]
];
const HALL: Span = [-0.19, 0.22];
const PODS: Span[] = [
	[0.19, 0.085],
	[0.19, -0.085]
];

/** The cabin wheel: where it is along the hull, half its width, and how far out its floor and roof are. */
const WHEEL = {
	at: -0.42,
	half: 0.076,
	roof: 0.352,
	floor: 0.43,
	slope: 0.024,
	cars: 18,
	spokes: 6
};

/** A wheel of cabins around the hull that turns, so that everyone in it has weight. */
function cabinWheel(): ModelPart[] {
	const { at, half, roof, floor, slope, cars, spokes } = WHEEL;
	const random = dice(353);
	const share = Math.tan(Math.PI / cars);
	const place = (angle: number, along: number, y: number, r: number): Point => [
		Math.cos(angle) * r - Math.sin(angle) * along,
		at + y,
		Math.sin(angle) * r + Math.cos(angle) * along
	];
	const piece = (color: Paint, angle: number, [a, b]: Span, outline: Span[], more: More = {}) => {
		const end = (part: number) => outline.map(([y, r]) => place(angle, part * share * r, y, r));
		return solid(color, end(a), end(b), more);
	};
	/** A strip on the outside of a car, between two shares of the way from one corner to the next. */
	const strip = (from: Span, to: Span, [low, high]: Span, out: number): Span[] => {
		const [dy, dr] = [to[0] - from[0], to[1] - from[1]];
		const long = Math.hypot(dy, dr);
		const corner = (way: number, up: number): Span => [
			from[0] + dy * way + (dr / long) * up,
			from[1] + dr * way - (dy / long) * up
		];
		return [corner(low, -0.002), corner(low, out), corner(high, out), corner(high, -0.002)];
	};
	const outline: Span[] = [
		[-half, roof],
		[half, roof],
		[half, floor - slope],
		[half - slope, floor],
		[slope - half, floor],
		[-half, floor - slope]
	];
	const walls: [Span, Span, Span][] = [
		[outline[1], outline[2], [0.16, 0.42]],
		[outline[1], outline[2], [0.58, 0.84]],
		[outline[2], outline[3], [0.24, 0.76]],
		[outline[4], outline[5], [0.24, 0.76]],
		[outline[5], outline[0], [0.16, 0.42]],
		[outline[5], outline[0], [0.58, 0.84]]
	];
	const joint = outline.map(([y, r]): Span => [y * 0.86, r + (r > 0.4 ? -0.008 : 0.008)]);
	return [
		...Array.from({ length: cars }, (_, i): ModelPart[] => {
			const angle = ((i + 0.5) / cars) * Math.PI * 2;
			return [
				piece('hull', angle, [-0.93, 0.93], outline),
				piece('plating', angle, [0.9, 1.1], joint),
				...walls.flatMap(([from, to, way]) =>
					Array.from({ length: 5 }, (_, n) => {
						const middle = (n - 2) * 0.33;
						const lit = random() < 0.62;
						return piece(
							lit ? 'windows' : 'glass',
							angle,
							[middle - 0.115, middle + 0.115],
							strip(from, to, way, 0.0012),
							lit ? LIT : { gloss: 1 }
						);
					})
				),
				piece('crates', angle, [-0.93, 0.93], strip(outline[3], outline[4], [0.08, 0.2], 0.0014)),
				piece('faction', angle, [-0.93, 0.93], strip(outline[3], outline[4], [0.2, 0.32], 0.0014)),
				piece('trim', angle, [-0.6, 0.6], strip(outline[3], outline[4], [0.46, 0.9], 0.003)),
				piece(
					i % 3 ? 'plating' : 'nozzles',
					angle,
					[-0.42, 0.42],
					strip(outline[3], outline[4], [0.54, 0.82], 0.0045),
					near
				),
				piece('glass', angle, [-0.75, 0.75], strip(outline[0], outline[1], [0.2, 0.8], 0.0016), {
					gloss: 1
				})
			];
		}).flat(),
		...Array.from({ length: spokes }, (_, i): ModelPart[] => {
			const angle = ((i + 0.5) / spokes) * Math.PI * 2;
			const next = angle + (Math.PI * 2) / spokes;
			return [
				beam('hull', place(angle, 0, 0, R * 0.9), place(angle, 0, 0, roof + 0.01), 0.026, 0.02),
				beam('trim', place(angle, 0, 0, R + 0.05), place(angle, 0, 0, R + 0.066), 0.03, 0.03),
				beam(
					'trim',
					place(angle, 0, 0, roof - 0.03),
					place(angle, 0, 0, roof + 0.004),
					0.027,
					0.034
				),
				...[-0.045, 0.045].flatMap((y) => [
					beam(
						'trim',
						place(angle, 0, y * 0.7, R),
						place(angle, 0.03, y, roof),
						0.005,
						0.005,
						near
					),
					beam('trim', place(angle, 0, y, roof), place(next, 0, y * 0.7, R), 0.0028, 0.0028, near)
				])
			];
		}).flat()
	];
}

const excursionDesign = design(
	'excursion',
	'Excursion',
	'vey',
	4,
	'Drums',
	'Sleeps 260 in a wheel of cabins that turns to keep everyone’s feet on the floor. The two pools are in the glass hall in the middle, so go easy on the brakes.',
	(k, e) => {
		const { parts, station, finish } = k;
		const fore = form(FORE);
		const aft = form(AFT);
		const hall = glassHall(UNIT, HALL, R, { pools: 2, seed: 319 });
		parts.push(
			...fore.body('hull', { back: 0.86, depth: 0.04 }),
			...aft.body('hull', { front: 0.86, back: 0.86, depth: 0.05 }),
			...hall.parts,
			...collars(fore, [0.3, 0.56]),
			...collars(aft, [-0.77, -0.27]),
			aft.hoop('plating', [WHEEL.at - 0.075, WHEEL.at + 0.075], 0.003),
			aft.hoop('trim', [WHEEL.at - 0.082, WHEEL.at - 0.07], 0.009),
			aft.hoop('trim', [WHEEL.at + 0.07, WHEEL.at + 0.082], 0.009),
			hall.hull.hoop('hull', [HALL[1] - 0.02, HALL[1]], 0.006),
			hall.hull.hoop('hull', [HALL[0], HALL[0] + 0.02], 0.006),
			...trussJoint([0, 0], R, [0.22, 0.3]),
			...trussJoint([0, 0], R, [-0.27, -0.19])
		);

		// The bridge, and the lounge windows behind it.
		parts.push(
			...framedGlass(fore, [0.865, 0.925], [40, 84], [2, 3]),
			...framedGlass(fore, [0.79, 0.85], [24, 82], [3, 5]),
			...framedGlass(fore, [0.7, 0.772], [22, 52], [4, 3]),
			...framedGlass(fore, [0.61, 0.682], [20, 48], [4, 3]),
			fore.seam(0.6, [0, 360]),
			fore.seam(0.78, [-60, 14], MIRROR),
			fore.line(6, [0.58, 0.93], MIRROR),
			fore.plate('hull', [0.63, 0.67], [-24, 6], 0.005, MIRROR),
			fore.patch('crates', [0.585, 0.596], [60, 72], 0.004, nearBoth),
			...fore.works(341, 14, [0.32, 0.5], [68, 112], 0.013),
			...fore.louvre(6, [0.62, 0.72], [76, 104]),
			mast([0, 0.56, R], 0.06)
		);
		for (const [i, z] of [0.056, 0.014, -0.028, -0.07].entries())
			parts.push(...cabinDeck(fore, UNIT, z, [0.33, 0.515], 311 + i));
		for (const [i, z] of [-0.056, -0.098].entries())
			parts.push(...cabinDeck(hall.hull, UNIT, z, [HALL[0] + 0.03, HALL[1] - 0.03], 331 + i));

		parts.push(
			...backWorks(aft, [-0.75, -0.52], 343, 0.016),
			aft.seam(-0.6, [0, 360]),
			aft.patch('plating', [-0.74, -0.53], [246, 294], 0.004)
		);
		for (const [x, z] of PODS)
			parts.push(
				...ringedPod([x, z], [-0.93, -0.62], 0.052),
				...[-0.67, -0.76].map((y) =>
					beam('trim', [0.08, y, z * 0.7], [x, y - 0.02, z], 0.014, 0.012, MIRROR)
				)
			);
		station(0, -0.235, R * 0.62, 0.026);
		station(0, -0.77, R + 0.008, 0.026);
		const shape = finish(
			e,
			[
				[0, -0.85, 0, 0.072],
				...PODS.map(([x, z]): [number, number, number, number] => [x, -0.92, z, 0.038])
			],
			[
				[0.1, 0.72, -0.05, 0.012],
				[R, 0.31, 0, 0.01, true]
			],
			[0.24, -0.72, 0.085]
		);
		return { ...shape, spinning: { parts: cabinWheel(), speed: 0.2 } };
	}
);

export const EXCURSION: ShipDesign = {
	...excursionDesign,
	model: {
		...excursionDesign.model,
		finish: 2,
		colors: { ...excursionDesign.model.colors, ...PASSENGER_PAINT }
	}
};
