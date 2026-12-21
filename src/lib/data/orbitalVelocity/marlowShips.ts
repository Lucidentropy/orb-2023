import type { ModelPart } from '$lib/types/orbitalVelocity';
import {
	aerial,
	airlock,
	cab,
	jets,
	litter,
	marlowPaint,
	nacelle,
	pit,
	plates,
	rimLamps,
	rimRing,
	rimWorks,
	rings,
	roundel,
	shell,
	SMOOTH,
	streamlined,
	thruster,
	turntable,
	vent,
	type Streamlined,
	type Turntable
} from './marlowParts';
import { blade, skin } from './parcel';
import { dice, oneOf, pipe, steps, under } from './pigeon';
import {
	band,
	block,
	GLASS,
	lathe,
	MIRROR,
	pair,
	ribs,
	sideLights,
	vents,
	type ShipDesign
} from './shipParts';
import { add, beam, blend, type Paint, type Point } from './solidParts';

type Span = [number, number];

const near = { closeUp: true };
const nearBoth = { ...MIRROR, ...near };
/** The line's markings on a hold: an orange arc near the rim on one side and a blue one on the other. */
const livery = (disc: Turntable, turn: number): ModelPart[] => {
	const [inner, outer] = [disc.rim * 0.8, disc.rim * 0.92];
	return [
		...steps(4)
			.slice(1)
			.map((share) =>
				disc.wedge(
					'crates',
					[inner, outer],
					[turn - 58 + share * 44 - 11, turn - 58 + share * 44],
					0.0085,
					0.0015,
					SMOOTH
				)
			),
		disc.wedge('otherCrates', [inner, outer], [turn + 118, turn + 140], 0.0085, 0.0015, SMOOTH),
		disc.wedge('faction', [inner, outer], [turn + 142, turn + 150], 0.0085, 0.0015)
	];
};

/** Feet under a hold. */
const pads = (disc: Turntable, size: number): ModelPart[] =>
	[40, 140].map((angle) => {
		const [x, y] = disc.around(disc.rim * 0.62, angle, 0);
		return block(
			'plating',
			[x, y, -disc.crown(disc.rim * 0.62) - size * 0.2],
			[size, size * 1.5, size * 0.5],
			{
				...MIRROR,
				bevel: size * 0.12
			}
		);
	});

const LOADS = ['Empty', 'Container', 'Tanks'];

