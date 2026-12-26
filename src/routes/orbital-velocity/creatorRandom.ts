import { ASTEROID_SETUPS, rocksFrom } from '$lib/data/orbitalVelocity/asteroidSetups';
import { planetLook, SEED, type SurfaceType } from '$lib/data/orbitalVelocity/lookTuning';
import {
	PHENOMENA,
	placePhenomenon,
	startingPhenomenon
} from '$lib/data/orbitalVelocity/phenomena';
import { STARTING_SKY } from '$lib/data/orbitalVelocity/skyTuning';
import { PHENOMENON_SIZES } from '$lib/data/orbitalVelocity/spaceObjects';
import { randomSky } from '$lib/data/orbitalVelocity/systems/generate';
import { shiftColor } from '$lib/orbitalVelocity/colors';
import type { CreationSeed, SystemSeed } from '$lib/orbitalVelocity/creationSeed';
import {
	changedPhenomenon,
	changedPlanet,
	changedScenery,
	phenomenonChanges,
	planetChanges,
	sceneryChanges,
	unpackPhenomenon,
	unpackPlanet,
	unpackScenery,
	type Scenery,
	type TunedPlanet
} from '$lib/orbitalVelocity/lookCode';
import { seededRandom } from '$lib/orbitalVelocity/random';
import { randomNumbers, range } from '$lib/orbitalVelocity/randomLook';
import type {
	AsteroidField,
	AsteroidSetupId,
	LinearColor,
	Phenomenon,
	PhenomenonColors,
	PhenomenonLook,
	Planet,
	PlanetLook,
	SystemLight
} from '$lib/types/orbitalVelocity';
import { STARTING_LIGHT } from './creatorView';
import { newMenuSeed, randomPlanet } from './menuPlanet';

const ROCKY = 0.6;

export const planetFor = (seed: number): Planet => randomPlanet(seededRandom(seed));

export const settingsOf = (planet: Planet): TunedPlanet => ({
	look: planetLook(planet),
	spin: planet.spin,
	axis: [...planet.axis]
});

export const tunedPlanet = (seed: number, { look, spin, axis }: TunedPlanet): Planet =>
	Object.assign(planetFor(seed), structuredClone(look), { spin, axis: [...axis] });

export const withSeed = (look: PhenomenonLook, seed: number): PhenomenonLook => ({
	...look,
	settings: { ...look.settings, seed }
});

export const phenomenonFor = (look: PhenomenonLook): Phenomenon =>
	placePhenomenon('creator', {
		x: 0,
		y: 0,
		radius: PHENOMENON_SIZES[look.phenomenon].radius,
		look: structuredClone(look)
	});

export function creationOf({
	phenomenon,
	seed,
	changes,
	packed
}: CreationSeed): { look: PhenomenonLook } | { tuned: TunedPlanet } | null {
	if (phenomenon) {
		const start = withSeed(startingPhenomenon(phenomenon), seed);
		const look = (packed ? unpackPhenomenon : changedPhenomenon)(start, changes);
		return look && { look };
	}
	const start = settingsOf(planetFor(seed));
	const tuned = (packed ? unpackPlanet : changedPlanet)(start, changes);
	return tuned && { tuned };
}

export function standardSeed(wanted: CreationSeed): string | null {
	const made = creationOf(wanted);
	if (!made) return null;
	const { phenomenon, seed } = wanted;
	if ('look' in made) {
		const start = withSeed(startingPhenomenon(made.look.phenomenon), seed);
		return `${phenomenon}-${seed}.${phenomenonChanges(start, made.look, true)}`;
	}
	return `${seed}.${planetChanges(settingsOf(planetFor(seed)), made.tuned, true)}`;
}

export const newPhenomenonSeed = () => Math.floor(range(SEED.min, SEED.max + 1));

export function seedOf(type: SurfaceType, fits?: (planet: Planet) => boolean): number {
	for (;;) {
		const seed = newMenuSeed();
		const planet = planetFor(seed);
		if (planet.surface.type === type && (!fits || fits(planet))) return seed;
	}
}

export function newSeedOf(kind: 'planet' | 'star'): number {
	for (;;) {
		const seed = newMenuSeed();
		if ((planetFor(seed).surface.type === 'star') === (kind === 'star')) return seed;
	}
}

export function randomSurface(look: PlanetLook): PlanetLook {
	const { surface } = planetFor(seedOf(look.surface.type));
	return { ...look, surface: { ...surface, colors: look.surface.colors } } as PlanetLook;
}

export function randomEffects(look: PlanetLook): PlanetLook {
	const { atmosphere, rings, cities, moonlets, features } = planetFor(
		seedOf(look.surface.type, (planet) =>
			[planet.atmosphere, planet.rings, planet.moonlets, planet.features].some(Boolean)
		)
	);
	return { ...look, atmosphere, rings, cities, moonlets, features };
}

export function randomPhenomenonColors(look: PhenomenonLook): PhenomenonLook {
	const hue = range(0, 360);
	const saturation = range(-0.15, 0.2);
	const colors = Object.entries(startingPhenomenon(look.phenomenon).colors) as [
		keyof PhenomenonColors,
		LinearColor
	][];
	return {
		...look,
		colors: Object.fromEntries(
			colors.map(([key, color]) => [
				key,
				shiftColor(color, {
					hue: hue + range(-25, 25),
					saturation: saturation + range(-0.05, 0.05),
					lightness: range(0.85, 1.15)
				})
			])
		) as unknown as PhenomenonColors
	};
}

export function randomPhenomenonEffects(look: PhenomenonLook): PhenomenonLook {
	const numbers = PHENOMENA[look.phenomenon].controls;
	const { settings } = startingPhenomenon(look.phenomenon);
	return {
		...look,
		settings: {
			...settings,
			...randomNumbers({ numbers, colors: {} }, settings),
			seed: look.settings.seed
		}
	};
}

export const randomLight = (light: SystemLight, random = Math.random): SystemLight => ({
	...light,
	color: shiftColor([1, 0.6, 0.6], {
		hue: range(0, 360, random),
		saturation: 0,
		lightness: range(0.95, 1.1, random)
	}),
	strength: Number(range(0.7, 1.6, random).toFixed(2)),
	angle: range(0, Math.PI * 2, random)
});

export function randomRocks(random = Math.random): AsteroidField {
	const setups = Object.keys(ASTEROID_SETUPS) as AsteroidSetupId[];
	const setup = setups[Math.floor(random() * setups.length)];
	return {
		seed: Math.floor(range(SEED.min, SEED.max + 1, random)),
		...rocksFrom(setup, 'many')
	};
}

export function sceneryFor(seed: number): Scenery {
	if (!seed) return { sky: STARTING_SKY, light: STARTING_LIGHT, rocks: null };
	const random = seededRandom(seed);
	return {
		sky: randomSky(random),
		light: randomLight(STARTING_LIGHT, random),
		rocks: random() < ROCKY ? randomRocks(random) : null
	};
}

export function sceneryOf({ seed, changes, packed }: SystemSeed): Scenery | null {
	return (packed ? unpackScenery : changedScenery)(sceneryFor(seed), changes);
}

export function standardSystemSeed(wanted: SystemSeed): string | null {
	const made = sceneryOf(wanted);
	return made && `${wanted.seed}.${sceneryChanges(sceneryFor(wanted.seed), made, true)}`;
}
