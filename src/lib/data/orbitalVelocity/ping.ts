import { hashText } from '$lib/orbitalVelocity/random';
import type {
	Asteroid,
	GoodId,
	PingStats,
	SavedShip,
	ShipClassId
} from '$lib/types/orbitalVelocity';
import { effectsOf } from './outfits';
import { SHIPS } from './ships';

/** The radar ping: a wave any ship can send out to find out more about what's around it. */
export const PING = {
	/** How far a ping of strength 1 reaches, in pixels. */
	reach: 3000,
	/** Pixels a second a wave starts at, what it gains for each pixel out, and the most it gets to. */
	speed: { start: 170, gain: 0.7, most: 1100 },
	/** Seconds between two. */
	rest: 15,
	/** The mass in tons of a ship whose ping has strength 1, and the least and most a hull gives. */
	mass: 250,
	strengths: [0.4, 2] as [number, number],
	/** The share of its reach in which a ping of strength 1 or more finds cloaked ships. Weaker ones find them closer in still. */
	cloaked: 0.5,
	/** Seconds the scanners show what a ping read, that a cloaked ship stays in sight, and that ore stays marked. */
	reads: 20,
	reveals: 5,
	marks: 40,
	/** Seconds that ships go on looking for a pilot who cloaked on them. */
	search: 45
};

/** What a ping of a strength does, sent from a hull of a class with `power` added by outfits. */
function stats(shipClass: ShipClassId, power: number, rest: number, ore: boolean): PingStats {
	const [least, most] = PING.strengths;
	const hull = Math.cbrt(SHIPS[shipClass].specs.mass / PING.mass);
	const strength = Math.min(most, Math.max(least, hull)) * (1 + power);
	const reach = PING.reach * strength;
	return { strength, reach, finds: reach * PING.cloaked * Math.min(1, strength), rest, ore };
}

/** The ping of a pilot's ship, with what its outfits do to it. */
export function pingOf(ship: Pick<SavedShip, 'shipClass' | 'mounts' | 'outfits'>): PingStats {
	const { pingPower, pingRest, pingOre } = effectsOf(ship);
	return stats(ship.shipClass, pingPower, PING.rest * pingRest, pingOre);
}

/** The ping of a ship nobody is playing. */
export const npcPing = (shipClass: ShipClassId, ore: boolean): PingStats =>
	stats(shipClass, 0, PING.rest, ore);

/** What breaking a rock leaves for a ship with a scoop: how often, how often it's metals, and the most tons. */
const ROCK_YIELD = { chance: 0.45, metals: 0.25, most: 3 };

/** What's in a rock, if anything. It's always the same for the same rock, so a ping can find it first. */
export function lodeOf({ phase }: Pick<Asteroid, 'phase'>): { good: GoodId; tons: number } | null {
	const roll = (what: string) => (hashText(`${phase}:${what}`) % 10007) / 10007;
	if (roll('lode') >= ROCK_YIELD.chance) return null;
	return {
		good: roll('good') < ROCK_YIELD.metals ? 'metals' : 'ore',
		tons: 1 + Math.floor(roll('tons') * ROCK_YIELD.most)
	};
}
