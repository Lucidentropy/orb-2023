import { hashText, seededRandom } from '$lib/orbitalVelocity/random';
import type { FactionId, GoodId, OutfitId, ShipClassId, Spare } from '$lib/types/orbitalVelocity';
import { GOODS } from './goods';
import { fitRandom, npcFit } from './loadouts';
import { JUMP_FUEL, OUTFITS } from './outfits';
import { SHIPS } from './ships';
import { behaviorOf } from './behaviorClasses';
import { temperamentOf } from './temperaments';

/** What a boarded ship has aboard, like the booty flags of EV's `düde`. */
export const PLUNDER = {
	/** Credits aboard, as shares of the ship's price, and the most. */
	credits: [0.004, 0.02] as [number, number],
	mostCredits: 60_000,
	/** How full a hold is, as shares, for ships that carry freight and for the rest. */
	freight: [0.25, 0.8] as [number, number],
	other: [0, 0.25] as [number, number],
	/** The most tons in it, however big the ship is. */
	mostTons: 4000,
	/** Jumps of fuel left in its tanks. */
	fuel: [1, 3] as [number, number],
	/** The share of each of the pilot's magazines its stores fill. */
	rounds: [0.2, 0.5] as [number, number],
	/** The chance that a destroyed ship that isn't a freighter leaves some of its cargo drifting, and the share of it. */
	spills: 0.6,
	spilled: [0.2, 0.5] as [number, number],
	/** The most tons of it that a wreck spills or a ship hands over. */
	mostSpilled: 160,
	/** Tons a crate usually holds, and the most that fit in one. */
	crate: 20,
	largestCrate: 60,
	/** The most crates a load is split into, unless it takes more to hold it all. */
	mostCrates: 40,
	/** A freighter's wreck leaves a crate for each this many pixels of its length, up to the most. */
	debris: { every: 14, most: 36 },
	/** The chance that a weapon can still be taken off its mount, and that it's damaged when it is. */
	salvage: 0.5,
	damaged: 0.6,
	/** Pieces of equipment in its lockers, by tier, and the most one is worth as a share of the ship. */
	lockers: [1, 1, 2, 2, 3, 4, 5],
	dearest: 0.12,
	/** The most pieces a boarding party finds. */
	mostGear: 12,
	/** Standing lost with a lawful faction for plundering one of its ships. */
	standing: -3
};

/** Goods by how likely a hold is to have them: cheap freight mostly. */
const CARGO: GoodId[] = [
	'water',
	'ore',
	'ore',
	'food',
	'food',
	'textiles',
	'metals',
	'metals',
	'chemicals',
	'machinery',
	'electronics',
	'medical',
	'luxuries'
];
const SMUGGLED: GoodId[] = ['arms', 'stims'];
const PIRATE_CARGO: GoodId[] = ['arms', 'arms', 'stims', 'luxuries', 'electronics', 'medical'];

export interface Booty {
	credits: number;
	cargo: { good: GoodId; tons: number } | null;
	fuel: number;
	/** The share of each magazine it can refill. */
	rounds: number;
}

const within = (random: () => number, [low, high]: [number, number]) =>
	low + random() * (high - low);

/**
 * What a ship is carrying. It follows from the ship alone, so the game and the server agree on
 * it without the server ever seeing the fight.
 */
export function bootyOf(shipId: string, shipClass: ShipClassId, faction?: FactionId | null): Booty {
	const ship = SHIPS[shipClass];
	const random = seededRandom(hashText(`booty:${shipId}:${shipClass}`));
	const pirate = faction === 'pirates';
	const { id: temper } = temperamentOf(ship, faction, shipId);
	const hauls = temper === 'trader' || temper === 'hauler';
	const credits = Math.min(
		PLUNDER.mostCredits,
		Math.round((ship.specs.price * within(random, PLUNDER.credits)) / 10) * 10
	);
	const tons = Math.min(
		PLUNDER.mostTons,
		Math.floor(ship.specs.cargo * within(random, hauls ? PLUNDER.freight : PLUNDER.other))
	);
	const smuggles = behaviorOf(ship, faction, shipId) === 'smuggler';
	const list = smuggles ? SMUGGLED : pirate ? PIRATE_CARGO : CARGO;
	const good = list[Math.floor(random() * list.length)];
	const fuel = Math.round(within(random, PLUNDER.fuel)) * JUMP_FUEL;
	const rounds = ship.specs.guns + ship.specs.turrets >= 2 ? within(random, PLUNDER.rounds) : 0;
	return { credits, cargo: tons > 0 ? { good, tons } : null, fuel, rounds };
}

