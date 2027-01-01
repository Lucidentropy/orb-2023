import type {
	GasClouds,
	GasId,
	LinearColor,
	NebulaWeather,
	StarSystem
} from '$lib/types/orbitalVelocity';
import { DARK_NEBULA, MAP_NEBULAE, nebulaDepth, regionOf } from './regions';
import { sectorGasOf } from './sectorGas';

export const GAS_CLOUDS = {
	/** Square pixels of the thickest gas that come to a ton. */
	tonArea: 50_000,
	/** How far past the hull a ship without a scoop clears the gas, in pixels. */
	wake: 30,
	/** Seconds until gas that was cleared is back. */
	returns: 190,
	/** How deep in a nebula the first clouds are, and the xenon. */
	shallow: 0.12,
	deep: 0.55,
	/** From what amount of gas on ships lose sight of each other in it, and how far they see at most. */
	hides: 0.6,
	sight: 1000
};

/** What the weather inside a nebula does, in pixels and seconds, with what it takes as shares of the ship's own. */
export const NEBULA_WEATHER = {
	storm: {
		static: 0.5,
		/** Pixels from which ships see each other, where there's as much gas as can be. */
		sight: 850,
		flashes: [0.5, 2.2] as [number, number],
		/** Seconds from the end of one bolt to the warning of the next if they came one by one. Clusters keep that average. */
		strikes: [1.5, 3.5] as [number, number],
		warning: 1.7,
		/** Seconds that a bolt takes from one side of the view to the other. */
		cross: 0.42,
		/** How close to a ship it hits, and the share of bolts aimed to. The rest pass this many lengths further out. */
		radius: 40,
		hits: 0.5,
		misses: [0.5, 1.4] as [number, number],
		/** The odds of one to four bolts close together, and the seconds between them. */
		clusters: [0.45, 0.25, 0.18, 0.12],
		apart: [0.8, 1.9] as [number, number],
		/** How often the next one in a cluster goes nearly the same way, and how many of a cluster can hit. */
		again: 0.3,
		most: 2,
		shield: 0.3,
		hull: 0.08,
		/** It never takes the last of the hull. */
		spares: 0.15
	},
	murk: { static: 0.9, sight: 520, flashes: [4, 9] as [number, number] },
	gale: {
		static: 0.35,
		sight: 1000,
		flashes: [2, 6] as [number, number],
		/** The share of the ship's acceleration it pushes with, in a lull and in a gust. */
		push: [0.15, 0.6] as [number, number]
	}
};

/** What a lightning rod puts in the hold for a hit, and the seconds until it does so again. */
export const LIGHTNING_ROD = { good: 'fusedplasma', tons: 1, rest: 20 } as const;

/** How much the colors of a nebula change from place to place, where there's as much gas as can be. */
export const NEBULA_HUES = {
	/** How many of the largest patches there are across, and the pixels across a small one. */
	large: 4,
	small: 1900,
	/** Degrees that the hue turns either way, and how much paler or richer, and darker or brighter, it gets. */
	hue: 38,
	rich: 0.55,
	bright: 0.28,
	/** How much the brightest patches glow from within. */
	glow: 0.6,
	/** The share of all that in dark gas. */
	muted: 0.5
};

export const NEBULA_NOTES: Record<NebulaWeather, { name: string; arrival: string; about: string }> =
	{
		storm: {
			name: 'Lightning',
			arrival:
				'We’re inside the nebula, Captain. When the gas glows and crackles in a line across us, get off that line',
			about:
				'The gas glows and crackles along a line, then lightning rips through there. Get off the line or it takes some of your shield, or a bit of hull if the shield is down.'
		},
		murk: {
			name: 'Dark gas',
			arrival:
				'We’re inside the nebula, Captain. Radar is mostly static, and ships can hide in this',
			about:
				'The gas is too thick to see through and the radar is mostly static. What you clear stays clear for a while.'
		},
		gale: {
			name: 'Currents',
			arrival:
				'We’re inside the nebula, Captain. The gas is moving fast, and it’s taking us with it',
			about:
				'The gas streams past in gusts and pushes your ship along. Fly with it or correct for it.'
		}
	};

/** Systems that lie inside a nebula, by ID. Nobody lives in them. */
export const INSIDE_NEBULAE: Record<
	string,
	{ nebula: string; weather: NebulaWeather; amount: number }
