import type { ModelPart } from '$lib/types/orbitalVelocity';
import {
	ball,
	bolts,
	box,
	coils,
	collar,
	disc,
	dome,
	drum,
	glow,
	hoop,
	lens,
	lit,
	missile,
	nose,
	rings,
	rod,
	slats,
	tail,
	tube,
	turned,
	type FineWeaponModel,
	type Paint,
	type Span
} from './weaponParts';

type FineLauncher =
	| 'pod'
	| 'heavy-pod'
	| 'launcher'
	| 'seeker'
	| 'swarm'
	| 'deluge'
	| 'tube'
	| 'heavy-tube'
	| 'interceptor'
	| 'cluster'
	| 'rack'
	| 'mine-rack'
	| 'drill'
	| 'repulsor';

/** One tube of a launcher, with the tip of what's loaded in it showing. */
const cell = (
	at: Span,
	[back, front]: Span,
	wide: number,
	head: Paint = 'plating'
): ModelPart[] => [
	tube('nozzles', at, [back, front], wide, { hollow: 0.8, open: 'front' }),
	nose(head, at, [front - (front - back) * 0.68, front - wide * 0.04], wide * 0.62),
	lens(at, front - wide * 0.24, wide * 0.3)
];

/** Where a launcher's exhaust leaves at the back. */
const blastVent = (y: number, wide: number, tall: number): ModelPart[] => [
	box('nozzles', [0, y, 0], [wide, 0.1, tall], { bevel: 0.05 }),
	box('nozzles', [0, y - 0.055, 0], [wide * 0.86, 0.02, tall * 0.8], { surface: 'radiator' })
];

/** The frame a bomb or mine hangs under, open so what it carries shows from above. */
const rackFrame = (wide: number, long: number, z: number, bars: number[]): ModelPart[] => [
	box('plating', [wide / 2 - 0.05, 0, z], [0.1, long, 0.12], { bevel: 0.03 }),
	box('trim', [wide / 2 - 0.05, 0, z - 0.1], [0.05, long * 0.94, 0.1]),
	...bars.map((y) => box('nozzles', [0, y, z], [wide - 0.1, 0.07, 0.08], { bevel: 0.02 })),
	...bolts(
		'trim',
		bars.map((y): Span => [wide / 2 - 0.05, y]),
		z + 0.06,
		0.04
	)
];

/** A torpedo tube: the barrel with its bands, the nose of what's loaded and the door swung up out of the way. */
const torpedoTube = ([back, front]: Span, wide: number): ModelPart[] => {
	const long = front - back;
	return [
		tube('trim', [0, 0], [back, front], wide, { hollow: 0.76, open: 'front', segments: 24 }),
		hoop('nozzles', [0, 0], back + long * 0.12, wide * 1.04, wide * 0.09),
		hoop('nozzles', [0, 0], back + long * 0.72, wide * 1.04, wide * 0.07),
		tube('plating', [0, 0], [front - long * 0.07, front + 0.004], wide * 1.05, {
			hollow: 0.86,
			open: 'front',
			segments: 24
		}),
		nose('plating', [0, 0], [back + long * 0.34, front - long * 0.03], wide * 0.7),
		glow([0, 0], [back + long * 0.4, back + long * 0.46], wide * 0.71),
		lens([0, 0], front - long * 0.1, wide * 0.2),
		// The door, on its hinge above the mouth.
		box('plating', [0, front - long * 0.12, wide * 0.6], [wide * 0.62, long * 0.2, wide * 0.05], {
			bevel: wide * 0.02
		}),
		drum('trim', wide * 0.22, [front - long * 0.22, wide * 0.57], wide * 0.09, wide * 0.1)
	];
};

