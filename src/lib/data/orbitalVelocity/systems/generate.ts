import { between, hashText, seededRandom, type Random } from '$lib/orbitalVelocity/random';
import { randomLook } from '$lib/orbitalVelocity/randomLook';
import type {
	AsteroidSetupId,
	LinearColor,
	ObjectOrbit,
	Planet,
	PlanetFeatures,
	PlanetLook,
	PlanetMoonlets,
	StarSystem,
	StationClassId,
	SystemObject,
	SystemSky,
	SystemTraffic
} from '$lib/types/orbitalVelocity';
import type { AsteroidAmount } from '../asteroids';
import { rocksFrom, savedRocks } from '../asteroidSetups';
import { savedLight } from '../lighting';
import { STARTING_CITIES, STARTING_MOONLETS } from '../lookTuning';
import { isSun, placePhenomenon } from '../phenomena';
import { NO_FEATURES, PLANET_LOOKS, RARE_LOOKS, ownRadius, placePlanet } from '../planets';
import { WORLDS_RADIUS } from '../space';
import { placeStation, STATIONS, type StationPlace } from '../stations';
import { spaceOut } from './spacing';
import { withAdded } from '../addedObjects';
import { offering, type PortChange, type PortOffer } from './galaxy';
import { skyAt } from '../regions';
import { savedClasses } from '../systemClasses';
import { DEFAULT_TRAFFIC, savedTraffic } from '../traffic';

/** What to make a system out of. The same recipe always gives the same system. */
export interface SystemRecipe
	extends Pick<StarSystem, 'id' | 'name' | 'map' | 'links' | 'faction' | 'reference'> {
	seed: number;
	/** How many of each, [min, max]. */
	planets: [number, number];
	stations: [number, number];
	asteroids: AsteroidAmount;
	rocks?: AsteroidSetupId;
	/**
	 * What's in the middle: always something that shines, a star, a neutron star or a black hole. A
	 * random star if left out. Planets and stations are only ever added around it.
	 */
	middle?: SystemObject;
	/** Placed by hand, on top of everything that's random. */
	extras?: SystemObject[];
	sky?: Partial<SystemSky>;
	/** Takes the colors of the map's nebula the system is in, if any. */
	skyFromMap?: boolean;
	/** Nowhere in the system lets ships land or dock. */
	noLanding?: boolean;
	/** The standing with its owner that a pilot needs to dock at its first station. */
	guarded?: number;
	/** Traffic to start from, before the system's file. */
	traffic?: Partial<SystemTraffic>;
	/** What each port offers, by its ID, in place of what it would get by chance. */
	ports?: Record<string, PortOffer[]>;
	/** What's different about a port, by its ID, from what it would be by chance. */
	changes?: Record<string, PortChange>;
}

type LookName = keyof typeof PLANET_LOOKS;

/** Which looks planets can have, from close to the star to far away from it. */
const ZONES: LookName[][] = [
	['lava', 'crateredRock', 'desert'],
	['earthlike', 'waterWorld', 'desert', 'crateredRock'],
	['gasGiant', 'ringedGiant', 'ice', 'crateredRock']
];

const RADII: Record<LookName, [number, number]> = {
	earthlike: [80, 150],
	waterWorld: [80, 150],
	desert: [60, 130],
	crateredRock: [35, 80],
	lava: [45, 100],
	ice: [45, 110],
	gasGiant: [150, 240],
	ringedGiant: [130, 200],
	star: [220, 400]
};

export const DESCRIPTIONS: Record<LookName, string[]> = {
	earthlike: [
		'Air, water and weather. Property prices to match.',
		'Bring a raincoat, and sunscreen.'
	],
	waterWorld: [
		'Mostly sea. The islands take turns being above it.',
		'Great fishing, nowhere to park.'
	],
	desert: ['Sand, and under that, more sand.', 'Warm, dry, and it gets in everything.'],
	crateredRock: ['A rock that other rocks keep finding.', 'Quiet. No air, so really quiet.'],
	lava: ['The floor is lava.', 'Still cooling down. Give it a billion years.'],
	ice: ['Cold enough that the ice has its own weather.', 'Slippery. Land gently.'],
	gasGiant: ['A lot of planet with nothing to stand on.', 'All weather, all the way down.'],
	ringedGiant: ['The rings are the best part.', 'Nice view, no floor.'],
	star: ['The star that keeps this place lit.']
};

