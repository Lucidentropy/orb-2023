import { isObject, readNumbers } from './lookTuning';
import type { NumberControl } from './tuning';
import type {
	AsteroidClass,
	AsteroidField,
	AsteroidMaterial,
	AsteroidSize,
	LinearColor
} from '$lib/types/orbitalVelocity';

export type AsteroidAmount = 'none' | 'few' | 'some' | 'many' | 'dense';

const AMOUNTS: Record<AsteroidAmount, number> = {
	none: 0,
	few: 0.2,
	some: 0.6,
	many: 1,
	dense: 1.8
};
const MANY: AsteroidField['counts'] = { large: 45, medium: 190, small: 480 };

/** The usual mix of sizes, for this many rocks. */
export function asteroidCounts(amount: AsteroidAmount): AsteroidField['counts'] {
	const share = AMOUNTS[amount];
	return {
		large: Math.round(MANY.large * share),
		medium: Math.round(MANY.medium * share),
		small: Math.round(MANY.small * share)
	};
}

export const ASTEROID_COUNTS: Record<AsteroidSize, NumberControl> = {
	large: { label: 'Large asteroids', min: 0, max: 120, step: 1 },
	medium: { label: 'Medium asteroids', min: 0, max: 500, step: 5 },
	small: { label: 'Small asteroids', min: 0, max: 1200, step: 10 }
};

export function readAsteroidCounts(value: unknown): AsteroidField['counts'] | null {
	return isObject(value) ? (readNumbers(ASTEROID_COUNTS, value) as AsteroidField['counts']) : null;
}

/** The numbers in a system's file, which only has them after they were edited. */
export const savedCounts = (file: object): AsteroidField['counts'] | null =>
	'asteroids' in file ? readAsteroidCounts(file.asteroids) : null;

/**
 * The layers a field is spread over, far to near, with their share of its rocks. Only the one at
 * depth 1 is level with the ships; the others pass behind or in front of them.
 */
export const ASTEROID_LAYERS: { depth: number; share: number; shade: number }[] = [
	{ depth: 0.82, share: 0.35, shade: 0.7 },
	{ depth: 1, share: 0.45, shade: 1 },
	{ depth: 1.18, share: 0.2, shade: 0.8 }
];

/** Gap kept between the edge of any object in the system and the asteroids. */
export const ASTEROID_CLEARANCE = 220;

/** Largest first, so big rocks get placed before the space fills up. */
export const ASTEROID_CLASSES: Record<AsteroidSize, AsteroidClass> = {
	large: {
		radius: [60, 115],
		shapes: 6,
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
	ice: [0.25, 0.27, 0.3]
};
