import { barrel, dressed, drum, form, hose, tailFin } from './hullForms';
import { block, engineType, FINS, GLASS, MIRROR, pair, WINGS, type ShipDesign } from './shipParts';
import { blend, type Point } from './solidParts';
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
	[0.16, 0.05, 0.05, -0.064, 0.4],
	[0.1, 0.078, 0.074, -0.084, 0.42],
	[-0.2, 0.09, 0.086, -0.092, 0.44],
	[-0.66, 0.09, 0.086, -0.092, 0.44],
	[-0.8, 0.078, 0.074, -0.082, 0.44]
];
const ENGINE_X = 0.165;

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

export const FIGHTER: ShipDesign = {
	id: 'fighter',
	name: 'Fighter',
	maker: 'corran',
	tier: 3,
	description: 'Two big engines, forward-swept wings and one seat.',
	model: {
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
			const tip = 0.72 * wings;
			const seat = 10 / 50;
			const deck = stationAt(FIGHTER_BODY, 0.42)[2];

			// Forward-swept wings from the engines, each ending in a gun pod.
			parts.push(
				...dressed(
					{
						front: [
							[ENGINE_X + 0.07, -0.22, -0.03],
							[blend(ENGINE_X, tip, 0.5), -0.06, -0.03],
							[tip, 0.1, -0.028]
						],
						back: [
							[ENGINE_X + 0.07, -0.66, -0.03],
							[blend(ENGINE_X, tip, 0.5), -0.42, -0.03],
							[tip, -0.18, -0.028]
						],
						thick: [0.04, 0.016]
					},
					{ marked: 0.22, seed: 8, flap: [0.15, 0.75] }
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
				...gunPod.body('plating'),
				gunPod.band('accent', [-0.12, -0.06], 0.002),
				...barrel([tip, 0.1, -0.028], 0.34, 0.03)
			);

			// The fuselage: a sharp nose, plating along the spine and a sensor strip under the chin.
			parts.push(
				...body.body('hull'),
				body.panel('plating', [0.62, 0.9], 4, [0.15, 0.85]),
				body.panel('nozzles', [0.7, 0.86], 3, [0.2, 0.8], 0.003, MIRROR),
				body.panel('plating', [-0.7, 0.2], 0, [0.12, 0.88]),
				body.panel('hull', [-0.6, 0.12], 0, [0.25, 0.75], 0.006),
				...body.ribs('nozzles', 6, [-0.52, -0.24], 0, [0.3, 0.7], 0.008, 0.008),
				body.panel('accent', [0.52, 0.6], 1, [0, 1], 0.003, MIRROR),
				body.panel('accent', [0.52, 0.6], 0, [0, 1], 0.003),
				body.panel('plating', [-0.6, 0.3], 2, [0.2, 0.8], 0.003, MIRROR),
				body.band('plating', [0.835, 0.845], 0.002),
				...canopy(0.52, seat * 1.2, seat * 0.22, deck, seat * 0.22)
			);

			// The engines, with dark intakes ahead of the wing and armored cowls.
			parts.push(
				...pod.body('hull'),
				pod.panel('nozzles', [0.12, 0.158], 0, [0.1, 0.9], 0.004),
				pod.panel('nozzles', [0.12, 0.158], 2, [0.1, 0.9], 0.004),
				pod.panel('nozzles', [0.12, 0.158], 1, [0, 1], 0.004),
				pod.panel('nozzles', [0.12, 0.158], 7, [0, 1], 0.004),
				pod.band('plating', [0.02, 0.05], 0.004),
				pod.band('trim', [-0.72, -0.69], 0.004),
				pod.panel('plating', [-0.64, -0.04], 0, [0.1, 0.9], 0.003),
				...pod.ribs('nozzles', 7, [-0.58, -0.3], 0, [0.2, 0.8], 0.01, 0.006),
				pod.panel('faction', [-0.24, -0.08], 2, [0, 1], 0.004),
				pod.panel('plating', [-0.66, -0.1], 4, [0.1, 0.9], 0.003),
				pod.panel('accent', [-0.04, 0.0], 0, [0, 1], 0.005),
				...prismHull(
					[
						[0.163, 0.042, 0.04, -0.054, 0.42],
						[0.12, 0.042, 0.04, -0.054, 0.42]
					],
					ENGINE_X
				).body('nozzles'),
				block('plating', [ENGINE_X, 0.15, -0.007], [0.012, 0.03, 0.09], MIRROR)
			);
			link([0.09, -0.1, 0.0], [ENGINE_X - 0.07, -0.1, 0.0], 0.03, 'plating');
			link([0.09, -0.5, 0.0], [ENGINE_X - 0.07, -0.5, 0.0], 0.03, 'plating');
			box('nozzles', ENGINE_X, -0.81, 0, 0.12, 0.02, 0.12, 0.01);

			// Canted twin fins on the engines, and small ventral strakes.
			parts.push(
				...tailFin(0.32 * fins, {
					x: ENGINE_X + 0.02,
					z: 0.08,
					rear: -0.84,
					front: -0.44,
					lean: 0.32,
					seed: 14,
					thick: 0.016
				}),
				...tailFin(-0.1 * fins, {
					x: ENGINE_X,
					z: -0.088,
					rear: -0.78,
					front: -0.56,
					lean: -0.3,
					thick: 0.012
				})
			);

			// Short cannon in the cheeks of the nose.
			parts.push(...barrel([0.084, 0.36, -0.042], 0.28, 0.024));
			const out = finish(engine, [[ENGINE_X, -0.8, -0.003, 0.07]], [], [tip + 0.03, -0.16, -0.028]);
			return {
				...out,
				hardpoints: {
					guns: [...pair(tip, 0.44, -0.028), ...pair(0.084, 0.64, -0.042)],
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
	description: 'A seat strapped between two engines, each with a cannon through the middle.',
	model: {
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
				...barrel([0.05, 0.4, -0.05], 0.26, 0.02)
			);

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
					guns: [...pair(x, muzzle, 0), ...pair(0.05, 0.66, -0.05)],
					turrets: []
				}
			};
		}
	}
};

