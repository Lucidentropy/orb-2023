import type {
	Asteroid,
	AsteroidMaterial,
	PhenomenonId,
	PhenomenonLook,
	Planet,
	StarSystem,
	StationClassId,
	SystemObject
} from '$lib/types/orbitalVelocity';
import { PLANET_STYLES, type PlanetStyle } from './addedObjects';
import { ASTEROID_MATERIALS } from './asteroids';
import { DEFAULT_LIGHT } from './lighting';
import { PHENOMENA, placePhenomenon } from './phenomena';
import { PLANET_LOOKS, placePlanet } from './planets';
import { placeStation, STATIONS } from './stations';
import { savedClasses } from './systemClasses';
import { SYSTEMS } from './systems';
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
	wheel: 'Wheel',
	relay: 'Relay',
	refinery: 'Refinery',
	starbase: 'Starbase',
	drydock: 'Drydock',
	gate: 'Gate'
};

/** Sizes that show each one well. Jets and tails are shorter than in the game, or they'd go far out of view. */
const PHENOMENON_SIZES: Record<
	PhenomenonId,
	{ radius: number; width: number; height: number; settings?: PhenomenonLook['settings'] }
> = {
	comet: { radius: 14, width: 300, height: 560, settings: { tail: 20 } },
	'neutron-star': { radius: 9, width: 340, height: 600, settings: { jets: 60 } },
	wormhole: { radius: 95, width: 300, height: 300 },
	remnant: { radius: 190, width: 460, height: 460 },
	'black-hole': { radius: 75, width: 680, height: 480 }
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
	}
};

/** The ready-made look a planet is closest to. */
function styleOf({ surface, rings }: Planet): PlanetStyle {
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
	const names = SYSTEMS.filter((system) => system.id !== 'testbed' && has(system)).map(
		({ name }) => name
	);
	return ['Seen in', names.join(', ') || 'Nowhere yet'];
}

const holds = (matches: (object: SystemObject) => boolean) =>
	seenIn(({ objects }) => objects.some(matches));

const yesNo = (yes: boolean) => (yes ? 'Yes' : 'No');

function planets(): SpaceObject[] {
	return (Object.keys(PLANET_LOOKS) as PlanetStyle[]).map((style) => {
		const { description, radius } = PLANETS[style];
		const shown = placePlanet(`shown-${style}`, {
			name: PLANET_STYLES[style],
			description,
			landable: false,
			shipyard: false,
			x: 0,
			y: 0,
			radius,
			spin: 0.05,
			axis: [0.2, 0.9, 0.35],
			look: structuredClone(PLANET_LOOKS[style])
		});
		const { surface, rings } = shown;
		const across = rings?.outer ?? (surface.type === 'star' ? 1.3 : 1.05);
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
		const { description, landable, shipyard, outfitter, radius } = STATIONS[id];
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
				['Outfitter', yesNo(outfitter)]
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
			shown: placePhenomenon(`shown-${id}`, {
				x: 0,
				y: 0,
				radius,
				look: { phenomenon: id, settings: { ...start.settings, ...settings } }
			}),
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
				color: ASTEROID_MATERIALS[id]
			},
			width: radius * 2,
			height: radius * 2
		};
	});
}

/**
 * One of everything there is in space, side by side from small to large within each group, in a system
 * made only to show them. The line goes from 0 to `length`, and `middle` is where each object is on it.
 */
export function objectLine(withAsteroids: boolean) {
	const groups = [planets(), stations(), phenomena(), withAsteroids ? asteroids() : []];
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
	const placed = slots.flatMap(({ shown }) => ('kind' in shown ? [] : [shown]));
	const system: StarSystem = {
		id: 'shown',
		name: '',
		map: { x: 0, y: 0 },
		links: [],
		objects: slots.flatMap(({ shown }) => ('kind' in shown ? [shown] : [])),
		// Steep, so that shadows fall below the line instead of along it.
		light: { ...DEFAULT_LIGHT, global: true, angle: -0.45 },
		traffic: null,
		classes: savedClasses({}),
		sky: HOME_SYSTEM.sky,
		asteroids: placed.length
			? { seed: 5, counts: { large: placed.length, medium: 0, small: 0 }, materials: {}, placed }
			: null
	};
	return { slots, length, system };
}