/** Hottest, main and darker colors, and the light it gives. */
export const STARS: [LinearColor, LinearColor, LinearColor, LinearColor][] = [
	[
		[1, 0.6, 0.25],
		[0.9, 0.14, 0.02],
		[0.25, 0.012, 0.004],
		[1, 0.42, 0.2]
	],
	[
		[1, 0.8, 0.36],
		[1, 0.27, 0.025],
		[0.3, 0.022, 0.002],
		[1, 0.6, 0.28]
	],
	[
		[1, 0.94, 0.7],
		[1, 0.55, 0.1],
		[0.55, 0.1, 0.01],
		[1, 0.88, 0.7]
	],
	[
		[1, 1, 1],
		[0.75, 0.85, 1],
		[0.25, 0.35, 0.7],
		[0.95, 0.97, 1]
	],
	[
		[0.95, 0.98, 1],
		[0.2, 0.45, 1],
		[0.02, 0.08, 0.5],
		[0.62, 0.78, 1]
	]
];

const STATION_KINDS: StationClassId[] = [
	'outpost',
	'depot',
	'market',
	'mine',
	'habitat',
	'observatory',
	'spaceport',
	'wheel',
	'relay',
	'refinery',
	'ring'
];

export const NUMERALS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'];
export const FULL_TURN = Math.PI * 2;
/** Radians per second of a planet this many pixels out. Those further out are slower. */
export const PACE = { speed: 0.0035, distance: 1500 };
/** Gap between a planet's orbit and the next, on each side. */
export const ROOM = 170;
/** The space between a planet and a station around it. */
export const STATION_GAP = 60;
export const CLEAR_OF_MIDDLE = 750;

const pick = <T>(random: Random, list: readonly T[]): T => list[Math.floor(random() * list.length)];
const whole = (random: Random, [min, max]: [number, number]) =>
	Math.floor(between(random, [min, max + 1]));

/** A nebula, fog and stars with everything about them picked at random. */
export function randomSky(random: Random): SystemSky {
	const tint = (strength: number): LinearColor => {
		const color = [random(), random(), random()].map((part) => part ** 2);
		const most = Math.max(...color, 0.01);
		return color.map((part) => (part / most) * strength) as LinearColor;
	};
	return {
		seed: Math.floor(random() * 900) + 1,
		nebula: {
			brightness: between(random, [0.5, 1.2]),
			zoom: between(random, [1.1, 2.3]),
			softness: between(random, [0.15, 0.5]),
			cloud: tint(0.03),
			accent: tint(0.03),
			core: tint(0.11)
		},
		fog: between(random, [0.2, 0.8]),
		starDensity: between(random, [0.7, 1.3])
	};
}

/** A star for the middle of a system, with its colors picked at random unless `tone` picks them, from 0 (red) to 4 (blue). */
export function starFor(random: Random, id: string, name: string, tone?: number): Planet {
	const [hot, primary, secondary, light] = tone === undefined ? pick(random, STARS) : STARS[tone];
	const look: PlanetLook = structuredClone(PLANET_LOOKS.star);
	if (look.surface.type === 'star')
		Object.assign(look.surface, {
			seed: Math.floor(random() * 900) + 1,
			flares: Math.round(between(random, [4, 24])),
			corona: Number(between(random, [0.4, 0.95]).toFixed(2)),
			colors: { hot, primary, secondary, light }
		});
	// Decided from the star's own id, so that the rest of the system stays as it was.
	const odd = seededRandom(hashText(`${id}-oddity`));
	const kind = odd();
	if (look.surface.type === 'star') {
		if (kind < 0.12) look.surface.oblate = round(between(odd, [0.15, 0.32]));
		else if (kind < 0.22)
			Object.assign(look.surface, { disc: round(between(odd, [0.4, 0.9])), discSize: 2.4 });
		else if (kind < 0.3)
			Object.assign(look.surface, { companion: 0.12, companionFar: 2.2, stream: round(odd()) });
		look.surface.spots = odd() < 0.4 ? round(odd() * 0.5) : 0;
	}
	return placePlanet(id, {
		name,
		description: DESCRIPTIONS.star[0],
		shipyard: false,
		x: 0,
		y: 0,
		radius: Math.round(between(random, RADII.star)),
		spin: 0.02,
		axis: [0.2, 0.9, 0.38],
		look
	});
}

