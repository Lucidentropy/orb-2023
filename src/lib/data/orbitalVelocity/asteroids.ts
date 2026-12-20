import type {
	AsteroidClass,
	AsteroidMaterial,
	AsteroidSize,
	LinearColor
} from '$lib/types/orbitalVelocity';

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
	density: 0.0011,
	/**
	 * Pixels per second that break a rock which is light next to the ship. Heavier rocks take more,
	 * by the square root of how the two weights compare.
	 */
	breakSpeed: 170,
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
