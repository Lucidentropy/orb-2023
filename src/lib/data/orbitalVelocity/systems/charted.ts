import { shiftColor } from '$lib/orbitalVelocity/colors';
import { between, hashText, seededRandom, type Random } from '$lib/orbitalVelocity/random';
import { randomLook } from '$lib/orbitalVelocity/randomLook';
import type {
	AsteroidSetupId,
	LinearColor,
	ObjectOrbit,
	PhenomenonId,
	PlanetLook,
	StarSystem,
	StationClassId,
	SystemObject,
	SystemSky,
	SystemTraffic
} from '$lib/types/orbitalVelocity';
import { withAdded } from '../addedObjects';
import { rocksFrom, savedRocks } from '../asteroidSetups';
import { DEFAULT_LIGHT, savedLight } from '../lighting';
import { STARTING_CITIES } from '../lookTuning';
import { placePhenomenon, shiningRadius } from '../phenomena';
import { EVERY_LOOK, NO_FEATURES, ownRadius, placePlanet, RARE_LOOKS, sizeOf } from '../planets';
import { rocksAt, skyAt } from '../regions';
import { fillRings, RING_STYLES } from '../ringLooks';
import { WORLDS_RADIUS } from '../space';
import { placeStation, STATIONS } from '../stations';
import { savedClasses } from '../systemClasses';
import { DEFAULT_TRAFFIC, savedTraffic } from '../traffic';
import { offering, type ChartedSystem, type ChartedWorld, type StarKind } from './galaxy';
import {
	CLEAR_OF_MIDDLE,
	DESCRIPTIONS,
	featuresFor,
	FULL_TURN,
	moonletsFor,
	OPEN_RINGS,
	PACE,
	randomSky,
	reread,
	ROOM,
	STARS,
	starFor,
	STATION_GAP,
	suit
} from './generate';
import { spaceOut } from './spacing';

type WorldLook = ChartedWorld['look'];
type Range = [number, number];

const RADII: Partial<Record<WorldLook, Range>> = {
	earthlike: [80, 150],
	waterWorld: [80, 150],
	desert: [60, 130],
	crateredRock: [35, 80],
	lava: [45, 100],
	ice: [45, 110],
	gasGiant: [150, 240],
	ringedGiant: [130, 200],
	hotGiant: [150, 220],
	stormGiant: [150, 220],
	paleGiant: [130, 190],
	iceGiant: [130, 190],
	brownDwarf: [170, 230],
	frozenDwarf: [35, 65],
	hazyMoon: [50, 80],
	basinMoon: [40, 70],
	tigerMoon: [40, 65],
	twoFaced: [40, 80],
	volcanic: [45, 85],
	metalWorld: [45, 90],
	carbonWorld: [55, 100],
	oceanWorld: [80, 140],
	eyeball: [70, 120],
	redPlanet: [55, 105],
	saltWorld: [55, 105],
	veiledWorld: [75, 130]
};

const MORE_DESCRIPTIONS: Partial<Record<WorldLook, string[]>> = {
	redPlanet: [
		'Rust, dust and two seasons, both dry.',
		'Red all over. The dust gets into the seals.'
	],
	frozenDwarf: [
		'Small, cold and a long way from the light.',
		'Nitrogen snow and nobody to clear it.'
	],
	eyeball: [
		'One side always faces the star. The only good weather is around the edge.',
		'It stares at its star and never blinks.'
	],
	hotGiant: ['So close to its star that it’s boiling away.', 'A year here takes about three days.'],
	brownDwarf: ['Too big for a planet and too small to catch fire.', 'A star that never got going.'],
	stormGiant: [
		'One storm after another, and some of them have met.',
		'The storms here are older than most ships.'
	],
	volcanic: [
		'It erupts, and then the lava freezes, and then it erupts.',
		'Yellow, orange and smelling of matches.'
	],
	hazyMoon: [
		'Orange haze, and rain that isn’t water.',
		'You can land here. Seeing where is the hard part.'
	],
	veiledWorld: [
		'Cloud from top to bottom. Nobody has seen the ground.',
		'Whatever’s down there is under a lot of weather.'
	],
	metalWorld: [
		'The core of a planet that lost the rest of itself.',
		'It rings if something hits it.'
	],
	carbonWorld: [
		'Black ground, tar and possibly diamonds.',
		'Soot on the outside, and nobody has dug far enough to say what else.'
	],
	oceanWorld: [
		'Water all the way around and a very long way down.',
		'No land at all. Bring a boat.'
	],
	saltWorld: [
		'The sea dried up and left everything it was carrying.',
		'White, flat and hard to look at for long.'
	],
	twoFaced: [
		'One bright half and one dark half. Nobody’s sure why.',
		'It looks like two moons that had to share.'
	],
	tigerMoon: [
		'Ice with stripes, and geysers along them.',
		'The cracks open and close with the tide.'
	],
	basinMoon: [
		'Something hit it once, and hard. The hole is most of the view.',
		'One crater, and it takes up half the moon.'
	],
	iceGiant: [
		'Blue, windy and colder than it looks.',
		'Cold gas on the outside and colder slush inside.'
	],
	paleGiant: ['Smooth, pale and very quiet about it.', 'Hardly a cloud out of place.']
};

