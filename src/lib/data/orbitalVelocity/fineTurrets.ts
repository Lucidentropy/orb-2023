import type { ModelPart } from '$lib/types/orbitalVelocity';
import { batteryOutline } from './batteryParts';
import { block, MIRROR, plate, slab } from './shipParts';
import {
	ball,
	boltCircle,
	bolts,
	bore,
	box,
	coils,
	collar,
	disc,
	dome,
	drum,
	fins,
	glow,
	hoop,
	house,
	lens,
	lit,
	mantlet,
	nose,
	plinth,
	rings,
	rod,
	slats,
	tube,
	turned,
	type FineWeaponModel,
	type Span
} from './weaponParts';

type FineTurret =
	| 'turret'
	| 'mini'
	| 'cannon-turret'
	| 'beam-turret'
	| 'flak-turret'
	| 'ion-turret'
	| 'plasma-turret'
	| 'missile-turret'
	| 'rail-turret'
	| 'drill-turret'
	| 'grabber'
	| 'battery'
	| 'rail-battery'
	| 'lance-battery'
	| 'mortar-battery'
	| 'artillery';

/** The arm on each side that a turret's gun hangs between, seen from the side. */
const yoke = (x: number, [back, front]: Span, [low, high]: Span, thick = 0.07): ModelPart =>
	slab(
		'trim',
		[
			[back, low],
			[front, low],
			[front - (front - back) * 0.22, high],
			[back + (front - back) * 0.3, high]
		],
		x,
		thick,
		MIRROR
	);

/** A big gun's turret in full: the armored house, its rangefinder, hatches, vents and rails. */
const gunHouse: ModelPart[] = [
	plate('nozzles', batteryOutline(0.035), [-0.02, 0.035]),
	plate('hull', batteryOutline(0), [0.02, 0.29], { top: 0.84 }),
	plate(
		'plating',
		batteryOutline(0).map(([x, y]): Span => [x * 0.62, y * 0.62 - 0.02]),
		[0.28, 0.33],
		{ top: 0.9 }
	),
	// The rangefinder across the back, with a lens at each end.
	block('plating', [0, -0.27, 0.23], [1.02, 0.11, 0.11], { bevel: 0.03 }),
	tube('plating', [0.53, 0.23], [-0.34, -0.2], 0.13),
	lens([0.53, 0.23], -0.2, 0.09),
	block('trim', [0.33, -0.27, 0.23], [0.03, 0.125, 0.125], { ...MIRROR, bevel: 0.03 }),
	block('faction', [0, -0.02, 0.33], [0.06, 0.36, 0.02]),
	// A hatch and a periscope for each gun layer.
	disc('plating', [0.15, -0.14], 0.12, [0.33, 0.35]),
	box('trim', [0.2, -0.14, 0.355], [0.015, 0.05, 0.015]),
	box('nozzles', [0.14, 0.03, 0.345], [0.07, 0.05, 0.035], { bevel: 0.01 }),
	lit([0.14, 0.058, 0.35], [0.05, 0.008, 0.018]),
	...slats('nozzles', [0, 0.14], [-0.22, -0.08], 4, 0.335, 0.012),
	rod('trim', [0.4, -0.2, 0.2], [0.36, 0.2, 0.2], 0.018),
	box('trim', [0.39, -0.2, 0.19], [0.03, 0.02, 0.03]),
	box('trim', [0.355, 0.2, 0.19], [0.03, 0.02, 0.03]),
	// Rungs up the back.
	...[0.07, 0.13, 0.19].map((z) => box('trim', [0, -0.455 + z * 0.12, z], [0.12, 0.02, 0.012]))
];

/** Where a gun comes out of the face of a gun house. */
const gunPort = (at: Span, wide: number): ModelPart =>
	turned('nozzles', at, [
		[0.28, wide],
		[0.37, wide],
		[0.43, wide * 0.78]
	]);

