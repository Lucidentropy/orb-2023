import type {
	Asteroid,
	AsteroidMaterial,
	PhenomenonId,
	PhenomenonLook,
	Planet,
	PlanetLook,
	StarSystem,
	StationClassId,
	SystemObject
} from '$lib/types/orbitalVelocity';
import { spanOf } from '$lib/orbitalVelocity/starChanges';
import { PLANET_STYLES, type PlanetStyle } from './addedObjects';
import { ASTEROID_MATERIALS } from './asteroids';
import { DEFAULT_LIGHT } from './lighting';
import { PHENOMENA, placePhenomenon } from './phenomena';
import { EVERY_LOOK, placePlanet } from './planets';
import { placeStation, STATIONS } from './stations';
import { relicOf, RELICS } from './relics';
import { savedClasses } from './systemClasses';
import { SYSTEMS } from './systems';
import { looksIn } from './systems/charted';
import { GALAXY } from './systems/galaxy';
import { HOME_SYSTEM } from './systems/home';

export type ObjectGroup = 'planets' | 'stations' | 'phenomena' | 'asteroids';

export const OBJECT_GROUPS: Record<ObjectGroup, string> = {
	planets: 'Planets and stars',
	stations: 'Stations',
	phenomena: 'Phenomena',
	asteroids: 'Asteroids'
};

export interface SpaceObject {
	id: string;
	group: ObjectGroup;
	name: string;
	description: string;
	/** Short label and value pairs. */
	facts: [string, string][];
	/** What's drawn. It's only for showing, so it isn't in any system. */
	shown: SystemObject | Asteroid;
	/** Pixels it takes up, with its rings, tails and so on. */
	width: number;
	height: number;
}

/** Space between two objects, wide enough to keep planets' shadows off their neighbors. */
const GAP = 100;
/** The least width an object gets, for its name. */
const NARROWEST = 150;

