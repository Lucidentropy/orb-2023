import type { StarLayer } from '$lib/types/orbitalVelocity';

/** How far the nebula moves for each pixel the ship does. */
export const NEBULA_DEPTH = 0.035;

/** Tiny stars baked into the nebula, most of them where it is brightest. */
export const DISTANT_STARS = 5200;

/** From far to near. Counts cover an area of STAR_FIELD pixels, which then repeats. */
export const STAR_FIELD = { width: 3200, height: 2000 };

export const STAR_LAYERS: StarLayer[] = [
	{ depth: 0.07, count: 2400, size: [1.6, 3.2], alpha: [0.3, 1], clustered: 0.6, glow: 0.012 },
	{ depth: 0.16, count: 800, size: [1.8, 3.8], alpha: [0.35, 1], clustered: 0.4, glow: 0.03 },
	{ depth: 0.32, count: 240, size: [2, 3.8], alpha: [0.35, 0.85], clustered: 0, glow: 0 },
	{ depth: 0.6, count: 110, size: [1.8, 3], alpha: [0.2, 0.45], clustered: 0, glow: 0 }
];

/** Repeated entries are more common. */
export const STAR_COLORS = [
	'#ffffff',
	'#ffffff',
	'#dfe9ff',
	'#dfe9ff',
	'#a9c6ff',
	'#fff0d2',
	'#ffcf9a',
	'#ffab85'
];

/**
 * Every planet and moon is this many times the radius its system's file gives it. Stars keep theirs,
 * and nothing moves, so a planet that outgrows its place needs its orbit or its moons' set further out.
 */
export const PLANET_SIZE = 1;

/** Ships stay within this distance of the middle of a system. */
export const SYSTEM_RADIUS = 7500;

/** Generated planets, asteroids and hidden signals are placed within this distance of the middle. */
export const WORLDS_RADIUS = 5000;

/** How far from the ship the radar shows things. */
export const RADAR_REACH = 5000;

/** From this far out, an arrow at the edge of the view points back to the middle of the system. */
export const CENTER_ARROW_FROM = 4000;

/** Ships can only jump from at least this far from the middle of a system, as in EV Nova. */
export const JUMP_DISTANCE = 1000;