/** A long naval barrel in three steps, with a swell at the muzzle. */
const navalBarrel = (at: Span, [back, front]: Span, wide: number): ModelPart[] => {
	const long = front - back;
	return [
		turned('plating', at, [
			[back, wide * 1.1],
			[back + long * 0.2, wide * 1.04],
			[back + long * 0.43, wide * 0.84]
		]),
		...rings('trim', at, [back + long * 0.07, back + long * 0.17], 2, wide * 1.14, long * 0.016),
		turned('nozzles', at, [
			[back + long * 0.4, wide * 0.72],
			[back + long * 0.9, wide * 0.62]
		]),
		glow(at, [back + long * 0.74, back + long * 0.89], wide * 0.68, 'fired'),
		turned('plating', at, [
			[back + long * 0.88, wide * 0.66],
			[back + long * 0.91, wide * 0.94],
			[back + long * 0.975, wide * 0.94]
		]),
		bore('plating', at, [back + long * 0.94, front], wide * 0.94, 0.6)
	];
};

/** Two rails with the gap between them lit, braced along their length. */
const railPair = (x: number, z: number, [back, front]: Span, gap: number, tall: number) => {
	const long = front - back;
	const middle = (back + front) / 2;
	return [
		box('trim', [x + gap, middle, z], [gap * 0.75, long, tall], { front: [0.8, 0.62] }),
		...(x
			? [box('trim', [x - gap, middle, z], [gap * 0.75, long, tall], { front: [0.8, 0.62] })]
			: []),
		lit([x, middle, z], [gap * 1.1, long * 0.96, tall * 0.16], 'flow')
	];
};