const PLANETS: Record<PlanetStyle, { description: string; radius: number }> = {
	earthlike: {
		description: 'Oceans, forests, weather and somewhere to park. Most people would call it home.',
		radius: 155
	},
	waterWorld: {
		description: 'Sea all the way around, with a few islands that everyone argues over.',
		radius: 160
	},
	desert: {
		description: 'Dunes, bare rock and thin, dusty air. Bring your own water.',
		radius: 145
	},
	crateredRock: {
		description: 'No air, no weather, and a mark from everything that ever hit it.',
		radius: 132
	},
	lava: {
		description:
			'A thin black crust that’s still cooling, with the glow showing through the cracks.',
		radius: 140
	},
	ice: {
		description: 'Frozen solid on the outside, with long cracks where the ice keeps shifting.',
		radius: 136
	},
	gasGiant: {
		description: 'Clouds all the way down. The big spot is a storm older than most stations.',
		radius: 210
	},
	ringedGiant: {
		description: 'A gas giant with rings, mostly ice and rocks that never became a moon.',
		radius: 190
	},
	star: {
		description:
			'A ball of burning gas. It lights everything around it, and flares up now and then.',
		radius: 280
	},
	redPlanet: {
		description:
			'A cold desert with old craters, a rift you could lose a moon in, and frost at both poles.',
		radius: 120
	},
	frozenDwarf: {
		description:
			'Small and far from anything. Half of it is old craters and half is a smooth, pale plain of ice.',
		radius: 96
	},
	eyeball: {
		description:
			'One side always faces its star, and that side has thawed. The rest is ice all the way around.',
		radius: 138
	},
	hotGiant: {
		description:
			'A gas giant far too close to its star. It glows on the dark side and the storms never stop.',
		radius: 200
	},
	brownDwarf: {
		description: 'Too big to be a planet and too small to light up. It glows a dull red anyway.',
		radius: 230
	},
	stormGiant: {
		description:
			'A six-sided jet circles each pole, with lights above it and lightning in the clouds below.',
		radius: 195
	},
	hazyMoon: {
		description:
			'Wrapped in orange haze so thick nobody has seen the ground from orbit. There are dunes under it.',
		radius: 100
	},
	veiledWorld: {
		description: 'All cloud, all the time, and hot enough underneath to melt a landing gear.',
		radius: 135
	},
	metalWorld: {
		description: 'The bare iron core of something bigger. It shines where the star catches it.',
		radius: 90
	},
	carbonWorld: {
		description: 'Graphite and tar, nearly black. There may be diamonds further down.',
		radius: 105
	},
	oceanWorld: {
		description: 'No land at all. Just sea, ice at the poles and storms with nothing to slow them.',
		radius: 145
	},
	saltWorld: {
		description:
			'It had seas once. What is left is salt, cracked into plates as far as you can see.',
		radius: 115
	},
	twoFaced: {
		description: 'One half is bright ice and the other is dark as soot. Nobody agrees on why.',
		radius: 85
	},
	tigerMoon: {
		description:
			'Long cracks near the pole vent water into space, and the ice between them is a jumble of blocks.',
		radius: 80
	},
	basinMoon: {
		description:
			'Something very large hit it once. The rings of mountains around the scar are still there.',
		radius: 95
	},
	iceGiant: {
		description:
			'Deep blue and cold, with its bands hidden under haze. Winds here are the fastest anywhere.',
		radius: 170
	},
	paleGiant: {
		description: 'A smooth, pale ball of cold gas with almost nothing to see on it.',
		radius: 165
	},
	volcanic: {
		description:
			'Squeezed by a bigger neighbor until it erupts. The plumes go high enough to see from orbit.',
		radius: 110
	},
	redGiant: {
		description: 'An old star that has swollen up and cooled, with dark spots drifting across it.',
		radius: 300
	},
	blueGiant: {
		description: 'Very large, very hot and not long for this world. Stars like this burn out fast.',
		radius: 330
	},
	redDwarf: {
		description:
			'Small, dim and covered in spots, with far more flares than a star its size should have.',
		radius: 120
	},
	youngStar: {
		description: 'Still inside the disc of gas and dust it formed from. Planets come later.',
		radius: 170
	},
	flattenedStar: {
		description:
			'It spins so fast that it bulges at the middle, and its poles are hotter than its equator.',
		radius: 220
	},
	feedingPair: {
		description: 'A swollen old star and the small dense one that is pulling gas off it.',
		radius: 260
	},
	whiteDwarf: {
		description:
			'What is left of a star once it has burned out: small, very hot and slowly cooling.',
		radius: 90
	},
	shatteredWorld: {
		description:
			'Something tore a piece out of it long ago. The rubble never went far, and it is still warm inside.',
		radius: 135
	},
	dustyStar: {
		description:
			'It sits in a wide, flat disc of dust. Something is sweeping gaps in it, most likely planets.',
		radius: 60
	},
	twinStars: {
		description: 'Two full-sized stars going around each other, each a different color.',
		radius: 110
	},
	novaStar: {
		description:
			'A dead star steals gas from its swollen neighbor. Every so often enough piles up to go off.',
		radius: 100
	},
	dimmingStar: {
		description:
			'It dims for no obvious reason, never twice the same. Probably dust. People have other ideas.',
		radius: 170
	}
};

const STATION_NAMES: Record<StationClassId, string> = {
	ring: 'Ring station',
	outpost: 'Outpost',
	depot: 'Fuel depot',
	market: 'Market',
	shipyard: 'Shipyard',
	mine: 'Asteroid mine',
	habitat: 'Habitat',
	fortress: 'Fortress',
	observatory: 'Observatory',
	spaceport: 'Spaceport',
	hulk: 'Hulk',
	diner: 'Rest stop',
	wheel: 'Wheel',
	relay: 'Relay',
	refinery: 'Refinery',
	starbase: 'Starbase',
	drydock: 'Drydock',
	gate: 'Gate',
	beacon: 'Map beacon',
	'voyager-1': RELICS['voyager-1'].name,
	'voyager-2': RELICS['voyager-2'].name,
	'voyager-3': RELICS['voyager-3'].name,
	orbiter: RELICS.orbiter.name
};