export const MILK_RUN: ShipDesign = {
	id: 'milk-run',
	name: 'Milk Run',
	maker: 'marlow',
	tier: 2,
	special: true,
	description:
		'The smallest Marlow, for the stops the bigger ships skipped. Parcels ride in the round hold and one box rides behind it, between the engines. The cab was bolted on wherever it fit.',
	model: {
		colors: marlowPaint,
		details: {
			load: { label: 'Load', min: 0, max: 2, step: 1, start: 1, names: LOADS }
		},
		build: ({ load }) => {
			const disc = turntable(0.36, 0.56, 0.15, [0.115, 0.045]);
			const ring = roundel(disc, 0.15);
			const rows = rings(disc, 0.156, 5);
			const engines = nacelle([0.42, -1, 0], 0.115, 0.46);
			const boom = block('hull', [0.42, -0.25, 0], [0.15, 0.72, 0.09], {
				...MIRROR,
				bevel: 0.02
			});
			const cargo: ModelPart[][] = [
				[],
				[
					block('crates', [0, -0.54, 0], [0.6, 0.56, 0.22], { container: true }),
					...[-0.74, -0.34].map((y) =>
						block('plating', [0.26, y, 0.112], [0.07, 0.05, 0.02], nearBoth)
					)
				],
				[
					...[0, 0.2].flatMap((x): ModelPart[] => [
						lathe(
							'otherCrates',
							[x, 0],
							[
								[-0.82, 0],
								[-0.805, 0.062],
								[-0.77, 0.092],
								[-0.31, 0.092],
								[-0.275, 0.062],
								[-0.26, 0]
							],
							{ mirror: x !== 0 }
						),
						...[-0.7, -0.54, -0.38].map((y) => ({
							color: 'trim' as const,
							ring: 0.094,
							at: [x, y, 0] as Point,
							tube: [0.006, 0.022] as Span,
							mirror: x !== 0
						}))
					])
				]
			];
			return {
				parts: [
					shell(disc),
					...plates(disc, 7, rows),
					...plates(disc, 31, rows).map(under),
					...rimWorks(disc, 12),
					...ring.parts,
					...livery(disc, -30),
					...litter(disc, 16, [0.2, 0.5], [-150, -95], 61),
					...litter(disc, 12, [0.2, 0.5], [100, 160], 62),
					...pipe(
						'plating',
						[
							disc.on(0.2, -70, 0.008),
							disc.on(0.34, -64, 0.008),
							disc.on(0.4, -80, 0.008),
							disc.on(0.52, -78, 0.008)
						],
						0.005
					),
					...aerial(disc.on(0.4, -34), 0.11),
					...cab([0.3, 0.2, 0.03], 0.085, 0.8),

					// Booms back to the engines, with the cradle for the load between them.
					boom,
					...ribs(boom, 6, 'plating', 0.012),
					band(boom, [0.3, 0.38], 'faction', 0.008),
					block('plating', [0, -0.2, 0], [0.64, 0.08, 0.13], { bevel: 0.015 }),
					block('nozzles', [0, -0.243, 0], [0.4, 0.01, 0.09]),
					block('trim', [0, -0.86, -0.02], [0.72, 0.04, 0.06]),
					block('trim', [0.22, -0.53, -0.125], [0.03, 0.66, 0.02], MIRROR),
					...vents(4, [0.42, 0.09], [-0.22, -0.08], 0.046),
					...(cargo[load] ?? []),
					...engines.parts,
					...pads(disc, 0.08),
					...sideLights(0.565, 0.36, 0, 0.7)
				],
				engines: engines.engines,
				hardpoints: {
					guns: pair(0.12, 0.86, 0.052),
					turrets: [ring.mount]
				}
			};
		}
	}
};

const LIT = { light: 'steady' } as const;
const LIT_BOTH = { ...MIRROR, ...LIT };
const OVER = Math.PI / 2;

/**
 * What every streamlined Marlow has on its hull: a dark waistline, a canopy with frames across it,
 * a bar of light across the nose and a dark stripe down its back.
 */
function fittings(
	body: Streamlined,
	{ waist, canopy, lamp, spine }: { waist: Span; canopy: Span; lamp: Span; spine: number }
): ModelPart[] {
	const [back, front] = canopy;
	return [
		body.patch('plating', waist, [-0.11, 0.11], 0.003, MIRROR),
		body.patch('plating', [back - 0.012, front + 0.012], [OVER - 0.86, OVER + 0.86], 0.002),
		body.patch('glass', canopy, [OVER - 0.78, OVER + 0.78], 0.004, GLASS),
		...[0.3, 0.62].map((share) => {
			const y = blend(back, front, share);
			return body.patch('hull', [y, y + 0.005], [OVER - 0.8, OVER + 0.8], 0.0055);
		}),
		body.patch('hull', canopy, [OVER - 0.025, OVER + 0.025], 0.0055),
		body.patch('windows', lamp, [-0.3, 0.3], 0.005, LIT_BOTH),
		body.patch('plating', [spine, back], [OVER - 0.16, OVER + 0.16], 0.0025),
		body.patch('trim', [spine, back - 0.02], [OVER - 0.03, OVER + 0.03], 0.006)
	];
}

/** A thin dark seam over the top of a hull, from one side to the other. */
const seam = (body: Streamlined, y: number) =>
	body.patch('plating', [y, y + 0.004], [0.13, Math.PI - 0.13], 0.002);

/**
 * The round hold of a streamlined Marlow, where the smooth hull gives way to plating: rows of
 * plates on both faces, the rim standing out of the hull with its machinery and lamps, the ring
 * over the pivot, open pits, vents, pipes and the line's markings. `size` is how far out the hull
 * goes there, `clear` the angles that get plates, and `buried` the part of the rim inside the hull.
 */