export const FINE_LAUNCHERS: Record<FineLauncher, FineWeaponModel> = {
	// A round pod of four tubes, with the tip of a rocket in each.
	pod: {
		base: [
			turned(
				'plating',
				[0, 0],
				[
					[-0.78, 0.5],
					[-0.7, 0.76],
					[-0.5, 0.85],
					[0.62, 0.85],
					[0.74, 0.8]
				]
			),
			...rings('trim', [0, 0], [-0.46, 0.5], 3, 0.875, 0.06),
			turned(
				'nozzles',
				[0, 0],
				[
					[-0.9, 0.26],
					[-0.86, 0.4],
					[-0.76, 0.5]
				]
			),
			box('hull', [0, -0.02, 0.43], [0.26, 0.86, 0.08], { front: [0.7, 1], bevel: 0.02 }),
			...bolts(
				'trim',
				[
					[0, -0.34],
					[0, 0.3]
				],
				0.47,
				0.06
			),
			lit([0, -0.02, 0.475], [0.05, 0.3, 0.012], 'pulse'),
			tube('trim', [0, 0], [0.72, 0.77], 0.81)
		],
		barrels: [
			...[0.16, -0.16].flatMap((z) => cell([0.18, z], [0.52, 0.86], 0.25)),
			tube('nozzles', [0, 0], [0.74, 0.8], 0.1)
		]
	},
	// Two heavy rockets in a braced box, with their exhaust let out the back.
	'heavy-pod': {
		base: [
			box('plating', [0, -0.1, 0], [1.0, 1.7, 0.6], { bevel: 0.12 }),
			...[-0.66, -0.16, 0.34].map((y) =>
				box('nozzles', [0, y, 0], [1.04, 0.08, 0.64], { bevel: 0.12 })
			),
			box('hull', [0, -0.3, 0.32], [0.5, 0.9, 0.06], { bevel: 0.02 }),
			...bolts(
				'trim',
				[
					[0.19, -0.66],
					[0.19, 0.06]
				],
				0.35,
				0.05
			),
			lit([0, -0.3, 0.355], [0.16, 0.05, 0.012], 'pulse'),
			box('trim', [0.52, -0.1, 0], [0.05, 1.3, 0.26], { bevel: 0.02 }),
			tube('nozzles', [0.24, 0], [-1.06, -0.93], 0.36, { hollow: 0.76 }),
			box('nozzles', [0, -0.98, 0], [0.7, 0.08, 0.4], { bevel: 0.04 })
		],
		barrels: [
			tube('nozzles', [0.24, 0], [0.4, 0.94], 0.43, { hollow: 0.8, open: 'front' }),
			tube('trim', [0.24, 0], [0.9, 0.945], 0.46, { hollow: 0.88, open: 'front' }),
			nose('plating', [0.24, 0], [0.57, 0.92], 0.3),
			glow([0.24, 0], [0.62, 0.66], 0.305),
			lens([0.24, 0], 0.85, 0.12)
		]
	},
	// One missile in a cell with its doors open, reloaded through a hatch in the top.
	launcher: {
		base: [
			box('plating', [0, -0.1, 0], [0.8, 1.3, 0.6], { bevel: 0.1 }),
			box('hull', [0, -0.26, 0.32], [0.5, 0.66, 0.06], { bevel: 0.02 }),
			drum('trim', 0.2, [-0.6, 0.35], 0.06, 0.1),
			box('trim', [0, 0.05, 0.36], [0.16, 0.03, 0.02]),
			...bolts(
				'trim',
				[
					[0.2, -0.46],
					[0.2, -0.02]
				],
				0.35,
				0.045
			),
			...[0.14, 0.3].map((y) => lit([0.24, y, 0.305], [0.07, 0.07, 0.012], 'pulse')),
			box('trim', [0.42, -0.1, 0], [0.05, 1.0, 0.28], { bevel: 0.02 }),
			...[-0.5, 0.26].map((y) => box('nozzles', [0, y, 0], [0.83, 0.06, 0.63], { bevel: 0.1 })),
			...blastVent(-0.8, 0.6, 0.44)
		],
		barrels: [
			box('nozzles', [0, 0.75, 0], [0.56, 0.5, 0.46], {
				hollow: 0.78,
				open: 'front',
				bevel: 0.05
			}),
			box('trim', [0, 0.56, 0], [0.62, 0.08, 0.52], { bevel: 0.05 }),
			box('trim', [0, 0.975, 0], [0.59, 0.04, 0.49], { hollow: 0.82, open: 'front', bevel: 0.05 }),
			nose('plating', [0, 0], [0.66, 0.98], 0.3),
			glow([0, 0], [0.7, 0.74], 0.305),
			lens([0, 0], 0.92, 0.11),
			...[0.27, -0.27].map((z) => box('plating', [0, 0.985, z], [0.5, 0.025, 0.12])),
			...[0.24, -0.24].map((z) => drum('nozzles', 0.2, [0.97, z], 0.05, 0.08))
		]
	},
	// Two missiles lying ready on their rails.
	seeker: {
		base: [
			box('plating', [0, -0.1, -0.06], [0.7, 1.4, 0.26], { bevel: 0.08 }),
			box('trim', [0, -0.1, 0.1], [0.1, 1.3, 0.08], { bevel: 0.02 }),
			lit([0, -0.5, 0.145], [0.05, 0.24, 0.012], 'pulse'),
			box('trim', [0.22, -0.08, 0.075], [0.06, 1.12, 0.03]),
			...[-0.36, 0.26].map((y) => box('nozzles', [0.22, y, 0.07], [0.2, 0.08, 0.05])),
			rod('nozzles', [0.05, -0.3, 0.13], [0.2, -0.22, 0.2], 0.03),
			box('nozzles', [0, -0.84, -0.06], [0.5, 0.1, 0.22], { bevel: 0.03 })
		],
		barrels: [
			...missile([0.22, 0.19], [-0.6, 0.95], 0.15),
			...[-0.36, 0.26].map((y) => collar('nozzles', [0.22, 0.19], [y - 0.03, y + 0.03], 0.17, 0.02))
		]
	},
	// Eight small missiles in two rows.
	swarm: {
		base: [
			box('plating', [0, -0.05, 0], [1.2, 1.2, 0.7], { bevel: 0.1 }),
			box('hull', [0, -0.2, 0.37], [0.8, 0.7, 0.05], { bevel: 0.02 }),
			...slats('nozzles', [0, 0.5], [-0.48, -0.2], 5, 0.4, 0.014),
			...bolts(
				'trim',
				[
					[0.33, -0.48],
					[0.33, 0.08]
				],
				0.395,
				0.05
			),
			lit([0, 0, 0.4], [0.3, 0.05, 0.012], 'pulse'),
			box('trim', [0.62, -0.05, 0], [0.05, 0.9, 0.36], { bevel: 0.02 }),
			...blastVent(-0.7, 0.9, 0.5)
		],
		barrels: [
			box('trim', [0, 0.46, 0], [1.16, 0.2, 0.66], { bevel: 0.06 }),
			...[0.14, 0.42].flatMap((x) =>
				[0.16, -0.16].flatMap((z) => cell([x, z], [0.42, 0.645], 0.235))
			)
		]
	},
	// Twelve of them, in three rows.
	deluge: {
		base: [
			box('plating', [0, -0.1, 0], [1.5, 1.5, 0.9], { bevel: 0.12 }),
			...[-0.5, 0.1].map((y) => box('nozzles', [0, y, 0], [1.54, 0.08, 0.94], { bevel: 0.12 })),
			box('hull', [0, -0.2, 0.47], [1.0, 0.44, 0.05], { bevel: 0.02 }),
			...slats('nozzles', [0, 0.7], [-0.36, -0.04], 5, 0.5, 0.014),
			...bolts(
				'trim',
				[
					[0.43, -0.36],
					[0.43, -0.04]
				],
				0.495,
				0.05
			),
			lit([0, 0.3, 0.455], [0.4, 0.05, 0.012], 'pulse'),
			box('trim', [0.77, -0.1, 0], [0.05, 1.2, 0.46], { bevel: 0.02 }),
			...blastVent(-0.9, 1.1, 0.6)
		],
		barrels: [
			box('trim', [0, 0.56, 0], [1.46, 0.2, 0.86], { bevel: 0.06 }),
			...[0.18, 0.54].flatMap((x) =>
				[0.27, 0, -0.27].flatMap((z) => cell([x, z], [0.52, 0.745], 0.245))
			)
		]
	},
	// A torpedo in its tube, loaded through a hatch on top and held under pressure from two bottles.
	tube: {
		base: [
			box('plating', [0, -0.1, 0], [1, 1.9, 0.7], { bevel: 0.12 }),
			...[-0.7, -0.1, 0.5].map((y) =>
				box('nozzles', [0, y, 0], [1.04, 0.08, 0.74], { bevel: 0.12 })
			),
			box('hull', [0, -0.42, 0.37], [0.5, 0.46, 0.06], { bevel: 0.02 }),
			drum('trim', 0.18, [-0.64, 0.4], 0.06, 0.1),
			...bolts(
				'trim',
				[
					[0.19, -0.56],
					[0.19, -0.28]
				],
				0.4,
				0.05
			),
			lit([0, 0.2, 0.355], [0.14, 0.2, 0.012], 'pulse'),
			turned(
				'nozzles',
				[0.38, 0.38],
				[
					[-0.66, 0.06],
					[-0.62, 0.15],
					[0.4, 0.15],
					[0.44, 0.06]
				]
			),
			rod('trim', [0.38, 0.44, 0.38], [0.3, 0.6, 0.3], 0.04),
			box('trim', [0.53, -0.1, 0], [0.06, 1.4, 0.36], { bevel: 0.02 }),
			turned(
				'nozzles',
				[0, 0],
				[
					[-1.2, 0.2],
					[-1.16, 0.5],
					[-1.05, 0.56]
				]
			),
			tube('trim', [0, 0], [-1.23, -1.2], 0.3, { segments: 8 })
		],
		barrels: torpedoTube([0.6, 1.3], 0.8)
	},
	// The largest tube, for heavy torpedoes and cruise missiles.
	'heavy-tube': {
		base: [
			box('plating', [0, -0.2, 0], [1.3, 2.6, 0.95], { bevel: 0.16 }),
			...[-1.1, -0.5, 0.1, 0.7].map((y) =>
				box('nozzles', [0, y, 0], [1.35, 0.09, 1.0], { bevel: 0.16 })
			),
			box('hull', [0, -0.8, 0.5], [0.7, 0.5, 0.07], { bevel: 0.02 }),
			drum('trim', 0.26, [-1.04, 0.54], 0.07, 0.12),
			...bolts(
				'trim',
				[
					[0.27, -0.96],
					[0.27, -0.64]
				],
				0.535,
				0.06
			),
			...[-0.2, 0.4].map((y) => lit([0, y, 0.48], [0.2, 0.26, 0.012], 'pulse')),
			turned(
				'nozzles',
				[0.5, 0.5],
				[
					[-1.3, 0.06],
					[-1.26, 0.17],
					[0.4, 0.17],
					[0.44, 0.06]
				]
			),
			...rings('trim', [0.5, 0.5], [-1.0, 0.2], 3, 0.19, 0.04),
			rod('trim', [0.5, 0.44, 0.5], [0.42, 0.9, 0.42], 0.05),
			box('trim', [0.68, -0.2, 0], [0.08, 2.0, 0.46], { bevel: 0.02 }),
			turned(
				'nozzles',
				[0, 0],
				[
					[-1.7, 0.3],
					[-1.64, 0.68],
					[-1.5, 0.76]
				]
			),
			tube('trim', [0, 0], [-1.74, -1.7], 0.42, { segments: 8 })
		],
		barrels: torpedoTube([0.9, 1.75], 1.08)
	},
	// Four small missiles under a dish that watches for what's coming.
	interceptor: {
		base: [
			box('plating', [0, -0.1, 0], [0.74, 0.9, 0.5], { bevel: 0.1 }),
			box('hull', [0, -0.2, 0.27], [0.4, 0.5, 0.05], { bevel: 0.02 }),
			disc('nozzles', [0, -0.36], 0.12, [0.29, 0.36]),
			rod('trim', [0, -0.36, 0.34], [0, -0.36, 0.44], 0.05),
			tube('trim', [0, 0.46], [-0.4, -0.27], 0.18, {
				front: [2.3, 2.3],
				hollow: 0.86,
				open: 'front',
				segments: 24
			}),
			rod('nozzles', [0, -0.34, 0.46], [0, -0.2, 0.46], 0.025),
			ball('windows', [0, 0.46], -0.2, 0.06, { light: 'pulse', gloss: 1 }),
			lit([0.15, 0.0, 0.3], [0.06, 0.06, 0.012], 'pulse'),
			...blastVent(-0.56, 0.5, 0.36)
		],
		barrels: [
			box('trim', [0, 0.36, 0], [0.7, 0.16, 0.46], { bevel: 0.05 }),
			...[0.11, -0.11].flatMap((z) => cell([0.17, z], [0.3, 0.505], 0.2))
		]
	},
	// A canister that breaks open into a ring of smaller warheads.
	cluster: {
		base: [
			box('plating', [0, -0.2, 0], [0.9, 1.5, 0.66], { bevel: 0.12 }),
			...[-0.7, -0.1].map((y) => box('nozzles', [0, y, 0], [0.93, 0.07, 0.69], { bevel: 0.12 })),
			box('hull', [0, -0.4, 0.35], [0.5, 0.5, 0.06], { bevel: 0.02 }),
			...bolts(
				'trim',
				[
					[0.19, -0.58],
					[0.19, -0.22]
				],
				0.38,
				0.05
			),
			lit([0.3, 0.2, 0.335], [0.08, 0.08, 0.012], 'pulse'),
			box('trim', [0.48, -0.2, 0], [0.06, 1.1, 0.32], { bevel: 0.02 }),
			...blastVent(-1.0, 0.64, 0.46)
		],
		barrels: [
			tube('trim', [0, 0], [0.5, 1.2], 0.72, { hollow: 0.78, open: 'front', segments: 24 }),
			...rings('nozzles', [0, 0], [0.6, 1.06], 3, 0.77, 0.05),
			nose('plating', [0, 0], [0.76, 1.2], 0.18),
			...[
				[0.2, 0],
				[0.1, 0.173],
				[0.1, -0.173]
			].flatMap(([x, z]) => [
				nose('plating', [x, z], [0.76, 1.16], 0.17),
				lens([x, z], 1.11, 0.06)
			]),
			lens([0, 0], 1.15, 0.06)
		]
	},
	// Two bombs hung under a frame, let go backward.
	rack: {
		base: rackFrame(0.9, 1.4, 0.2, [-0.56, -0.14, 0.4]),
		barrels: [
			...(
				[
					[0.14, 0.66],
					[-0.42, 0.1]
				] as Span[]
			).flatMap(([back, front]) => [
				turned(
					'hull',
					[0, -0.12],
					[
						[back + 0.06, 0.12],
						[back + 0.16, 0.36],
						[back + 0.26, 0.42],
						[front - 0.16, 0.42],
						[front - 0.06, 0.3],
						[front, 0.08]
					]
				),
				collar('trim', [0, -0.12], [back + 0.27, back + 0.31], 0.425, 0.012),
				...tail('plating', [0, -0.12], [back, back + 0.16], 0.44, 0.025),
				collar('plating', [0, -0.12], [back, back + 0.05], 0.4, 0.02),
				ball('windows', [0, -0.12], front, 0.07, { light: 'blink' }),
				// What holds it until it's let go.
				box('nozzles', [0, (back + front) / 2 + 0.04, 0.12], [0.1, 0.12, 0.1])
			])
		]
	},
	// Three mines in a row, armed and blinking.
	'mine-rack': {
		base: rackFrame(1.0, 1.6, 0.22, [-0.75, -0.25, 0.25, 0.75]),
		barrels: [-0.5, 0, 0.5].flatMap((y) => [
			ball('hull', [0, -0.08], y, 0.42),
			tube('nozzles', [0, -0.08], [y - 0.03, y + 0.03], 0.435),
			...[0.25, 0.75].flatMap((turn) => {
				const [c, s] = [Math.cos(turn * Math.PI) * 0.27, Math.sin(turn * Math.PI) * 0.27];
				return [
					rod('trim', [c * 0.7, y, -0.08 + s * 0.7], [c, y, -0.08 + s], 0.035),
					rod('trim', [0, y + c * 0.7, -0.08 + s * 0.7], [0, y + c, -0.08 + s], 0.035)
				];
			}),
			disc('trim', [0, y], 0.1, [0.12, 0.15]),
			...dome('windows', [0, y], 0.07, [0.15, 0.04], { light: 'blink' })
		])
	},
	// A cutting beam in a yard-yellow body, with coolant hoses to the head.
	drill: {
		base: [
			box('crates', [0, -0.15, 0], [0.7, 1.0, 0.52], { bevel: 0.1 }),
			...[-0.45, -0.1].map((y) => box('nozzles', [0, y, 0], [0.72, 0.1, 0.54], { bevel: 0.1 })),
			box('plating', [0, -0.28, 0.27], [0.3, 0.24, 0.04], { bevel: 0.02 }),
			...bolts(
				'trim',
				[
					[0.11, -0.36],
					[0.11, -0.2]
				],
				0.29,
				0.035
			),
			turned(
				'nozzles',
				[0.3, 0.2],
				[
					[-0.62, 0.05],
					[-0.58, 0.11],
					[0.44, 0.11],
					[0.48, 0.05]
				]
			),
			rod('nozzles', [0.3, 0.48, 0.2], [0.12, 0.62, 0.08], 0.045),
			box('trim', [0, -0.7, 0], [0.44, 0.12, 0.36], { bevel: 0.04 }),
			turned(
				'trim',
				[0, 0],
				[
					[0.28, 0.46],
					[0.4, 0.48],
					[0.48, 0.36]
				]
			)
		],
		barrels: [
			turned(
				'trim',
				[0, 0],
				[
					[0.4, 0.22],
					[0.52, 0.22],
					[0.56, 0.18],
					[1.02, 0.18]
				]
			),
			...rings('crates', [0, 0], [0.62, 0.9], 3, 0.28, 0.07),
			...[0.11, -0.11].map((z) => rod('nozzles', [0.11, 0.5, z], [0.14, 1.06, z], 0.03)),
			tube('nozzles', [0, 0], [1.0, 1.22], 0.3, {
				hollow: 0.7,
				open: 'front',
				front: [1.3, 1.3]
			}),
			lens([0, 0], 1.06, 0.2)
		]
	},
	// A dish that throws a field from the emitter at its middle.
	repulsor: {
		base: [
			box('plating', [0, -0.2, 0], [0.7, 0.8, 0.5], { bevel: 0.12 }),
			box('hull', [0, -0.3, 0.27], [0.4, 0.4, 0.05], { bevel: 0.02 }),
			lit([0, -0.3, 0.3], [0.2, 0.05, 0.012], 'pulse'),
			...coils('trim', [0, 0], [-0.44, 0.06], 4, 0.72, 0.06, { squash: 0.8 }),
			box('nozzles', [0, -0.63, 0], [0.44, 0.08, 0.34], { bevel: 0.04 }),
			turned(
				'trim',
				[0, 0],
				[
					[0.18, 0.5],
					[0.3, 0.5],
					[0.36, 0.36]
				]
			)
		],
		barrels: [
			tube('nozzles', [0, 0], [0.3, 0.66], 0.5, {
				front: [2.1, 2.1],
				hollow: 0.84,
				open: 'front',
				segments: 24
			}),
			...[0, 1, 2].flatMap((i) => {
				const [c, s] = [Math.cos((i * Math.PI) / 3), Math.sin((i * Math.PI) / 3)];
				return [1, -1].map((side) =>
					rod(
						'trim',
						[c * 0.24 * side, 0.3, s * 0.24 * side],
						[c * 0.52 * side, 0.65, s * 0.52 * side],
						0.03,
						{ mirror: false }
					)
				);
			}),
			hoop('trim', [0, 0], 0.66, 1.05, 0.035),
			tube('trim', [0, 0], [0.3, 0.64], 0.07),
			ball('windows', [0, 0], 0.66, 0.13, { light: 'pulse', gloss: 1 }),
			glow([0, 0], [0.42, 0.44], 0.3, 'flow')
		]
	}
};