function planetLookFor(random: Random, kind: LookName): PlanetLook {
	const start: PlanetLook = structuredClone(PLANET_LOOKS[kind]);
	const livable = kind === 'earthlike' ? 0.75 : kind === 'desert' ? 0.45 : 0.15;
	if (start.surface.type !== 'gas' && random() < livable)
		start.cities = { ...STARTING_CITIES, buildings: 0.55 };
	// Now and then one has colors that are nothing like the usual ones.
	return randomLook(start, random, random() < 0.25 ? 360 : 30);
}

/** A special feature for about one planet in eight, of a kind that suits its ground. */
export function featuresFor(random: Random, { surface }: PlanetLook): PlanetFeatures | null {
	if (random() > 0.13) return null;
	const lights = { aurora: 1, lightning: 0.6 };
	const choices: Partial<PlanetFeatures>[] =
		surface.type === 'gas'
			? [lights, { aurora: 0.8 }, { heat: 0.7 }]
			: surface.type === 'terran'
				? [lights, { aurora: 0.8 }]
				: surface.type === 'lava'
					? [{ plumes: 5 }]
					: [{ caps: Number(between(random, [0.15, 0.4]).toFixed(2)) }, { plumes: 4 }];
	const seed = Math.floor(random() * 900) + 1;
	return { ...NO_FEATURES, seed, ...choices[Math.floor(random() * choices.length)] };
}

const round = (value: number) => Number(value.toFixed(2));

/**
 * Fits a planet's look to where and what it is: how `far` out it is from 0 to 1, how big, and how
 * old, which is a number of its own. Cold ones have more ice and snow, small ones lose their air,
 * old ones have more craters and young ones more going on.
 */
/** Gives rings their spokes and a moon in the gap, and says how many small moons the planet has. Bigger ones hold on to more. */
function companions(look: PlanetLook, random: Random, radius: number): number {
	if (look.rings) {
		look.rings.spokes = random() < 0.3 ? round(between(random, [0.3, 0.9])) : 0;
		look.rings.shepherd =
			look.rings.gapWidth > 0 && random() < 0.4 ? round(between(random, [0.2, 1])) : 0;
	}
	if (radius < 90 || random() > 0.3) return 0;
	return 1 + Math.floor(random() * (radius > 150 ? 3 : 2));
}