function holdWorks(
	body: Streamlined,
	middle: number,
	size: number,
	{
		seed,
		clear,
		buried,
		lamps
	}: { seed: number; clear: Span; buried: (angle: number) => boolean; lamps: Span }
) {
	const reach = size * 0.86;
	const top = body.table(middle, reach);
	const below = body.below.table(middle, reach);
	const hub = size * 0.64;
	const rim = turntable(middle, size * 1.065, hub, [top.crown(hub) * 0.91, size * 0.072]);
	const ring = roundel(top, size * 0.235);
	const from = size * 0.25;
	const rows = steps(5).map((share) => blend(from, reach, share));
	const edge = [reach - 0.004, size * 0.96, rim.rim + 0.004];
	const at = (r: number, angle: number) => top.on(size * r, angle, 0.008);
	const bay = (r: number, angle: number): ModelPart => {
		const [x, y] = top.around(size * r, angle, 0);
		return block(
			'plating',
			[x, y, -below.crown(size * r) - 0.006],
			[size * 0.2, size * 0.3, 0.03],
			{ ...MIRROR, bevel: 0.008 }
		);
	};
	return {
		top,
		rim,
		mount: ring.mount,
		parts: [
			body.arc('plating', middle, [from, reach], clear, 0.0012),
			under(body.below.arc('plating', middle, [from, reach], [-180, 180], 0.0012)),
			...plates(top, seed, rows, clear, 12),
			...plates(below, seed + 17, rows, [-180, 180], 12).map(under),

			rimRing(rim, size * 0.81),
			...plates(rim, seed + 3, edge, [-180, 180], 10),
			...plates(rim, seed + 29, edge, [-180, 180], 10).map(under),
			...rimWorks(rim, seed + 5, buried),
			...rimLamps(rim, lamps, 9),
			...livery(rim, 130),
			...ring.parts,

			...pit(top, [size * 0.48, size * 0.72], [52, 70], seed + 1),
			...pit(top, [size * 0.44, size * 0.66], [-126, -108], seed + 2),
			top.wedge('crates', [size * 0.4, size * 0.55], [96, 108], 0.008, 0.002, SMOOTH),
			top.wedge('otherCrates', [size * 0.55, size * 0.7], [-84, -72], 0.008, 0.002, SMOOTH),
			top.wedge('faction', [size * 0.7, size * 0.86], [-60, -51], 0.008, 0.002),
			...litter(top, 20, [size * 0.3, size * 0.76], [100, 148], seed + 61),
			...litter(top, 16, [size * 0.3, size * 0.76], [-98, -52], seed + 62),
			...litter(below, 22, [size * 0.3, size * 0.76], [40, 140], seed + 63).map(under),
			...litter(below, 22, [size * 0.3, size * 0.76], [-140, -40], seed + 64).map(under),
			...pipe('plating', [at(0.3, 80), at(0.52, 86), at(0.58, 98), at(0.8, 94)], 0.0045),
			...pipe('trim', [at(0.3, 84), at(0.5, 90), at(0.56, 102), at(0.8, 98)], 0.0035),
			...pipe('plating', [at(0.32, -70), at(0.5, -64), at(0.56, -48), at(0.82, -46)], 0.0045),
			...vent(top, size * 0.56, 152, size * 0.085),
			...vent(top, size * 0.56, -152, size * 0.085),
			...aerial(top.on(size * 0.6, -36), size * 0.2),
			bay(0.5, 40),
			bay(0.5, 140),
			...sideLights(rim.rim + 0.004, middle, 0, 0.4)
		]
	};
}

/** The same place on both sides of a hull. */
const onBoth = ([x, y, z]: Point) => pair(x, y, z);

const MAIL = streamlined([
	[1, 0, 0, 0],
	[0.975, 0.03, 0.018, 0.014],
	[0.92, 0.054, 0.042, 0.03],
	[0.8, 0.074, 0.07, 0.046],
	[0.62, 0.086, 0.084, 0.056],
	[0.42, 0.098, 0.088, 0.062],
	[0.28, 0.12, 0.092, 0.07],
	[0.2, 0.165, 0.095, 0.08],
	[0.14, 0.265, 0.098, 0.09],
	[0.08, 0.336, 0.1, 0.096],
	[0, 0.4, 0.1, 0.1],
	[-0.08, 0.44, 0.1, 0.1],
	[-0.25, 0.47, 0.1, 0.1],
	[-0.42, 0.44, 0.1, 0.1],
	[-0.5, 0.4, 0.098, 0.098],
	[-0.58, 0.34, 0.092, 0.092],
	[-0.66, 0.27, 0.08, 0.08],
	[-0.74, 0.19, 0.064, 0.064],
	[-0.81, 0.11, 0.044, 0.044],
	[-0.87, 0.05, 0.024, 0.022],
	[-0.9, 0, 0, 0]
]);