/** A ready-made look the way it's shown on its own. A nova star doesn't keep anyone waiting for hours there. */
export function shownLook(style: PlanetStyle): PlanetLook {
	const look: PlanetLook = structuredClone(EVERY_LOOK[style]);
	if (look.surface.type === 'star' && look.surface.nova) look.surface.nova = 1;
	return look;
}

/** Sizes that show each one well. Jets and tails are shorter than in the game, or they'd go far out of view. */
export const PHENOMENON_SIZES: Record<
	PhenomenonId,
	{ radius: number; width: number; height: number; settings?: PhenomenonLook['settings'] }
> = {
	comet: { radius: 14, width: 300, height: 560, settings: { tail: 20 } },
	'neutron-star': { radius: 20, width: 340, height: 600, settings: { jets: 15 } },
	wormhole: { radius: 95, width: 300, height: 300 },
	remnant: { radius: 190, width: 460, height: 460 },
	'black-hole': { radius: 75, width: 680, height: 480 },
	microquasar: { radius: 32, width: 640, height: 640, settings: { jets: 12 } },
	'planetary-nebula': { radius: 235, width: 700, height: 640 },
	'lobed-nebula': { radius: 270, width: 640, height: 640 },
	pinwheel: { radius: 230, width: 500, height: 480 }
};

const ASTEROIDS: Record<AsteroidMaterial, { name: string; description: string; radius: number }> = {
	stone: { name: 'Stone asteroid', description: 'Plain gray rock, and a lot of it.', radius: 80 },
	brown: {
		name: 'Brown asteroid',
		description: 'Rock with a good deal of clay in it.',
		radius: 84
	},
	rust: {
		name: 'Rusty asteroid',
		description: 'Full of iron, which gives it the red.',
		radius: 88
	},
	carbon: {
		name: 'Carbon asteroid',
		description: 'Nearly black, so it’s easy to miss until it’s close.',
		radius: 92
	},
	ice: {
		name: 'Icy asteroid',
		description: 'Dirty ice, left over from the cold end of a system.',
		radius: 96
	},
	metal: {
		name: 'Metal asteroid',
		description: 'Bare iron and nickel, melted smooth. Hard to cut and worth it.',
		radius: 100
	},
	copper: {
		name: 'Copper asteroid',
		description: 'So much copper that it has gone green.',
		radius: 104
	},
	crystal: {
		name: 'Crystal asteroid',
		description: 'Mostly gemstones nobody has cut yet.',
		radius: 108
	}
};

/** A word for what each kind is. */
const PLANET_TYPES: Record<PlanetStyle, string> = {
	earthlike: 'Planet',
	waterWorld: 'Planet',
	desert: 'Planet',
	crateredRock: 'Planet',
	lava: 'Planet',
	ice: 'Planet',
	gasGiant: 'Planet',
	ringedGiant: 'Planet',
	star: 'Star',
	redPlanet: 'Planet',
	frozenDwarf: 'Planet',
	eyeball: 'Planet',
	hotGiant: 'Planet',
	brownDwarf: 'Star',
	stormGiant: 'Planet',
	hazyMoon: 'Moon',
	veiledWorld: 'Planet',
	metalWorld: 'Planet',
	carbonWorld: 'Planet',
	oceanWorld: 'Planet',
	saltWorld: 'Planet',
	twoFaced: 'Moon',
	tigerMoon: 'Moon',
	basinMoon: 'Moon',
	iceGiant: 'Planet',
	paleGiant: 'Planet',
	volcanic: 'Moon',
	shatteredWorld: 'Planet',
	redGiant: 'Star',
	blueGiant: 'Star',
	redDwarf: 'Star',
	youngStar: 'Star',
	flattenedStar: 'Star',
	feedingPair: 'Star',
	whiteDwarf: 'Star',
	dustyStar: 'Star',
	twinStars: 'Star',
	novaStar: 'Star',
	dimmingStar: 'Star'
};

const GROUP_TYPES = { stations: 'Station', phenomena: 'Phenomenon', asteroids: 'Asteroid' };