export function suit(look: PlanetLook, random: Random, far: number, radius: number): void {
	const age = random();
	const { surface } = look;
	if (surface.type === 'gas') {
		if (far > 0.75 && random() < 0.5) {
			const giant = pick(random, [RARE_LOOKS.iceGiant, RARE_LOOKS.paleGiant]);
			look.surface = randomLook(structuredClone<PlanetLook>(giant), random, 25).surface;
			look.atmosphere = structuredClone(giant.atmosphere);
		} else if (random() < 0.3) surface.polar = round(between(random, [0.5, 1]));
		// One hot enough to glow is losing its air to the star.
		if (look.features?.heat) look.features.escape = round(between(random, [0.8, 2.2]));
		const moons = companions(look, random, radius);
		if (moons) look.features = { ...(look.features ?? NO_FEATURES), moons };
		return;
	}
	// Too small to hold on to air, or only a little of it.
	if (radius < 50) look.atmosphere = null;
	else if (radius < 70 && look.atmosphere) {
		const { thickness, haze } = look.atmosphere;
		look.atmosphere = {
			...look.atmosphere,
			thickness: thickness / 2,
			haze: haze / 2,
			clouds: null
		};
	}
	// Now and then the air is too thick to see through.
	if (look.atmosphere && radius >= 70 && surface.type !== 'terran' && random() < 0.12) {
		const [veil, layers] = [round(between(random, [0.85, 1])), round(random())];
		look.atmosphere = { ...look.atmosphere, haze: 0.7, veil, layers, clouds: null };
		look.cities = null;
	}
	if (look.atmosphere) {
		look.atmosphere.sunset = round(random());
		if (surface.type === 'dunes' && random() < 0.35)
			look.atmosphere.dust = round(between(random, [0.2, 0.8]));
	}
	const thin = !look.atmosphere || look.atmosphere.haze < 0.3;
	const clouds = look.atmosphere?.clouds;
	if (clouds && surface.type === 'terran') {
		// Few worlds have a spiral storm at all.
		clouds.cyclones = random() < 0.1 ? 1 : 0;
		clouds.bands = round(random() * 0.8);
		clouds.high = random() < 0.6 ? round(random() * 0.8) : 0;
	}
	if (surface.type === 'terran') {
		surface.iceCaps = round(Math.min(1, Math.max(0, surface.iceCaps + (far - 0.5) * 0.8)));
		surface.ranges = random() < 0.7 ? round(between(random, [0.3, 1]) * (1 - age * 0.5)) : 0;
		surface.snow = round(Math.min(1, far * 1.2 * random() + 0.1));
		surface.rivers = random() < 0.7 ? round(random()) : 0;
		surface.tundra = round(Math.min(1, far * random() * 1.3));
		if (surface.water > 0.8 && !look.cities && random() < 0.3) surface.water = 1;
	}
	if (surface.type === 'dunes') {
		surface.craters = thin ? Math.round((age * 380) / 10) * 10 : 0;
		surface.canyons = random() < 0.4 ? round(between(random, [0.3, 0.9])) : 0;
		surface.volcanoes = age < 0.4 ? Math.floor(random() * 4) : 0;
		surface.flats = random() < 0.35 ? round(between(random, [0.2, 0.75])) : 0;
	}
	if (surface.type === 'cratered') {
		surface.craters = Math.round((surface.craters * (0.5 + age)) / 10) * 10;
		surface.smooth = age < 0.35 || (far > 0.6 && random() < 0.4) ? round(random() * 0.6) : 0;
		// Bare metal is what's left of a planet that formed close in and lost its crust.
		surface.metal = far < 0.4 && random() < 0.3 ? round(between(random, [0.4, 1])) : 0;
		surface.basin = random() < 0.25 ? round(between(random, [0.3, 1])) : 0;
	}
	if (surface.type === 'ice') {
		surface.stripes = random() < 0.35 ? round(between(random, [0.5, 1])) : 0;
		surface.chaos = round(random() * (1 - age));
	}
	// Cold, airless ground stains over the ages, and now and then one half is far darker.
	const bare = !look.atmosphere && (surface.type === 'ice' || surface.type === 'cratered');
	const stain = bare && far > 0.5 && random() < 0.3 ? round(between(random, [0.3, 0.9])) : 0;
	const twoFaced = bare && random() < 0.07 ? round(between(random, [0.6, 1])) : 0;
	const glow = surface.type === 'terran' && random() < 0.06 ? round(between(random, [0.4, 1])) : 0;
	const airglow = look.atmosphere && random() < 0.1 ? round(between(random, [0.4, 1])) : 0;
	const moons = companions(look, random, radius);
	// Whatever the ground is, something big has hit a few of them. Molten ground keeps no mark.
	const struck = surface.type !== 'lava' && !look.atmosphere?.veil && random() < 0.1;
	const impacts = struck ? 1 + Math.floor(random() ** 2 * 3) : 0;
	const marks = { stain, twoFaced, nightGlow: glow, airglow, moons, impacts };
	if (stain + twoFaced + glow + airglow + moons + impacts > 0)
		look.features = { ...(look.features ?? NO_FEATURES), ...marks };
	if (impacts && look.features) look.features.impactSize = round(between(random, [0.2, 0.5]));
	if (clouds) clouds.storms = surface.type === 'terran' && random() < 0.06 ? 1 : 0;
	const { features } = look;
	if (!features) return;
	// Frost needs cold, and a planet with no air has no lights or lightning in it.
	if (far < 0.3) features.caps = 0;
	if (!look.atmosphere) Object.assign(features, { aurora: 0, lightning: 0 });
	const { caps, aurora, heat, lightning, plumes, sunSide } = features;
	const shown = [caps, aurora, heat, lightning, plumes, sunSide, ...Object.values(marks)];
	if (shown.every((amount) => amount === 0)) look.features = null;
}

