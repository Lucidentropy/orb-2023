import { antiwarpMast, bombTube, fanBarrels, mineRack, repelCoil } from './fighterGear';
import { barrel, blade, drum, form, hose, near, nearBoth, tailFin } from './hullForms';
import {
	block,
	engineType,
	FINS,
	GLASS,
	lathe,
	MIRROR,
	pair,
	WINGS,
	type ShipDesign
} from './shipParts';
import { blend } from './solidParts';
import { prismHull, stationAt, type Station } from './prismHull';
import { yard } from './sund';
import type { ModelPart } from '$lib/types/orbitalVelocity';

/** The fuselage, a chiselled wedge with the seat just ahead of the wing roots. */
const FIGHTER_BODY: Station[] = [
	[0.98, 0.006, -0.004, -0.024, 0.3],
	[0.84, 0.034, 0.016, -0.046, 0.35],
	[0.6, 0.066, 0.042, -0.062, 0.32],
	[0.34, 0.082, 0.056, -0.066, 0.3],
	[0.05, 0.088, 0.062, -0.066, 0.3],
	[-0.5, 0.08, 0.056, -0.06, 0.3],
	[-0.76, 0.056, 0.044, -0.05, 0.3]
];
/** Each of the two big engines, an octagon with its intake well forward. */
const FIGHTER_ENGINE: Station[] = [
	[0.24, 0.072, 0.07, -0.08, 0.42],
	[0.14, 0.104, 0.098, -0.106, 0.42],
	[-0.18, 0.118, 0.11, -0.114, 0.44],
	[-0.62, 0.118, 0.11, -0.114, 0.44],
	[-0.8, 0.098, 0.092, -0.098, 0.44]
];
const ENGINE_X = 0.196;

/**
 * A canopy of framed glass on a deck at height `z`: from `y` back `long`, `wide` to each side and
 * `high` above the deck. Sized by the caller from the ship's length, so seats match on every ship.
 */
export function canopy(
	y: number,
	long: number,
	wide: number,
	z: number,
	high: number
): ModelPart[] {
	const glass = prismHull([
		[y, wide * 0.3, z + high * 0.2, z, 0.5],
		[y - long * 0.38, wide, z + high, z, 0.55],
		[y - long * 0.78, wide * 0.96, z + high * 0.96, z, 0.55],
		[y - long, wide * 0.62, z + high * 0.5, z, 0.5]
	]);
	return [
		...glass.body('glass', GLASS),
		...[0.38, 0.78].map((t) =>
			glass.band('plating', [y - long * t - 0.004, y - long * t + 0.004], 0.002)
		),
		glass.panel('plating', [y - long, y - long * 0.38], 0, [0.4, 0.6], 0.002),
		block('plating', [0, y - long * 0.5, z], [wide * 2.4, long * 1.12, 0.012], { bevel: 0.004 })
	];
}

function platedWing(
	shape: Parameters<typeof blade>[0],
	flaps: [number, number][],
	bays: number
): ModelPart[] {
	const wing = blade(shape);
	const step = 0.68 / bays;
	return [
		wing.body('hull'),
		wing.body('faction', [0.8, 0.95], 0.002),
		wing.body('plating', [0.955, 1], 0.003),
		wing.body('trim', [0.765, 0.785], 0.0025, near),
		...wing.swath(
			'plating',
			[0.04, 0.755],
			() => 0,
			() => 0.07,
			0.0025
		),
		...[1, -1].flatMap((side) => [
			...Array.from({ length: bays }, (_, i): ModelPart[] => {
				const [a, b] = [0.06 + i * step, 0.06 + (i + 0.94) * step];
				return [
					wing.patch('nozzles', [b, b + step * 0.06], [0.1, 0.69], 0.0015, side, near),
					...(i % 3 === 1
						? [
								wing.patch(
									'plating',
									[a + step * 0.06, b - step * 0.06],
									[0.13, 0.37],
									0.002,
									side,
									near
								)
							]
						: []),
					wing.patch(
						'nozzles',
						[blend(a, b, 0.2), blend(a, b, 0.8)],
						[0.53, 0.555],
						0.002,
						side,
						near
					)
				];
			}).flat(),
			wing.patch('nozzles', [0.06, 0.74], [0.4, 0.412], 0.0015, side, near),
			...flaps.flatMap(([a, b]): ModelPart[] => [
				wing.patch('nozzles', [a - 0.01, b + 0.01], [0.71, 0.985], 0.0015, side),
				wing.patch('plating', [a, b], [0.735, 0.975], 0.003, side),
				...[0.18, 0.82].map((share) => {
					const at = blend(a, b, share);
					return wing.plate('trim', [at - 0.012, at + 0.012], [0.66, 0.85], 0.009, side, near);
				})
			])
		])
	];
}