export const NIGHT_MAIL: ShipDesign = {
	id: 'night-mail',
	name: 'Night Mail',
	maker: 'marlow',
	tier: 4,
	special: true,
	description:
		'The line’s express, and the last ship Marlow drew: a smooth nose and neck that run into the round hold, with the sorting deck behind a strip of lit windows. It was meant to save the Circuit, and it was at least very fast.',
	model: {
		colors: marlowPaint,
		finish: 2,
		details: {},
		build: () => {
			const hold = holdWorks(MAIL, -0.25, 0.47, {
				seed: 7,
				clear: [-180, 180],
				buried: (angle) => angle < 24 || angle > 150,
				lamps: [30, 138]
			});
			const engines = thruster([0.3, -1, 0], 0.085, 0.62);
			const thick = (share: number) => blend(0.014, 0.004, share);
			const fin = skin(
				'hull',
				blade(
					[
						[0.33, -0.5, 0.04],
						[0.47, -0.76, 0.1],
						[0.55, -0.95, 0.14]
					],
					[
						[0.33, -0.86, 0.04],
						[0.47, -0.94, 0.1],
						[0.55, -1, 0.14]
					],
					thick,
					20
				),
				MIRROR
			);
			const guns = onBoth(MAIL.on(0.62, 0.85));
			const mast = MAIL.at(0, 0.5);
			return {
				parts: [
					...MAIL.hull('hull'),
					...fittings(MAIL, {
						waist: [-0.84, 0.94],
						canopy: [0.66, 0.9],
						lamp: [0.945, 0.975],
						spine: 0.2
					}),
					...hold.parts,

					// The sorting deck's windows, one unbroken strip down each side of the neck.
					MAIL.patch('plating', [0.2, 0.62], [0.3, 0.62], 0.002, MIRROR),
					MAIL.patch('windows', [0.215, 0.605], [0.4, 0.52], 0.004, LIT_BOTH),
					...[0.3, 0.4, 0.5].map((y) =>
						MAIL.patch('plating', [y, y + 0.006], [0.38, 0.54], 0.0055, MIRROR)
					),

					// Seams, hatches, pipes and a keel along the neck.
					...[0.925, 0.645, 0.632, 0.19, 0.176].map((y) => seam(MAIL, y)),
					MAIL.patch('plating', [0.2, 0.6], [Math.PI + 0.7, Math.PI * 2 - 0.7], 0.003),
					MAIL.patch('trim', [0.26, 0.56], [Math.PI * 1.5 - 0.2, Math.PI * 1.5 + 0.2], 0.008),
					MAIL.patch('trim', [0.5, 0.56], [OVER + 0.24, OVER + 0.56], 0.003),
					MAIL.patch('plating', [0.335, 0.37], [OVER - 0.56, OVER - 0.24], 0.003),
					MAIL.patch('otherCrates', [0.43, 0.46], [OVER - 0.56, OVER - 0.24], 0.003),
					...pipe(
						'trim',
						[
							MAIL.on(0.6, OVER - 0.75, 0.003),
							MAIL.on(0.3, OVER - 0.75, 0.003),
							MAIL.on(0.24, OVER - 0.95, 0.003),
							MAIL.on(0.17, OVER - 0.95, 0.003)
						],
						0.0038,
						nearBoth
					),
					...airlock([0.092, 0.42, -0.012], 0.032),
					...jets(add(MAIL.on(0.86, 0.35), [-0.004, 0, 0]), 0.014),
					...jets(add(MAIL.on(-0.79, 0.3), [-0.006, 0, 0]), 0.016),
					beam('plating', mast, add(mast, [0, -0.05, 0.085]), 0.03, 0.008, {}, 0.18),
					beam('trim', add(mast, [0, -0.1, 0]), add(mast, [0, -0.1, 0.05]), 0.004, 0.002),
					...guns.map((gun) => block('plating', gun, [0.022, 0.09, 0.02], { bevel: 0.005 })),

					// Fins and a mast over the stern, and the tail lamps.
					...[150, 164, 196, 210].map((angle) =>
						beam(
							'plating',
							hold.top.on(0.34, angle, 0.004),
							hold.top.on(0.36, angle, 0.05),
							0.014,
							0.004,
							{},
							0.25
						)
					),
					beam('trim', hold.top.on(0.38, 180), hold.top.on(0.38, 180, 0.075), 0.004, 0.002),
					MAIL.patch('leftLight', [-0.88, -0.845], [0.25, 0.7], 0.004, LIT_BOTH),

					// The engines at the back of the hold, each with a swept fin above and below.
					...engines.parts,
					fin,
					under(fin),
					block('faction', [0.55, -0.975, 0.14], [0.012, 0.06, 0.012], MIRROR),
					block('hull', [0.3, -0.62, 0], [0.1, 0.3, 0.07], { ...MIRROR, bevel: 0.02 }),
					block('plating', [0.3, -0.6, 0.036], [0.05, 0.2, 0.012], { ...MIRROR, bevel: 0.004 })
				],
				engines: engines.engines,
				hardpoints: {
					guns,
					turrets: [hold.mount, [0, -0.25, -hold.mount[2]]]
				}
			};
		}
	}
};

