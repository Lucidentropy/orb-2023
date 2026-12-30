import type { BlockPart, Hardpoint, ModelPart, WeaponLook } from '$lib/types/orbitalVelocity';
import { BATTERY_PARTS } from './batteryParts';
import { block } from './shipParts';

type Paint = ModelPart['color'];
type Span = [number, number];
type Spot = Hardpoint['at'];

/** What a weapon looks like, pointing along y with its mounting at 0. */
export interface WeaponModel {
	base: ModelPart[];
	/** The part that slides back as it fires. */
	barrels: ModelPart[];
	/** The ends of its barrels, which take turns firing. */
	muzzles: Spot[];
	/** How large the light at its barrels is against other weapons, where that isn't 1. */
	flash?: number;
	/** Part of the ship, so painted in its colors rather than the same on every ship. */
	painted?: boolean;
}

/** A cylinder along y from `back` to `front`. Anywhere off the middle line it comes as a pair. */
const tube = (
	color: Paint,
	[x, z]: Span,
	[back, front]: Span,
	wide: number,
	more: Partial<BlockPart> = {}
): BlockPart =>
	block(color, [x, (back + front) / 2, z], [wide, front - back, wide], {
		round: true,
		mirror: x !== 0,
		...more
	});

/** The open end of a barrel. */
const bore = (color: Paint, at: Span, span: Span, wide: number): BlockPart =>
	tube(color, at, span, wide, { hollow: 0.62, open: 'front' });

/** A box. Anywhere off the middle line it comes as a pair. */
const box = (color: Paint, at: Spot, size: Spot, more: Partial<BlockPart> = {}): BlockPart =>
	block(color, at, size, { mirror: at[0] !== 0, ...more });

/** Something that glows in the color of the weapon's shots. */
const lit = (at: Spot, size: Spot, more: Partial<BlockPart> = {}): BlockPart =>
	box('windows', at, size, { light: 'steady', ...more });

const lens = ([x, z]: Span, y: number, wide: number): BlockPart =>
	tube('windows', [x, z], [y, y + wide * 0.45], wide, { light: 'steady' });

/** Rings around a barrel, evenly spaced. */
const rings = (
	color: Paint,
	at: Span,
	[back, front]: Span,
	count: number,
	wide: number,
	long = 0.06
): BlockPart[] =>
	Array.from({ length: count }, (_, i) => {
		const y = back + ((front - back) * i) / Math.max(1, count - 1);
		return tube(color, at, [y - long / 2, y + long / 2], wide);
	});

/** Thin plates standing along a weapon's sides, to shed heat. */
const fins = (color: Paint, x: number, [back, front]: Span, count: number, tall: number) =>
	Array.from({ length: count }, (_, i) => {
		const y = back + ((front - back) * (i + 0.5)) / count;
		return box(color, [x, y, 0], [0.07, ((front - back) / count) * 0.45, tall]);
	});

/** What a turret stands on: a ring bolted to the hull, and the turntable in it. */
const plinth = (wide: number): ModelPart[] => [
	block('nozzles', [0, 0, 0.03], [wide * 1.08, 0.1, wide * 1.08], { bevel: wide * 0.2 }),
	box('plating', [0, 0, 0.1], [wide, wide, 0.16], { bevel: wide * 0.18 }),
	box('trim', [wide * 0.4, wide * 0.4, 0.19], [0.07, 0.07, 0.04]),
	box('trim', [wide * 0.4, -wide * 0.4, 0.19], [0.07, 0.07, 0.04])
];

/** A turret's gun house, sloped at the front. */
const house = (wide: number, long: number, tall: number, z = 0.18): ModelPart[] => [
	box('hull', [0, -long * 0.08, z + tall / 2], [wide, long, tall], {
		front: [0.7, 0.62],
		bevel: wide * 0.1
	}),
	box('plating', [0, -long * 0.22, z + tall + 0.03], [wide * 0.5, long * 0.42, 0.06], {
		bevel: 0.02
	}),
	box('trim', [wide * 0.5, -long * 0.1, z + tall * 0.45], [0.05, long * 0.6, tall * 0.5])
];

/** A big gun's turret, from the naval battery, to carry something else. */
const gunHouse = BATTERY_PARTS.base;