export const FIGHTER: ShipDesign = {
	id: 'fighter',
	name: 'Fighter',
	maker: 'corran',
	tier: 3,
	description:
		'Three engines with a seat on the front. Nothing else in the class keeps up with it, and it has given up nearly everything else to make that so.',
	model: {
		colors: { windows: [1, 0.5, 0.14] },
		details: {
			engine: engineType('Drums'),
			wings: { label: 'Wingspan', min: 0.8, max: 1.4, step: 0.05, start: 1 },
			fins: FINS
		},
		build: ({ engine, wings, fins }) => {
			const k = yard();
			const { parts, box, link, finish } = k;
			const body = prismHull(FIGHTER_BODY);
			const pod = prismHull(FIGHTER_ENGINE, ENGINE_X);
			const tip = 0.56 * wings;
			const seat = 10 / 50;
			const deck = stationAt(FIGHTER_BODY, 0.42)[2];

			// Forward-swept wings from the engines, each ending in a gun pod.
			parts.push(
				...platedWing(
					{
						front: [
							[ENGINE_X + 0.09, -0.2, -0.03],
							[blend(ENGINE_X + 0.09, tip, 0.5), -0.06, -0.03],
							[tip, 0.1, -0.028]
						],
						back: [
							[ENGINE_X + 0.09, -0.6, -0.03],
							[blend(ENGINE_X + 0.09, tip, 0.5), -0.34, -0.03],
							[tip, -0.18, -0.028]
						],
						thick: [0.034, 0.014]
					},
					[
						[0.1, 0.4],
						[0.44, 0.74]
					],
					5
				)
			);
			const gunPod = prismHull(
				[
					[0.14, 0.008, 0.006, -0.01, 0.4],
					[0.08, 0.024, 0.02, -0.022, 0.4],
					[-0.2, 0.026, 0.022, -0.024, 0.4],
					[-0.26, 0.016, 0.014, -0.016, 0.4]
				].map(([y, w, t, b, c]): Station => [y, w, t - 0.028, b - 0.028, c]),
				tip
			);
			parts.push(
				...gunPod.body('hull'),
				gunPod.band('plating', [0.062, 0.084], 0.003),
				gunPod.band('faction', [-0.13, -0.07], 0.002),
				gunPod.band('trim', [-0.206, -0.194], 0.003, near),
				...[0, 2, 4].flatMap((face) => [
					gunPod.panel('nozzles', [-0.05, 0.045], face, [0.2, 0.8], 0.002, near),
					...gunPod.ribs('plating', 6, [-0.04, 0.035], face, [0.2, 0.8], 0.007, 0.005, near)
				]),
				block('trim', [tip, -0.16, -0.001], [0.012, 0.05, 0.012], nearBoth),
				...barrel([tip, 0.1, -0.028], 0.34, 0.03)
			);

			// The fuselage: a sharp nose, plating along the spine and a sensor strip under the chin.
			parts.push(
				...body.body('hull'),
				body.band('plating', [0.93, 0.98], 0.002),
				body.band('trim', [0.924, 0.93], 0.003, near),
				body.band('nozzles', [0.828, 0.833], 0.0015, near),
				body.band('faction', [0.56, 0.6], 0.003),
				body.band('faction', [0.545, 0.551], 0.003, near),
				body.band('nozzles', [0.246, 0.25], 0.0015, near),
				body.band('nozzles', [0.03, 0.034], 0.0015, near),
				body.panel('hull', [0.64, 0.82], 0, [0.12, 0.88], 0.004, near),
				body.panel('plating', [0.66, 0.74], 0, [0.3, 0.7], 0.006, near),
				body.panel('nozzles', [0.765, 0.805], 0, [0.3, 0.7], 0.005, near),
				body.panel('glass', [0.77, 0.8], 0, [0.36, 0.64], 0.007, { ...near, gloss: 1 }),
				body.panel('nozzles', [0.68, 0.87], 3, [0.12, 0.88], 0.003, MIRROR),
				body.panel('glass', [0.8, 0.86], 3, [0.22, 0.78], 0.005, { ...MIRROR, gloss: 1 }),
				...body.ribs('trim', 5, [0.7, 0.775], 3, [0.2, 0.8], 0.006, 0.006, nearBoth),
				body.panel('hull', [0.26, 0.53], 2, [0.1, 0.9], 0.004, MIRROR),
				body.panel('nozzles', [0.44, 0.51], 2, [0.6, 0.8], 0.0055, nearBoth),
				body.panel('trim', [0.28, 0.33], 2, [0.2, 0.42], 0.007, nearBoth),
				body.panel('accent', [0.4, 0.42], 2, [0.2, 0.42], 0.006, nearBoth),
				body.panel('plating', [0.06, 0.235], 2, [0.12, 0.88], 0.004, MIRROR),
				...body.ribs('nozzles', 6, [0.09, 0.2], 2, [0.25, 0.75], 0.009, 0.006, nearBoth),
				...[0.26, 0.4].map((y) =>
					body.panel('hull', [y, y + 0.13], 1, [0.1, 0.9], 0.003, nearBoth)
				),
				body.panel('plating', [-0.7, 0.2], 1, [0.1, 0.9], 0.003, MIRROR),
				body.panel('nozzles', [-0.7, 0.22], 0, [0.04, 0.96], 0.002),
				...[0.04, 0.7].flatMap((left) =>
					[0.05, -0.13, -0.31, -0.49, -0.67].map((y, i) =>
						body.panel('hull', [y, y + 0.168], 0, [left, left + 0.26], i % 2 ? 0.005 : 0.0065, near)
					)
				),
				body.panel('plating', [-0.7, 0.2], 0, [0.34, 0.66], 0.014),
				body.panel('hull', [-0.05, 0.18], 0, [0.37, 0.63], 0.022),
				body.panel('faction', [0.02, 0.05], 0, [0.37, 0.63], 0.0235),
				body.panel('nozzles', [-0.3, -0.08], 0, [0.38, 0.62], 0.0155, near),
				...body.ribs('trim', 11, [-0.29, -0.09], 0, [0.38, 0.62], 0.008, 0.021, near),
				body.panel('hull', [-0.68, -0.33], 0, [0.37, 0.63], 0.02),
				...[-0.64, -0.55, -0.46].map((y) =>
					body.panel('trim', [y, y + 0.045], 0, [0.42, 0.58], 0.025, near)
				),
				body.panel('hull', [-0.68, 0.2], 4, [0.12, 0.88], 0.004),
				body.panel('nozzles', [0.3, 0.52], 4, [0.24, 0.76], 0.003, near),
				...body.ribs('trim', 2, [0.33, 0.49], 4, [0.24, 0.76], 0.012, 0.006, near)
			);

			parts.push(
				...canopy(0.52, seat * 1.2, seat * 0.22, deck, seat * 0.22),
				...prismHull([
					[0.3, 0.032, deck + 0.036, deck - 0.004, 0.55],
					[0.25, 0.032, deck + 0.032, deck - 0.004, 0.5],
					[0.14, 0.016, deck + 0.014, deck - 0.01, 0.4]
				]).body('hull'),
				block('nozzles', [0.034, 0.255, deck + 0.012], [0.006, 0.05, 0.014], nearBoth),
				block('trim', [0.05, 0.4, deck + 0.006], [0.008, 0.2, 0.012], MIRROR),
				...[0.33, 0.4, 0.47].map((y) =>
					block('plating', [0.05, y, deck + 0.009], [0.013, 0.014, 0.012], nearBoth)
				)
			);

			const mouth = prismHull(
				[
					[0.243, 0.06, 0.058, -0.068, 0.42],
					[0.2, 0.06, 0.058, -0.068, 0.42]
				],
				ENGINE_X
			);
			parts.push(
				...pod.body('hull'),
				...[0, 1, 2, 3, 4, 5, 6, 7].map((face) =>
					pod.panel('plating', [0.146, 0.234], face, [0.06, 0.94], 0.004)
				),
				...mouth.body('nozzles'),
				...[-0.044, -0.022, 0, 0.022, 0.044].map((z) =>
					block('trim', [ENGINE_X, 0.241, z - 0.005], [0.11, 0.012, 0.005], nearBoth)
				),
				block('plating', [ENGINE_X, 0.245, -0.005], [0.012, 0.03, 0.126], MIRROR),
				lathe(
					'trim',
					[ENGINE_X, -0.005],
					[
						[0.2, 0.034],
						[0.25, 0.026],
						[0.31, 0.003]
					],
					MIRROR
				),
				pod.band('windows', [0.118, 0.13], 0.005, { light: 'steady' }),
				...[0, 1, 2, 7].map((face) =>
					pod.panel('windows', [-0.66, -0.3], face, [0.47, 0.53], 0.009, { light: 'steady' })
				),
				...[-0.62, -0.53, -0.44, -0.35].map((y) => pod.band('plating', [y, y + 0.022], 0.01)),
				pod.band('plating', [0.05, 0.075], 0.005),
				pod.band('nozzles', [0.036, 0.042], 0.0015, near),
				pod.band('trim', [-0.73, -0.7], 0.005),
				pod.band('nozzles', [-0.692, -0.686], 0.002, near),
				pod.band('plating', [-0.785, -0.745], 0.004),
				pod.panel('faction', [-0.02, 0.02], 0, [0, 1], 0.005),
				pod.panel('faction', [-0.02, 0.02], 1, [0, 1], 0.005),
				pod.panel('faction', [-0.02, 0.02], 7, [0, 1], 0.005),
				pod.panel('hull', [-0.26, -0.04], 0, [0.08, 0.92], 0.006),
				pod.panel('nozzles', [-0.2, -0.1], 0, [0.26, 0.74], 0.0075, near),
				...pod.ribs('trim', 6, [-0.19, -0.11], 0, [0.26, 0.74], 0.007, 0.012, near),
				pod.panel('plating', [-0.66, -0.29], 0, [0.08, 0.92], 0.004),
				...[1, 7].flatMap((face) => [
					pod.panel('hull', [-0.26, -0.04], face, [0.08, 0.92], 0.004, near),
					pod.panel('hull', [-0.46, -0.28], face, [0.08, 0.92], 0.006, near),
					pod.panel('hull', [-0.67, -0.48], face, [0.08, 0.92], 0.004, near),
					pod.panel('trim', [-0.4, -0.34], face, [0.3, 0.7], 0.009, near)
				]),
				pod.panel('nozzles', [-0.21, 0.01], 2, [0.06, 0.94], 0.002),
				pod.panel('faction', [-0.2, -0.05], 2, [0.08, 0.92], 0.007),
				pod.panel('trim', [-0.03, 0.005], 2, [0.12, 0.88], 0.006, near),
				pod.panel('plating', [-0.66, -0.1], 4, [0.1, 0.9], 0.004),
				...pod.ribs('nozzles', 7, [-0.58, -0.3], 4, [0.25, 0.75], 0.012, 0.007, near),
				pod.panel('nozzles', [-0.66, -0.24], 3, [0.3, 0.7], 0.002, near),
				...pod.ribs('trim', 8, [-0.64, -0.26], 3, [0.24, 0.76], 0.012, 0.007, near)
			);
			for (const y of [-0.1, -0.3, -0.5])
				link([0.08, y, 0.0], [ENGINE_X - 0.1, y, 0.0], 0.03, y === -0.3 ? 'trim' : 'plating');
			box('nozzles', ENGINE_X, -0.81, 0, 0.15, 0.02, 0.15, 0.01);

			// A third engine rides on the spine.
			const booster = prismHull([
				[-0.02, 0.022, 0.1, 0.05, 0.45],
				[-0.12, 0.056, 0.162, 0.05, 0.44],
				[-0.2, 0.066, 0.18, 0.04, 0.44],
				[-0.62, 0.066, 0.18, 0.04, 0.44],
				[-0.74, 0.054, 0.166, 0.05, 0.44]
			]);
			parts.push(
				...booster.body('hull'),
				...[0, 1, 2, 6, 7].flatMap((face) => [
					booster.panel('nozzles', [-0.115, -0.035], face, [0.14, 0.86], 0.003),
					booster.panel('hull', [-0.4, -0.23], face, [0.08, 0.92], 0.005, near),
					booster.panel('plating', [-0.6, -0.42], face, [0.08, 0.92], 0.004, near)
				]),
				...booster.ribs('trim', 4, [-0.1, -0.05], 0, [0.2, 0.8], 0.006, 0.006, near),
				booster.band('faction', [-0.205, -0.17], 0.005),
				booster.band('windows', [-0.222, -0.212], 0.004, { light: 'steady' }),
				booster.band('plating', [-0.7, -0.65], 0.006),
				booster.band('trim', [-0.68, -0.672], 0.009, near)
			);

			// Canted twin fins on the engines, and small ventral strakes.
			const height = 0.17 * fins;
			if (height) {
				const at = (share: number, y: number): [number, number, number] => [
					ENGINE_X + 0.05 + 0.6 * height * share,
					y,
					0.095 + height * share
				];
				parts.push(
					...platedWing(
						{
							front: [at(-0.12, -0.44), at(0.25, -0.536), at(0.65, -0.708), at(1, -0.81)],
							back: [at(-0.12, -0.84), at(0.25, -0.854), at(0.65, -0.883), at(1, -0.912)],
							thick: [0.014, 0.007]
						},
						[[0.2, 0.7]],
						4
					),
					...prismHull(
						[
							[-0.38, 0.006, 0.114, 0.09, 0.4],
							[-0.46, 0.022, 0.13, 0.09, 0.45],
							[-0.76, 0.024, 0.132, 0.09, 0.45],
							[-0.84, 0.014, 0.12, 0.09, 0.4]
						],
						ENGINE_X + 0.04
					).body('plating')
				);
			}
			parts.push(
				...tailFin(-0.1 * fins, {
					x: ENGINE_X,
					z: -0.11,
					rear: -0.78,
					front: -0.56,
					lean: -0.3,
					thick: 0.012
				})
			);

			const out = finish(
				engine,
				[
					[ENGINE_X, -0.8, -0.003, 0.088],
					[0, -0.75, 0.108, 0.05]
				],
				[],
				[tip + 0.03, -0.16, -0.028]
			);
			return {
				...out,
				hardpoints: {
					guns: pair(tip, 0.44, -0.028),
					turrets: []
				}
			};
		}
	}
};

