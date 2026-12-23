import { between, seededRandom, type Random } from '$lib/orbitalVelocity/random';
import { randomLook } from '$lib/orbitalVelocity/randomLook';
import type {
	AsteroidField,
	LinearColor,
	ObjectOrbit,
	Planet,
	PlanetLook,
	StarSystem,
	StationClassId,
	SystemObject,
	SystemSky,
	SystemTraffic
} from '$lib/types/orbitalVelocity';
import { asteroidCounts, savedCounts, type AsteroidAmount } from '../asteroids';
import { savedLight } from '../lighting';
import { STARTING_CITIES } from '../lookTuning';
import { isSun, placePhenomenon } from '../phenomena';
import { PLANET_LOOKS, placePlanet } from '../planets';
import { SYSTEM_RADIUS } from '../space';
import { placeStation, STATIONS, type StationPlace } from '../stations';
import { withAdded } from '../addedObjects';
import { skyAt } from '../regions';
import { savedClasses } from '../systemClasses';
import { DEFAULT_TRAFFIC, savedTraffic } from '../traffic';

/** What to make a system out of. The same recipe always gives the same system. */
export interface SystemRecipe extends Pick<StarSystem, 'id' | 'name' | 'map' | 'links' | 'faction'> {
	seed: number;
	/** How many of each, [min, max]. */
	planets: [number, number];
	stations: [number, number];
	asteroids: AsteroidAmount;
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

const DESCRIPTIONS: Record<LookName, string[]> = {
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
const STARS: [LinearColor, LinearColor, LinearColor, LinearColor][] = [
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

const NUMERALS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'];
const FULL_TURN = Math.PI * 2;
/** Radians per second of a planet this many pixels out. Those further out are slower. */
const PACE = { speed: 0.0035, distance: 1500 };
/** Gap between a planet's orbit and the next, on each side. */
const ROOM = 170;
const CLEAR_OF_MIDDLE = 750;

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
	return placePlanet(id, {
		name,
		description: DESCRIPTIONS.star[0],
		landable: false,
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
	const reach = center.kind === 'phenomenon' ? CLEAR_OF_MIDDLE + 350 : center.radius * 1.4;
	const step = (SYSTEM_RADIUS - 500 - reach) / Math.max(count, 1);
	for (let i = 0; i < count; i++) {
		const zone = ZONES[Math.min(ZONES.length - 1, Math.floor((i / count) * ZONES.length))];
		const kind = pick(random, zone);
		const most = step / 2 - ROOM;
		const radius = Math.round(Math.max(30, Math.min(most, between(random, RADII[kind]))));
		const distance = reach + step * (i + 0.5) + between(random, [-0.12, 0.12]) * step;
		const solid = kind !== 'gasGiant' && kind !== 'ringedGiant';
		const look = planetLookFor(random, kind);
		const planet = {
			name: `${name} ${NUMERALS[i]}`,
			description: pick(random, DESCRIPTIONS[kind]),
			landable: solid && kind !== 'lava',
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
		const planetId = `${id}-${i + 1}`;
		objects.push(placePlanet(planetId, planet));
		if (radius < 70 || random() > 0.45) continue;
		const moonId = `${planetId}-moon`;
		const outside = look.rings ? look.rings.outer * radius : radius;
		const moon = {
			name: `${planet.name} a`,
			description: 'A small moon. It follows the big one around.',
			landable: true,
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

	const hosts = objects.filter(({ kind, radius }) => kind === 'planet' && radius >= 60);
	const taken = new Set<StationClassId>();
	for (let i = 0; i < whole(random, recipe.stations); i++) {
		const kind = pick(
			random,
			STATION_KINDS.filter((one) => !taken.has(one))
		);
		taken.add(kind);
		const host = pick(random, hosts.slice(center.kind === 'planet' ? 1 : 0)) ?? center;
		const stationId = `${id}-station-${i + 1}`;
		const size = STATIONS[kind].radius;
		const rings = host.kind === 'planet' && host.rings ? host.rings.outer : 1.1;
		// Out of reach of whatever is in the middle, jets included.
		const near = host === center ? Math.max(host.radius * 3, CLEAR_OF_MIDDLE) : host.radius * rings;
		const distance = near + size + 60 + i * 40;
		const place = {
			name: `${name} ${kind[0].toUpperCase()}${kind.slice(1)}`,
			x: 0,
			y: 0,
			orbit: orbitAt(host.id, distance, 0.012),
			...(i === 0 && recipe.guarded !== undefined ? { standing: recipe.guarded } : {})
		};
		objects.push(placeStation(kind, { id: stationId, ...place }));
	}

	const materials: AsteroidField['materials'] = { stone: 1 };
	for (const material of ['brown', 'rust', 'carbon', 'ice'] as const)
		if (random() < 0.5) materials[material] = Number(between(random, [0.3, 2]).toFixed(1));
	return {
		id,
		name,
		map,
		links,
		...(recipe.faction ? { faction: recipe.faction } : {}),
		// Only now, so that an edit doesn't move anything else.
		objects: withAdded(
			saved,
			[...objects, ...extras]
				.map((object) => (recipe.noLanding ? closed(object) : object))
				.map((object) => reread(object, entries[object.id]))
		),
		light: savedLight(saved),
		traffic: savedTraffic(saved, { ...DEFAULT_TRAFFIC, ...recipe.traffic }),
		classes: savedClasses(saved),
		sky,
		asteroids: {
			seed: seed + 5000,
			counts: savedCounts(saved) ?? asteroidCounts(recipe.asteroids),
			materials
		}
	};
}

/** An object that nobody can land on or dock with. */
function closed(object: SystemObject): SystemObject {
	if (!('landable' in object)) return object;
	return { ...object, landable: false, shipyard: false, outfitter: false } as SystemObject;
}

/** An object as it was last saved, if it was. */
function reread(object: SystemObject, entry: unknown): SystemObject {
	if (!entry) return object;
	const { id, gateway, gates, adrift } = object;
	if (object.kind === 'planet') return placePlanet(id, entry);
	if (object.kind === 'phenomenon') return { ...placePhenomenon(id, entry), gateway, adrift };
	return {
		...placeStation(object.stationClass, { id, ...(entry as StationPlace) }),
		gateway,
		gates
	};
}