/** The least a ringed planet's axis leans toward the viewer, so its rings aren't seen edge on. */
export const OPEN_RINGS = 0.35;

/** How much likelier a small planet is to have rocks around it than a big one. */
const rockOdds = (radius: number) => Math.max(0.3, Math.min(1.2, 1.5 - radius / 120));

/** The largest rock around a planet, in the same units as its radius, and a gas giant's. */
const ROCK_SIZE: [number, number] = [2.5, 5];
const GIANT_ROCK_SIZE: [number, number] = [1.2, 2.4];

/**
 * Rocks around one planet in five, or wreckage around a few of those. Rocks are a size of their own
 * and not a share of the planet's, so a big planet has small ones and more of them.
 */
export function moonletsFor(random: Random, radius: number, type: string): PlanetMoonlets | null {
	const giant = type === 'gas';
	// Mostly small, rocky planets: a gas giant or a living world rarely has any.
	const odds = giant ? 0.03 : (type === 'terran' ? 0.07 : 0.16) * rockOdds(radius);
	if (random() > odds) return null;
	const wrecked = random() < 0.3;
	const inner = Math.round(between(random, [1.2, 1.6]) * 20) / 20;
	const crowd = Math.max(1, Math.min(4, radius / 60)) * (giant ? 1.5 : 1);
	return {
		...STARTING_MOONLETS,
		seed: Math.floor(random() * 900) + 1,
		count: Math.round(between(random, wrecked ? [8, 22] : [10, 45]) * crowd),
		inner,
		outer: Number((inner + Math.round(between(random, [0.3, 1]) * 20) / 20).toFixed(2)),
		size: Number((between(random, giant ? GIANT_ROCK_SIZE : ROCK_SIZE) / radius).toFixed(3)),
		spread: Number(between(random, [0.02, 0.12]).toFixed(2)),
		speed: Number(((between(random, [2, 7]) * Math.PI) / 180).toFixed(4)),
		scrap: wrecked ? Number(between(random, [0.5, 1]).toFixed(2)) : 0,
		// Close to the equator, as what circles a planet settles there.
		tilt: Number(between(random, [-0.1, 0.1]).toFixed(2)),
		angle: Number(between(random, [-0.15, 0.15]).toFixed(2))
	};
}

/**
 * Makes a system up from a seed: a star with planets around it, the hot ones closest, some moons and
 * a few stations. Objects that were edited in the game are in `saved`, and used as they are there.
 */