const MODELS: Record<WeaponLook, WeaponModel> = {
	gun: {
		base: [
			box('plating', [0, -0.1, 0], [0.62, 1.1, 0.5], { front: [0.72, 0.8], bevel: 0.1 }),
			box('hull', [0, -0.2, 0.26], [0.34, 0.6, 0.12], { front: [0.7, 0.4] }),
			box('nozzles', [0, -0.68, 0], [0.4, 0.14, 0.34], { bevel: 0.05 }),
			...fins('trim', 0.33, [-0.5, 0.2], 4, 0.34),
			tube('trim', [0, 0], [0.4, 0.54], 0.42)
		],
		barrels: [
			tube('trim', [0, 0], [0.4, 1.1], 0.22, { front: [0.85, 0.85] }),
			...rings('nozzles', [0, 0], [0.62, 0.92], 3, 0.3),
			bore('nozzles', [0, 0], [1.0, 1.28], 0.32),
			lens([0, 0], 1.14, 0.18)
		],
		muzzles: [[0, 1.3, 0]]
	},
	pulse: {
		base: [
			box('plating', [0, -0.15, 0], [0.74, 1.0, 0.56], { front: [0.8, 0.85], bevel: 0.12 }),
			box('hull', [0, -0.3, 0.3], [0.4, 0.5, 0.1], { bevel: 0.03 }),
			tube('nozzles', [0.34, 0.05], [-0.55, 0.15], 0.24),
			lit([0.34, -0.2, 0.18], [0.08, 0.36, 0.04]),
			box('nozzles', [0, -0.7, 0], [0.5, 0.12, 0.4], { bevel: 0.05 }),
			tube('trim', [0, 0], [0.34, 0.5], 0.52)
		],
		barrels: [
			tube('trim', [0, 0], [0.4, 0.9], 0.34),
			...rings('windows', [0, 0], [0.56, 0.8], 2, 0.42, 0.07).map((ring) => ({
				...ring,
				light: 'steady' as const
			})),
			bore('nozzles', [0, 0], [0.86, 1.14], 0.46),
			lens([0, 0], 0.98, 0.28)
		],
		muzzles: [[0, 1.16, 0]],
		flash: 1.2
	},
	'heavy-gun': {
		base: [
			box('plating', [0, -0.2, 0], [0.86, 1.4, 0.62], { front: [0.75, 0.85], bevel: 0.12 }),
			box('hull', [0, -0.35, 0.33], [0.46, 0.8, 0.12], { front: [0.8, 0.5], bevel: 0.03 }),
			tube('nozzles', [0.44, 0], [-0.8, 0.3], 0.28),
			tube('trim', [0.44, 0], [0.3, 0.42], 0.2),
			...fins('trim', 0.5, [-0.7, 0.2], 5, 0.5),
			lit([0, -0.6, 0.4], [0.16, 0.2, 0.03]),
			box('nozzles', [0, -0.95, 0], [0.6, 0.14, 0.46], { bevel: 0.06 }),
			tube('trim', [0, 0], [0.46, 0.64], 0.56)
		],
		barrels: [
			tube('trim', [0, 0], [0.5, 1.5], 0.3, { front: [0.8, 0.8] }),
			tube('plating', [0, 0], [0.6, 0.95], 0.4),
			...rings('nozzles', [0, 0], [1.05, 1.4], 3, 0.36),
			bore('nozzles', [0, 0], [1.44, 1.78], 0.4),
			lens([0, 0], 1.6, 0.24)
		],
		muzzles: [[0, 1.8, 0]],
		flash: 1.5
	},
	emitter: {
		base: [
			box('plating', [0, -0.15, 0], [0.7, 1, 0.55], { bevel: 0.15 }),
			box('hull', [0, -0.3, 0.3], [0.36, 0.5, 0.08], { bevel: 0.03 }),
			tube('nozzles', [0.3, 0.12], [-0.5, 0.2], 0.16),
			lit([0, -0.5, 0.34], [0.2, 0.08, 0.03]),
			tube('trim', [0, 0], [0.3, 0.5], 0.5)
		],
		barrels: [
			tube('trim', [0, 0], [0.4, 1.4], 0.14),
			...[0.7, 1.0, 1.3].map((y, i) =>
				tube('nozzles', [0, 0], [y - 0.04, y + 0.04], 0.36 - i * 0.06)
			),
			box('nozzles', [0.14, 0.95, 0], [0.03, 0.74, 0.05]),
			box('nozzles', [0, 0.95, 0.14], [0.05, 0.74, 0.03]),
			lens([0, 0], 1.4, 0.18)
		],
		muzzles: [[0, 1.55, 0]]
	},
	lance: {
		base: [
			box('plating', [0, -0.3, 0], [0.8, 1.3, 0.6], { front: [0.7, 0.8], bevel: 0.12 }),
			box('hull', [0, -0.45, 0.32], [0.44, 0.7, 0.1], { bevel: 0.03 }),
			tube('nozzles', [0.4, 0.05], [-0.9, 0.1], 0.26),
			...rings('trim', [0.4, 0.05], [-0.75, -0.05], 4, 0.3),
			lit([0, -0.8, 0.38], [0.24, 0.12, 0.03]),
			tube('trim', [0, 0], [0.3, 0.5], 0.5)
		],
		barrels: [
			tube('trim', [0, 0], [0.4, 2.0], 0.16, { front: [0.6, 0.6] }),
			// Four vanes that hold the beam together.
			box('plating', [0.2, 1.1, 0], [0.05, 1.3, 0.16], { front: [1, 0.4] }),
			box('plating', [0, 1.1, 0.2], [0.16, 1.3, 0.05], { front: [0.4, 1] }),
			box('plating', [0, 1.1, -0.2], [0.16, 1.3, 0.05], { front: [0.4, 1] }),
			...rings('nozzles', [0, 0], [0.6, 1.6], 3, 0.46, 0.05),
			lit([0, 1.2, 0.09], [0.05, 1.3, 0.02]),
			lens([0, 0], 2.0, 0.14)
		],
		muzzles: [[0, 2.1, 0]],
		flash: 1.5
	},
	ion: {
		base: [
			box('plating', [0, -0.2, 0], [0.76, 1.0, 0.54], { bevel: 0.14 }),
			box('hull', [0, -0.3, 0.3], [0.4, 0.5, 0.08], { bevel: 0.03 }),
			...rings('trim', [0, 0], [-0.6, 0.2], 4, 0.84, 0.05),
			tube('nozzles', [0, 0], [0.3, 0.48], 0.5)
		],
		barrels: [
			// Two prongs, with the charge building between them.
			box('trim', [0.24, 0.9, 0], [0.1, 0.9, 0.2], { front: [0.5, 0.6] }),
			box('nozzles', [0.24, 0.6, 0], [0.16, 0.16, 0.26]),
			box('nozzles', [0.24, 0.95, 0], [0.14, 0.1, 0.22]),
			tube('windows', [0, 0], [0.62, 0.9], 0.28, { light: 'steady' }),
			lit([0, 1.1, 0], [0.04, 0.4, 0.04])
		],
		muzzles: [[0, 1.35, 0]],
		flash: 1.2
	},
	plasma: {
		base: [
			box('plating', [0, -0.25, 0], [0.7, 0.9, 0.5], { bevel: 0.12 }),
			tube('hull', [0, 0.04], [-0.1, 0.75], 0.86, { segments: 12 }),
			...rings('trim', [0, 0.04], [0.0, 0.65], 3, 0.92, 0.06),
			lit([0.44, 0.32, 0.04], [0.03, 0.5, 0.14]),
			lit([0, 0.32, 0.48], [0.14, 0.5, 0.03]),
			tube('nozzles', [0.3, 0.2], [-0.7, -0.1], 0.18),
			box('nozzles', [0, -0.74, 0], [0.5, 0.1, 0.36], { bevel: 0.05 })
		],
		barrels: [
			tube('trim', [0, 0.04], [0.7, 1.05], 0.6, { front: [0.8, 0.8] }),
			bore('nozzles', [0, 0.04], [1.0, 1.25], 0.56),
			tube('windows', [0, 0.04], [0.98, 1.08], 0.36, { light: 'steady' })
		],
		muzzles: [[0, 1.28, 0.04]],
		flash: 1.6
	},
	cannon: {
		base: [
			box('plating', [0, -0.15, 0], [0.56, 1.0, 0.46], { bevel: 0.08 }),
			box('hull', [0, -0.25, 0.25], [0.3, 0.5, 0.08]),
			// The ammunition drum, and the chute into the breech.
			tube('nozzles', [0.42, 0], [-0.55, -0.05], 0.4),
			box('trim', [0.3, -0.3, 0.12], [0.2, 0.3, 0.1]),
			box('nozzles', [0, -0.68, 0], [0.4, 0.1, 0.34]),
			box('trim', [0, 0.38, 0], [0.4, 0.1, 0.36], { bevel: 0.04 })
		],
		barrels: [
			tube('nozzles', [0, 0], [0.4, 1.25], 0.14),
			tube('trim', [0, 0], [0.4, 0.78], 0.24),
			...rings('nozzles', [0, 0], [0.48, 0.72], 3, 0.28, 0.04),
			// A muzzle brake with a slot each side.
			box('trim', [0, 1.3, 0], [0.26, 0.2, 0.18], { bevel: 0.03 }),
			box('nozzles', [0.14, 1.3, 0], [0.02, 0.12, 0.1])
		],
		muzzles: [[0, 1.42, 0]],
		flash: 0.8
	},
	rotary: {
		base: [
			box('plating', [0, -0.25, 0], [0.7, 0.9, 0.56], { bevel: 0.1 }),
			box('hull', [0, -0.35, 0.3], [0.36, 0.5, 0.08]),
			box('nozzles', [0.46, -0.3, -0.05], [0.26, 0.6, 0.4], { bevel: 0.04 }),
			box('trim', [0.36, -0.1, 0.16], [0.2, 0.24, 0.08]),
			tube('trim', [0, 0], [0.18, 0.4], 0.6),
			tube('nozzles', [0, 0], [-0.82, -0.68], 0.36)
		],
		barrels: [
			...[
				[0.13, 0],
				[0.065, 0.113],
				[0.065, -0.113]
			].map(([x, z]) => tube('nozzles', [x, z], [0.3, 1.3], 0.085)),
			tube('trim', [0, 0], [0.62, 0.7], 0.4),
			tube('trim', [0, 0], [1.08, 1.16], 0.4),
			tube('plating', [0, 0], [0.3, 0.5], 0.44)
		],
		muzzles: [
			[0.13, 1.32, 0],
			[-0.065, 1.32, 0.113],
			[0.065, 1.32, -0.113],
			[-0.13, 1.32, 0],
			[0.065, 1.32, 0.113],
			[-0.065, 1.32, -0.113]
		],
		flash: 0.7
	},
	driver: {
		base: [
			box('plating', [0, -0.3, 0], [0.7, 1.1, 0.54], { bevel: 0.08 }),
			box('hull', [0, -0.4, 0.3], [0.4, 0.6, 0.1], { bevel: 0.03 }),
			box('nozzles', [0.4, -0.3, 0], [0.14, 0.8, 0.36]),
			box('trim', [0, -0.9, 0], [0.5, 0.14, 0.4], { bevel: 0.05 }),
			lit([0, -0.6, 0.36], [0.18, 0.1, 0.03])
		],
		barrels: [
			// A square bore, with a coil around it every so often.
			box('trim', [0, 0.95, 0], [0.26, 1.5, 0.26]),
			...[0.45, 0.75, 1.05, 1.35].map((y) =>
				box('nozzles', [0, y, 0], [0.4, 0.14, 0.4], { bevel: 0.05 })
			),
			box('plating', [0, 1.72, 0], [0.34, 0.14, 0.34], { hollow: 0.6, open: 'front' })
		],
		muzzles: [[0, 1.8, 0]],
		flash: 1.3
	},
	scatter: {
		base: [
			box('plating', [0, -0.15, 0], [0.96, 0.9, 0.46], { bevel: 0.1 }),
			box('hull', [0, -0.25, 0.25], [0.6, 0.5, 0.08]),
			box('nozzles', [0, -0.64, 0], [0.7, 0.1, 0.34]),
			box('trim', [0, 0.3, 0], [1.0, 0.1, 0.4], { bevel: 0.04 })
		],
		barrels: [
			bore('nozzles', [0.14, 0.1], [0.3, 0.86], 0.22),
			bore('nozzles', [0.36, -0.08], [0.3, 0.8], 0.22),
			box('trim', [0, 0.6, 0], [0.98, 0.08, 0.36], { bevel: 0.03 })
		],
		muzzles: [
			[-0.14, 0.88, 0.1],
			[0.36, 0.82, -0.08],
			[0.14, 0.88, 0.1],
			[-0.36, 0.82, -0.08]
		],
		flash: 1.3
	},
	rail: {
		base: [
			box('plating', [0, -0.4, 0], [0.7, 1.2, 0.5], { bevel: 0.1 }),
			box('hull', [0, -0.5, 0.28], [0.4, 0.8, 0.1], { front: [0.7, 0.5] }),
			// Capacitor banks down both sides.
			...[-0.8, -0.45, -0.1].map((y) =>
				box('nozzles', [0.42, y, 0], [0.18, 0.26, 0.4], { bevel: 0.04 })
			),
			...[-0.8, -0.45, -0.1].map((y) => lit([0.52, y, 0], [0.02, 0.14, 0.12])),
			box('trim', [0, -1.05, 0], [0.56, 0.14, 0.42], { bevel: 0.05 })
		],
		barrels: [
			box('trim', [0.13, 1.2, 0], [0.1, 2.2, 0.26], { front: [0.8, 0.7] }),
			lit([0, 1.2, 0], [0.1, 2.1, 0.05]),
			...[0.4, 0.9, 1.4, 1.9].map((y) =>
				box('nozzles', [0, y, 0], [0.44, 0.08, 0.34], { hollow: 0.5, open: 'front' })
			)
		],
		muzzles: [[0, 2.32, 0]],
		flash: 1.6
	},
	turret: {
		base: [
			...plinth(1.2),
			...house(0.92, 0.94, 0.42),
			box('trim', [0, -0.3, 0.64], [0.3, 0.26, 0.08], { bevel: 0.02 }),
			lit([0, -0.18, 0.66], [0.14, 0.03, 0.04]),
			tube('nozzles', [0.2, 0.36], [0.3, 0.46], 0.26)
		],
		barrels: [
			tube('trim', [0.2, 0.36], [0.34, 1.0], 0.15),
			...rings('nozzles', [0.2, 0.36], [0.6, 0.86], 2, 0.2, 0.05),
			bore('nozzles', [0.2, 0.36], [0.96, 1.18], 0.24),
			lens([0.2, 0.36], 1.06, 0.13)
		],
		muzzles: [
			[-0.2, 1.19, 0.36],
			[0.2, 1.19, 0.36]
		]
	},
	mini: {
		base: [
			box('plating', [0, 0, 0.06], [0.7, 0.7, 0.2], { bevel: 0.16 }),
			box('trim', [0.2, 0, 0.26], [0.1, 0.42, 0.34]),
			box('hull', [0, -0.1, 0.34], [0.3, 0.46, 0.34], { bevel: 0.08 }),
			box('hull', [0, -0.14, 0.56], [0.2, 0.2, 0.14], { bevel: 0.05 }),
			box('windows', [0, -0.02, 0.57], [0.1, 0.05, 0.06], { light: 'steady' }),
			tube('nozzles', [0.26, 0.34], [-0.3, 0.0], 0.2)
		],
		barrels: [
			tube('trim', [0, 0.34], [0.1, 0.58], 0.12),
			tube('plating', [0, 0.34], [0.1, 0.32], 0.2),
			bore('nozzles', [0, 0.34], [0.55, 0.66], 0.18)
		],
		muzzles: [[0, 0.67, 0.34]],
		flash: 0.45
	},
	'cannon-turret': {
		base: [
			...plinth(1.2),
			...house(0.84, 0.9, 0.4),
			tube('nozzles', [0.5, 0.36], [-0.55, -0.05], 0.3),
			box('trim', [0.36, -0.2, 0.5], [0.16, 0.24, 0.08]),
			box('nozzles', [0.18, 0.34, 0.36], [0.18, 0.12, 0.2])
		],
		barrels: [
			tube('nozzles', [0.18, 0.36], [0.3, 1.1], 0.11),
			tube('trim', [0.18, 0.36], [0.3, 0.68], 0.18),
			box('trim', [0.18, 1.14, 0.36], [0.2, 0.16, 0.14], { bevel: 0.02 })
		],
		muzzles: [
			[-0.18, 1.23, 0.36],
			[0.18, 1.23, 0.36]
		],
		flash: 0.8
	},
	'beam-turret': {
		base: [
			...plinth(1.2),
			tube('hull', [0, 0.36], [-0.5, 0.36], 0.8, { segments: 10 }),
			box('plating', [0, -0.1, 0.72], [0.4, 0.5, 0.08], { bevel: 0.03 }),
			lit([0, -0.44, 0.5], [0.3, 0.03, 0.08]),
			box('trim', [0.44, -0.08, 0.36], [0.08, 0.5, 0.3])
		],
		barrels: [
			tube('trim', [0, 0.36], [0.3, 1.2], 0.14),
			...[0.56, 0.82, 1.06].map((y, i) =>
				tube('nozzles', [0, 0.36], [y - 0.04, y + 0.04], 0.34 - i * 0.06)
			),
			lens([0, 0.36], 1.2, 0.18)
		],
		muzzles: [[0, 1.32, 0.36]]
	},
	'flak-turret': {
		base: [
			...plinth(1.3),
			box('hull', [0, -0.2, 0.36], [1.0, 0.7, 0.4], { bevel: 0.1 }),
			box('plating', [0.44, 0.15, 0.4], [0.14, 0.6, 0.46], { front: [1, 0.6] }),
			box('nozzles', [0, -0.5, 0.4], [0.7, 0.16, 0.3]),
			box('trim', [0, -0.2, 0.6], [0.3, 0.3, 0.08])
		],
		barrels: [
			bore('nozzles', [0.16, 0.48], [0.1, 0.9], 0.2),
			bore('nozzles', [0.16, 0.26], [0.1, 0.84], 0.2),
			box('trim', [0, 0.5, 0.37], [0.6, 0.08, 0.5], { bevel: 0.03 })
		],
		muzzles: [
			[-0.16, 0.92, 0.48],
			[0.16, 0.86, 0.26],
			[0.16, 0.92, 0.48],
			[-0.16, 0.86, 0.26]
		],
		flash: 0.9
	},
	'ion-turret': {
		base: [
			...plinth(1.2),
			...house(0.86, 0.86, 0.4),
			...rings('trim', [0, 0.38], [-0.4, 0.1], 3, 0.6, 0.05),
			lit([0, -0.36, 0.64], [0.2, 0.2, 0.03])
		],
		barrels: [
			box('trim', [0.22, 0.75, 0.38], [0.09, 0.8, 0.18], { front: [0.5, 0.6] }),
			box('nozzles', [0.22, 0.5, 0.38], [0.14, 0.14, 0.24]),
			tube('windows', [0, 0.38], [0.5, 0.74], 0.24, { light: 'steady' })
		],
		muzzles: [[0, 1.15, 0.38]],
		flash: 1.1
	},
	'plasma-turret': {
		base: [
			...plinth(1.3),
			box('hull', [0, -0.3, 0.36], [0.9, 0.6, 0.4], { bevel: 0.1 }),
			tube('hull', [0, 0.42], [-0.1, 0.6], 0.76, { segments: 12 }),
			...rings('trim', [0, 0.42], [0, 0.5], 3, 0.82, 0.05),
			lit([0.39, 0.25, 0.42], [0.03, 0.4, 0.12]),
			lit([0, 0.25, 0.81], [0.12, 0.4, 0.03])
		],
		barrels: [
			tube('trim', [0, 0.42], [0.55, 0.9], 0.54, { front: [0.8, 0.8] }),
			bore('nozzles', [0, 0.42], [0.86, 1.08], 0.5),
			tube('windows', [0, 0.42], [0.84, 0.92], 0.32, { light: 'steady' })
		],
		muzzles: [[0, 1.1, 0.42]],
		flash: 1.5
	},
	'missile-turret': {
		base: [
			...plinth(1.2),
			box('hull', [0, -0.1, 0.26], [0.5, 0.6, 0.2], { bevel: 0.06 }),
			// The arms that hold the box up.
			box('trim', [0.46, -0.05, 0.42], [0.1, 0.4, 0.5], { front: [0.8, 0.7] }),
			lit([0, -0.5, 0.5], [0.16, 0.03, 0.06])
		],
		barrels: [
			box('plating', [0, 0.1, 0.52], [0.8, 1.1, 0.5], { bevel: 0.06 }),
			bore('nozzles', [0.19, 0.64], [0.5, 0.68], 0.26),
			bore('nozzles', [0.19, 0.4], [0.5, 0.68], 0.26),
			box('trim', [0, 0.1, 0.79], [0.5, 0.9, 0.04])
		],
		muzzles: [
			[-0.19, 0.7, 0.64],
			[0.19, 0.7, 0.4],
			[0.19, 0.7, 0.64],
			[-0.19, 0.7, 0.4]
		]
	},
	'rail-turret': {
		base: [
			...plinth(1.4),
			...house(0.8, 1.2, 0.44),
			...[-0.5, -0.2].map((y) => box('nozzles', [0.46, y, 0.4], [0.16, 0.24, 0.36])),
			...[-0.5, -0.2].map((y) => lit([0.55, y, 0.4], [0.02, 0.12, 0.1])),
			box('trim', [0, -0.74, 0.4], [0.6, 0.12, 0.36], { bevel: 0.04 })
		],
		barrels: [
			box('trim', [0.12, 1.2, 0.4], [0.09, 1.9, 0.24], { front: [0.8, 0.7] }),
			lit([0, 1.2, 0.4], [0.1, 1.8, 0.05]),
			...[0.5, 1.0, 1.5, 2.0].map((y) =>
				box('nozzles', [0, y, 0.4], [0.4, 0.07, 0.32], { hollow: 0.5, open: 'front' })
			)
		],
		muzzles: [[0, 2.17, 0.4]],
		flash: 1.6
	},
	'drill-turret': {
		base: [
			...plinth(1.2),
			box('crates', [0, -0.12, 0.38], [0.8, 0.8, 0.4], { bevel: 0.1 }),
			box('nozzles', [0, -0.12, 0.6], [0.82, 0.14, 0.03]),
			tube('nozzles', [0.3, 0.5], [-0.5, 0.2], 0.12),
			lit([0, -0.5, 0.5], [0.2, 0.03, 0.08])
		],
		barrels: [
			tube('trim', [0, 0.38], [0.2, 1.0], 0.18),
			...rings('crates', [0, 0.38], [0.4, 0.8], 3, 0.28, 0.06),
			bore('nozzles', [0, 0.38], [0.96, 1.14], 0.3),
			lens([0, 0.38], 1.02, 0.16)
		],
		muzzles: [[0, 1.16, 0.38]],
		flash: 0.7
	},
	// A robot arm on a turntable, folded back over itself, with a claw at the end.
	grabber: {
		base: [
			...plinth(1.3),
			box('crates', [0, -0.1, 0.36], [0.7, 0.8, 0.36], { bevel: 0.1 }),
			box('nozzles', [0.36, 0.05, 0.56], [0.12, 0.46, 0.5], { bevel: 0.05 }),
			tube('nozzles', [0.3, 0.42], [-0.62, -0.2], 0.2),
			lit([0, -0.44, 0.56], [0.2, 0.06, 0.05])
		],
		barrels: [
			box('crates', [0, 0.5, 0.74], [0.3, 1.1, 0.3], { bevel: 0.06 }),
			box('nozzles', [0, 1.02, 0.74], [0.46, 0.3, 0.42], { bevel: 0.08 }),
			box('crates', [0, 1.5, 0.62], [0.22, 0.8, 0.22], { bevel: 0.05 }),
			box('nozzles', [0, 1.92, 0.58], [0.4, 0.18, 0.32], { bevel: 0.05 }),
			box('trim', [0.22, 2.12, 0.56], [0.1, 0.4, 0.2], { bevel: 0.03 }),
			box('trim', [0.13, 2.36, 0.56], [0.12, 0.14, 0.16], { bevel: 0.03 })
		],
		muzzles: [[0, 2.2, 0.56]],
		flash: 0
	},
	battery: {
		...BATTERY_PARTS,
		muzzles: [
			[-0.18, 1.28, 0.16],
			[0.18, 1.28, 0.16]
		],
		flash: 2.2,
		painted: true
	},
	'rail-battery': {
		base: [...gunHouse, ...[-0.2, 0.05].map((y) => lit([0.47, y, 0.16], [0.02, 0.12, 0.08]))],
		barrels: [
			box('plating', [0.24, 1.1, 0.16], [0.045, 1.6, 0.16], { front: [0.8, 0.7] }),
			box('plating', [0.12, 1.1, 0.16], [0.045, 1.6, 0.16], { front: [0.8, 0.7] }),
			lit([0.18, 1.1, 0.16], [0.05, 1.5, 0.03]),
			...[0.5, 0.9, 1.3, 1.7].map((y) => box('nozzles', [0.18, y, 0.16], [0.24, 0.05, 0.2]))
		],
		muzzles: [
			[-0.18, 1.92, 0.16],
			[0.18, 1.92, 0.16]
		],
		flash: 2.6,
		painted: true
	},
	'lance-battery': {
		base: gunHouse,
		barrels: [
			tube('plating', [0, 0.17], [0.3, 0.8], 0.3),
			tube('nozzles', [0, 0.17], [0.76, 1.5], 0.16),
			...[0.9, 1.1, 1.3].map((y, i) =>
				tube('plating', [0, 0.17], [y - 0.025, y + 0.025], 0.34 - i * 0.05)
			),
			box('plating', [0.18, 1.05, 0.17], [0.03, 0.6, 0.1], { front: [1, 0.4] }),
			tube('windows', [0, 0.17], [1.5, 1.56], 0.14, { light: 'steady' })
		],
		muzzles: [[0, 1.58, 0.17]],
		flash: 2.6,
		painted: true
	},
	'mortar-battery': {
		base: gunHouse,
		barrels: [
			bore('plating', [0.2, 0.17], [0.3, 0.86], 0.3),
			tube('nozzles', [0.2, 0.17], [0.34, 0.5], 0.35),
			tube('nozzles', [0.2, 0.17], [0.76, 0.84], 0.34)
		],
		muzzles: [
			[-0.2, 0.88, 0.17],
			[0.2, 0.88, 0.17]
		],
		flash: 2.2,
		painted: true
	},
	artillery: {
		base: [
			box('nozzles', [0, -0.05, 0.01], [1.5, 1.6, 0.06], { bevel: 0.2 }),
			box('hull', [0, -0.1, 0.17], [1.28, 1.3, 0.28], { front: [0.86, 0.8], bevel: 0.16 }),
			box('plating', [0, -0.18, 0.34], [0.9, 0.86, 0.07], { front: [0.8, 1], bevel: 0.08 }),
			box('trim', [0, 0.5, 0.2], [1.02, 0.1, 0.2], { bevel: 0.03 }),
			// A rangefinder across the back, and a cupola for the gun layer on each side.
			box('plating', [0, -0.66, 0.3], [1.7, 0.14, 0.14], { bevel: 0.03 }),
			tube('plating', [0.85, 0.3], [-0.74, -0.58], 0.16),
			lit([0.85, -0.56, 0.3], [0.08, 0.02, 0.06]),
			tube('trim', [0.36, 0.4], [-0.4, -0.2], 0.16),
			lit([0.36, -0.19, 0.42], [0.08, 0.02, 0.04]),
			box('faction', [0, -0.3, 0.38], [0.08, 0.5, 0.02]),
			...[-0.5, -0.2, 0.1].map((y) => box('nozzles', [0.62, y, 0.14], [0.04, 0.16, 0.12])),
			...[0, 0.27].map((x) => box('nozzles', [x, 0.56, 0.2], [0.2, 0.08, 0.2], { round: true }))
		],
		barrels: [
			...[0, 0.27].flatMap((x) => [
				tube('plating', [x, 0.2], [0.5, 1.1], 0.19),
				tube('nozzles', [x, 0.2], [1.05, 2.4], 0.13),
				tube('plating', [x, 0.2], [2.35, 3.3], 0.1),
				...rings('trim', [x, 0.2], [0.75, 1.0], 2, 0.21, 0.05),
				tube('trim', [x, 0.2], [2.3, 2.42], 0.15),
				bore('nozzles', [x, 0.2], [3.28, 3.5], 0.15)
			])
		],
		muzzles: [
			[-0.27, 3.5, 0.2],
			[0, 3.5, 0.2],
			[0.27, 3.5, 0.2]
		],
		flash: 3,
		painted: true
	},
	pod: {
		base: [
			tube('plating', [0, 0], [-0.75, 0.75], 0.85, { bevel: 0.2, segments: 12 }),
			...rings('trim', [0, 0], [-0.5, 0.5], 3, 0.9, 0.07),
			tube('nozzles', [0, 0], [-0.86, -0.75], 0.5),
			box('hull', [0, 0, 0.42], [0.3, 0.8, 0.06])
		],
		barrels: [
			bore('nozzles', [0.18, 0.16], [0.7, 0.86], 0.24),
			bore('nozzles', [0.18, -0.16], [0.7, 0.86], 0.24)
		],
		muzzles: [
			[-0.18, 0.86, 0.16],
			[0.18, 0.86, -0.16],
			[0.18, 0.86, 0.16],
			[-0.18, 0.86, -0.16]
		]
	},
	'heavy-pod': {
		base: [
			box('plating', [0, -0.1, 0], [1.0, 1.7, 0.6], { bevel: 0.12 }),
			box('hull', [0, -0.3, 0.32], [0.5, 0.9, 0.08]),
			box('trim', [0.52, -0.1, 0], [0.06, 1.3, 0.3]),
			...[-0.6, 0.3].map((y) => box('nozzles', [0, y, 0], [1.04, 0.1, 0.64], { bevel: 0.12 })),
			box('nozzles', [0, -1.0, 0], [0.7, 0.12, 0.4])
		],
		barrels: [
			bore('nozzles', [0.24, 0], [0.5, 0.94], 0.42),
			lit([0.24, 0.9, 0], [0.12, 0.06, 0.12])
		],
		muzzles: [
			[-0.24, 0.96, 0],
			[0.24, 0.96, 0]
		],
		flash: 1.2
	},
	launcher: {
		base: [
			box('plating', [0, -0.1, 0], [0.8, 1.3, 0.6], { bevel: 0.1 }),
			box('hull', [0, -0.3, 0.32], [0.5, 0.6, 0.1]),
			box('trim', [0.42, -0.1, 0], [0.06, 1.0, 0.3]),
			box('nozzles', [0, -0.8, 0], [0.6, 0.12, 0.44]),
			lit([0, 0.2, 0.32], [0.12, 0.12, 0.03])
		],
		barrels: [
			box('trim', [0, 0.75, 0], [0.56, 0.5, 0.46], {
				hollow: 0.7,
				open: 'front',
				front: [0.9, 0.9]
			}),
			box('nozzles', [0, 0.56, 0], [0.62, 0.08, 0.52])
		],
		muzzles: [[0, 1.0, 0]]
	},
	seeker: {
		base: [
			box('plating', [0, -0.1, -0.05], [0.7, 1.4, 0.3], { bevel: 0.08 }),
			box('trim', [0, -0.1, 0.12], [0.1, 1.3, 0.08]),
			box('nozzles', [0, -0.84, -0.05], [0.5, 0.1, 0.24]),
			lit([0, -0.6, 0.18], [0.1, 0.1, 0.03])
		],
		barrels: [
			// Two missiles lying ready on their rails.
			tube('hull', [0.22, 0.14], [-0.6, 0.6], 0.16),
			tube('trim', [0.22, 0.14], [0.6, 0.95], 0.16, { front: [0.1, 0.1] }),
			box('nozzles', [0.22, -0.52, 0.14], [0.3, 0.14, 0.03]),
			box('nozzles', [0.22, -0.52, 0.14], [0.03, 0.14, 0.3])
		],
		muzzles: [
			[-0.22, 0.95, 0.14],
			[0.22, 0.95, 0.14]
		],
		flash: 0.7
	},
	swarm: {
		base: [
			box('plating', [0, -0.05, 0], [1.2, 1.2, 0.7], { bevel: 0.1 }),
			box('hull', [0, -0.2, 0.37], [0.8, 0.7, 0.06]),
			box('trim', [0.62, -0.05, 0], [0.05, 0.9, 0.4]),
			box('nozzles', [0, -0.7, 0], [0.9, 0.12, 0.5]),
			lit([0, -0.5, 0.41], [0.3, 0.06, 0.02])
		],
		barrels: [
			box('trim', [0, 0.5, 0], [1.16, 0.2, 0.66], { bevel: 0.06 }),
			...[0.14, 0.42].flatMap((x) =>
				[0.16, -0.16].map((z) => bore('nozzles', [x, z], [0.5, 0.64], 0.23))
			)
		],
		muzzles: [-0.42, -0.14, 0.14, 0.42].flatMap((x, i) =>
			[0.16, -0.16].map((z, j): Spot => [(i + j) % 2 ? -x : x, 0.66, z])
		),
		flash: 0.6
	},
	deluge: {
		base: [
			box('plating', [0, -0.1, 0], [1.5, 1.5, 0.9], { bevel: 0.12 }),
			box('hull', [0, -0.3, 0.47], [1.0, 0.9, 0.06]),
			box('trim', [0.77, -0.1, 0], [0.05, 1.2, 0.5]),
			...[-0.5, 0.1].map((y) => box('nozzles', [0, y, 0], [1.54, 0.08, 0.94], { bevel: 0.12 })),
			box('nozzles', [0, -0.9, 0], [1.1, 0.12, 0.6]),
			lit([0, -0.7, 0.51], [0.4, 0.06, 0.02])
		],
		barrels: [
			box('trim', [0, 0.6, 0], [1.46, 0.2, 0.86], { bevel: 0.06 }),
			...[0.18, 0.54].flatMap((x) =>
				[0.27, 0, -0.27].map((z) => bore('nozzles', [x, z], [0.6, 0.74], 0.24))
			)
		],
		muzzles: [-0.54, -0.18, 0.18, 0.54].flatMap((x, i) =>
			[0.27, 0, -0.27].map((z, j): Spot => [(i + j) % 2 ? -x : x, 0.76, z])
		),
		flash: 0.6
	},
	tube: {
		base: [
			box('plating', [0, -0.1, 0], [1, 1.9, 0.7], { bevel: 0.12 }),
			box('hull', [0, -0.5, 0.36], [0.5, 0.9, 0.16], { front: [0.7, 0.5] }),
			box('trim', [0.54, -0.1, 0], [0.12, 1.4, 0.4]),
			...[-0.7, -0.1, 0.5].map((y) =>
				box('nozzles', [0, y, 0], [1.04, 0.08, 0.74], { bevel: 0.12 })
			),
			lit([0, 0.1, 0.37], [0.14, 0.2, 0.03]),
			box('nozzles', [0, -1.1, 0], [0.7, 0.12, 0.5])
		],
		barrels: [
			tube('trim', [0, 0], [0.6, 1.3], 0.8, { hollow: 0.72, open: 'front' }),
			tube('nozzles', [0, 0], [0.64, 0.74], 0.88)
		],
		muzzles: [[0, 1.3, 0]],
		flash: 1.3
	},
	'heavy-tube': {
		base: [
			box('plating', [0, -0.2, 0], [1.3, 2.6, 0.95], { bevel: 0.16 }),
			box('hull', [0, -0.7, 0.5], [0.7, 1.2, 0.16], { front: [0.7, 0.5] }),
			box('trim', [0.69, -0.2, 0], [0.12, 2.0, 0.5]),
			...[-1.1, -0.5, 0.1, 0.7].map((y) =>
				box('nozzles', [0, y, 0], [1.35, 0.09, 1.0], { bevel: 0.16 })
			),
			tube('nozzles', [0.5, 0.42], [-1.3, 0.4], 0.14),
			lit([0, 0.2, 0.5], [0.2, 0.3, 0.03]),
			box('nozzles', [0, -1.56, 0], [0.9, 0.14, 0.66])
		],
		barrels: [
			tube('trim', [0, 0], [0.9, 1.75], 1.08, { hollow: 0.74, open: 'front' }),
			tube('nozzles', [0, 0], [0.95, 1.07], 1.18),
			tube('nozzles', [0, 0], [1.5, 1.58], 1.16)
		],
		muzzles: [[0, 1.76, 0]],
		flash: 1.8
	},
	interceptor: {
		base: [
			box('plating', [0, -0.1, 0], [0.74, 0.9, 0.5], { bevel: 0.1 }),
			box('hull', [0, -0.2, 0.27], [0.4, 0.5, 0.06]),
			// The dish that watches for what's coming.
			tube('trim', [0, 0.42], [-0.4, -0.28], 0.4),
			tube('windows', [0, 0.42], [-0.28, -0.25], 0.26, { light: 'steady' }),
			box('nozzles', [0, -0.34, 0.33], [0.06, 0.06, 0.12])
		],
		barrels: [
			box('trim', [0, 0.38, 0], [0.7, 0.16, 0.46], { bevel: 0.05 }),
			bore('nozzles', [0.17, 0.11], [0.36, 0.5], 0.2),
			bore('nozzles', [0.17, -0.11], [0.36, 0.5], 0.2)
		],
		muzzles: [
			[-0.17, 0.52, 0.11],
			[0.17, 0.52, -0.11],
			[0.17, 0.52, 0.11],
			[-0.17, 0.52, -0.11]
		],
		flash: 0.5
	},
	cluster: {
		base: [
			box('plating', [0, -0.2, 0], [0.9, 1.5, 0.66], { bevel: 0.12 }),
			box('hull', [0, -0.4, 0.35], [0.5, 0.7, 0.1]),
			box('trim', [0.48, -0.2, 0], [0.08, 1.1, 0.36]),
			box('nozzles', [0, -1.0, 0], [0.64, 0.12, 0.46]),
			lit([0.3, 0.2, 0.34], [0.08, 0.08, 0.03])
		],
		barrels: [
			tube('trim', [0, 0], [0.5, 1.2], 0.72, { hollow: 0.7, open: 'front', segments: 8 }),
			...rings('nozzles', [0, 0], [0.6, 1.1], 3, 0.8, 0.06)
		],
		muzzles: [[0, 1.2, 0]],
		flash: 1.1
	},
	rack: {
		base: [
			box('plating', [0, 0, 0.2], [0.9, 1.4, 0.16], { bevel: 0.05 }),
			box('trim', [0.32, 0, 0.05], [0.08, 1.3, 0.2]),
			box('nozzles', [0, 0.6, 0.06], [0.7, 0.06, 0.18]),
			box('nozzles', [0, -0.6, 0.06], [0.7, 0.06, 0.18])
		],
		barrels: [
			tube('trim', [0, -0.12], [0.19, 0.61], 0.42),
			tube('trim', [0, -0.12], [-0.36, 0.06], 0.42),
			tube('windows', [0, -0.12], [-0.4, -0.36], 0.14, { light: 'steady' })
		],
		muzzles: [[0, -0.8, -0.12]]
	},
	'mine-rack': {
		base: [
			box('plating', [0, 0, 0.22], [1.0, 1.6, 0.14], { bevel: 0.05 }),
			box('trim', [0.4, 0, 0.06], [0.08, 1.5, 0.22]),
			...[-0.5, 0, 0.5].map((y) => box('nozzles', [0, y + 0.25, 0.08], [0.8, 0.05, 0.16]))
		],
		barrels: [
			...[-0.5, 0, 0.5].flatMap((y) => [
				tube('nozzles', [0, -0.08], [y - 0.09, y + 0.09], 0.5, { segments: 8 }),
				box('trim', [0.27, y, -0.08], [0.1, 0.05, 0.05]),
				box('windows', [0, y, 0.19], [0.1, 0.1, 0.03], { light: 'blink' })
			])
		],
		muzzles: [[0, -0.95, -0.08]]
	},
	drill: {
		base: [
			box('crates', [0, -0.15, 0], [0.7, 1.0, 0.52], { bevel: 0.1 }),
			...[-0.45, -0.1].map((y) => box('nozzles', [0, y, 0], [0.72, 0.1, 0.54], { bevel: 0.1 })),
			tube('nozzles', [0.3, 0.2], [-0.6, 0.5], 0.1),
			box('trim', [0, -0.7, 0], [0.44, 0.12, 0.36]),
			tube('trim', [0, 0], [0.3, 0.48], 0.46)
		],
		barrels: [
			tube('trim', [0, 0], [0.4, 1.05], 0.2),
			...rings('crates', [0, 0], [0.55, 0.9], 3, 0.3, 0.07),
			tube('nozzles', [0, 0], [1.0, 1.22], 0.38, { hollow: 0.6, open: 'front', front: [1.3, 1.3] }),
			lens([0, 0], 1.06, 0.2)
		],
		muzzles: [[0, 1.24, 0]],
		flash: 0.7
	},
	repulsor: {
		base: [
			box('plating', [0, -0.2, 0], [0.7, 0.8, 0.5], { bevel: 0.12 }),
			box('hull', [0, -0.3, 0.27], [0.4, 0.4, 0.06]),
			...rings('trim', [0, 0], [-0.4, 0.1], 3, 0.6, 0.05),
			tube('trim', [0, 0], [0.2, 0.34], 0.5)
		],
		barrels: [
			tube('nozzles', [0, 0], [0.3, 0.66], 0.5, { front: [2.1, 2.1], hollow: 0.8, open: 'front' }),
			tube('windows', [0, 0], [0.36, 0.42], 0.34, { light: 'steady' }),
			tube('trim', [0, 0], [0.3, 0.7], 0.08)
		],
		muzzles: [[0, 0.7, 0]],
		flash: 0.9
	}
};

export const WEAPON_MODELS = MODELS;

/** How far a weapon's muzzles are from its mount, for fitting a picture of it. */
export const weaponReach = (look: WeaponLook): number =>
	Math.max(1, ...MODELS[look].muzzles.map(([x, y]) => Math.hypot(x, y)));