/** Stars that start from a ready-made look: how large they are, and their colors if not the look's own. */
const GRAND_STARS: Partial<
	Record<StarKind, { look: keyof typeof RARE_LOOKS; radius: Range; tone?: number; about?: string }>
> = {
	redDwarf: { look: 'redDwarf', radius: [100, 160], about: 'Small, dim and bad-tempered.' },
	yellowGiant: {
		look: 'redGiant',
		radius: [310, 390],
		tone: 2,
		about: 'It used to be about the size of the Sun. It got over that.'
	},
	orangeGiant: {
		look: 'redGiant',
		radius: [320, 420],
		tone: 1,
		about: 'Old, orange and still growing.'
	},
	redGiant: {
		look: 'redGiant',
		radius: [350, 460],
		about: 'An old star that swelled up. Anything close to it is part of it now.'
	},
	blueGiant: {
		look: 'blueGiant',
		radius: [330, 440],
		about: 'Huge, blue and in a hurry. It won’t last long, as stars go.'
	},
	flattened: {
		look: 'flattenedStar',
		radius: [200, 260],
		about: 'It spins so fast that it’s wider than it is tall.'
	},
	whiteDwarf: {
		look: 'whiteDwarf',
		radius: [70, 95],
		about: 'All that’s left of a star: small, hot and slowly going out.'
	},
	orangePair: {
		look: 'twinStars',
		radius: [100, 120],
		tone: 1,
		about: 'Two orange stars that go around each other. Both are the main one.'
	},
	twins: { look: 'twinStars', radius: [110, 130], about: 'Two big stars, close enough to touch.' },
	feedingPair: {
		look: 'feedingPair',
		radius: [220, 270],
		about: 'One star pulls the gas off the other. It’s been going on for ages.'
	},
	nova: {
		look: 'novaStar',
		radius: [95, 110],
		about: 'Quiet most of the time. Every few hours it goes off, so keep an eye on it.'
	},
	dimming: {
		look: 'dimmingStar',
		radius: [165, 190],
		about: 'Its light drops now and then, and nobody’s sure what goes in front of it.'
	},
	young: {
		look: 'youngStar',
		radius: [160, 200],
		about: 'A new star that hasn’t finished tidying up.'
	},
	dusty: {
		look: 'dustyStar',
		radius: [75, 95],
		about: 'A young star with a wide, flat ring of dust. The gaps are where planets are being made.'
	}
};

const PLAIN_TONES: Partial<Record<StarKind, number>> = {
	orange: 1,
	yellow: 2,
	yellowWhite: 2,
	white: 3,
	blue: 4,
	pair: 2,
	whiteAndDwarf: 3
};

const MIDDLES: Partial<Record<StarKind, { phenomenon: PhenomenonId; radius: number }>> = {
	neutron: { phenomenon: 'neutron-star', radius: 24 },
	magnetar: { phenomenon: 'neutron-star', radius: 30 },
	blackHole: { phenomenon: 'black-hole', radius: 115 },
	microquasar: { phenomenon: 'microquasar', radius: 70 },
	planetaryNebula: { phenomenon: 'planetary-nebula', radius: 850 },
	lobedNebula: { phenomenon: 'lobed-nebula', radius: 950 },
	pinwheel: { phenomenon: 'pinwheel', radius: 900 }
};