/** The cockpit pod between the engines: one seat, a short armored nose and a spine behind. */
const HEAVY_POD: Station[] = [
	[0.78, 0.008, -0.01, -0.03, 0.3],
	[0.66, 0.04, 0.014, -0.052, 0.35],
	[0.44, 0.068, 0.04, -0.066, 0.32],
	[0.2, 0.076, 0.05, -0.068, 0.3],
	[-0.3, 0.072, 0.05, -0.064, 0.3],
	[-0.56, 0.05, 0.04, -0.05, 0.3]
];

export const HEAVY_FIGHTER: ShipDesign = {
	id: 'heavy-fighter',
	name: 'Heavy fighter',
	maker: 'corran',
	tier: 3,
	description:
		'A seat strapped between two engines, each with three barrels through the middle. The coil behind the seat throws off anything that gets too close.',
	model: {
		colors: { windows: [0.2, 0.85, 1] },
		details: {
			engine: engineType('Bells'),
			nacelles: { label: 'Nacelle size', min: 0.8, max: 1.25, step: 0.05, start: 1 },
			barrels: { label: 'Barrel length', min: 0.3, max: 1.3, step: 0.05, start: 1 },
			fins: FINS
		},
		build: ({ engine, nacelles, barrels, fins }) => {
			const k = yard();
			const { parts, box, link, finish } = k;
			const x = 0.32 + 0.17 * nacelles;
			const r = 0.15 * nacelles;
			const pod = prismHull(HEAVY_POD);
			const nacelle = drum(
				[x, 0],
				[
					[0.4, r * 0.56],
					[0.34, r * 0.8],
					[0.22, r * 0.97],
					[0.08, r * 1.02],
					[-0.5, r * 1.02],
					[-0.62, r * 0.94],
					[-0.7, r * 0.82]
				]
			);
			// Armor wrapped around the outside of each nacelle.
			const cowl = form(
				[
					[0.2, r * 0.66, r * 0.5, 0, -r * 0.5, 0.8],
					[0.12, r * 0.9, r * 0.72, 0, -r * 0.72, 0.7],
					[-0.05, r * 0.96, r * 0.8, 0, -r * 0.8, 0.64],
					[-0.4, r * 0.96, r * 0.8, 0, -r * 0.8, 0.64],
					[-0.56, r * 0.8, r * 0.6, 0, -r * 0.6, 0.72]
				],
				x + r * 0.3
			);
			const seat = 10 / 60;
			const deck = stationAt(HEAVY_POD, 0.36)[2];
			const muzzle = 0.36 + 0.62 * barrels;

			// The straight wing the seat is strapped into, with feed lines over it.
			const wing = prismHull(
				[
					[0.06, (x - r - 0.05) / 2, 0.022, -0.03, 0.3],
					[-0.48, (x - r - 0.05) / 2, 0.022, -0.03, 0.3]
				],
				(x - r + 0.05) / 2
			);
			parts.push(
				...wing.body('plating'),
				wing.panel('hull', [-0.44, 0.02], 0, [0.06, 0.94], 0.004),
				...wing.ribs('plating', 5, [-0.4, -0.02], 0, [0.1, 0.9], 0.008, 0.007),
				wing.panel('faction', [-0.1, 0.0], 0, [0.6, 0.94], 0.007),
				wing.panel('nozzles', [-0.46, 0.04], 2, [0.2, 0.8], 0.003),
				...[-0.16, -0.3].map((y) =>
					hose(
						y > -0.2 ? 'nozzles' : 'trim',
						[
							[0.07, y, 0.03],
							[0.2, y - 0.02, 0.05],
							[x - r * 0.9, y - 0.03, r * 0.5]
						],
						0.012
					)
				)
			);

			// The pod, with its glass right at the front where the pilot can see past the barrels.
			parts.push(
				...pod.body('hull'),
				pod.panel('plating', [0.5, 0.74], 4, [0.15, 0.85]),
				pod.panel('accent', [0.5, 0.56], 0, [0, 1], 0.003),
				pod.panel('accent', [0.5, 0.56], 1, [0, 1], 0.003, MIRROR),
				pod.panel('plating', [-0.5, 0.12], 0, [0.15, 0.85]),
				...pod.ribs('nozzles', 5, [-0.46, -0.22], 0, [0.3, 0.7], 0.008, 0.008),
				pod.panel('plating', [-0.5, 0.4], 2, [0.25, 0.75], 0.003, MIRROR),
				pod.band('plating', [0.66, 0.672], 0.002),
				...canopy(0.42, seat * 1.2, seat * 0.22, deck, seat * 0.22),
				...repelCoil([0, -0.14, 0.058], 0.135),
				...repelCoil([0.185, -0.36, 0.03], 0.06)
			);
			for (const way of [-0.04, -0.24])
				link([0.12, way, 0.07], [x - r * 0.85, way - 0.03, r * 0.55], 0.014, 'trim');

			// Each engine, wrapped in armor, with its cannon through the middle.
			parts.push(
				...nacelle.body('hull'),
				...nacelle.plates(27, [-0.6, 0.06], [60, 260], [4, 4]),
				nacelle.hoop('trim', [-0.66, -0.6], 0.014),
				nacelle.hoop('nozzles', [0.25, 0.275], 0.012),
				nacelle.hoop('nozzles', [0.3, 0.325], 0.012),
				nacelle.hoop('plating', [0.1, 0.14], 0.01),
				nacelle.hoop('accent', [-0.08, -0.03], 0.012),
				...nacelle.louvre(6, [-0.5, -0.32], [70, 110]),
				...cowl.body('plating'),
				...cowl.plates(29, [-0.5, 0.14], [-60, 60], [4, 2]),
				cowl.patch('faction', [-0.3, -0.12], [-30, 30], 0.012),
				cowl.hoop('trim', [-0.46, -0.43], 0.008),
				...drum(
					[x, 0],
					[
						[0.404, r * 0.5],
						[0.36, r * 0.5]
					]
				).body('nozzles'),
				...barrel([x, 0.36, 0], 0.62 * barrels, 0.1 * nacelles),
				...fanBarrels([x, 0.4, 0], 0.46 * barrels, 0.032 * nacelles, 0.26),
				block('plating', [x, 0.43, 0], [0.26 * nacelles, 0.1, 0.12 * nacelles], {
					...MIRROR,
					bevel: 0.02
				}),
				block('hull', [x, 0.425, 0], [0.2 * nacelles, 0.07, 0.145 * nacelles], {
					...MIRROR,
					bevel: 0.016
				}),
				block('faction', [x, 0.475, 0], [0.268 * nacelles, 0.014, 0.124 * nacelles], {
					...MIRROR,
					bevel: 0.01
				}),
				...tailFin(0.26 * fins, {
					x,
					z: r * 0.95,
					rear: -0.7,
					front: -0.32,
					lean: 0.18,
					seed: 23,
					thick: 0.018
				})
			);
			link([0.05, -0.5, -0.02], [x - r, -0.58, -0.02], 0.016, 'nozzles');
			box('plating', 0, -0.58, -0.01, 0.07, 0.06, 0.06, 0.01);

			const out = finish(
				engine,
				[
					[x, -0.7, 0, 0.12 * nacelles],
					[0, -0.56, -0.006, 0.05]
				],
				[],
				[x + r + 0.006, -0.2, 0]
			);
			return {
				...out,
				hardpoints: {
					guns: [...pair(x, muzzle, 0)],
					turrets: []
				}
			};
		}
	}
};