const GOODS_HEAD = streamlined([
	[1, 0, 0, 0],
	[0.985, 0.045, 0.02, 0.018],
	[0.96, 0.1, 0.04, 0.036],
	[0.925, 0.16, 0.056, 0.052],
	[0.88, 0.215, 0.068, 0.066],
	[0.82, 0.272, 0.076, 0.076],
	[0.74, 0.321, 0.082, 0.082],
	[0.67, 0.343, 0.085, 0.085],
	[0.6, 0.35, 0.086, 0.086],
	[0.53, 0.343, 0.088, 0.088],
	[0.46, 0.321, 0.092, 0.092],
	[0.4, 0.287, 0.098, 0.096],
	[0.35, 0.245, 0.106, 0.1],
	[0.3, 0.195, 0.115, 0.106],
	[0.27, 0.165, 0.12, 0.11],
	[0.25, 0.15, 0.12, 0.11]
]);

const GOODS_TAIL = streamlined(
	[
		[-0.57, 0.14, 0.12, 0.11],
		[-0.6, 0.18, 0.135, 0.125],
		[-0.66, 0.25, 0.14, 0.13],
		[-0.74, 0.3, 0.128, 0.118],
		[-0.82, 0.29, 0.104, 0.094],
		[-0.89, 0.23, 0.074, 0.066],
		[-0.94, 0.12, 0.04, 0.034],
		[-0.96, 0, 0, 0]
	],
	48
);

/** Where the train of cars starts behind the hold, and where the pusher takes over. */
const TRAIN: Span = [-0.6, 0.27];
const COUPLING = 0.024;
const CAR = { r: 0.2, squash: 0.8 };

/**
 * A smooth car: a stripe and frames around it, a line of light and a door on each side, hatches
 * on top and a skid below.
 */
