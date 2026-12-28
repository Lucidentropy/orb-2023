import { isObject, readNumbers } from './lookTuning';
import type { NumberControl } from './tuning';
import type {
	AsteroidClass,
	AsteroidField,
	AsteroidLayerId,
	AsteroidMaterial,
	AsteroidSize,
	LinearColor,
	RockKind
} from '$lib/types/orbitalVelocity';

export type AsteroidAmount = 'none' | 'few' | 'some' | 'many' | 'dense';

const AMOUNTS: Record<AsteroidAmount, number> = {
	none: 0,
	few: 0.2,
	some: 0.6,
	many: 1,
	dense: 1.8
};
const MANY: AsteroidField['counts'] = { huge: 6, large: 60, medium: 250, small: 620 };

/** The usual mix of sizes, for this many rocks. */
export function asteroidCounts(amount: AsteroidAmount): AsteroidField['counts'] {
	const share = AMOUNTS[amount];
	return {
		huge: Math.round(MANY.huge * share),
		large: Math.round(MANY.large * share),
		medium: Math.round(MANY.medium * share),
		small: Math.round(MANY.small * share)
	};
}

export const ASTEROID_COUNTS: Record<AsteroidSize, NumberControl> = {
	huge: { label: 'Huge asteroids', min: 0, max: 30, step: 1 },
	large: { label: 'Large asteroids', min: 0, max: 120, step: 1 },
	medium: { label: 'Medium asteroids', min: 0, max: 500, step: 5 },
	small: { label: 'Small asteroids', min: 0, max: 1200, step: 10 }
};

export function readAsteroidCounts(value: unknown): AsteroidField['counts'] | null {
	if (!isObject(value)) return null;
	return readNumbers(ASTEROID_COUNTS, { huge: 0, ...value }) as AsteroidField['counts'] | null;
}

/**
 * The layers a field is spread over, far to near, with their share of its rocks. Only the one at
 * depth 1 is level with the ships; the others pass behind or in front of them, and are duller so
 * it's plain which rocks can be hit. `gray` is the share of a rock's color that's lost, `sunlight`
 * the share of the light that reaches it.
 */
export const ASTEROID_LAYERS: {
	id: AsteroidLayerId;
	depth: number;
	share: number;
	shade: number;
	gray: number;
	sunlight: number;
	opacity: number;
}[] = [
	{ id: 'back', depth: 0.82, share: 0.3, shade: 0.7, gray: 0.8, sunlight: 0.14, opacity: 1 },
	{ id: 'level', depth: 1, share: 0.52, shade: 1, gray: 0, sunlight: 1, opacity: 1 },
	{ id: 'front', depth: 1.18, share: 0.18, shade: 0.8, gray: 0.8, sunlight: 0.12, opacity: 0.45 }
];

export const ASTEROID_LAYER_AMOUNTS: Record<AsteroidLayerId, NumberControl> = {
	back: { label: 'Rocks behind (times)', min: 0, max: 3, step: 0.1 },
	level: { label: 'Rocks level with you (times)', min: 0, max: 3, step: 0.1 },
	front: { label: 'Rocks in front (times)', min: 0, max: 3, step: 0.1 }
};

export const readAsteroidLayers = (value: unknown): AsteroidField['layers'] | null =>
	isObject(value)
		? (readNumbers(ASTEROID_LAYER_AMOUNTS, value) as AsteroidField['layers'] | null)
		: null;

/** How far past the farthest thing in a system its asteroids go, if that's more than `WORLDS_RADIUS`. */
export const ASTEROIDS_PAST = 1200;

/** Gap kept between the edge of any object in the system and the asteroids. */
export const ASTEROID_CLEARANCE = 220;

/**
 * Rocks get rarer toward stars and planets, over this many pixels past the clearance: `base` plus
 * `share` of the radius. A rock that finds no place in `tries` goes wherever there's room, and a
 * field in a belt isn't thinned out.
 */
export const ASTEROID_THINNING = { base: 300, share: 1, tries: 10 };

