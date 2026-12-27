import type {
	AsteroidSetupId,
	FactionId,
	LinearColor,
	MapNebula,
	MapRegion,
	RockZone,
	StarSystem,
	SystemSky
} from '$lib/types/orbitalVelocity';
import { membersOf } from './systems/galaxy';

/** The parts of the map. A system belongs to one at most. */
export const REGIONS: MapRegion[] = [
	{
		id: 'inner',
		name: 'The Inner Run',
		description:
			'Where most people live and most trips start. Busy, safe-ish, a bit of everything.',
		kind: 'core',
		color: [0.16, 0.6, 1],
		faction: 'white',
		raided: ['crown'],
		systems: membersOf('inner')
	},
	{
		id: 'hallam-reach',
		name: 'Hallam Reach',
		description:
			'Hallam Yards’ home space. Nearly everything flying here was bolted together in Hallamgate, and the rest is waiting to be fixed there.',
		kind: 'maker',
		color: [1, 0.42, 0.12],
		maker: { id: 'hallam', share: 0.9 },
		faction: 'gold',
		systems: membersOf('hallam-reach')
	},
	{
		id: 'cordon',
		name: 'The Cordon',
		description:
			'Navy space. Patrols on every lane, a cruiser around every planet and a form for everything. Very safe, very boring.',
		kind: 'military',
		color: [0.5, 0.62, 1],
		faction: 'blue',
		systems: membersOf('cordon')
	},
	{
		id: 'gutter',
		name: 'The Gutter',
		description:
			'Nobody runs it, and the few places to land want to know you first. Pirate gangs drift between the systems looking for someone to rob, and they don’t wait to be asked.',
		kind: 'lawless',
		color: [0.85, 0.08, 0.12],
		faction: 'pirates',
		hostile: { ambush: 0.06 },
		systems: membersOf('gutter')
	},
	{
		id: 'shoals',
		name: 'The Far Shoals',
		description:
			'Thin traffic, thick asteroid fields and a lot of systems nobody has bothered to name properly.',
		kind: 'frontier',
		color: [0.1, 0.85, 0.7],
		faction: 'red',
		systems: membersOf('shoals')
	},
	{
		id: 'array',
		name: 'Farcall Space',
		description:
			'Dishes, labs and people whispering at screens. Farcall runs it, pays well for a good survey and would like you to keep your radio down.',
		kind: 'science',
		color: [1, 0.22, 0.5],
		faction: 'rose',
		systems: membersOf('array')
	},
	{
		id: 'orchard',
		name: 'Ostrander Farms',
		description:
			'Ostrander grows most of what everyone else eats out here, from seed it’s very protective of. At harvest, every hauler in the area turns up at once.',
		kind: 'farm',
		color: [0.24, 0.72, 0.15],
		faction: 'green',
		systems: membersOf('orchard')
	},
	{
		id: 'free',
		name: 'Independent Systems',
		description:
			'Nobody’s space, and they like it that way. Every port makes its own rules, and most of them have a bar.',
		kind: 'free',
		color: [0.66, 0.74, 0.76],
		systems: membersOf('free')
	},
	{
		id: 'border',
		name: 'The Border',
		description:
			'Mostly nothing, with a catalog number. Stars nobody has bothered to visit, the odd outpost, and pirates who like the quiet.',
		kind: 'border',
		color: [0.21, 0.29, 0.38],
		systems: membersOf('border')
	}
];

/** Clouds of gas on the map. They cover several systems each, and the systems inside them share their colors. */
export const MAP_NEBULAE: MapNebula[] = [
	{
		id: 'smoke',
		name: 'The Smoke',
		x: -857,
		y: -2,
		radius: 330,
		stretch: 1.4,
		angle: 0.5,
		seed: 41,
		color: [1, 0.36, 0.08],
		accent: [0.5, 0.2, 0.06]
	},
	{
		id: 'veil',
		name: 'The Veil',
		x: 10,
		y: -711,
		radius: 330,
		stretch: 1.6,
		angle: 0.1,
		seed: 7,
		color: [0.32, 0.5, 1],
		accent: [0.75, 0.8, 1]
	},
	{
		id: 'bruise',
		name: 'The Bruise',
		x: 1106,
		y: 203,
		radius: 370,
		stretch: 1.25,
		angle: -0.7,
		seed: 93,
		color: [0.9, 0.06, 0.25],
		accent: [0.5, 0.05, 0.75]
	},
	{
		id: 'shoals',
		name: 'Shoal Nebula',
		x: -34,
		y: 820,
		radius: 380,
		stretch: 1.6,
		angle: 0.25,
		seed: 58,
		color: [0.05, 0.8, 0.65],
		accent: [0.15, 0.4, 1]
	},
	{
		id: 'pelican',
		name: 'Pelican Nebula',
		x: 835,
		y: -469,
		radius: 270,
		stretch: 1.4,
		angle: -0.4,
		seed: 17,
		color: [1, 0.22, 0.5],
		accent: [0.4, 0.2, 0.9]
	},
	{
		id: 'helix',
		name: 'Helix Nebula',
		x: -1290,
		y: 760,
		radius: 250,
		stretch: 1.2,
		angle: 0.9,
		seed: 29,
		color: [0.3, 0.75, 0.15],
		accent: [0.9, 0.7, 0.15]
	},
	{
		id: 'witch-head',
		name: 'Witch Head Nebula',
		x: -820,
		y: -1080,
		radius: 260,
		stretch: 1.7,
		angle: -0.6,
		seed: 71,
		color: [0.12, 0.4, 0.75],
		accent: [0.2, 0.7, 0.8]
	},
	{
		id: 'rosette',
		name: 'Rosette Nebula',
		x: 1300,
		y: 1050,
		radius: 230,
		stretch: 1.2,
		angle: 0.3,
		seed: 13,
		color: [0.75, 0.12, 0.1],
		accent: [0.9, 0.45, 0.1]
	}
];