const MAP_STYLES = new Map<string, PlanetStyle>(GALAXY.systems.flatMap(looksIn));

/** The ready-made look a planet has on the map, or else the one it's closest to. */
function styleOf({ id, surface, rings, features }: Planet): PlanetStyle {
	if (features?.broken) return 'shatteredWorld';
	const named = MAP_STYLES.get(id);
	// One that was edited in the game can be something else by now.
	if (named && EVERY_LOOK[named].surface.type === surface.type)
		return named === 'gasGiant' && rings ? 'ringedGiant' : named;
	switch (surface.type) {
		case 'terran':
			return surface.water > 0.9 ? 'waterWorld' : 'earthlike';
		case 'gas':
			return rings ? 'ringedGiant' : 'gasGiant';
		case 'dunes':
			return 'desert';
		case 'cratered':
			return 'crateredRock';
		default:
			return surface.type;
	}
}

function seenIn(has: (system: StarSystem) => boolean): [string, string] {
	const names = SYSTEMS.filter(has).map(({ name }) => name);
	return ['Seen in', names.join(', ') || 'Nowhere yet'];
}

const holds = (matches: (object: SystemObject) => boolean) =>
	seenIn(({ objects }) => objects.some(matches));

const yesNo = (yes: boolean) => (yes ? 'Yes' : 'No');

/** How far a planet reaches with its rings, or a star with what's around it, against its own width. */
const acrossOf = ({ rings, surface }: Planet): number =>
	rings?.outer ?? (surface.type === 'star' ? Math.max(1.3, spanOf(surface)) : 1.05);

/** The name of the ready-made picture of a kind of object. */
export const tileOf = (group: ObjectGroup, id: string) => `${group}-${id}`;

/** What sort of thing is in a ready-made picture, in a word. */
export function typeOfTile(tile: string): string | undefined {
	const [group, ...id] = tile.split('-');
	if (group === 'planets') return PLANET_TYPES[id.join('-') as PlanetStyle];
	return GROUP_TYPES[group as keyof typeof GROUP_TYPES];
}

/** The picture of the kind that an object in a system is. */
export function tileFor(object: SystemObject): string {
	if (object.kind === 'planet') return tileOf('planets', styleOf(object));
	if (object.kind === 'station') return tileOf('stations', object.stationClass);
	return tileOf('phenomena', object.phenomenon);
}

/** How much room an object in a system takes up. */
export function roomFor(object: SystemObject): { width: number; height: number } {
	const { radius } = object;
	if (object.kind === 'phenomenon') {
		const size = PHENOMENON_SIZES[object.phenomenon];
		const share = radius / size.radius;
		return { width: size.width * share, height: size.height * share };
	}
	const across = object.kind === 'planet' ? acrossOf(object) : 1;
	const flat = object.kind === 'planet' && object.rings ? 1.2 : across;
	return { width: radius * 2 * across, height: radius * 2 * flat };
}

/** A system made only to show some objects, which has nothing else in it. */
export function showSystem(shown: (SystemObject | Asteroid)[]): StarSystem {
	const placed = shown.flatMap((one) => ('kind' in one ? [] : [one]));
	return {
		id: 'shown',
		name: '',
		map: { x: 0, y: 0 },
		links: [],
		objects: shown.flatMap((one) => ('kind' in one ? [one] : [])),
		// Steep, so that shadows fall below the line instead of along it.
		light: { ...DEFAULT_LIGHT, global: true, angle: -0.45 },
		traffic: null,
		classes: savedClasses({}),
		sky: HOME_SYSTEM.sky,
		asteroids: placed.length
			? {
					seed: 5,
					counts: { huge: 0, large: placed.length, medium: 0, small: 0 },
					materials: {},
					placed
				}
			: null
	};
}

