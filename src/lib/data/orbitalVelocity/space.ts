import type { PhenomenonId, StarLayer } from '$lib/types/orbitalVelocity';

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

/** Every planet and moon is this many times the radius its system's file gives it. */
export const PLANET_SIZE = 1;

/** The same for stars. Planets are placed around them at the size this makes them. */
export const STAR_SIZE = 3;

/** The same for neutron stars, black holes, microquasars and wormholes. */
export const PHENOMENON_SIZE = 5;
const GROWS: PhenomenonId[] = ['neutron-star', 'black-hole', 'microquasar', 'wormhole'];
/** From this radius on, one is in its system's file as it is in the game. */
const FULL_SIZE = 1000;

/** How many times the radius in its system's file a phenomenon with this radius in the game is. */
export const phenomenonGrowth = (phenomenon: PhenomenonId, radius: number): number =>
	GROWS.includes(phenomenon) && radius < FULL_SIZE ? PHENOMENON_SIZE : 1;

/**
 * How much of planets' growth goes into the distance of what orbits a planet, on top of what the file
 * says: at 0 nothing moves, and at 1 orbits grow as much as the planet. Planets themselves stay put.
 */
export const ORBIT_GROWTH = 1;

/** Ships stay within this distance of the middle of a system with a usual star. `systemRadius` has each one's own. */
export const SYSTEM_RADIUS = 7500;

/** Pixels in what the system map calls a light second, so that a system with a usual star is 2.5 across. */
export const LIGHT_SECOND = 6000;

export const SYSTEM_EDGE = {
	/** The size of star that `SYSTEM_RADIUS` is for, and the least any star gives. */
	usualStar: 310,
	least: 6000,
	starless: 20000,
	/** What's left past the farthest thing in a system. */
	room: 1500,
	/** The sizes that stars count as whose radius says little about how heavy they are. */
	heavy: {
		'neutron-star': 310,
		'black-hole': 500,
		microquasar: 500,
		'planetary-nebula': 310,
		'lobed-nebula': 550,
		pinwheel: 500
	} as Partial<Record<PhenomenonId, number>>
};

/** Generated planets, asteroids and hidden signals are placed within this distance of the middle. */
export const WORLDS_RADIUS = 5000;

/** The farthest from the ship that the radar shows things. */
export const RADAR_REACH = 5000;

/** How far it shows things on close range, and by itself while standing still. From the speed `fast` on it shows all it can. */
export const RADAR_RANGES = { close: 1500, still: 2500, fast: 700 };

/** From this far out, an arrow at the edge of the view points back to the middle of the system. */
export const CENTER_ARROW_FROM = 4000;

/** Ships can only jump from at least this far from the middle of a system, as in EV Nova. */
export const JUMP_DISTANCE = 1000;