/** The standing with pirates that it takes to land where they run things. Anyone can pay instead. */
const HAVEN_STANDING = 5;

/** The kinds of rocks outside the map's rock zones. */
const LOOSE_ROCKS: AsteroidSetupId[] = [
	'mixed',
	'stony',
	'coal',
	'distant',
	'passing',
	'copper',
	'icy'
];

const GIANTS: WorldLook[] = [
	'gasGiant',
	'ringedGiant',
	'hotGiant',
	'stormGiant',
	'paleGiant',
	'iceGiant',
	'brownDwarf'
];

const pick = <T>(random: Random, list: readonly T[]): T => list[Math.floor(random() * list.length)];
const whole = (random: Random, range: Range) => Math.round(between(random, range));

const halfway = (a: LinearColor, b: LinearColor) =>
	a.map((part, i) => (part + b[i]) / 2) as LinearColor;

function middleOf(
	{ id, name, star = 'yellow', about }: ChartedSystem,
	random: Random
): SystemObject | null {
	if (star === 'none') return null;
	const middle = MIDDLES[star];
	if (middle) {
		const { phenomenon, radius } = middle;
		const placed = placePhenomenon(`${id}-star`, {
			name,
			x: 0,
			y: 0,
			radius,
			axis: [between(random, [0.15, 0.5]), 0.88, between(random, [0.15, 0.4])],
			look: { phenomenon }
		});
		return about ? { ...placed, description: about } : placed;
	}
	const grand = GRAND_STARS[star];
	const placed = starFor(random, `${id}-star`, name, PLAIN_TONES[star] ?? 2);
	const { surface } = placed;
	if (surface.type !== 'star') return placed;
	if (grand) {
		const { seed } = surface;
		const look = structuredClone<PlanetLook>(RARE_LOOKS[grand.look]).surface;
		if (look.type === 'star' && grand.tone !== undefined) {
			const [hot, primary, secondary, light] = STARS[grand.tone];
			look.colors = { hot, primary, secondary, light };
		}
		return {
			...placed,
			description: about ?? grand.about ?? placed.description,
			radius: whole(random, grand.radius) * sizeOf(placed),
			surface: { ...look, seed } as typeof surface
		};
	}
	if (star === 'yellowWhite')
		surface.colors = {
			hot: halfway(STARS[2][0], STARS[3][0]),
			primary: halfway(STARS[2][1], STARS[3][1]),
			secondary: halfway(STARS[2][2], STARS[3][2]),
			light: halfway(STARS[2][3], STARS[3][3])
		};
	else if (star === 'pair')
		Object.assign(surface, {
			disc: 0,
			stream: 0,
			companion: between(random, [0.3, 0.6]),
			companionFar: 2.4,
			companionHeat: between(random, [0.15, 0.6])
		});
	else if (star === 'whiteAndDwarf')
		Object.assign(surface, {
			disc: 0,
			stream: 0,
			companion: 0.05,
			companionFar: 2.1,
			companionHeat: 0
		});
	return { ...placed, description: about ?? placed.description };
}

/** The looks that the map gives to a system's star and worlds, by their IDs. */
export function looksIn({ id, star, worlds = [] }: ChartedSystem): [string, WorldLook][] {
	const looks: [string, WorldLook | undefined][] = [
		[`${id}-star`, star && GRAND_STARS[star]?.look],
		...worlds.map(({ look }, i): [string, WorldLook] => [`${id}-${i + 1}`, look])
	];
	return looks.filter((pair): pair is [string, WorldLook] => pair[1] !== undefined);
}

