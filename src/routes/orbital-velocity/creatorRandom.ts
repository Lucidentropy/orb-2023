import { ASTEROID_SETUPS, rocksFrom } from '$lib/data/orbitalVelocity/asteroidSetups';
import { planetLook, SEED, type SurfaceType } from '$lib/data/orbitalVelocity/lookTuning';
import { MENU_SEEDS } from '$lib/data/orbitalVelocity/menuSeeds';
import { placePhenomenon, startingPhenomenon } from '$lib/data/orbitalVelocity/phenomena';
import { STARTING_SKY } from '$lib/data/orbitalVelocity/skyTuning';
import { PHENOMENON_SIZES } from '$lib/data/orbitalVelocity/spaceObjects';
import { OPEN_RINGS, randomSky } from '$lib/data/orbitalVelocity/systems/generate';
import { shiftColor } from '$lib/orbitalVelocity/colors';
import type { CreationSeed, SystemSeed } from '$lib/orbitalVelocity/creationSeed';
import {
	changedPhenomenon,
	changedPlanet,
	changedScenery,
	isRolledCode,
	phenomenonChanges,
	PLAIN_ORIGIN,
	planetChanges,
	ROLLS,
	sceneryChanges,
	unpackPhenomenon,
	unpackPlanet,
	unpackRolledPhenomenon,
	unpackRolledPlanet,
	unpackScenery,
	VERSION,
	type Origin,
	type Roll,
	type Scenery,
	type TunedPlanet
} from '$lib/orbitalVelocity/lookCode';
import { hashText, seededRandom } from '$lib/orbitalVelocity/random';
import { range } from '$lib/orbitalVelocity/randomLook';
import { freshLook, rolledLook, rolledPhenomenon } from '$lib/orbitalVelocity/rollLook';
import type {
	AsteroidField,
	AsteroidSetupId,
	Phenomenon,
	PhenomenonId,
	PhenomenonLook,
	Planet,
	PlanetLook,
	SystemLight
} from '$lib/types/orbitalVelocity';
import { STARTING_LIGHT } from './creatorView';
import { newMenuSeed, randomPlanet } from './menuPlanet';
import { randomProps } from './randomize';

const ROCKY = 0.6;
const ODD = 0.1;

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

export function phenomenonFor(look: PhenomenonLook): Phenomenon {
	const { radius } = PHENOMENON_SIZES[look.phenomenon];
	const placed = placePhenomenon('creator', { x: 0, y: 0, radius, look: structuredClone(look) });
	return { ...placed, radius };
}

const rollNumber = () => Math.floor(Math.random() * ROLLS);

/** What a Randomize button does to where a look came from. Pressing it again replaces its last roll. */
export function rollAgain(origin: Origin, kind: Roll[0]): { origin: Origin; roll: Roll } {
	const roll: Roll = [kind, rollNumber()];
	return {
		origin: { ...origin, rolls: [...origin.rolls.filter(([was]) => was !== kind), roll] },
		roll
	};
}

/** A planet with every setting picked by the seed. A few turn fast, or lean any way at all. */
function freshPlanet(seed: number, version: number): TunedPlanet {
	const look = freshLook(seed, version);
	const random = seededRandom(hashText(`${seed} turning`));
	const props = randomProps({ kind: 'planet' }, random);
	const axis: Planet['axis'] = [...props.axis];
	if (look.rings) axis[2] = Math.max(axis[2], OPEN_RINGS);
	const spin = random() < ODD ? Number(range(-Math.PI, Math.PI, random).toFixed(3)) : props.spin;
	return {
		look,
		spin,
		axis:
			random() < ODD
				? (axis.map(() => Number(range(-1, 1, random).toFixed(2))) as Planet['axis'])
				: axis
	};
}

export function planetFrom(seed: number, { version, fresh, rolls }: Origin): TunedPlanet {
	const start = fresh ? freshPlanet(seed, version) : settingsOf(planetFor(seed));
	const look = rolls.reduce((look, roll) => rolledLook(look, version, roll), start.look);
	return { ...start, look };
}

export function phenomenonFrom(
	phenomenon: PhenomenonId,
	seed: number,
	{ version, rolls }: Origin
): PhenomenonLook {
	const start = withSeed(startingPhenomenon(phenomenon), seed);
	return rolls.reduce((look, roll) => rolledPhenomenon(look, version, roll), start);
}

export function creationOf({
	phenomenon,
	seed,
	changes,
	packed
}: CreationSeed):
	| { look: PhenomenonLook; origin: Origin }
	| { tuned: TunedPlanet; origin: Origin }
	| null {
	const rolled = packed && isRolledCode(changes);
	const origin = PLAIN_ORIGIN;
	if (phenomenon) {
		if (rolled)
			return unpackRolledPhenomenon(changes, (origin) => phenomenonFrom(phenomenon, seed, origin));
		const start = phenomenonFrom(phenomenon, seed, origin);
		const look = (packed ? unpackPhenomenon : changedPhenomenon)(start, changes);
		return look && { look, origin };
	}
	if (rolled) {
		const made = unpackRolledPlanet(changes, (origin) => planetFrom(seed, origin));
		return made && { tuned: made.look, origin: made.origin };
	}
	const tuned = (packed ? unpackPlanet : changedPlanet)(planetFrom(seed, origin), changes);
	return tuned && { tuned, origin };
}

/** The standard form starts from a title screen planet, so it needs the number of one of the same type. */
export function plainSeedLike(seed: number, type: SurfaceType): number {
	while (planetFor(seed).surface.type !== type) seed = (seed + 1) % MENU_SEEDS;
	return seed;
}

export function standardSeed(wanted: CreationSeed): string | null {
	const made = creationOf(wanted);
	if (!made) return null;
	const { phenomenon, seed } = wanted;
	if ('look' in made) {
		const start = withSeed(startingPhenomenon(made.look.phenomenon), seed);
		return `${phenomenon}-${seed}.${phenomenonChanges(start, made.look, true)}`;
	}
	const { tuned } = made;
	const plain = plainSeedLike(seed, tuned.look.surface.type);
	return `${plain}.${planetChanges(settingsOf(planetFor(plain)), tuned, true)}`;
}

export const newPhenomenonSeed = () => Math.floor(range(SEED.min, SEED.max + 1));

function seedWith(fits: (look: PlanetLook) => boolean): number {
	for (;;) {
		const seed = newMenuSeed();
		if (fits(freshLook(seed, VERSION))) return seed;
	}
}

export const seedOf = (type: SurfaceType) =>
	seedWith(({ surface, features }) => surface.type === type && !features?.broken);

export const brokenSeed = () => seedWith(({ features }) => !!features?.broken);

export const newSeedOf = (kind: 'planet' | 'star') =>
	seedWith(({ surface }) => (surface.type === 'star') === (kind === 'star'));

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