function planets(): SpaceObject[] {
	return (Object.keys(EVERY_LOOK) as PlanetStyle[]).map((style) => {
		const { description, radius } = PLANETS[style];
		const look = shownLook(style);
		const shown = placePlanet(`shown-${style}`, {
			name: PLANET_STYLES[style],
			description,
			landable: false,
			shipyard: false,
			x: 0,
			y: 0,
			radius,
			// A broken one holds still, or its gap would be out of sight half of the time.
			spin: look.features?.broken ? 0 : 0.05,
			axis: [0.2, 0.9, 0.35],
			look
		});
		const { rings } = shown;
		const across = acrossOf(shown);
		return {
			id: style,
			group: 'planets',
			name: PLANET_STYLES[style],
			description,
			facts: [holds((object) => object.kind === 'planet' && styleOf(object) === style)],
			shown,
			width: radius * 2 * across,
			height: radius * 2 * (rings ? 1.2 : across)
		};
	});
}

function stations(): SpaceObject[] {
	return (Object.keys(STATIONS) as StationClassId[]).map((id) => {
		const { description, landable, shipyard, outfitter, postOffice, radius } = STATIONS[id];
		const shown = placeStation(id, { id: `shown-${id}`, name: STATION_NAMES[id], x: 0, y: 0 });
		// Only so that there's a wormhole in it.
		if (id === 'gate') shown.gateway = { system: '', object: '' };
		return {
			id,
			group: 'stations',
			name: STATION_NAMES[id],
			description,
			facts: [
				holds((object) => object.kind === 'station' && object.stationClass === id),
				['Docking', yesNo(landable)],
				['Shipyard', yesNo(shipyard)],
				['Outfitter', yesNo(outfitter)],
				['Mail', yesNo(postOffice)]
			],
			shown,
			width: radius * 2,
			height: radius * 2
		};
	});
}

function phenomena(): SpaceObject[] {
	return (Object.keys(PHENOMENA) as PhenomenonId[]).map((id) => {
		const { radius, width, height, settings } = PHENOMENON_SIZES[id];
		const { name, description, start } = PHENOMENA[id];
		return {
			id,
			group: 'phenomena',
			name,
			description,
			facts: [holds((object) => object.kind === 'phenomenon' && object.phenomenon === id)],
			shown: {
				...placePhenomenon(`shown-${id}`, {
					x: 0,
					y: 0,
					radius,
					look: { phenomenon: id, settings: { ...start.settings, ...settings } }
				}),
				radius
			},
			width,
			height
		};
	});
}

function asteroids(): SpaceObject[] {
	return (Object.keys(ASTEROIDS) as AsteroidMaterial[]).map((id, shape) => {
		const { name, description, radius } = ASTEROIDS[id];
		return {
			id,
			group: 'asteroids',
			name,
			description,
			facts: [seenIn(({ asteroids }) => !!asteroids?.materials[id])],
			shown: {
				x: 0,
				y: 0,
				radius,
				shape,
				axis: [0.25, 0.9, 0.35],
				spin: 0.12,
				phase: shape,
				color: ASTEROID_MATERIALS[id],
				material: id
			},
			width: radius * 2,
			height: radius * 2
		};
	});
}

/**
 * One of everything there is in space, side by side from small to large within each group, in a system
 * made only to show them. Relics and map beacons are left out unless asked for, as players find those on
 * their own. The line goes from 0 to `length`, and `middle` is where each object is on it.
 */
export function objectLine(withAsteroids: boolean, withRelics = false) {
	const known = stations().filter(
		({ id, shown }) => withRelics || !(id === 'beacon' || ('kind' in shown && relicOf(shown)))
	);
	const groups = [planets(), known, phenomena(), withAsteroids ? asteroids() : []];
	let length = GAP;
	const slots = groups
		.flatMap((group) => group.sort((a, b) => a.width - b.width))
		.map((entry) => {
			const room = Math.max(entry.width, NARROWEST);
			const middle = length + room / 2;
			length += room + GAP;
			return { ...entry, room, middle };
		});
	// Around the middle of the system, where the sky has the most room to move.
	for (const { shown, middle } of slots) shown.x = middle - length / 2;
	const system = showSystem(slots.map(({ shown }) => shown));
	return { slots, length, system };
}