function lookOf(
	world: ChartedWorld,
	random: Random,
	far: number,
	radius: number,
	id: string
): PlanetLook {
	const look = randomLook(structuredClone<PlanetLook>(EVERY_LOOK[world.look]), random, 22);
	look.cities = null;
	const air = look.atmosphere && structuredClone(look.atmosphere);
	const kept = look.features;
	if (!look.rings && radius >= 45)
		look.moonlets = moonletsFor(
			seededRandom(hashText(`${id}-moonlets`)),
			radius,
			look.surface.type
		);
	look.features ??= featuresFor(seededRandom(hashText(`${id}-features`)), look);
	const { surface } = look;
	suit(look, seededRandom(hashText(`${id}-suit`)), far, radius);
	// A giant or an odd kind of planet stays what the map says it is.
	if (GIANTS.includes(world.look)) look.surface = surface;
	if (Object.hasOwn(RARE_LOOKS, world.look)) {
		look.atmosphere = air;
		look.features = kept;
	} else if (air && (look.atmosphere?.veil ?? 0) > 0) look.atmosphere = air;
	if (world.cities) look.cities = { ...STARTING_CITIES, buildings: 0.55 };
	if (world.tint && look.surface.type === 'gas') {
		const { colors } = look.surface;
		const shade = (lightness: number) =>
			shiftColor(world.tint!, { hue: 0, saturation: 0, lightness });
		look.surface.colors = {
			...colors,
			primary: shade(1),
			secondary: shade(0.6),
			accent: shade(1.5),
			storm: shade(1.9)
		};
		if (look.atmosphere) look.atmosphere.color = shade(1.4);
	}
	if (world.rings) {
		const great = world.rings === 'great';
		look.rings = fillRings({
			...RING_STYLES.banded.look,
			seed: Math.floor(random() * 900) + 1,
			inner: 1.4,
			outer: great ? 5.5 : 3.2,
			gaps: great ? 6 : 2
		});
	}
	if (world.broken) {
		look.moonlets = structuredClone(RARE_LOOKS.shatteredWorld.moonlets);
		look.features = {
			...(look.features ?? NO_FEATURES),
			seed: Math.floor(random() * 900) + 1,
			colors: { ...NO_FEATURES.colors, ...RARE_LOOKS.shatteredWorld.features.colors },
			moons: 0,
			...world.broken
		};
	}
	return look;
}

/**
 * Makes a system from what the map says is in it. Everything else, such as sizes, orbits, moons and
 * colors, comes from its seed. Objects that were edited in the game are in `saved`.
 */