/** The hull: a blunt armored wedge for a pilot and a gunner, one behind the other. */
const GUNBOAT_BODY: Station[] = [
	[0.8, 0.05, -0.03, -0.07, 0.3],
	[0.7, 0.1, 0.02, -0.1, 0.32],
	[0.46, 0.15, 0.07, -0.13, 0.3],
	[0.16, 0.17, 0.09, -0.14, 0.28],
	[-0.4, 0.165, 0.09, -0.135, 0.28],
	[-0.62, 0.13, 0.07, -0.11, 0.3]
];
/** An armored prong at each wingtip, holding a gun. */
const GUNBOAT_PRONG: Station[] = [
	[0.36, 0.024, 0.0, -0.05, 0.4],
	[0.26, 0.06, 0.03, -0.09, 0.32],
	[0, 0.084, 0.05, -0.11, 0.3],
	[-0.56, 0.084, 0.05, -0.11, 0.3],
	[-0.74, 0.06, 0.03, -0.09, 0.32]
];

export const GUNBOAT: ShipDesign = {
	id: 'gunboat',
	name: 'Gunboat',
	maker: 'corran',
	tier: 3,
	description:
		'A wide, curved wing with a gun on each tip. The mast on its back keeps everyone nearby from jumping away, and the racks at the stern leave something behind for those who try to run.',
	model: {
		colors: { windows: [0.68, 0.34, 1] },
		details: { engine: engineType('Slots'), wings: WINGS, fins: FINS },
		build: ({ engine, wings, fins }) => {
			const k = yard();
			const { parts, box, link, finish } = k;
			const x = 0.68 * wings;
			const hull = prismHull(GUNBOAT_BODY);
			const prong = prismHull(GUNBOAT_PRONG, x);
			const seat = 10 / 64;
			const mid = (0.16 + x) / 2;
			const deck = stationAt(GUNBOAT_BODY, 0.5)[2];

			// The wing arches up from the hull and comes down again at the prongs.
			parts.push(
				...platedWing(
					{
						front: [
							[0.15, 0.28, 0],
							[mid - 0.1, 0.06, 0.04],
							[mid + 0.1, -0.04, 0.03],
							[x - 0.06, -0.06, -0.02]
						],
						back: [
							[0.15, -0.6, 0],
							[mid - 0.1, -0.66, 0.04],
							[mid + 0.1, -0.68, 0.03],
							[x - 0.06, -0.66, -0.02]
						],
						thick: [0.06, 0.046]
					},
					[
						[0.14, 0.42],
						[0.46, 0.74]
					],
					6
				)
			);

			// The hull, with a long canopy for both seats and a raised back for the turret.
			const back = prismHull([
				[0.18, 0.06, deck + 0.004, deck - 0.02, 0.3],
				[0.1, 0.1, deck + 0.032, deck - 0.02, 0.3],
				[-0.44, 0.1, deck + 0.032, deck - 0.02, 0.3],
				[-0.58, 0.06, deck + 0.008, deck - 0.02, 0.3]
			]);
			parts.push(
				...hull.body('hull'),
				hull.panel('plating', [0.5, 0.78], 4, [0.1, 0.9]),
				hull.panel('nozzles', [0.62, 0.76], 3, [0.15, 0.85], 0.003, MIRROR),
				hull.panel('accent', [0.42, 0.48], 0, [0, 1], 0.003),
				hull.panel('accent', [0.42, 0.48], 1, [0, 1], 0.003, MIRROR),
				hull.panel('plating', [-0.56, 0.3], 2, [0.2, 0.8], 0.003, MIRROR),
				hull.panel('faction', [-0.4, -0.2], 2, [0.2, 0.8], 0.006, MIRROR),
				...hull.ribs('nozzles', 5, [-0.56, -0.4], 1, [0.2, 0.8], 0.01, 0.005, MIRROR),
				hull.panel('plating', [-0.6, 0.4], 4, [0.15, 0.85]),
				hull.band('plating', [0.7, 0.712], 0.002),
				...canopy(0.6, seat * 2.1, seat * 0.22, deck, seat * 0.22),
				...back.body('plating'),
				back.panel('hull', [-0.4, 0.06], 0, [0.1, 0.9], 0.004),
				...back.ribs('nozzles', 4, [-0.42, -0.32], 0, [0.2, 0.8], 0.008, 0.007),
				...back.ribs('nozzles', 4, [-0.4, 0.0], 2, [0.2, 0.8], 0.008, 0.004, MIRROR)
			);
			parts.push(
				...antiwarpMast([0, -0.16, deck + 0.046], 0.115),
				...bombTube([0, 0.98, -0.055], 0.34, 0.05, { glow: 'windows' }),
				...mineRack([0.245, -0.34, 0.078], 3, 0.036),
				...[0.1, -0.02].map((y) =>
					block('windows', [0.25, y, 0.062], [0.1, 0.012, 0.012], { ...MIRROR, light: 'steady' })
				),
				block('plating', [0.25, 0.04, 0.052], [0.13, 0.19, 0.03], { ...MIRROR, bevel: 0.01 }),
				block('hull', [0.25, 0.04, 0.066], [0.09, 0.07, 0.016], { ...MIRROR, bevel: 0.006 })
			);

			// The prongs, each with a long gun and a sight above it.
			parts.push(
				...prong.body('plating'),
				prong.panel('hull', [-0.6, 0.2], 0, [0.05, 0.95], 0.005),
				prong.panel('hull', [-0.6, 0.2], 2, [0.1, 0.9], 0.005),
				prong.panel('faction', [-0.5, -0.36], 0, [0.1, 0.9], 0.008),
				prong.panel('faction', [-0.3, -0.25], 0, [0.1, 0.9], 0.008),
				...prong.ribs('nozzles', 4, [-0.2, -0.06], 2, [0.2, 0.8], 0.01, 0.007),
				...[0.13, 0.08, 0.03].flatMap((y) => [
					prong.band('hull', [y - 0.012, y + 0.012], 0.012),
					prong.band('windows', [y - 0.026, y - 0.014], 0.007, { light: 'steady' })
				]),
				prong.band('trim', [-0.66, -0.62], 0.004),
				prong.panel('glass', [0.2, 0.26], 1, [0.2, 0.8], 0.004, GLASS),
				...barrel([x, 0.3, -0.04], 0.36, 0.06)
			);

			// Feed lines from the hull out under the wing.
			for (const [y, color] of [
				[-0.12, 'trim'],
				[-0.2, 'nozzles']
			] as const) {
				link([0.16, y, -0.06], [x - 0.08, y - 0.02, -0.08], 0.01, color);
			}
			parts.push(
				...tailFin(0.26 * fins, {
					x: 0.42 * wings,
					z: 0.04,
					rear: -0.72,
					front: -0.34,
					lean: 0.3,
					seed: 71,
					thick: 0.02
				})
			);
			box('plating', 0.42, -0.68, -0.03, 0.2, 0.06, 0.1, 0.02);

			const out = finish(
				engine,
				[
					[0.08, -0.63, -0.01, 0.07],
					[0.42, -0.71, -0.03, 0.055]
				],
				[],
				[x + 0.09, -0.3, -0.03]
			);
			return {
				...out,
				hardpoints: {
					guns: pair(x, 0.66, -0.04),
					turrets: []
				}
			};
		}
	}
};