function car(y: number, long: number, stripe: Paint, seed: number): ModelPart[] {
	const [back, front] = [y - long / 2, y + long / 2];
	const { r, squash } = CAR;
	const roof = r * squash;
	const random = dice(seed);
	const hoop = (color: Paint, at: number, size: Span, out = 0.002): ModelPart => ({
		color,
		ring: r + out,
		at: [0, at, 0],
		tube: size,
		squash
	});
	const frames = Math.max(2, Math.round(long / 0.07));
	return [
		lathe(
			'hull',
			[0, 0],
			[
				[back, r * 0.62],
				[back + 0.014, r * 0.88],
				[back + 0.045, r],
				[front - 0.045, r],
				[front - 0.014, r * 0.88],
				[front, r * 0.62]
			],
			{ squash }
		),
		hoop(stripe, front - 0.075, [0.004, 0.026], 0.001),
		hoop('plating', front - 0.047, [0.005, 0.006]),
		hoop('plating', back + 0.047, [0.005, 0.006]),
		...steps(frames)
			.slice(1, -1)
			.map((share) => hoop('trim', blend(back + 0.05, front - 0.105, share), [0.004, 0.005])),

		block('plating', [r - 0.002, y, 0], [0.008, long - 0.13, 0.034], MIRROR),
		block('windows', [r, y, 0], [0.008, long - 0.15, 0.012], LIT_BOTH),
		// Doors and their rails.
		block('trim', [r * 0.93, y - long * 0.12, 0.07], [0.012, long * 0.26, 0.05], {
			...MIRROR,
			bevel: 0.003
		}),
		block('plating', [r * 0.955, y - long * 0.12, 0.07], [0.008, long * 0.2, 0.034], nearBoth),
		block('trim', [r * 0.93, y, -0.07], [0.01, long - 0.14, 0.008], nearBoth),
		// Hatches and boxes along the roof, beside the fairing.
		...Array.from({ length: 4 }, (_, i) => {
			const along = blend(back + 0.07, front - 0.11, (i + random() * 0.6) / 4);
			const x = 0.07 + random() * 0.04;
			return block(
				oneOf(['plating', 'trim', 'plating', 'hull'], random()),
				[x, along, roof * Math.sqrt(1 - (x / r) ** 2) + 0.001],
				[0.03 + random() * 0.02, 0.02 + random() * 0.03, 0.012 + random() * 0.008],
				{ ...MIRROR, bevel: 0.003 }
			);
		}),
		block('trim', [0, front - 0.05, roof + 0.012], [0.11, 0.016, 0.022], near),
		block('trim', [0, back + 0.05, roof + 0.012], [0.11, 0.016, 0.022], near),
		// A skid underneath.
		block('plating', [0, y, -roof - 0.001], [0.1, long - 0.08, 0.018], { bevel: 0.006 }),
		block('trim', [0.035, y, -roof - 0.012], [0.012, long - 0.12, 0.008], nearBoth),

		// The coupling to the next one back, with its lines.
		lathe(
			'plating',
			[0, 0],
			[
				[back - COUPLING - 0.004, r * 0.6],
				[back + 0.004, r * 0.6]
			],
			{ squash }
		),
		hoop('trim', back - COUPLING / 2, [0.005, 0.006], r * -0.38),
		...[-0.06, 0.06].map((z) =>
			block('trim', [0.1, back - COUPLING / 2, z], [0.012, COUPLING + 0.012, 0.012], {
				...MIRROR,
				...near,
				round: true
			})
		)
	];
}