/** One long octagonal body from seeker to nozzle, like a missile with a seat set into its back. */
const KESTREL_BODY: Station[] = [
	[1, 0.004, 0.004, -0.004, 0.45],
	[0.92, 0.022, 0.022, -0.022, 0.45],
	[0.78, 0.046, 0.046, -0.046, 0.45],
	[0.62, 0.058, 0.058, -0.058, 0.45],
	[-0.5, 0.064, 0.064, -0.064, 0.45],
	[-0.6, 0.078, 0.078, -0.076, 0.45],
	[-0.84, 0.078, 0.078, -0.076, 0.45],
	[-0.9, 0.066, 0.066, -0.064, 0.45]
];

export const KESTREL: ShipDesign = {
	id: 'kestrel',
	name: 'Kestrel',
	maker: 'corran',
	tier: 4,
	description:
		'Closer to a missile with a seat than a ship with guns. Nothing this well armed is faster.',
	model: {
		details: { engine: engineType('Bells'), wings: WINGS, fins: FINS },
		build: ({ engine, wings, fins }) => {
			const k = yard();
			const { parts, box, finish } = k;
			const body = prismHull(KESTREL_BODY);
			const seat = 10 / 80;
			const top = stationAt(KESTREL_BODY, 0.5)[2];
			const span = 0.3 * wings;

			// The body, in stages like a missile: a dark seeker, the seat, the magazine and the motor.
			parts.push(
				...body.body('hull'),
				body.band('nozzles', [0.86, 0.995], 0.002),
				body.band('accent', [0.68, 0.71], 0.003),
				body.band('plating', [0.2, 0.225], 0.003),
				body.band('plating', [-0.36, -0.335], 0.003),
				body.band('trim', [-0.62, -0.6], 0.004),
				body.band('accent', [-0.8, -0.77], 0.003),
				body.panel('plating', [0.24, 0.62], 4, [0.15, 0.85]),
				body.panel('plating', [-0.32, 0.18], 0, [0.15, 0.85]),
				...body.ribs('nozzles', 8, [-0.3, 0.14], 0, [0.3, 0.7], 0.008, 0.006),
				body.panel('faction', [-0.3, -0.04], 2, [0.15, 0.85], 0.004, MIRROR),
				body.panel('plating', [-0.3, 0.18], 4, [0.2, 0.8], 0.003),
				...body.ribs('plating', 6, [-0.82, -0.64], 2, [0, 1], 0.01, 0.005, MIRROR),
				...body.ribs('plating', 6, [-0.82, -0.64], 0, [0, 1], 0.01, 0.005),
				body.panel('nozzles', [0.72, 0.84], 1, [0.2, 0.8], 0.003, MIRROR),
				...canopy(0.56, seat * 1.2, seat * 0.22, top, seat * 0.22)
			);

			// Long thin strakes down the sides, with a gun on each and the turret's ring behind the seat.
			parts.push(
				...dressed(
					{
						front: [
							[0.06, 0.2, -0.01],
							[span * 0.6, -0.36, -0.016],
							[span, -0.6, -0.02]
						],
						back: [
							[0.06, -0.62, -0.01],
							[span * 0.6, -0.7, -0.016],
							[span, -0.76, -0.02]
						],
						thick: [0.022, 0.008]
					},
					{ marked: 0.2, seed: 12, flap: null }
				),
				...barrel([0.15 * wings, -0.36, 0.0], 0.42, 0.024),
				...barrel([0.066, 0.12, -0.03], 0.42, 0.022)
			);
			box('plating', 0.15 * wings, -0.26, -0.004, 0.04, 0.24, 0.026, 0.006);

			// Four fins crossed at the tail, the mark of a missile.
			parts.push(
				...tailFin(0.2 * fins, {
					x: 0.045,
					z: 0.045,
					rear: -0.92,
					front: -0.6,
					lean: 1,
					sweep: 0.14,
					seed: 11,
					thick: 0.014
				}),
				...tailFin(-0.2 * fins, {
					x: 0.045,
					z: -0.045,
					rear: -0.92,
					front: -0.6,
					lean: -1,
					sweep: 0.14,
					seed: 12,
					thick: 0.014
				})
			);
			const turret: Point = [0, -0.12, stationAt(KESTREL_BODY, -0.12)[2] + 0.02];
			k.station(0, turret[1], turret[2], 0.034);

			const out = finish(engine, [[0, -0.9, 0, 0.07]], [], [span + 0.004, -0.72, -0.02]);
			return {
				...out,
				hardpoints: {
					guns: [...pair(0.15 * wings, 0.06, 0), ...pair(0.066, 0.54, -0.03)],
					turrets: [turret]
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
	description: 'A wide, curved wing with a gun on each tip, and room for a turret on its back.',
	model: {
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
				...dressed(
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
						thick: [0.09, 0.06]
					},
					{ marked: 0, seed: 44, flap: [0.2, 0.8] }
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
			k.station(0, -0.14, deck + 0.058, 0.05);

			// The prongs, each with a long gun and a sight above it.
			parts.push(
				...prong.body('plating'),
				prong.panel('hull', [-0.6, 0.2], 0, [0.05, 0.95], 0.005),
				prong.panel('hull', [-0.6, 0.2], 2, [0.1, 0.9], 0.005),
				prong.panel('faction', [-0.5, -0.36], 0, [0.1, 0.9], 0.008),
				prong.panel('faction', [-0.3, -0.25], 0, [0.1, 0.9], 0.008),
				...prong.ribs('nozzles', 4, [-0.2, -0.06], 2, [0.2, 0.8], 0.01, 0.007),
				prong.band('trim', [-0.66, -0.62], 0.004),
				prong.panel('glass', [0.2, 0.26], 1, [0.2, 0.8], 0.004, GLASS),
				...barrel([x, 0.3, -0.04], 0.36, 0.06),
				...barrel([0.26, 0.12, -0.02], 0.3, 0.032)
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
					guns: [...pair(x, 0.66, -0.04), ...pair(0.26, 0.42, -0.02)],
					turrets: [[0, -0.14, deck + 0.058]]
				}
			};
		}
	}
};
