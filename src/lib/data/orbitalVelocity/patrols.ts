import { hashText, seededRandom } from '$lib/orbitalVelocity/random';
import type { FactionId, GoodId, Mission, ShipClassId } from '$lib/types/orbitalVelocity';
import { GOOD_IDS } from './goods';
import type { Booty } from './plunder';
import { contrabandIn } from './scanners';
import { contrabandOf } from './shakedown';
import { SHIPS } from './ships';
import { temperamentOf } from './temperaments';

/** Missions to look through holds for a faction, in a ship it rents out. */
export const PATROL_WORK = {
	ship: 'truncheon' as ShipClassId,
	/** The share of boards that have one, where the faction bans any goods, and how many jumps away it can be. */
	offered: 0.5,
	reach: 2,
	/** The least traffic a system has to have, as `most` in its traffic. */
	traffic: 4,
	/** How many ships it takes at the most to find something. */
	searches: [3, 6] as [number, number],
	/** Pay with the rent taken off: a fee, and so much per jump and per ship. */
	fee: 1800,
	perJump: 1000,
	perSearch: 500,
	favor: 4,
	/** How full a smuggler's hold is, as shares. */
	hold: [0.1, 0.35] as [number, number]
};

/** Whether a ship is worth searching: anything but a lawful faction's warships. */
export const isSuspect = (shipClass: ShipClassId, faction?: FactionId | null): boolean =>
	temperamentOf(SHIPS[shipClass], faction).id !== 'warship';

/** The goods that whoever runs a system minds. Some lawful factions don't mind any. */
export const bannedBy = (rules: FactionId | null | undefined): GoodId[] =>
	GOOD_IDS.filter((good) => contrabandIn({ good, tons: 1 }, rules));

/** What a smuggler has hidden aboard that whoever runs the system minds. It follows from the ship alone. */
function hiddenIn(
	ship: string,
	shipClass: ShipClassId,
	rules: FactionId | null | undefined
): Booty['cargo'] {
	const random = seededRandom(hashText(`smuggled:${ship}`));
	const goods = bannedBy(rules);
	if (!goods.length) return null;
	const [low, high] = PATROL_WORK.hold;
	const share = low + random() * (high - low);
	const good = goods[Math.floor(random() * goods.length)];
	return { good, tons: Math.max(1, Math.round(SHIPS[shipClass].specs.cargo * share)) };
}

/**
 * The contraband a scan finds on a ship, or null. On a patrol, the ship that makes up the number of
 * searches is a smuggler whatever it is, so the game and the server agree on it.
 */
export function contrabandFound(
	patrol: Pick<Mission, 'patrol' | 'searched'> | null | undefined,
	ship: string,
	shipClass: ShipClassId,
	faction: FactionId | null | undefined,
	rules: FactionId | null | undefined
): Booty['cargo'] {
	const own = contrabandOf(ship, shipClass, faction, rules);
	if (own || !patrol?.patrol || !isSuspect(shipClass, faction)) return own;
	const before = patrol.searched ?? [];
	if (before.includes(ship) || before.length + 1 < patrol.patrol.searches) return null;
	return hiddenIn(ship, shipClass, rules);
}