export function chartedSystem(
	recipe: ChartedSystem,
	saved: object,
	traffic: Partial<SystemTraffic>,
	extras: SystemObject[] = []
): StarSystem {
	const { id, name, map, links, seed = 1, worlds = [], posts = [], faction, reference } = recipe;
	const entries = saved as Record<string, unknown>;
	const random = seededRandom(seed * 7919);
	const objects: SystemObject[] = [];
	const center = middleOf(recipe, seededRandom(hashText(`${id}-star`)));
	if (center) objects.push(center);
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

	const shines = center?.kind === 'planet' ? ownRadius(center) : center ? shiningRadius(center) : 0;
	const reach =
		center?.kind === 'phenomenon'
			? Math.max(CLEAR_OF_MIDDLE + 350, shines * 1.4)
			: center
				? shines *
					(center.kind === 'planet' && center.surface.type === 'star' && center.surface.dust
						? 8
						: 1.4)
				: 0;
	const step = (WORLDS_RADIUS - 500 - reach) / Math.max(worlds.length, 1);
	worlds.forEach((world, i) => {
		const own = seededRandom(hashText(`${id}-${i}`));
		const alone = !center && i === 0;
		const most = alone ? 260 : step / 2 - ROOM / 2;
		const range = RADII[world.look] ?? [60, 120];
		const radius = Math.round(
			Math.max(
				30,
				Math.min(most, alone ? range[1] * 1.15 : world.broken ? 135 : between(own, range))
			)
		);
		const planetId = `${id}-${i + 1}`;
		const distance = reach + step * (i + 0.5) + between(own, [-0.12, 0.12]) * step;
		const look = lookOf(world, own, i / Math.max(worlds.length - 1, 1), radius, planetId);
		const usual =
			MORE_DESCRIPTIONS[world.look] ?? DESCRIPTIONS[world.look as keyof typeof DESCRIPTIONS];
		const axis = [
			Number(between(own, [-0.5, 0.5]).toFixed(2)),
			0.85,
			Number(between(own, [0.15, 0.5]).toFixed(2))
		];
		if (look.rings) {
			look.rings = { ...look.rings, tilt: 0, angle: 0 };
			axis[2] = Math.max(axis[2], OPEN_RINGS);
		}
		const placed = placePlanet(planetId, {
			name: world.name,
			description: world.about ?? pick(own, usual),
			shipyard: false,
			x: alone ? 0 : Math.round(distance),
			y: 0,
			radius,
			spin: Number(between(own, [0.008, 0.05]).toFixed(3)),
			axis,
			...(alone
				? {}
				: {
						orbit: orbitAt(
							center?.id ?? null,
							distance,
							PACE.speed * (PACE.distance / distance) ** 1.5
						)
					}),
			look,
			...(world.cities || world.closed ? { landable: !world.closed } : {}),
			...(world.reference ? { reference: world.reference } : {}),
			...(world.sells ? { sells: world.sells } : {})
		});
		objects.push(offering(placed, placed.landable ? world.offers : []));
		if (alone || radius < 70 || world.broken || own() > 0.4) return;
		const outside = radius * (look.rings ? look.rings.outer : 1);
		const moonLook = randomLook(
			structuredClone<PlanetLook>(EVERY_LOOK[pick(own, ['crateredRock', 'ice'] as const)]),
			own,
			30
		);
		moonLook.cities = null;
		objects.push(
			offering(
				placePlanet(`${planetId}-moon`, {
					name: `${world.name} a`,
					description: 'A small moon. It follows the big one around.',
					shipyard: false,
					x: 0,
					y: 0,
					radius: whole(own, [14, 30]),
					spin: 0.02,
					axis: [0.1, 0.9, 0.4],
					orbit: orbitAt(planetId, outside + between(own, [50, 110]), 0.02),
					look: moonLook
				})
			)
		);
	});

	const hosts = objects.filter(
		(object) => object.kind === 'planet' && object !== center && ownRadius(object) >= 60
	);
	const kinds: Partial<Record<StationClassId, number>> = {};
	posts.forEach((post, i) => {
		const own = seededRandom(hashText(`${id}-post-${i}`));
		const {
			kind,
			name: called,
			about,
			offers,
			sells,
			faction: runBy,
			standing,
			closed: shut
		} = post;
		kinds[kind] = (kinds[kind] ?? 0) + 1;
		const stationId = `${id}-${kind}${kinds[kind] > 1 ? `-${kinds[kind]}` : ''}`;
		const { x, y } = post;
		const place = {
			id: stationId,
			name: called,
			...(about ? { description: about } : {}),
			...(sells ? { sells } : {}),
			...(runBy ? { faction: runBy } : {}),
			...(standing === undefined ? {} : { standing }),
			...(shut ? { landable: false } : {})
		};
		if (x !== undefined && y !== undefined) {
			const fixed = placeStation(kind, { ...place, x, y });
			objects.push(fixed.landable || shut ? offering(fixed, offers) : fixed);
			return;
		}
		objects.push(
			offering(placeStation(kind, { ...place, ...berth(own, kind, i, post.around) }), offers)
		);
	});

	/** Where a station goes: around a planet if there's one big enough, or else around the middle. */
	function berth(own: Random, kind: StationClassId, i: number, around?: number) {
		const asked = objects.find(({ id: world }) => world === `${id}-${around}`);
		const host = asked ?? (hosts.length ? pick(own, hosts) : center);
		const rings = host?.kind === 'planet' && host.rings ? host.rings.outer : 1.1;
		const near = !host
			? 0
			: host === center
				? Math.max(shines * 3, CLEAR_OF_MIDDLE)
				: ownRadius(host) * rings;
		if (!host) return { x: 700, y: 300, radius: STATIONS[kind].radius };
		const flat = Math.cos(tilt);
		const room =
			host.orbit && center
				? (host.orbit.distance - near - STATION_GAP) * flat - shines - STATION_GAP
				: Infinity;
		const radius = Math.round(Math.min(STATIONS[kind].radius, Math.max(40, room / (1 + flat))));
		const orbit = orbitAt(host.id, near + radius + STATION_GAP + i * 40, 0.012);
		const other = objects.find(
			(object) => object.kind === 'station' && object.orbit?.parent === host.id
		);
		if (other) orbit.start = Number(((other.orbit!.start + Math.PI) % FULL_TURN).toFixed(4));
		return { x: 0, y: 0, radius, orbit };
	}

	if (faction === 'pirates')
		for (const port of objects)
			if (port.landable && !port.quiet) port.standing ??= HAVEN_STANDING;

	const loose = seededRandom(hashText(`${id}-loose`));
	if (recipe.comet)
		objects.push(
			placePhenomenon(`${id}-comet`, {
				name: `${name}’s comet`,
				description: 'It’s only passing through, and has been for a few thousand years.',
				x: 0,
				y: 0,
				radius: 13,
				orbit: {
					parent: null,
					distance: whole(loose, [3800, 4700]),
					speed: 0.004,
					start: loose() * FULL_TURN,
					tilt: 0,
					angle: 0
				},
				look: { phenomenon: 'comet' }
			})
		);
	if (recipe.star && REMNANTS[id])
		objects.push(
			placePhenomenon(`${id}-remnant`, {
				name: `${name} remnant`,
				description: recipe.about,
				x: 0,
				y: 0,
				radius: REMNANTS[id],
				look: { phenomenon: 'remnant' }
			})
		);
	for (let i = 0; i < (recipe.wrecks ?? 0); i++) {
		const out = between(loose, [600, 2600]);
		const way = loose() * FULL_TURN;
		objects.push(
			offering(
				placeStation('hulk', {
					id: `${id}-wreck-${i + 1}`,
					name: 'Wreck',
					description: 'It was a ship once, and a big one. Nobody has been aboard for a long time.',
					landable: false,
					x: Math.round(Math.cos(way) * out + (center ? Math.cos(way) * 700 : 0)),
					y: Math.round(Math.sin(way) * out + (center ? Math.sin(way) * 700 : 0)),
					radius: whole(loose, [70, 130]),
					spin: 0.004,
					look: {
						powered: false,
						litWindows: 0,
						damage: between(loose, [0.5, 0.9]),
						seed: whole(loose, [1, 900])
					}
				})
			)
		);
	}

	spaceOut(objects, center, (distance) => PACE.speed * (PACE.distance / distance) ** 1.5, extras);

	const drawn = skyOf(recipe, seededRandom(hashText(`${id}-sky`)));
	return {
		id,
		name,
		map,
		links,
		...(faction ? { faction } : {}),
		...(reference ? { reference } : {}),
		objects: withAdded(
			saved,
			[...objects, ...extras].map((object) => reread(object, entries[object.id]))
		),
		light: savedLight(saved, center ? {} : { ...DEFAULT_LIGHT, global: true, strength: 0.35 }),
		traffic: savedTraffic(saved, { ...DEFAULT_TRAFFIC, ...traffic }),
		classes: savedClasses(saved),
		sky: skyAt(map.x, map.y, drawn),
		asteroids:
			recipe.rocks === 'none' && !savedRocks(saved)
				? null
				: {
						seed: seed + 5000,
						...(savedRocks(saved) ??
							rocksFrom(
								recipe.rockKind ?? rocksAt(map.x, map.y) ?? pick(loose, LOOSE_ROCKS),
								recipe.rocks
							))
					}
	};
}