/** Largest first, so big rocks get placed before the space fills up. */
export const ASTEROID_CLASSES: Record<AsteroidSize, AsteroidClass> = {
	huge: {
		radius: [135, 215],
		shapes: 3,
		styles: ['lumpy', 'double', 'faceted'],
		detail: 5,
		lumps: [0.3, 0.5],
		cuts: [3, 6],
		craters: [12, 20],
		squash: [0.65, 0.9],
		spin: [0.015, 0.05]
	},
	large: {
		radius: [60, 115],
		shapes: 8,
		styles: ['lumpy', 'faceted', 'smooth', 'double', 'lumpy', 'slab', 'long', 'lumpy'],
		detail: 4,
		lumps: [0.3, 0.5],
		cuts: [2, 5],
		craters: [7, 14],
		squash: [0.65, 0.9],
		spin: [0.04, 0.16]
	},
	medium: {
		radius: [24, 52],
		shapes: 9,
		styles: ['lumpy', 'faceted', 'smooth', 'double', 'lumpy', 'slab', 'long', 'faceted', 'lumpy'],
		detail: 4,
		lumps: [0.4, 0.7],
		cuts: [3, 7],
		craters: [3, 8],
		squash: [0.5, 0.85],
		spin: [0.12, 0.5]
	},
	small: {
		radius: [6, 19],
		shapes: 9,
		styles: ['lumpy', 'faceted', 'smooth', 'lumpy', 'slab', 'long', 'faceted', 'lumpy', 'lumpy'],
		detail: 3,
		lumps: [0.5, 0.9],
		cuts: [4, 9],
		craters: [0, 3],
		squash: [0.4, 0.8],
		spin: [0.3, 1.3]
	}
};

/** What happens to a rock that breaks. Ranges are [min, max]. */
export const ROCK_BREAKUP = {
	pieces: [4, 7] as [number, number],
	/** Share of the rock that ends up in its pieces. The rest is dust. */
	volume: 0.75,
	/** Pixels per second away from the rock's middle. */
	speed: [35, 95] as [number, number],
	/** Radians per second. */
	spin: [0.6, 2.6] as [number, number],
	/** Pieces with a smaller radius than this crumble away, after this many seconds. */
	smallest: 9,
	crumbleSeconds: [2, 5] as [number, number],
	/** Share of their speed that pieces lose each second, roughly. */
	drag: 0.3,
	/** Specks of dust for each pixel of the rock's radius. */
	dust: 2
};

export const ROCK_HITS = {
	/** Tons for each cubic pixel of a rock's radius. The largest weigh more than any ship, small ones next to nothing. */
	density: 0.00055,
	/**
	 * Pixels per second that break a rock which is light next to the ship. Heavier rocks take more,
	 * by the square root of how the two weights compare.
	 */
	breakSpeed: 85,
	/** Share of a bounce that the ship still feels when the rock breaks. */
	brokenPush: 0.5,
	/** Hits slower than this raise no dust. */
	dustSpeed: 40
};

/** Hull damage that breaks a rock: `share` times its radius to the power of `growth`. */
export const ROCK_STRENGTH = { share: 0.16, growth: 1.3 };

export const ASTEROID_MATERIALS: Record<AsteroidMaterial, LinearColor> = {
	stone: [0.2, 0.19, 0.175],
	brown: [0.19, 0.145, 0.105],
	rust: [0.2, 0.12, 0.085],
	carbon: [0.1, 0.098, 0.105],
	ice: [0.25, 0.27, 0.3],
	metal: [0.27, 0.26, 0.25],
	copper: [0.075, 0.2, 0.15],
	crystal: [0.17, 0.1, 0.33]
};

export const ROCK_KINDS: Record<AsteroidMaterial, RockKind> = {
	stone: { name: 'Stone', gloss: 0, tough: 1, styles: ['lumpy', 'double', 'slab', 'long'] },
	brown: { name: 'Clay', gloss: 0, tough: 0.9, styles: ['lumpy', 'double', 'slab'] },
	rust: { name: 'Iron rock', gloss: 0, tough: 1.2, styles: ['lumpy', 'slab', 'long'] },
	carbon: { name: 'Carbon', gloss: 0, tough: 0.8, styles: ['lumpy', 'double'] },
	ice: { name: 'Ice', gloss: 0.35, tough: 0.7, styles: ['faceted', 'lumpy', 'long'] },
	metal: { name: 'Bare metal', gloss: 0.8, tough: 1.8, styles: ['smooth'] },
	copper: { name: 'Copper', gloss: 0.3, tough: 1.3, styles: ['smooth', 'lumpy', 'slab'] },
	crystal: { name: 'Crystal', gloss: 1.1, tough: 1.1, styles: ['faceted'] }
};

export const MIXED_SHARE = 0.3;

export const VEINS: Partial<Record<AsteroidMaterial, number>> = {
	metal: 0.7,
	copper: 0.7,
	crystal: 0.3
};