export const SLOW_GOODS: ShipDesign = {
	id: 'slow-goods',
	name: 'Slow Goods',
	maker: 'marlow',
	tier: 5,
	special: true,
	description:
		'The freight set from the same drawing board as the Night Mail: a round hold in front, a train of smooth cars behind it and a pusher at the back. Cars were added and dropped along the route, so it rarely left with as many as it came in with.',
	model: {
		colors: marlowPaint,
		finish: 2,
		details: {
			cars: { label: 'Cars', min: 2, max: 5, step: 1, start: 3 }
		},
		build: ({ cars }) => {
			const hold = holdWorks(GOODS_HEAD, 0.6, 0.35, {
				seed: 43,
				clear: [42, 318],
				buried: (angle) => angle < 32 || angle > 146,
				lamps: [38, 136]
			});
			const inner = thruster([0.095, -1, 0], 0.068, 0.36);
			const outer = thruster([0.245, -1, 0], 0.068, 0.36);
			const long = (TRAIN[1] - TRAIN[0] - COUPLING * (cars - 1)) / cars;
			const stripes: Paint[] = ['faction', 'crates', 'otherCrates', 'crates', 'otherCrates'];
			const roof = CAR.r * CAR.squash;
			const guns = onBoth(GOODS_HEAD.on(0.84, 0.5));
			const mast = GOODS_TAIL.at(0, -0.68);
			return {
				parts: [
					...GOODS_HEAD.hull('hull'),
					...fittings(GOODS_HEAD, {
						waist: [0.26, 0.95],
						canopy: [0.82, 0.935],
						lamp: [0.95, 0.978],
						spine: 0.84
					}),
					...hold.parts,
					seam(GOODS_HEAD, 0.955),
					GOODS_HEAD.patch('plating', [0.29, 0.44], [0.3, 0.62], 0.002, MIRROR),
					GOODS_HEAD.patch('windows', [0.3, 0.43], [0.4, 0.52], 0.004, LIT_BOTH),
					...jets(add(GOODS_HEAD.on(0.93, 0.3), [-0.004, 0, 0]), 0.014),
					...guns.map((gun) => block('plating', gun, [0.022, 0.08, 0.02], { bevel: 0.005 })),
					block('plating', [0, 0.262, 0], [0.3, 0.03, 0.2], { bevel: 0.05 }),

					...Array.from({ length: cars }, (_, i) =>
						car(
							TRAIN[1] - long / 2 - i * (long + COUPLING),
							long,
							stripes[i % stripes.length],
							91 + i * 7
						)
					).flat(),
					// A fairing over the whole train, with a conduit along each side of it.
					block('hull', [0, -0.165, roof + 0.004], [0.07, 0.9, 0.03], { bevel: 0.012 }),
					block('plating', [0, -0.165, roof + 0.02], [0.022, 0.86, 0.004]),
					block('trim', [0.04, -0.165, roof + 0.004], [0.008, 0.88, 0.008], {
						...MIRROR,
						round: true
					}),
					...steps(11).map((share) =>
						block(
							'plating',
							[0, blend(0.24, -0.57, share), roof + 0.02],
							[0.05, 0.008, 0.006],
							near
						)
					),

					// The pusher, with four engines in its stern.
					...GOODS_TAIL.hull('hull'),
					GOODS_TAIL.patch('plating', [-0.93, -0.6], [-0.11, 0.11], 0.003, MIRROR),
					GOODS_TAIL.patch('faction', [-0.7, -0.67], [0.3, Math.PI - 0.3], 0.003),
					GOODS_TAIL.patch('plating', [-0.86, -0.74], [OVER - 0.5, OVER + 0.5], 0.003, {
						surface: 'radiator'
					}),
					...[-0.635, -0.722, -0.875].map((y) => seam(GOODS_TAIL, y)),
					GOODS_TAIL.patch('trim', [-0.83, -0.76], [0.35, 0.75], 0.003, MIRROR),
					GOODS_TAIL.patch('plating', [-0.815, -0.775], [0.42, 0.68], 0.006, MIRROR),
					GOODS_TAIL.patch('crates', [-0.66, -0.62], [OVER + 0.3, OVER + 0.7], 0.003),
					GOODS_TAIL.patch('plating', [-0.9, -0.62], [Math.PI + 0.7, Math.PI * 2 - 0.7], 0.003),
					GOODS_TAIL.patch('leftLight', [-0.925, -0.895], [0.3, 0.75], 0.004, LIT_BOTH),
					...pipe(
						'trim',
						[
							GOODS_TAIL.on(-0.62, OVER - 0.55, 0.003),
							GOODS_TAIL.on(-0.72, OVER - 0.75, 0.003),
							GOODS_TAIL.on(-0.86, OVER - 0.75, 0.003)
						],
						0.004,
						nearBoth
					),
					...jets(add(GOODS_TAIL.on(-0.7, 0.3), [-0.006, 0, 0]), 0.018),
					...airlock([0.29, -0.76, -0.02], 0.036),
					...aerial(add(mast, [0.09, 0, -0.01]), 0.07),
					beam('plating', mast, add(mast, [0, -0.06, 0.09]), 0.034, 0.008, {}, 0.18),
					...[-1, 1].map((side) =>
						beam(
							'plating',
							GOODS_TAIL.at(side * 0.17, -0.8),
							add(GOODS_TAIL.at(side * 0.19, -0.86), [0, 0, 0.07]),
							0.04,
							0.01,
							{},
							0.2
						)
					),
					...inner.parts,
					...outer.parts
				],
				engines: [...inner.engines, ...outer.engines],
				hardpoints: {
					guns,
					turrets: [hold.mount, [0, -0.7, 0.136], [0, 0.6, -hold.mount[2]], [0, -0.7, -0.126]]
				}
			};
		}
	}
};