/** Clouds left by stars that blew up, and how large they are. */
const REMNANTS: Record<string, number> = {
	edge5: 1500,
	edge44: 1400,
	edge107: 1300,
	edge122: 1700
};

function skyOf({ air }: ChartedSystem, random: Random): SystemSky {
	const sky = randomSky(random);
	if (!air || !sky.nebula) return { ...sky, fog: sky.fog * 0.8 };
	const { nebula } = sky;
	if (air === 'thick')
		return {
			...sky,
			fog: 1,
			nebula: { ...nebula, brightness: 1.7, zoom: 2.4, cloud: [0.02, 0.05, 0.03] }
		};
	if (air === 'pale')
		return {
			...sky,
			fog: 1,
			starDensity: 0.5,
			nebula: {
				...nebula,
				brightness: 1.8,
				softness: 0.7,
				cloud: [0.05, 0.05, 0.06],
				accent: [0.06, 0.045, 0.06]
			}
		};
	return {
		...sky,
		fog: 1,
		starDensity: 2,
		nebula: {
			...nebula,
			brightness: 2,
			zoom: 0.8,
			softness: 0.05,
			cloud: [0.06, 0.004, 0.05],
			accent: [0.004, 0.06, 0.05],
			core: [0.2, 0.18, 0.02]
		}
	};
}
