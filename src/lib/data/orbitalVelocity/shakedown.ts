import { hashText } from '$lib/orbitalVelocity/random';
import type { FactionId, ShipClassId, SizeClassId } from '$lib/types/orbitalVelocity';
import { bootyOf, type Booty } from './plunder';
import { contrabandIn } from './scanners';
import { SHIPS } from './ships';
import { sizeClassOf } from './sizeClasses';
import { temperamentOf } from './temperaments';

/** What ships with something to hide pay a patrol captain to forget it. */
export const SHAKEDOWN = {
	/** How close the patrol captain has to be to take it, in pixels. */
	reach: 1500,
	/** The share of civilian ships with a stash of contraband, how much of the hold it takes, and the most tons. */
	share: 1 / 6,
	hold: 0.1,
	mostTons: 20,
	/** Credits, by the size of the ship that pays. */
	pays: {
		small: 500,
		light: 800,
		medium: 1200,
		heavy: 1800,
		capital: 2500,
		supercapital: 2500
	} satisfies Record<SizeClassId, number>
};

export const shakedownPay = (shipClass: ShipClassId): number =>
	SHAKEDOWN.pays[sizeClassOf(SHIPS[shipClass]).id];

const isCivilian = (ship: string, shipClass: ShipClassId, faction?: FactionId | null): boolean =>
	faction !== 'pirates' &&
	!['warship', 'raider'].includes(temperamentOf(SHIPS[shipClass], faction, ship).id);

/** Whether a ship has a stash, if it's a civilian. The same ship always does or doesn't. */
export const hasStash = (ship: string): boolean =>
	(hashText(`stash:${ship}`) % 1000) / 1000 < SHAKEDOWN.share;

/**
 * The contraband aboard a ship by the law of whoever runs the system, or null: what it's carrying,
 * or a stash hidden apart from that, which only a scan finds. It follows from the ship alone.
 */
export function contrabandOf(
	ship: string,
	shipClass: ShipClassId,
	faction: FactionId | null | undefined,
	rules: FactionId | null | undefined
): Booty['cargo'] {
	const open = contrabandIn(bootyOf(ship, shipClass, faction).cargo, rules);
	const { cargo } = SHIPS[shipClass].specs;
	if (open || !cargo || !hasStash(ship) || !isCivilian(ship, shipClass, faction)) return open;
	const tons = Math.max(1, Math.min(SHAKEDOWN.mostTons, Math.round(cargo * SHAKEDOWN.hold)));
	return contrabandIn({ good: 'stims', tons }, rules);
}

/** What a ship would pay to have overlooked, or null. Pirates and warships never pay. */
export const hushedCargo = (
	ship: string,
	shipClass: ShipClassId,
	faction: FactionId | null | undefined,
	rules: FactionId | null | undefined
): Booty['cargo'] =>
	isCivilian(ship, shipClass, faction) ? contrabandOf(ship, shipClass, faction, rules) : null;