export function generateSystem(recipe: SystemRecipe, saved: object): StarSystem {
	const { id, name, map, links, seed, middle, extras = [] } = recipe;
	if (middle && !isSun(middle)) throw new Error(`${id} needs a star in the middle`);
	const random = seededRandom(seed * 7919);
	const entries = saved as Record<string, unknown>;
	const drawn = { ...randomSky(random), ...recipe.sky };
	const sky = recipe.skyFromMap ? skyAt(map.x, map.y, drawn) : drawn;
	const center = middle ?? starFor(random, `${id}-star`, name);
	const objects: SystemObject[] = [center];
	const tilt = between(random, [0, 0.75]);
	const angle = between(random, [-0.5, 0.5]);
	const orbitAt = (parent: string | null, distance: number, speed: number): ObjectOrbit => ({
		parent,
		distance: Math.round(distance),
		speed: Number(speed.toFixed(5)),
		start: Number((random() * FULL_TURN).toFixed(4)),
		tilt: Number(tilt.toFixed(4)),
		angle: Number(angle.toFixed(4))
	});
	const paceAt = (distance: number) => PACE.speed * (PACE.distance / distance) ** 1.5;

	const count = whole(random, recipe.planets);
	const reach = center.kind === 'phenomenon' ? CLEAR_OF_MIDDLE + 350 : ownRadius(center) * 1.4;
	const step = (WORLDS_RADIUS - 500 - reach) / Math.max(count, 1);
	for (let i = 0; i < count; i++) {
		const zone = ZONES[Math.min(ZONES.length - 1, Math.floor((i / count) * ZONES.length))];
		const kind = pick(random, zone);
		const most = step / 2 - ROOM;
		const radius = Math.round(Math.max(30, Math.min(most, between(random, RADII[kind]))));
		const distance = reach + step * (i + 0.5) + between(random, [-0.12, 0.12]) * step;
		const look = planetLookFor(random, kind);
		// From numbers of their own, so that everything else about the system stays as it was.
		if (!look.rings && radius >= 45)
			look.moonlets = moonletsFor(
				seededRandom(hashText(`${id}-${i}-moonlets`)),
				radius,
				look.surface.type
			);
		look.features = featuresFor(seededRandom(hashText(`${id}-${i}-features`)), look);
		suit(look, seededRandom(hashText(`${id}-${i}-suit`)), i / Math.max(count - 1, 1), radius);
		const planet = {
			name: `${name} ${NUMERALS[i]}`,
			description: pick(random, DESCRIPTIONS[kind]),
			shipyard: !!look.cities && random() < 0.4,
			outfitter: !!look.cities && random() < 0.5,
			x: Math.round(distance),
			y: 0,
			radius,
			spin: Number(between(random, [0.008, 0.05]).toFixed(3)),
			axis: [
				Number(between(random, [-0.5, 0.5]).toFixed(2)),
				0.85,
				Number(between(random, [0.15, 0.5]).toFixed(2))
			],
			orbit: orbitAt(center.id, distance, paceAt(distance)),
			look
		};
		// Rings circle the equator, which leans toward the viewer enough to show them open.
		if (look.rings) {
			look.rings = { ...look.rings, tilt: 0, angle: 0 };
			planet.axis[2] = Math.max(planet.axis[2], OPEN_RINGS);
		}
		const planetId = `${id}-${i + 1}`;
		const placed = placePlanet(planetId, planet);
		// Nowhere to set down means no yard or outfitter to visit either.
		if (!placed.landable) Object.assign(placed, { shipyard: false, outfitter: false });
		objects.push(placed);
		if (radius < 70 || random() > 0.45) continue;
		const moonId = `${planetId}-moon`;
		const outside = radius * (look.rings ? look.rings.outer : 1);
		const moon = {
			name: `${planet.name} a`,
			description: 'A small moon. It follows the big one around.',
			shipyard: false,
			x: 0,
			y: 0,
			radius: Math.round(between(random, [14, 30])),
			spin: 0.02,
			axis: [0.1, 0.9, 0.4],
			orbit: orbitAt(planetId, outside + between(random, [50, 110]), 0.02),
			look: planetLookFor(random, pick(random, ['crateredRock', 'ice']))
		};
		objects.push(placePlanet(moonId, moon));
	}

	const hosts = objects.filter((object) => object.kind === 'planet' && ownRadius(object) >= 60);
	const taken = new Set<StationClassId>();
	for (let i = 0; i < whole(random, recipe.stations); i++) {
		const kind = pick(
			random,
			STATION_KINDS.filter((one) => !taken.has(one))
		);
		taken.add(kind);
		const host = pick(random, hosts.slice(center.kind === 'planet' ? 1 : 0)) ?? center;
		const stationId = `${id}-station-${i + 1}`;
		const rings = host.kind === 'planet' && host.rings ? host.rings.outer : 1.1;
		// Out of reach of whatever is in the middle, jets included.
		const near =
			host === center ? Math.max(ownRadius(host) * 3, CLEAR_OF_MIDDLE) : ownRadius(host) * rings;
		// Smaller where a full-size one would swing over whatever its planet circles.
		const flat = Math.cos(tilt);
		const room = host.orbit
			? (host.orbit.distance - near - STATION_GAP) * flat - ownRadius(center) - STATION_GAP
			: Infinity;
		const radius = Math.round(Math.min(STATIONS[kind].radius, room / (1 + flat)));
		const orbit = orbitAt(host.id, near + radius + STATION_GAP + i * 40, 0.012);
		// They all go around at one speed, so those that share a planet start on opposite sides of it.
		const others = objects.filter(
			(object) => object.kind === 'station' && object.orbit?.parent === host.id
		);
		if (others.length)
			orbit.start = Number(
				((others[0].orbit!.start + Math.PI / others.length) % FULL_TURN).toFixed(4)
			);
		const place = {
			name: `${name} ${kind[0].toUpperCase()}${kind.slice(1)}`,
			x: 0,
			y: 0,
			radius,
			orbit,
			...(i === 0 && recipe.guarded !== undefined ? { standing: recipe.guarded } : {})
		};
		objects.push(placeStation(kind, { id: stationId, ...place }));
	}

	// Planets with nowhere among them to set down, and no station either: the last one gets a moon
	// that has. From numbers of its own, and only now, so that nothing else in the system moves.
	const worlds = objects.filter((object) => object.kind === 'planet' && object !== center);
	const anywhere = [...objects, ...extras].some(({ landable }) => landable);
	if (worlds.length && !anywhere && !recipe.noLanding) {
		const host = worlds[worlds.length - 1];
		const own = seededRandom(hashText(`${id}-landing`));
		const far = ownRadius(host) * (host.kind === 'planet' && host.rings ? host.rings.outer : 1);
		const moon = {
			name: `${host.name} a`,
			description: 'A small moon. It follows the big one around.',
			shipyard: false,
			x: 0,
			y: 0,
			radius: Math.round(between(own, [14, 30])),
			spin: 0.02,
			axis: [0.1, 0.9, 0.4],
			orbit: {
				parent: host.id,
				distance: Math.round(far + between(own, [50, 110])),
				speed: 0.02,
				start: Number((own() * FULL_TURN).toFixed(4)),
				tilt: Number(tilt.toFixed(4)),
				angle: Number(angle.toFixed(4))
			},
			look: planetLookFor(own, pick(own, ['crateredRock', 'ice']))
		};
		objects.push(placePlanet(`${host.id}-moon`, moon));
	}
	spaceOut(objects, reread(center, entries[center.id]), paceAt, extras);
	return {
		id,
		name,
		map,
		links,
		...(recipe.faction ? { faction: recipe.faction } : {}),
		...(recipe.reference ? { reference: recipe.reference } : {}),
		// Only now, so that an edit doesn't move anything else.
		objects: withAdded(
			saved,
			[...objects, ...extras]
				.map((object) => {
					const change = recipe.changes?.[object.id];
					const shut = recipe.noLanding && change?.standing === undefined;
					return changed(shut ? closed(object) : object, change);
				})
				.map((object) =>
					recipe.ports?.[object.id] ? offering(object, recipe.ports[object.id]) : object
				)
				.map((object) => reread(object, entries[object.id]))
		),
		light: savedLight(saved),
		traffic: savedTraffic(saved, { ...DEFAULT_TRAFFIC, ...recipe.traffic }),
		classes: savedClasses(saved),
		sky,
		asteroids: {
			seed: seed + 5000,
			...(savedRocks(saved) ?? rocksFrom(recipe.rocks ?? 'mixed', recipe.asteroids))
		}
	};
}

function changed(object: SystemObject, change?: PortChange): SystemObject {
	if (!change || object.kind !== 'station') return object;
	const { kind, about, ...rest } = change;
	const { id, name, x, y, radius, orbit } = object;
	return {
		...(kind ? placeStation(kind, { id, name, x, y, radius, ...(orbit && { orbit }) }) : object),
		...rest,
		...(about ? { description: about } : {})
	};
}

/** An object that nobody can land on or dock with. */
export function closed(object: SystemObject): SystemObject {
	if (!('landable' in object)) return object;
	return {
		...object,
		landable: false,
		shipyard: false,
		outfitter: false,
		postOffice: false
	} as SystemObject;
}

/** An object as it was last saved, if it was. */
export function reread(object: SystemObject, entry: unknown): SystemObject {
	if (!entry) return object;
	const { id, gateway, gates, adrift, sells, faction, standing } = object;
	if (object.kind === 'planet') return { ...placePlanet(id, entry), sells };
	if (object.kind === 'phenomenon') return { ...placePhenomenon(id, entry), gateway, adrift };
	return {
		...placeStation(object.stationClass, { id, ...(entry as StationPlace) }),
		gateway,
		gates,
		sells,
		faction,
		standing
	};
}
