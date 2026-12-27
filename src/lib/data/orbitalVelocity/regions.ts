import type {
	FactionId,
	LinearColor,
	MapNebula,
	MapRegion,
	StarSystem,
	SystemSky
} from '$lib/types/orbitalVelocity';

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
		systems: [
			'home',
			'ashfall',
			'sol',
			'tidewrack',
			'quillon',
			'ember',
			'lantern',
			'crown'
		]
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
		systems: ['hallamgate', 'rivet', 'slagheap', 'boltwell', 'foundry', 'tally', 'washer']
	},
	{
		id: 'cordon',
		name: 'The Cordon',
		description:
			'Navy space. Patrols on every lane, a cruiser around every planet and a form for everything. Very safe, very boring.',
		kind: 'military',
		color: [0.5, 0.62, 1],
		faction: 'blue',
		systems: ['gatehouse', 'bastion', 'muster', 'redoubt', 'parade', 'sentry', 'quartermaster']
	},
	{
		id: 'gutter',
		name: 'The Gutter',
		description:
			'Nobody runs it and nowhere will let you land. Pirate gangs drift between the systems looking for someone to rob, and they don’t wait to be asked.',
		kind: 'lawless',
		color: [0.85, 0.08, 0.12],
		faction: 'pirates',
		hostile: { ambush: 0.06 },
		systems: ['skint', 'gutter', 'knuckle', 'sorrow', 'redeye', 'blackwater', 'lastcall']
	},
	{
		id: 'shoals',
		name: 'The Far Shoals',
		description:
			'Thin traffic, thick asteroid fields and a lot of systems nobody has bothered to name properly.',
		kind: 'frontier',
		color: [0.1, 0.85, 0.7],
		faction: 'red',
		systems: [
			'shoal',
			'driftwood',
			'saltmarsh',
			'lowtide',
			'longquiet',
			'cinderlight',
			'gull',
			'farthing',
			'edge'
		]
	}
];

/** Clouds of gas on the map. They cover several systems each, and the systems inside them share their colors. */
export const MAP_NEBULAE: MapNebula[] = [
	{
		id: 'smoke',
		name: 'The Smoke',
		x: -440,
		y: -10,
		radius: 200,
		stretch: 1.3,
		angle: 0.5,
		seed: 41,
		color: [1, 0.36, 0.08],
		accent: [0.5, 0.2, 0.06]
	},
	{
		id: 'veil',
		name: 'The Veil',
		x: 30,
		y: -370,
		radius: 210,
		stretch: 1.5,
		angle: 0.1,
		seed: 7,
		color: [0.32, 0.5, 1],
		accent: [0.75, 0.8, 1]
	},
	{
		id: 'bruise',
		name: 'The Bruise',
		x: 540,
		y: 110,
		radius: 220,
		stretch: 1.25,
		angle: -0.7,
		seed: 93,
		color: [0.9, 0.06, 0.25],
		accent: [0.5, 0.05, 0.75]
	},
	{
		id: 'shoals',
		name: 'Shoal Nebula',
		x: -20,
		y: 430,
		radius: 250,
		stretch: 1.6,
		angle: 0.25,
		seed: 58,
		color: [0.05, 0.8, 0.65],
		accent: [0.15, 0.4, 1]
	}
];

export function regionOf(systemId: string): MapRegion | null {
	return REGIONS.find(({ systems }) => systems.includes(systemId)) ?? null;
}

/** Whether pirates come to a system. In the region where new pilots start, few do. */
export const isRaided = (systemId: string): boolean =>
	regionOf(systemId)?.raided?.includes(systemId) ?? true;

/** Who runs a system: its own faction, or else its region's. */
export const factionOf = (system: StarSystem): FactionId | null =>
	system.faction ?? regionOf(system.id)?.faction ?? null;

/** How deep a place on the map is inside a nebula: 1 in the middle, 0 at its edge and outside. */
export function nebulaDepth(nebula: MapNebula, x: number, y: number): number {
	const [dx, dy] = [x - nebula.x, y - nebula.y];
	const [cos, sin] = [Math.cos(nebula.angle), Math.sin(nebula.angle)];
	const along = (dx * cos + dy * sin) / nebula.stretch;
	const across = -dx * sin + dy * cos;
	const out = Math.hypot(along, across) / nebula.radius;
	return out >= 1 ? 0 : (1 - out) ** 0.7;
}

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