export const FINE_TURRETS: Record<FineTurret, FineWeaponModel> = {
	// Two lasers side by side in an armored house, with a sight on the roof.
	turret: {
		base: [
			...plinth(1.2),
			...house(0.92, 0.94, 0.42),
			...mantlet(0.2, 0.34, 0.36, 0.2),
			box('nozzles', [0, 0.08, 0.665], [0.14, 0.2, 0.09], { bevel: 0.02 }),
			lens([0, 0.665], 0.18, 0.07),
			...fins('trim', 0.47, [-0.46, -0.04], 6, [0.28, 0.5], 0.05),
			glow([0.2, 0.36], [0.44, 0.47], 0.27, 'pulse')
		],
		barrels: [
			turned(
				'trim',
				[0.2, 0.36],
				[
					[0.34, 0.17],
					[0.56, 0.17],
					[0.6, 0.13],
					[0.94, 0.12],
					[0.97, 0.18],
					[1.0, 0.18]
				]
			),
			...rings('nozzles', [0.2, 0.36], [0.66, 0.88], 4, 0.17, 0.03),
			bore('nozzles', [0.2, 0.36], [0.96, 1.18], 0.23, 0.72),
			tube('trim', [0.2, 0.36], [1.15, 1.185], 0.25, { hollow: 0.86, open: 'front' }),
			lens([0.2, 0.36], 1.03, 0.15)
		]
	},
	// A small three-barrel gun under a radar dome, quick enough to follow a missile.
	mini: {
		base: [
			disc('nozzles', [0, 0], 0.76, [0, 0.06], { sides: 20, top: 0.95 }),
			disc('plating', [0, 0], 0.62, [0.06, 0.13], { sides: 20 }),
			...boltCircle('trim', [0, 0], 0.69, 8, 0.06, 0.035),
			yoke(0.2, [-0.22, 0.12], [0.12, 0.44], 0.06),
			drum('nozzles', 0.24, [-0.02, 0.34], 0.12, 0.03),
			box('hull', [0, -0.12, 0.34], [0.3, 0.42, 0.26], { bevel: 0.08 }),
			...dome('plating', [0, -0.16], 0.2, [0.47, 0.1]),
			lit([0, -0.05, 0.5], [0.07, 0.015, 0.03]),
			// The belt comes up from a drum at the back.
			tube('nozzles', [0, 0.3], [-0.48, -0.33], 0.26),
			tube('trim', [0, 0.3], [-0.5, -0.48], 0.12),
			tube('trim', [0, 0.34], [0.06, 0.12], 0.24)
		],
		barrels: [],
		spinning: {
			axis: [0, 0.34],
			parts: [
				tube('plating', [0, 0.34], [0.1, 0.26], 0.2, { segments: 12 }),
				tube('nozzles', [0, 0.39], [0.1, 0.5], 0.05, { segments: 10 }),
				tube('nozzles', [0.043, 0.315], [0.1, 0.5], 0.05, { segments: 10 }),
				glow([0, 0.39], [0.49, 0.65], 0.053, 'fired', { segments: 10 }),
				glow([0.043, 0.315], [0.49, 0.65], 0.053, 'fired', { segments: 10 }),
				...[0.33, 0.55].map((y) => tube('trim', [0, 0.34], [y - 0.02, y + 0.02], 0.17))
			]
		}
	},
	// Two autocannons fed from a drum on each side of the house.
	'cannon-turret': {
		base: [
			...plinth(1.2),
			...house(0.84, 0.9, 0.4),
			...mantlet(0.18, 0.32, 0.36, 0.2),
			turned(
				'nozzles',
				[0.52, 0.38],
				[
					[-0.58, 0.2],
					[-0.55, 0.3],
					[-0.07, 0.3],
					[-0.04, 0.2]
				]
			),
			...rings('trim', [0.52, 0.38], [-0.46, -0.16], 3, 0.315, 0.025),
			rod('trim', [0.5, -0.08, 0.38], [0.36, 0.12, 0.38], 0.11, { sides: 4 }),
			box('nozzles', [0.43, 0.12, 0.27], [0.04, 0.16, 0.08])
		],
		barrels: [
			turned(
				'nozzles',
				[0.18, 0.36],
				[
					[0.3, 0.13],
					[1.06, 0.105]
				]
			),
			tube('trim', [0.18, 0.36], [0.3, 0.68], 0.19, { segments: 10 }),
			...rings('nozzles', [0.18, 0.36], [0.4, 0.62], 4, 0.2, 0.025),
			glow([0.18, 0.36], [0.7, 1.04], 0.12, 'fired'),
			turned(
				'trim',
				[0.18, 0.36],
				[
					[1.03, 0.12],
					[1.06, 0.21],
					[1.2, 0.21],
					[1.225, 0.15]
				]
			),
			...[1.1, 1.16].map((y) => box('nozzles', [0.18, y, 0.36], [0.235, 0.028, 0.08])),
			tube('nozzles', [0.18, 0.36], [1.22, 1.23], 0.09)
		]
	},
	// A beam emitter in a ball, hung in a yoke so it can follow whatever it's pointed at.
	'beam-turret': {
		base: [
			...plinth(1.2),
			yoke(0.44, [-0.34, 0.24], [0.18, 0.56]),
			drum('nozzles', 0.49, [-0.04, 0.4], 0.22, 0.04),
			drum('windows', 0.515, [-0.04, 0.4], 0.08, 0.012, { light: 'steady' }),
			turned(
				'hull',
				[0, 0.4],
				[
					[-0.54, 0.3],
					[-0.48, 0.56],
					[-0.32, 0.68],
					[0.16, 0.68],
					[0.3, 0.56],
					[0.38, 0.36]
				]
			),
			...coils('trim', [0, 0.4], [-0.26, 0.1], 2, 0.7, 0.05),
			box('plating', [0, -0.08, 0.73], [0.2, 0.44, 0.04], { bevel: 0.02 }),
			lit([0, -0.08, 0.755], [0.07, 0.36, 0.012], 'flow'),
			tube('nozzles', [0, 0.4], [-0.62, -0.54], 0.4),
			glow([0, 0.4], [-0.635, -0.62], 0.24, 'pulse'),
			rod('nozzles', [0.26, -0.5, 0.2], [0.2, -0.4, 0.5], 0.05)
		],
		barrels: [
			tube('trim', [0, 0.4], [0.34, 1.2], 0.09),
			rod('nozzles', [0.15, 0.4, 0.4], [0.07, 1.18, 0.4], 0.03),
			rod('nozzles', [0, 0.4, 0.55], [0, 1.18, 0.47], 0.03),
			rod('nozzles', [0, 0.4, 0.25], [0, 1.18, 0.33], 0.03),
			...[0.54, 0.76, 0.98, 1.16].flatMap((y, i) => [
				hoop('nozzles', [0, 0.4], y, 0.34 - i * 0.05, 0.045),
				glow([0, 0.4], [y - 0.012, y + 0.012], 0.19 - i * 0.02, 'flow')
			]),
			lens([0, 0.4], 1.2, 0.17)
		]
	},
	// Four barrels between two shields, with the shells stacked in hoppers at the back.
	'flak-turret': {
		base: [
			...plinth(1.3),
			box('hull', [0, -0.22, 0.38], [0.96, 0.66, 0.38], { bevel: 0.1 }),
			box('plating', [0, -0.22, 0.585], [0.5, 0.4, 0.04], { bevel: 0.02 }),
			disc('trim', [0, -0.22], 0.18, [0.605, 0.625]),
			...[1, -1].map((side) =>
				slab(
					'plating',
					[
						[-0.16, 0.2],
						[0.52, 0.2],
						[0.44, 0.68],
						[-0.06, 0.68]
					],
					0.47 * side,
					0.05
				)
			),
			...[-0.02, 0.18, 0.38].map((y) => box('trim', [0.5, y, 0.44], [0.02, 0.04, 0.4])),
			box('nozzles', [0.3, -0.56, 0.42], [0.28, 0.16, 0.3], { bevel: 0.03 }),
			...slats('trim', [0.3, 0.2], [-0.62, -0.5], 3, 0.575, 0.014),
			box('nozzles', [0, -0.56, 0.36], [0.2, 0.1, 0.16]),
			lit([0, -0.615, 0.38], [0.12, 0.01, 0.05]),
			...[0.48, 0.26].map((z) => tube('trim', [0.16, z], [0.06, 0.4], 0.21))
		],
		barrels: [
			...(
				[
					[0.48, 0.9],
					[0.26, 0.84]
				] as Span[]
			).flatMap(([z, end]) => [
				tube('nozzles', [0.16, z], [0.1, end - 0.18], 0.13),
				tube('nozzles', [0.16, z], [end - 0.2, end], 0.17, {
					hollow: 0.72,
					open: 'front',
					front: [1.22, 1.22]
				}),
				glow([0.16, z], [end - 0.3, end - 0.2], 0.14, 'fired'),
				tube('trim', [0.16, z], [0.52, 0.56], 0.16)
			]),
			box('trim', [0.16, 0.54, 0.37], [0.05, 0.05, 0.22])
		]
	},
	// The ion cannon's prongs and charge, with the windings arching over the roof.
	'ion-turret': {
		base: [
			...plinth(1.2),
			...house(0.86, 0.86, 0.4),
			...coils('trim', [0, 0.38], [-0.4, 0.06], 4, 0.6, 0.06, { arc: [0.07, 0.43] }),
			turned(
				'nozzles',
				[0, 0.38],
				[
					[0.28, 0.42],
					[0.42, 0.36],
					[0.5, 0.22]
				]
			)
		],
		barrels: [
			box('trim', [0.22, 0.6, 0.38], [0.09, 0.5, 0.18]),
			plate(
				'trim',
				[
					[0.175, 0.85],
					[0.265, 0.85],
					[0.18, 1.15],
					[0.13, 1.15]
				],
				[0.29, 0.47],
				{ mirror: true, top: 0.9 }
			),
			...[0.44, 0.53, 0.62, 0.71].map((y) =>
				box('nozzles', [0.22, y, 0.38], [0.14, 0.045, 0.24], { bevel: 0.03 })
			),
			ball('windows', [0.155, 0.38], 1.14, 0.07, { light: 'pulse', gloss: 1 }),
			ball('windows', [0, 0.38], 0.66, 0.24, { light: 'pulse', gloss: 1 }),
			hoop('trim', [0, 0.38], 0.66, 0.31, 0.028),
			lit([0, 0.95, 0.38], [0.022, 0.36, 0.022], 'flow')
		]
	},
	// A plasma chamber cradled in front of its fuel and pumps.
	'plasma-turret': {
		base: [
			...plinth(1.3),
			box('hull', [0, -0.34, 0.38], [0.88, 0.56, 0.38], { bevel: 0.1 }),
			box('plating', [0, -0.36, 0.585], [0.5, 0.34, 0.04], { bevel: 0.02 }),
			turned(
				'nozzles',
				[0.24, 0.66],
				[
					[-0.6, 0.06],
					[-0.56, 0.16],
					[-0.2, 0.16],
					[-0.16, 0.06]
				]
			),
			rod('trim', [0.24, -0.16, 0.66], [0.2, -0.04, 0.74], 0.04),
			yoke(0.43, [-0.3, 0.3], [0.18, 0.5], 0.06),
			turned(
				'hull',
				[0, 0.42],
				[
					[-0.14, 0.44],
					[-0.06, 0.7],
					[0.06, 0.76],
					[0.46, 0.76],
					[0.58, 0.68],
					[0.64, 0.54]
				]
			),
			...coils('trim', [0, 0.42], [0.03, 0.49], 4, 0.8, 0.075),
			...[0.107, 0.26, 0.413].map((y) => lit([0, y, 0.805], [0.12, 0.075, 0.02], 'pulse')),
			box('nozzles', [0, -0.63, 0.38], [0.6, 0.04, 0.26], { surface: 'radiator' })
		],
		barrels: [
			turned(
				'trim',
				[0, 0.42],
				[
					[0.58, 0.56],
					[0.76, 0.44],
					[0.86, 0.44],
					[0.9, 0.52]
				]
			),
			hoop('nozzles', [0, 0.42], 0.74, 0.52, 0.045),
			bore('nozzles', [0, 0.42], [0.86, 1.08], 0.52, 0.76),
			tube('trim', [0, 0.42], [1.04, 1.085], 0.545, { hollow: 0.9, open: 'front' }),
			glow([0, 0.42], [0.84, 0.95], 0.37, 'pulse')
		]
	},
	// Four missiles in a box that tips up on two arms.
	'missile-turret': {
		base: [
			...plinth(1.2),
			disc('hull', [0, -0.05], 0.56, [0.2, 0.3], { top: 0.86 }),
			yoke(0.46, [-0.3, 0.18], [0.2, 0.64], 0.08),
			drum('nozzles', 0.515, [-0.06, 0.5], 0.16, 0.03),
			rod('trim', [0.3, -0.34, 0.24], [0.3, 0.12, 0.34], 0.05),
			rod('nozzles', [0.3, -0.36, 0.235], [0.3, -0.1, 0.29], 0.075),
			box('nozzles', [0, -0.5, 0.3], [0.2, 0.08, 0.14], { bevel: 0.02 }),
			lit([0, -0.545, 0.32], [0.12, 0.01, 0.04])
		],
		barrels: [
			box('plating', [0, 0.02, 0.52], [0.8, 0.94, 0.5], { bevel: 0.06 }),
			box('trim', [0, 0.02, 0.775], [0.5, 0.8, 0.016]),
			...slats('nozzles', [0, 0.36], [-0.3, 0.02], 5, 0.787, 0.012),
			...bolts(
				'trim',
				[
					[0.32, -0.38],
					[0.32, 0.42]
				],
				0.77,
				0.04
			),
			box('nozzles', [0, -0.46, 0.52], [0.7, 0.04, 0.42], { surface: 'radiator' }),
			box('trim', [0.405, 0.02, 0.52], [0.012, 0.7, 0.04]),
			...[0.64, 0.4].flatMap((z) => [
				tube('nozzles', [0.19, z], [0.36, 0.69], 0.27, { hollow: 0.8, open: 'front' }),
				nose('plating', [0.19, z], [0.44, 0.68], 0.17),
				lens([0.19, z], 0.63, 0.08)
			])
		]
	},
	// The railgun's rails on a long house, with its capacitors hung on the sides.
	'rail-turret': {
		base: [
			...plinth(1.4),
			...house(0.8, 1.2, 0.44),
			...[-0.5, -0.2].flatMap((y) => [
				box('nozzles', [0.47, y, 0.4], [0.16, 0.25, 0.36], { bevel: 0.05 }),
				box('trim', [0.47, y, 0.585], [0.09, 0.15, 0.016]),
				lit([0.555, y, 0.45], [0.012, 0.15, 0.05], 'flow'),
				lit([0.555, y, 0.34], [0.012, 0.15, 0.03], 'pulse')
			]),
			rod('trim', [0.47, -0.06, 0.59], [0.16, 0.3, 0.5], 0.035),
			box('trim', [0, -0.76, 0.4], [0.6, 0.12, 0.36], { bevel: 0.05 }),
			box('plating', [0, 0.5, 0.4], [0.44, 0.08, 0.36], { bevel: 0.05 })
		],
		barrels: [
			box('trim', [0.125, 1.2, 0.4], [0.085, 1.9, 0.23], { front: [0.8, 0.62] }),
			box('plating', [0.078, 1.2, 0.4], [0.014, 1.86, 0.11], { front: [1, 0.6] }),
			lit([0, 1.2, 0.4], [0.11, 1.82, 0.035], 'flow'),
			...Array.from({ length: 6 }, (_, i) => 0.6 + i * 0.28).map((y) =>
				box('nozzles', [0, y, 0.4], [0.42 - y * 0.03, 0.055, 0.34 - y * 0.035], {
					hollow: 0.56,
					open: 'front',
					bevel: 0.05
				})
			),
			rod('trim', [0.185, 0.6, 0.54], [0.16, 2.0, 0.51], 0.02),
			...bolts(
				'nozzles',
				Array.from({ length: 5 }, (_, i): Span => [0.125, 0.74 + i * 0.28]),
				0.5,
				0.035
			),
			turned(
				'nozzles',
				[0, 0.4],
				[
					[0.4, 0.32],
					[0.5, 0.32],
					[0.56, 0.19]
				]
			),
			glow([0, 0.4], [0.46, 0.485], 0.33, 'pulse'),
			box('plating', [0.12, 2.12, 0.4], [0.095, 0.09, 0.16], { bevel: 0.02 })
		]
	},
	// A cutting beam on a turntable, built like yard equipment, with hoses and a warning lamp.
	'drill-turret': {
		base: [
			...plinth(1.2),
			box('crates', [0, -0.12, 0.38], [0.8, 0.8, 0.38], { bevel: 0.1 }),
			...[-0.34, 0.1].map((y) => box('nozzles', [0, y, 0.38], [0.82, 0.07, 0.4], { bevel: 0.1 })),
			box('plating', [0, -0.12, 0.585], [0.4, 0.4, 0.04], { bevel: 0.02 }),
			...bolts(
				'trim',
				[
					[0.15, -0.27],
					[0.15, 0.03]
				],
				0.605,
				0.04
			),
			disc('nozzles', [0.28, -0.4], 0.09, [0.57, 0.63], { mirror: false }),
			...dome('windows', [0.28, -0.4], 0.08, [0.63, 0.05], { mirror: false, light: 'blink' }),
			turned(
				'nozzles',
				[0.3, 0.52],
				[
					[-0.5, 0.06],
					[-0.46, 0.13],
					[0.14, 0.13],
					[0.18, 0.06]
				]
			),
			rod('nozzles', [0.3, 0.18, 0.52], [0.1, 0.4, 0.42], 0.045),
			box('nozzles', [0, -0.54, 0.4], [0.5, 0.05, 0.26], { surface: 'radiator' }),
			tube('trim', [0, 0.38], [0.2, 0.34], 0.34)
		],
		barrels: [
			turned(
				'trim',
				[0, 0.38],
				[
					[0.2, 0.2],
					[0.5, 0.2],
					[0.54, 0.16],
					[0.94, 0.16]
				]
			),
			...rings('crates', [0, 0.38], [0.6, 0.86], 3, 0.25, 0.06),
			...[0.1, -0.1].map((z) => rod('nozzles', [0.1, 0.5, 0.38 + z], [0.12, 1.0, 0.38 + z], 0.028)),
			tube('nozzles', [0, 0.38], [0.94, 1.14], 0.26, {
				hollow: 0.7,
				open: 'front',
				front: [1.25, 1.25]
			}),
			lens([0, 0.38], 1.0, 0.17)
		]
	},
	// A robot arm on a turntable, like the ones that build cars: two lengths, three joints and a claw.
	grabber: {
		base: [
			...plinth(1.3),
			disc('nozzles', [0, -0.05], 0.98, [0.18, 0.28]),
			...boltCircle('trim', [0, -0.05], 0.42, 10, 0.29, 0.045),
			box('crates', [0, -0.12, 0.42], [0.62, 0.66, 0.3], { bevel: 0.1 }),
			...[-0.32, 0.04].map((y) => box('nozzles', [0, y, 0.42], [0.64, 0.06, 0.32], { bevel: 0.1 })),
			yoke(0.3, [-0.2, 0.36], [0.34, 0.92], 0.1),
			rod('trim', [-0.4, 0.08, 0.76], [0.4, 0.08, 0.76], 0.13, { mirror: false }),
			tube('nozzles', [0.3, 0.44], [-0.66, -0.28], 0.17),
			rod('nozzles', [0.2, -0.4, 0.5], [0.13, 0.3, 0.88], 0.05),
			...dome('windows', [0, -0.38], 0.09, [0.57, 0.06], { light: 'blink' })
		],
		barrels: [
			box('crates', [0, 0.52, 0.76], [0.28, 0.9, 0.26], { bevel: 0.07 }),
			box('nozzles', [0, 0.46, 0.9], [0.12, 0.62, 0.03], { bevel: 0.01 }),
			rod('trim', [0.19, 0.2, 0.7], [0.19, 0.84, 0.72], 0.045),
			rod('trim', [-0.27, 1.02, 0.76], [0.27, 1.02, 0.76], 0.17, { mirror: false }),
			box('nozzles', [0, 1.02, 0.76], [0.36, 0.3, 0.36], { bevel: 0.08 }),
			box('crates', [0, 1.44, 0.68], [0.2, 0.62, 0.2], { bevel: 0.05 }),
			...[1.28, 1.6].map((y) => box('nozzles', [0, y, 0.68], [0.23, 0.06, 0.23], { bevel: 0.05 })),
			rod('nozzles', [0.09, 1.0, 0.94], [0.08, 1.66, 0.82], 0.035),
			tube('trim', [0, 0.62], [1.72, 1.86], 0.27),
			tube('nozzles', [0, 0.62], [1.86, 1.96], 0.34),
			lens([0, 0.62], 1.96, 0.12),
			box('trim', [0.2, 2.06, 0.6], [0.09, 0.26, 0.17], { bevel: 0.03 }),
			box('crates', [0.24, 2.26, 0.6], [0.08, 0.24, 0.15], { bevel: 0.03 }),
			box('trim', [0.16, 2.42, 0.6], [0.15, 0.1, 0.12], { bevel: 0.03 })
		]
	},
	// Two heavy naval guns.
	battery: {
		base: [...gunHouse, gunPort([0.18, 0.16], 0.27)],
		barrels: navalBarrel([0.18, 0.16], [0.34, 1.28], 0.18)
	},
	// Four rails in two pairs, charged from banks on the sides of the house.
	'rail-battery': {
		base: [
			...gunHouse,
			gunPort([0.18, 0.16], 0.27),
			...[-0.2, 0.05].flatMap((y) => [
				box('nozzles', [0.44, y, 0.15], [0.07, 0.16, 0.16], { bevel: 0.02 }),
				lit([0.478, y, 0.16], [0.008, 0.11, 0.035], 'flow')
			])
		],
		barrels: [
			...railPair(0.18, 0.16, [0.3, 1.9], 0.06, 0.16),
			...[0.5, 0.74, 0.98, 1.22, 1.46, 1.7].map((y) =>
				box('nozzles', [0.18, y, 0.16], [0.24 - y * 0.02, 0.04, 0.21 - y * 0.03], {
					hollow: 0.56,
					open: 'front',
					bevel: 0.03
				})
			),
			box('plating', [0.24, 1.88, 0.16], [0.05, 0.07, 0.1]),
			box('plating', [0.12, 1.88, 0.16], [0.05, 0.07, 0.1])
		]
	},
	// One wide beam from the middle of the house, held by vanes like the lance's.
	'lance-battery': {
		base: gunHouse,
		barrels: [
			turned(
				'plating',
				[0, 0.17],
				[
					[0.28, 0.34],
					[0.4, 0.32],
					[0.74, 0.28],
					[0.8, 0.2]
				]
			),
			...rings('trim', [0, 0.17], [0.44, 0.68], 3, 0.33, 0.025),
			glow([0, 0.17], [0.78, 1.5], 0.06, 'flow'),
			...[1, -1].map((up) =>
				slab(
					'plating',
					[
						[0.76, 0.17 + 0.04 * up],
						[0.76, 0.17 + 0.15 * up],
						[1.1, 0.17 + 0.12 * up],
						[1.48, 0.17 + 0.05 * up],
						[1.48, 0.17 + 0.035 * up]
					],
					0,
					0.025
				)
			),
			plate(
				'plating',
				[
					[0.04, 0.76],
					[0.15, 0.76],
					[0.12, 1.1],
					[0.05, 1.48],
					[0.035, 1.48]
				],
				[0.1575, 0.1825],
				{ mirror: true }
			),
			...(
				[
					[0.9, 0.31],
					[1.14, 0.26],
					[1.36, 0.18]
				] as Span[]
			).map(([y, wide]) => collar('nozzles', [0, 0.17], [y - 0.02, y + 0.02], wide, 0.028)),
			turned(
				'windows',
				[0, 0.17],
				[
					[1.47, 0.08],
					[1.52, 0.1],
					[1.58, 0]
				],
				{ light: 'steady', gloss: 1 }
			)
		]
	},
	// Two short, wide barrels that lob shells.
	'mortar-battery': {
		base: [...gunHouse, gunPort([0.2, 0.17], 0.4)],
		barrels: [
			turned(
				'plating',
				[0.2, 0.17],
				[
					[0.3, 0.36],
					[0.46, 0.36],
					[0.52, 0.3],
					[0.7, 0.3]
				]
			),
			...rings('nozzles', [0.2, 0.17], [0.36, 0.44], 2, 0.375, 0.03),
			glow([0.2, 0.17], [0.56, 0.66], 0.31, 'fired'),
			tube('nozzles', [0.2, 0.17], [0.74, 0.82], 0.35),
			bore('plating', [0.2, 0.17], [0.68, 0.86], 0.31, 0.72)
		]
	},
	// Three long barrels in a wide house, with a rangefinder and a cupola on each side.
	artillery: {
		base: [
			box('nozzles', [0, -0.05, 0.01], [1.5, 1.6, 0.06], { bevel: 0.2 }),
			...boltCircle('trim', [0, -0.05], 1.56, 16, 0.04, 0.04),
			box('hull', [0, -0.1, 0.17], [1.28, 1.3, 0.28], { front: [0.86, 0.8], bevel: 0.16 }),
			box('plating', [0, -0.18, 0.34], [0.9, 0.86, 0.07], { front: [0.8, 1], bevel: 0.08 }),
			box('trim', [0, 0.5, 0.2], [1.02, 0.1, 0.2], { bevel: 0.03 }),
			// A rangefinder across the back, and a cupola for the gun layer on each side.
			box('plating', [0, -0.66, 0.3], [1.66, 0.13, 0.13], { bevel: 0.035 }),
			tube('plating', [0.85, 0.3], [-0.76, -0.56], 0.17),
			lens([0.85, 0.3], -0.56, 0.12),
			box('trim', [0.56, -0.66, 0.3], [0.04, 0.15, 0.15], { bevel: 0.035 }),
			disc('trim', [0.36, -0.3], 0.2, [0.375, 0.4]),
			...dome('plating', [0.36, -0.3], 0.17, [0.4, 0.07]),
			lit([0.36, -0.215, 0.42], [0.07, 0.012, 0.025]),
			box('faction', [0, -0.3, 0.38], [0.08, 0.5, 0.02]),
			...slats('nozzles', [0, 0.3], [0.02, 0.2], 4, 0.378, 0.014),
			...[-0.5, -0.2, 0.1].map((y) => box('nozzles', [0.62, y, 0.14], [0.04, 0.16, 0.12])),
			rod('trim', [0.6, -0.56, 0.3], [0.56, 0.3, 0.27], 0.022),
			...[0, 0.27].map((x) =>
				turned(
					'nozzles',
					[x, 0.2],
					[
						[0.5, 0.25],
						[0.58, 0.25],
						[0.64, 0.2]
					]
				)
			)
		],
		barrels: [0, 0.27].flatMap((x) => navalBarrel([x, 0.2], [0.5, 3.5], 0.18))
	}
};