/** Equipment that can turn up in a locker. */
const LOOSE = Object.values(OUTFITS).filter(
	({ mount, onlyOn, needs, notSold, price }) =>
		mount !== 'heavy' && !onlyOn && !needs && !notSold && price > 0
);

/**
 * The equipment a boarded ship can be stripped of: those of its own weapons that will still come
 * off, and what's in its lockers. Like its booty, it follows from the ship alone.
 */
export function gearOf(
	shipId: string,
	shipClass: ShipClassId,
	faction?: FactionId | null
): Spare[] {
	const ship = SHIPS[shipClass];
	const random = seededRandom(hashText(`gear:${shipId}:${shipClass}`));
	const { mounts, editions } = npcFit(shipClass, fitRandom(shipId), faction ?? undefined);
	const weapons = mounts.flatMap((id, index): Spare[] => {
		const [comesOff, broken] = [random() < PLUNDER.salvage, random() < PLUNDER.damaged];
		if (!id || !comesOff || OUTFITS[id].mount === 'heavy' || OUTFITS[id].onlyOn) return [];
		if (id === 'tractor-turret-b') return [];
		const edition = broken ? 'damaged' : editions?.[index];
		return [edition ? { id, edition } : { id }];
	});
	const { lockers, dearest } = PLUNDER;
	const most = lockers[Math.max(0, Math.min(lockers.length, Math.round(ship.tier)) - 1)];
	const pool = LOOSE.filter(({ price }) => price <= Math.max(15_000, ship.specs.price * dearest));
	const loose = new Set<OutfitId>();
	for (let left = Math.floor(random() * (most + 1)); left > 0 && pool.length; left--)
		loose.add(pool[Math.floor(random() * pool.length)].id);
	return [...[...loose].map((id) => ({ id })), ...weapons].slice(0, PLUNDER.mostGear);
}

/** What a hold is carrying, in a few words. */
export const cargoLine = (cargo: Booty['cargo']) =>
	cargo ? `${cargo.tons} t of ${GOODS[cargo.good].name.toLowerCase()}` : 'An empty hold';

/** Splits a load into crates of about the same size, `wanted` of them where that's possible. */
export function cratesOf(tons: number, wanted = Math.ceil(tons / PLUNDER.crate)): number[] {
	if (tons <= 0) return [];
	const least = Math.ceil(tons / PLUNDER.largestCrate);
	const count = Math.min(tons, Math.max(least, Math.min(wanted, PLUNDER.mostCrates)));
	return Array.from({ length: count }, (_, i) => Math.floor((tons + i) / count));
}

/**
 * The crates a destroyed ship leaves behind. Ships that carry freight always leave some, and the
 * longer they are the more pieces it's in.
 */
export function spillOf(shipId: string, shipClass: ShipClassId, faction?: FactionId | null) {
	const { cargo } = bootyOf(shipId, shipClass, faction);
	if (!cargo) return null;
	const ship = SHIPS[shipClass];
	const { id: temper } = temperamentOf(ship, faction, shipId);
	const hauls = temper === 'trader' || temper === 'hauler';
	if (!hauls && Math.random() >= PLUNDER.spills) return null;
	const share = within(Math.random, PLUNDER.spilled);
	const tons = Math.max(1, Math.min(PLUNDER.mostSpilled, Math.round(cargo.tons * share)));
	const { every, most } = PLUNDER.debris;
	const pieces = hauls ? Math.min(most, Math.round(ship.stats.length / every)) : 0;
	return {
		good: cargo.good,
		crates: cratesOf(tons, Math.max(pieces, Math.ceil(tons / PLUNDER.crate)))
	};
}