> = {
	edge45: { nebula: 'bruise', weather: 'storm', amount: 1 },
	edge58: { nebula: 'smoke', weather: 'murk', amount: 0.9 },
	edge22: { nebula: 'veil', weather: 'storm', amount: 0.85 },
	edge36: { nebula: 'shoals', weather: 'gale', amount: 0.9 },
	edge37: { nebula: 'pelican', weather: 'storm', amount: 0.9 },
	edge28: { nebula: 'helix', weather: 'gale', amount: 1 },
	edge94: { nebula: 'witch-head', weather: 'gale', amount: 0.8 },
	edge78: { nebula: 'rosette', weather: 'storm', amount: 1 },
	edge113: { nebula: 'coalsack', weather: 'murk', amount: 1 }
};

const DARK: { color: LinearColor; accent: LinearColor } = {
	color: [0.2, 0.24, 0.42],
	accent: [0.3, 0.16, 0.14]
};

export const isNebula = (id: unknown): id is string =>
	id === 'coalsack' || MAP_NEBULAE.some((nebula) => nebula.id === id);

export const isNebulaWeather = (value: unknown): value is NebulaWeather =>
	typeof value === 'string' && Object.hasOwn(NEBULA_NOTES, value);

/** Gas in the colors of a nebula on the map, drifting about in clouds or all around with weather in it. */
export function cloudsLike(
	nebulaId: string,
	weather: NebulaWeather | null,
	{
		depth = 0.5,
		seed = 1,
		amount = weather ? 1 : 0.15 + 0.4 * depth
	}: { depth?: number; seed?: number; amount?: number } = {}
): GasClouds {
	const { color, accent } = MAP_NEBULAE.find(({ id }) => id === nebulaId) ?? DARK;
	const gas: GasId = weather ? 'plasma' : depth > GAS_CLOUDS.deep ? 'xenon' : 'hydrogen';
	return { seed, amount, color, accent, gas, weather };
}

/** Everything that goes on in the gas at the same time. */
export const weathersOf = ({ weather, more }: GasClouds): NebulaWeather[] =>
	[weather, more].filter((one) => !!one);

export const hasWeather = (clouds: GasClouds | null, weather: NebulaWeather): boolean =>
	clouds?.weather === weather || clouds?.more === weather;

/** How much of a system clouds fill when there's this much gas in it. */
export const coverOf = (amount: number): number => 0.4 + 0.6 * amount;

/** How far ships see each other through the gas, in pixels, or Infinity where there's too little to hide in. */
export function sightThrough(clouds: GasClouds | null): number {
	if (!clouds || clouds.amount < GAS_CLOUDS.hides) return Infinity;
	const sights = weathersOf(clouds).map((weather) => NEBULA_WEATHER[weather].sight);
	return Math.min(GAS_CLOUDS.sight, ...sights) / clouds.amount;
}

/** The gas drifting about in a system, if it has any: its own, or that of the nebula it's in on the map. */
export function cloudsOf({ id, map, clouds, sky }: StarSystem): GasClouds | null {
	if (clouds !== undefined) return clouds;
	const inside = INSIDE_NEBULAE[id];
	if (inside) {
		const { nebula, weather, amount } = inside;
		return cloudsLike(nebula, weather, { seed: sky.seed, amount });
	}
	const sector = sectorGasOf(id);
	if (sector) return sector;
	if (!regionOf(id)) return null;
	const [nebula, depth] = MAP_NEBULAE.map(
		(patch) => [patch.id, nebulaDepth(patch, map.x, map.y)] as const
	).reduce((a, b) => (b[1] > a[1] ? b : a));
	return depth < GAS_CLOUDS.shallow ? null : cloudsLike(nebula, null, { depth, seed: sky.seed });
}

/** The name of the nebula a system is inside of, for those with weather. */
export function nebulaAround(systemId: string): string | null {
	const inside = INSIDE_NEBULAE[systemId];
	if (!inside) return null;
	return MAP_NEBULAE.find(({ id }) => id === inside.nebula)?.name ?? DARK_NEBULA.name;
}

/** The most static that the gas in dissonant space puts on the radar, as that's hard enough to get out of. */
const SECTOR_STATIC = 0.5;

/** Static the gas around a system puts on the radar, 0 to 1. */
export function nebulaStatic(system: StarSystem): number {
	const clouds = cloudsOf(system);
	if (!clouds) return 0;
	const most = Math.max(0, ...weathersOf(clouds).map((one) => NEBULA_WEATHER[one].static));
	return Math.min(clouds.mix ? SECTOR_STATIC : 1, most * clouds.amount);
}