type Patch = Pick<MapNebula, 'x' | 'y' | 'radius' | 'stretch' | 'angle'>;

/** A cloud without any light of its own, which only hides what's behind it. */
export const DARK_NEBULA: Patch & Pick<MapNebula, 'name'> = {
	name: 'The Coalsack',
	x: 720,
	y: 1330,
	radius: 260,
	stretch: 1,
	angle: 0
};

/** Stretches of rocks on the map. The systems inside one share its kind. */
export const ROCK_ZONES: RockZone[] = [
	{
		id: 'shoal-field',
		name: 'The Shoal Field',
		rocks: 'thick',
		x: 6,
		y: 800,
		radius: 300,
		stretch: 1.7,
		angle: 0.15,
		color: [0.49, 0.38, 0.26]
	},
	{
		id: 'iron-belt',
		name: 'Iron Belt',
		rocks: 'iron',
		x: -837,
		y: -192,
		radius: 150,
		stretch: 2.3,
		angle: -0.55,
		color: [0.81, 0.46, 0.26]
	},
	{
		id: 'shards',
		name: 'The Shards',
		rocks: 'crystal',
		x: 1195,
		y: -829,
		radius: 230,
		stretch: 2.1,
		angle: -0.9,
		color: [0.4, 0.57, 1]
	},
	{
		id: 'breakers',
		name: 'The Breakers',
		rocks: 'rubble',
		x: 1466,
		y: 203,
		radius: 200,
		stretch: 1.9,
		angle: 1.2,
		color: [0.43, 0.23, 0.16]
	},
	{
		id: 'cold-belt',
		name: 'Cold Belt',
		rocks: 'icy',
		x: -1420,
		y: -260,
		radius: 190,
		stretch: 2.5,
		angle: 1.35,
		color: [0.52, 0.79, 0.86]
	},
	{
		id: 'boulder-alley',
		name: 'Boulder Alley',
		rocks: 'boulders',
		x: 150,
		y: 1400,
		radius: 190,
		stretch: 2.6,
		angle: -0.1,
		color: [0.39, 0.33, 0.29]
	}
];

const regionBySystem = new Map(
	REGIONS.flatMap((region) => region.systems.map((id) => [id, region] as const))
);

export function regionOf(systemId: string): MapRegion | null {
	return regionBySystem.get(systemId) ?? null;
}

/** Whether pirates come to a system. In the region where new pilots start, few do. */
export const isRaided = (systemId: string): boolean =>
	regionOf(systemId)?.raided?.includes(systemId) ?? true;

/** Who runs a system: its own faction, or else its region's. */
export const factionOf = (system: StarSystem): FactionId | null =>
	system.faction ?? regionOf(system.id)?.faction ?? null;

/** How far a place on the map is from the middle of a patch: 1 is its edge. */
function farIn(patch: Patch, x: number, y: number): number {
	const [dx, dy] = [x - patch.x, y - patch.y];
	const [cos, sin] = [Math.cos(patch.angle), Math.sin(patch.angle)];
	const along = (dx * cos + dy * sin) / patch.stretch;
	const across = -dx * sin + dy * cos;
	return Math.hypot(along, across) / patch.radius;
}

/** How deep a place on the map is inside a nebula: 1 in the middle, 0 at its edge and outside. */
export function nebulaDepth(nebula: Patch, x: number, y: number): number {
	const out = farIn(nebula, x, y);
	return out >= 1 ? 0 : (1 - out) ** 0.7;
}

/** The kind of rocks in the zone at a place on the map, or null outside every zone. */
export const rocksAt = (x: number, y: number): AsteroidSetupId | null =>
	ROCK_ZONES.find((zone) => farIn(zone, x, y) < 1)?.rocks ?? null;

const mix = (a: LinearColor, b: LinearColor, t: number): LinearColor =>
	a.map((part, i) => part + (b[i] - part) * t) as LinearColor;
const scaled = (color: LinearColor, by: number): LinearColor =>
	color.map((part) => part * by) as LinearColor;

/**
 * A system's sky with the colors of the nebula it's in, stronger toward the nebula's middle. Outside
 * every nebula the sky is left as it is.
 */
export function skyAt(x: number, y: number, sky: SystemSky): SystemSky {
	const [nebula, depth] = MAP_NEBULAE.map((one) => [one, nebulaDepth(one, x, y)] as const).sort(
		(a, b) => b[1] - a[1]
	)[0];
	if (!sky.nebula || depth <= 0) return sky;
	const t = Math.min(1, 0.45 + depth * 0.6);
	const { cloud, accent, core } = sky.nebula;
	return {
		...sky,
		nebula: {
			...sky.nebula,
			brightness: sky.nebula.brightness * (0.85 + depth * 0.4),
			cloud: mix(cloud, scaled(nebula.color, 0.03), t),
			accent: mix(accent, scaled(nebula.accent, 0.03), t),
			core: mix(core, scaled(mix(nebula.color, nebula.accent, 0.35), 0.11), t)
		}
	};
}
