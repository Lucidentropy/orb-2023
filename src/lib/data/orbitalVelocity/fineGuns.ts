import type { ModelPart } from '$lib/types/orbitalVelocity';
import { plate, slab } from './shipParts';
import {
	ball,
	bolts,
	bore,
	box,
	coils,
	collar,
	disc,
	fins,
	glow,
	hoop,
	lens,
	lit,
	rings,
	rod,
	slats,
	tube,
	turned,
	type FineWeaponModel,
	type Span
} from './weaponParts';

type FineGun =
	| 'gun'
	| 'pulse'
	| 'heavy-gun'
	| 'emitter'
	| 'lance'
	| 'ion'
	| 'plasma'
	| 'cannon'
	| 'rotary'
	| 'driver'
	| 'scatter'
	| 'rail';

/** Six barrels in a ring around the middle line, with what's on each. */
const sixBarrels = (make: (at: Span) => ModelPart[]): ModelPart[] =>
	(
		[
			[0.13, 0],
			[0.065, 0.113],
			[0.065, -0.113]
		] as Span[]
	).flatMap(make);

export const FINE_GUNS: Record<FineGun, FineWeaponModel> = {
	// A lasing rod under a window in the top, pumped from a power cell at the back, and a lens at the end.
	gun: {
		base: [
			box('plating', [0, -0.12, 0], [0.6, 1.0, 0.48], { front: [0.78, 0.84], bevel: 0.1 }),
			box('hull', [0, -0.2, 0.25], [0.36, 0.62, 0.05], { front: [0.75, 1], bevel: 0.02 }),
			box('trim', [0, -0.2, 0.278], [0.12, 0.5, 0.012]),
			lit([0, -0.2, 0.286], [0.07, 0.44, 0.012], 'pulse'),
			...bolts(
				'trim',
				[
					[0.14, -0.46],
					[0.12, 0.06]
				],
				0.275,
				0.04
			),
			box('nozzles', [0.3, -0.16, 0], [0.03, 0.76, 0.4]),
			...fins('trim', 0.33, [-0.54, 0.22], 10, [-0.17, 0.17], 0.09),
			// The power cell, and the leads from it to the pump.
			turned(
				'nozzles',
				[0, 0],
				[
					[-0.84, 0.2],
					[-0.8, 0.36],
					[-0.62, 0.4],
					[-0.58, 0.3]
				]
			),
			glow([0, 0], [-0.75, -0.72], 0.4, 'pulse'),
			tube('trim', [0, 0], [-0.88, -0.84], 0.14),
			rod('nozzles', [0.17, -0.66, 0.15], [0.17, -0.5, 0.25], 0.045),
			rod('nozzles', [0.2, 0.12, 0.22], [0.16, 0.4, 0.16], 0.045),
			turned(
				'trim',
				[0, 0],
				[
					[0.34, 0.5],
					[0.42, 0.52],
					[0.5, 0.46],
					[0.55, 0.34]
				]
			)
		],
		barrels: [
			turned(
				'trim',
				[0, 0],
				[
					[0.4, 0.27],
					[0.6, 0.27],
					[0.66, 0.2],
					[1.0, 0.18],
					[1.04, 0.25],
					[1.08, 0.25]
				]
			),
			...rings('nozzles', [0, 0], [0.72, 0.96], 4, 0.26, 0.04),
			glow([0, 0], [0.62, 0.645], 0.275, 'pulse'),
			bore('nozzles', [0, 0], [1.04, 1.28], 0.32, 0.72),
			tube('trim', [0, 0], [1.24, 1.285], 0.345, { hollow: 0.86, open: 'front' }),
			lens([0, 0], 1.1, 0.21)
		]
	},
	// Two capacitors charge and dump into a short rod, which shows through the cage around it.
	pulse: {
		base: [
			box('plating', [0, -0.15, 0], [0.72, 1.0, 0.54], { front: [0.82, 0.86], bevel: 0.12 }),
			box('hull', [0, -0.3, 0.29], [0.38, 0.5, 0.07], { bevel: 0.03 }),
			lit([0, -0.3, 0.33], [0.2, 0.06, 0.012], 'pulse'),
			...bolts(
				'trim',
				[
					[0.15, -0.5],
					[0.15, -0.1]
				],
				0.325,
				0.04
			),
			turned(
				'nozzles',
				[0.37, 0.06],
				[
					[-0.62, 0.14],
					[-0.57, 0.25],
					[0.12, 0.25],
					[0.17, 0.14]
				]
			),
			...[-0.42, -0.22, -0.02].map((y) =>
				glow([0.37, 0.06], [y - 0.025, y + 0.025], 0.262, 'pulse')
			),
			tube('trim', [0.37, 0.06], [0.17, 0.22], 0.08),
			rod('trim', [0.37, 0.2, 0.06], [0.2, 0.42, 0.04], 0.05),
			box('plating', [0, -0.69, 0], [0.5, 0.08, 0.4], { bevel: 0.05, surface: 'radiator' }),
			turned(
				'trim',
				[0, 0],
				[
					[0.32, 0.54],
					[0.4, 0.56],
					[0.48, 0.5],
					[0.52, 0.4]
				]
			)
		],
		barrels: [
			tube('trim', [0, 0], [0.4, 0.5], 0.44),
			glow([0, 0], [0.5, 0.88], 0.15, 'pulse'),
			...[0.13, -0.13].map((z) => rod('trim', [0.13, 0.5, z], [0.13, 0.88, z], 0.04)),
			...[0.6, 0.76].map((y) => collar('nozzles', [0, 0], [y - 0.035, y + 0.035], 0.36, 0.06)),
			bore('nozzles', [0, 0], [0.86, 1.14], 0.46, 0.74),
			tube('trim', [0, 0], [1.1, 1.145], 0.49, { hollow: 0.88, open: 'front' }),
			lens([0, 0], 0.96, 0.31)
		]
	},
	// A long laser with a tank of coolant on each side, piped into a jacket around the barrel.
	'heavy-gun': {
		base: [
			box('plating', [0, -0.2, 0], [0.84, 1.4, 0.6], { front: [0.76, 0.85], bevel: 0.12 }),
			box('hull', [0, -0.35, 0.32], [0.44, 0.84, 0.08], { front: [0.8, 0.6], bevel: 0.03 }),
			box('trim', [0, -0.38, 0.362], [0.13, 0.6, 0.012]),
			lit([0, -0.38, 0.37], [0.08, 0.54, 0.012], 'pulse'),
			...bolts(
				'trim',
				[
					[0.17, -0.7],
					[0.17, -0.36],
					[0.14, -0.02]
				],
				0.36,
				0.045
			),
			turned(
				'nozzles',
				[0.45, 0.1],
				[
					[-0.84, 0.1],
					[-0.78, 0.26],
					[0.24, 0.26],
					[0.3, 0.1]
				]
			),
			...rings('trim', [0.45, 0.1], [-0.62, 0.1], 3, 0.28, 0.04),
			rod('trim', [0.45, 0.3, 0.1], [0.24, 0.5, 0.08], 0.06),
			box('nozzles', [0.44, -0.25, -0.14], [0.03, 1.0, 0.22]),
			...fins('trim', 0.48, [-0.76, 0.26], 13, [-0.25, -0.04], 0.1),
			box('plating', [0, -0.94, 0], [0.6, 0.1, 0.46], { bevel: 0.06, surface: 'radiator' }),
			turned(
				'nozzles',
				[0, 0],
				[
					[-1.1, 0.16],
					[-1.06, 0.3],
					[-0.98, 0.3]
				]
			),
			turned(
				'trim',
				[0, 0],
				[
					[0.44, 0.58],
					[0.54, 0.6],
					[0.62, 0.52],
					[0.66, 0.42]
				]
			)
		],
		barrels: [
			turned(
				'trim',
				[0, 0],
				[
					[0.5, 0.33],
					[0.6, 0.33],
					[1.4, 0.28],
					[1.44, 0.36],
					[1.5, 0.36]
				]
			),
			tube('plating', [0, 0], [0.58, 0.98], 0.42, { segments: 12 }),
			...rings('trim', [0, 0], [0.62, 0.94], 2, 0.445, 0.035),
			glow([0, 0], [0.77, 0.79], 0.43, 'pulse'),
			...rings('nozzles', [0, 0], [1.06, 1.36], 5, 0.36, 0.035),
			glow([0, 0], [1.375, 1.415], 0.3, 'fired'),
			bore('nozzles', [0, 0], [1.44, 1.78], 0.42, 0.72),
			tube('trim', [0, 0], [1.73, 1.785], 0.45, { hollow: 0.88, open: 'front' }),
			lens([0, 0], 1.56, 0.28)
		]
	},
	// Particles are let in at the back and squeezed through smaller and smaller rings.
	emitter: {
		base: [
			box('plating', [0, -0.15, 0], [0.68, 1.0, 0.53], { bevel: 0.15 }),
			...[-0.5, -0.18, 0.14].map((y) =>
				box('trim', [0, y, 0], [0.71, 0.07, 0.56], { bevel: 0.15 })
			),
			box('hull', [0, -0.18, 0.28], [0.3, 0.52, 0.04], { bevel: 0.02 }),
			lit([0, -0.18, 0.305], [0.1, 0.44, 0.012], 'flow'),
			turned(
				'nozzles',
				[0, 0],
				[
					[-0.9, 0.12],
					[-0.84, 0.34],
					[-0.74, 0.42],
					[-0.64, 0.36]
				]
			),
			glow([0, 0], [-0.925, -0.9], 0.08, 'pulse'),
			rod('nozzles', [0.3, -0.56, 0.12], [0.3, 0.26, 0.12], 0.07, { sides: 8 }),
			rod('trim', [0.3, 0.26, 0.12], [0.14, 0.4, 0.06], 0.05),
			turned(
				'trim',
				[0, 0],
				[
					[0.3, 0.5],
					[0.4, 0.52],
					[0.48, 0.4],
					[0.54, 0.2]
				]
			)
		],
		barrels: [
			tube('trim', [0, 0], [0.4, 1.42], 0.09),
			rod('nozzles', [0.16, 0.5, 0], [0.075, 1.38, 0], 0.03),
			rod('nozzles', [0, 0.5, 0.16], [0, 1.38, 0.075], 0.03),
			rod('nozzles', [0, 0.5, -0.16], [0, 1.38, -0.075], 0.03),
			...[0.6, 0.8, 1.0, 1.2, 1.37].flatMap((y, i) => [
				hoop('nozzles', [0, 0], y, 0.36 - i * 0.045, 0.05),
				glow([0, 0], [y - 0.012, y + 0.012], 0.2 - i * 0.02, 'flow')
			]),
			turned(
				'trim',
				[0, 0],
				[
					[1.4, 0.13],
					[1.48, 0.07],
					[1.52, 0.05]
				]
			),
			lens([0, 0], 1.5, 0.08)
		]
	},
	// A thin beam held straight by four vanes, with its core showing between them.
	lance: {
		base: [
			box('plating', [0, -0.3, 0], [0.78, 1.3, 0.58], { front: [0.72, 0.8], bevel: 0.12 }),
			box('hull', [0, -0.45, 0.31], [0.42, 0.74, 0.07], { bevel: 0.03 }),
			lit([0, -0.2, 0.35], [0.06, 0.2, 0.012], 'flow'),
			...fins('trim', 0, [-0.86, -0.4], 7, [0.34, 0.42], 0.3),
			turned(
				'nozzles',
				[0.41, 0.05],
				[
					[-0.94, 0.12],
					[-0.88, 0.26],
					[0.06, 0.26],
					[0.12, 0.12]
				]
			),
			...rings('trim', [0.41, 0.05], [-0.76, -0.04], 5, 0.285, 0.035),
			glow([0.41, 0.05], [0.12, 0.15], 0.1, 'pulse'),
			rod('trim', [0.41, 0.14, 0.05], [0.2, 0.4, 0.04], 0.05),
			box('plating', [0, -0.98, 0], [0.56, 0.08, 0.42], { bevel: 0.05, surface: 'radiator' }),
			turned(
				'trim',
				[0, 0],
				[
					[0.28, 0.5],
					[0.4, 0.52],
					[0.5, 0.42],
					[0.56, 0.24]
				]
			)
		],
		barrels: [
			glow([0, 0], [0.45, 1.96], 0.075, 'flow'),
			...[1, -1].map((up) =>
				slab(
					'plating',
					[
						[0.45, 0.06 * up],
						[0.45, 0.2 * up],
						[0.62, 0.27 * up],
						[1.3, 0.2 * up],
						[1.88, 0.07 * up],
						[1.88, 0.045 * up]
					],
					0,
					0.035
				)
			),
			plate(
				'plating',
				[
					[0.06, 0.45],
					[0.2, 0.45],
					[0.27, 0.62],
					[0.2, 1.3],
					[0.07, 1.88],
					[0.045, 1.88]
				],
				[-0.0175, 0.0175],
				{ mirror: true }
			),
			...(
				[
					[0.62, 0.52],
					[1.0, 0.44],
					[1.38, 0.34],
					[1.74, 0.2]
				] as Span[]
			).map(([y, wide]) => collar('nozzles', [0, 0], [y - 0.025, y + 0.025], wide, 0.035)),
			turned(
				'trim',
				[0, 0],
				[
					[1.86, 0.1],
					[1.94, 0.15],
					[1.98, 0.13]
				]
			),
			turned(
				'windows',
				[0, 0],
				[
					[1.96, 0.1],
					[2.02, 0.12],
					[2.1, 0]
				],
				{ light: 'steady', gloss: 1 }
			)
		]
	},
	// Windings build a charge that gathers in a ball between two prongs, and jumps off their tips.
	ion: {
		base: [
			box('plating', [0, -0.2, 0], [0.74, 1.0, 0.52], { bevel: 0.15 }),
			...coils('trim', [0, 0], [-0.58, 0.16], 5, 0.84, 0.075, { squash: 0.78 }),
			box('hull', [0, -0.21, 0.27], [0.24, 0.9, 0.06], { bevel: 0.02 }),
			...[-0.4, -0.02].flatMap((y) => [
				disc('nozzles', [0, y], 0.16, [0.3, 0.33]),
				disc('trim', [0, y], 0.1, [0.33, 0.36]),
				disc('nozzles', [0, y], 0.16, [0.36, 0.39]),
				...[glow([0, 0.415], [y - 0.03, y + 0.03], 0.07, 'pulse')]
			]),
			box('nozzles', [0, -0.74, 0], [0.46, 0.1, 0.36], { bevel: 0.05 }),
			turned(
				'nozzles',
				[0, 0],
				[
					[0.28, 0.52],
					[0.4, 0.5],
					[0.5, 0.44],
					[0.6, 0.3]
				]
			)
		],
		barrels: [
			box('trim', [0.25, 0.71, 0], [0.1, 0.58, 0.2]),
			plate(
				'trim',
				[
					[0.2, 1.0],
					[0.3, 1.0],
					[0.2, 1.36],
					[0.14, 1.36]
				],
				[-0.1, 0.1],
				{ mirror: true, top: 0.9 }
			),
			...[0.5, 0.6, 0.7, 0.8].map((y) =>
				box('nozzles', [0.25, y, 0], [0.16, 0.05, 0.27], { bevel: 0.03 })
			),
			ball('windows', [0.17, 0], 1.35, 0.08, { light: 'pulse', gloss: 1 }),
			ball('windows', [0, 0], 0.78, 0.28, { light: 'pulse', gloss: 1 }),
			hoop('trim', [0, 0], 0.78, 0.36, 0.03),
			lit([0, 1.12, 0], [0.025, 0.42, 0.025], 'flow')
		]
	},
	// Fuel from two tanks burns in a chamber wound with magnets, and leaves through a wide throat.
	plasma: {
		base: [
			box('plating', [0, -0.3, 0], [0.68, 0.8, 0.48], { bevel: 0.12 }),
			turned(
				'nozzles',
				[0.25, 0.2],
				[
					[-0.74, 0.08],
					[-0.7, 0.2],
					[-0.16, 0.2],
					[-0.12, 0.08]
				]
			),
			rod('trim', [0.25, -0.12, 0.2], [0.2, 0.0, 0.34], 0.05),
			turned(
				'hull',
				[0, 0.04],
				[
					[-0.14, 0.5],
					[-0.06, 0.8],
					[0.06, 0.86],
					[0.58, 0.86],
					[0.7, 0.78],
					[0.78, 0.62]
				]
			),
			...coils('trim', [0, 0.04], [0.04, 0.6], 4, 0.9, 0.085),
			...[0.135, 0.32, 0.505].flatMap((y) => [
				lit([0.435, y, 0.04], [0.02, 0.09, 0.14], 'pulse'),
				lit([0, y, 0.475], [0.14, 0.09, 0.02], 'pulse')
			]),
			box('nozzles', [0, -0.74, 0], [0.5, 0.1, 0.36], { bevel: 0.05, surface: 'radiator' })
		],
		barrels: [
			turned(
				'trim',
				[0, 0.04],
				[
					[0.72, 0.64],
					[0.9, 0.5],
					[1.0, 0.5],
					[1.04, 0.58]
				]
			),
			hoop('nozzles', [0, 0.04], 0.88, 0.58, 0.05),
			bore('nozzles', [0, 0.04], [1.0, 1.25], 0.58, 0.76),
			tube('trim', [0, 0.04], [1.2, 1.255], 0.61, { hollow: 0.9, open: 'front' }),
			glow([0, 0.04], [0.98, 1.1], 0.42, 'pulse')
		]
	},
	// Belts come out of a drum on each side. The barrel past its jacket glows after a burst.
	cannon: {
		base: [
			box('plating', [0, -0.15, 0], [0.54, 1.0, 0.44], { bevel: 0.08 }),
			box('hull', [0, -0.25, 0.24], [0.3, 0.54, 0.05], { bevel: 0.02 }),
			box('nozzles', [0.08, 0.14, 0.222], [0.14, 0.2, 0.01], { mirror: false }),
			...bolts(
				'trim',
				[
					[0.11, -0.46],
					[0.11, -0.04]
				],
				0.265,
				0.04
			),
			turned(
				'nozzles',
				[0.43, 0],
				[
					[-0.58, 0.26],
					[-0.55, 0.4],
					[-0.07, 0.4],
					[-0.04, 0.26]
				]
			),
			...rings('trim', [0.43, 0], [-0.47, -0.15], 3, 0.415, 0.025),
			tube('trim', [0.43, 0], [-0.04, -0.01], 0.12),
			rod('trim', [0.4, -0.1, 0.1], [0.2, 0.16, 0.08], 0.13, { sides: 4 }),
			// The spring that takes up the kick.
			tube('trim', [0, 0.27], [-0.28, 0.42], 0.09),
			tube('nozzles', [0, 0.27], [-0.34, -0.28], 0.12),
			box('nozzles', [0, 0.4, 0.24], [0.12, 0.06, 0.1]),
			box('nozzles', [0, -0.68, 0], [0.4, 0.1, 0.34], { bevel: 0.04 }),
			box('trim', [0, 0.38, 0], [0.42, 0.1, 0.36], { bevel: 0.05 })
		],
		barrels: [
			turned(
				'nozzles',
				[0, 0],
				[
					[0.4, 0.16],
					[1.2, 0.13]
				]
			),
			tube('trim', [0, 0], [0.4, 0.8], 0.25, { segments: 10 }),
			...rings('nozzles', [0, 0], [0.47, 0.74], 5, 0.262, 0.028),
			glow([0, 0], [0.82, 1.18], 0.15, 'fired'),
			turned(
				'trim',
				[0, 0],
				[
					[1.17, 0.15],
					[1.21, 0.27],
					[1.39, 0.27],
					[1.42, 0.19]
				]
			),
			...[1.26, 1.34].map((y) => box('nozzles', [0, y, 0], [0.3, 0.035, 0.11])),
			tube('nozzles', [0, 0], [1.41, 1.425], 0.11)
		]
	},
	// Six barrels turn in a ring, each firing as it comes around.
	rotary: {
		base: [
			box('plating', [0, -0.25, 0], [0.68, 0.9, 0.54], { bevel: 0.1 }),
			box('hull', [0, -0.35, 0.29], [0.36, 0.5, 0.05], { bevel: 0.02 }),
			lit([0, -0.2, 0.32], [0.12, 0.05, 0.012]),
			box('nozzles', [0.46, -0.3, -0.05], [0.26, 0.6, 0.4], { bevel: 0.05 }),
			box('trim', [0.46, -0.3, 0.16], [0.2, 0.5, 0.03]),
			...bolts(
				'nozzles',
				[
					[0.4, -0.5],
					[0.4, -0.1],
					[0.52, -0.5],
					[0.52, -0.1]
				],
				0.175,
				0.035
			),
			rod('trim', [0.42, 0.0, 0.06], [0.2, 0.22, 0.06], 0.14, { sides: 4 }),
			// The motor that turns them.
			turned(
				'nozzles',
				[0, 0],
				[
					[-0.9, 0.2],
					[-0.86, 0.36],
					[-0.7, 0.36]
				]
			),
			...rings('trim', [0, 0], [-0.83, -0.73], 3, 0.38, 0.02),
			turned(
				'trim',
				[0, 0],
				[
					[0.14, 0.56],
					[0.2, 0.62],
					[0.36, 0.62],
					[0.42, 0.5]
				]
			)
		],
		barrels: [],
		spinning: {
			axis: [0, 0],
			parts: [
				tube('plating', [0, 0], [0.3, 0.5], 0.42, { segments: 12 }),
				tube('trim', [0, 0], [0.3, 1.2], 0.09),
				...sixBarrels((at) => [
					tube('nozzles', at, [0.3, 1.02], 0.08),
					glow(at, [1.0, 1.3], 0.084, 'fired'),
					tube('nozzles', at, [1.29, 1.31], 0.05)
				]),
				...[0.65, 0.88, 1.11].map((y) => tube('trim', [0, 0], [y - 0.03, y + 0.03], 0.375)),
				collar('trim', [0, 0], [1.22, 1.27], 0.36, 0.03)
			]
		}
	},
	// A slug is pulled down the barrel by one coil after another, which light in turn.
	driver: {
		base: [
			box('plating', [0, -0.3, 0], [0.68, 1.1, 0.52], { bevel: 0.08 }),
			box('hull', [0, -0.38, 0.29], [0.38, 0.62, 0.07], { bevel: 0.03 }),
			box('trim', [0, -0.38, 0.33], [0.2, 0.3, 0.02], { bevel: 0.01 }),
			box('nozzles', [0.08, -0.38, 0.345], [0.02, 0.22, 0.02], { mirror: false }),
			...[-0.7, -0.44, -0.18, 0.08].flatMap((y) => [
				disc('nozzles', [0.42, y], 0.21, [-0.2, 0.22]),
				disc('trim', [0.42, y], 0.1, [0.22, 0.25]),
				lit([0.42, y, 0.255], [0.045, 0.045, 0.012], 'flow')
			]),
			box('trim', [0.42, -0.31, 0.262], [0.03, 0.82, 0.014]),
			rod('trim', [0.42, 0.1, 0.26], [0.16, 0.3, 0.2], 0.04),
			box('trim', [0, -0.9, 0], [0.5, 0.14, 0.4], { bevel: 0.05 }),
			box('plating', [0, 0.26, 0], [0.5, 0.1, 0.44], { bevel: 0.06 })
		],
		barrels: [
			tube('trim', [0, 0], [0.2, 1.7], 0.24, { segments: 8 }),
			...Array.from({ length: 6 }, (_, i) => 0.42 + i * 0.235).flatMap((y) => [
				tube('nozzles', [0, 0], [y - 0.075, y + 0.075], 0.42, { segments: 12 }),
				collar('trim', [0, 0], [y - 0.062, y - 0.022], 0.43, 0.03),
				collar('trim', [0, 0], [y + 0.022, y + 0.062], 0.43, 0.03),
				collar('windows', [0, 0], [y - 0.012, y + 0.012], 0.425, 0.02, { light: 'flow' })
			]),
			box('trim', [0, 1.0, 0.225], [0.06, 1.34, 0.03]),
			bore('plating', [0, 0], [1.66, 1.8], 0.34, 0.62)
		]
	},
	// Four short barrels side by side, loaded from a hopper on top.
	scatter: {
		base: [
			box('plating', [0, -0.15, 0], [0.94, 0.9, 0.44], { bevel: 0.1 }),
			box('hull', [0, -0.25, 0.24], [0.6, 0.5, 0.06], { bevel: 0.02 }),
			box('nozzles', [0, -0.25, 0.275], [0.36, 0.3, 0.02]),
			...slats('trim', [0, 0.32], [-0.38, -0.12], 5, 0.288, 0.012),
			...bolts(
				'trim',
				[
					[0.25, -0.44],
					[0.25, -0.06]
				],
				0.27,
				0.04
			),
			box('nozzles', [0, -0.64, 0], [0.7, 0.1, 0.34], { bevel: 0.04 }),
			box('trim', [0.49, -0.15, 0], [0.04, 0.6, 0.2], { bevel: 0.02 }),
			tube('trim', [0.14, 0.1], [0.2, 0.36], 0.27),
			tube('trim', [0.36, -0.08], [0.2, 0.36], 0.27)
		],
		barrels: [
			...(
				[
					[0.14, 0.1, 0.86],
					[0.36, -0.08, 0.8]
				] as [number, number, number][]
			).flatMap(([x, z, end]) => [
				tube('nozzles', [x, z], [0.3, end - 0.2], 0.2),
				bore('nozzles', [x, z], [end - 0.22, end], 0.24, 0.76),
				glow([x, z], [end - 0.29, end - 0.22], 0.215, 'fired'),
				tube('trim', [x, z], [0.42, 0.47], 0.225)
			]),
			box('trim', [0, 0.56, 0.235], [0.5, 0.3, 0.02], { bevel: 0.005 }),
			...slats('nozzles', [0, 0.4], [0.44, 0.68], 4, 0.25, 0.012),
			box('trim', [0.25, 0.56, 0.01], [0.04, 0.08, 0.1])
		]
	},
	// Capacitors along both sides dump into two long rails, and the slug rides the gap between them.
	rail: {
		base: [
			box('plating', [0, -0.4, 0], [0.68, 1.2, 0.48], { bevel: 0.1 }),
			box('hull', [0, -0.5, 0.27], [0.38, 0.8, 0.07], { front: [0.7, 0.6], bevel: 0.02 }),
			...fins('trim', 0, [-0.84, -0.3], 8, [0.3, 0.36], 0.26),
			...[-0.8, -0.45, -0.1].flatMap((y) => [
				box('nozzles', [0.42, y, 0], [0.18, 0.27, 0.4], { bevel: 0.05 }),
				box('trim', [0.42, y, 0.205], [0.1, 0.16, 0.02]),
				lit([0.515, y, 0.05], [0.012, 0.16, 0.05], 'flow'),
				lit([0.515, y, -0.06], [0.012, 0.16, 0.03], 'pulse')
			]),
			box('trim', [0.42, -0.45, 0.225], [0.035, 0.9, 0.016]),
			rod('trim', [0.42, 0.0, 0.225], [0.15, 0.24, 0.1], 0.04),
			box('trim', [0, -1.05, 0], [0.56, 0.14, 0.42], { bevel: 0.05 }),
			box('plating', [0, 0.22, 0], [0.5, 0.08, 0.42], { bevel: 0.06 })
		],
		barrels: [
			box('trim', [0.135, 1.2, 0], [0.09, 2.2, 0.24], { front: [0.8, 0.62] }),
			box('plating', [0.085, 1.2, 0], [0.014, 2.16, 0.12], { front: [1, 0.6] }),
			lit([0, 1.2, 0], [0.12, 2.1, 0.035], 'flow'),
			...Array.from({ length: 7 }, (_, i) => 0.36 + i * 0.27).map((y) =>
				box('nozzles', [0, y, 0], [0.46 - y * 0.03, 0.06, 0.36 - y * 0.035], {
					hollow: 0.56,
					open: 'front',
					bevel: 0.05
				})
			),
			rod('trim', [0.2, 0.36, 0.15], [0.17, 1.98, 0.115], 0.022),
			...bolts(
				'nozzles',
				Array.from({ length: 6 }, (_, i): Span => [0.135, 0.5 + i * 0.27]),
				0.105,
				0.035
			),
			// Where the slug is loaded between the rails, and what joins them at the far end.
			turned(
				'nozzles',
				[0, 0],
				[
					[0.14, 0.34],
					[0.26, 0.34],
					[0.32, 0.2]
				]
			),
			glow([0, 0], [0.2, 0.225], 0.35, 'pulse'),
			box('plating', [0.13, 2.27, 0], [0.1, 0.1, 0.17], { bevel: 0.02 })
		]
	}
};
