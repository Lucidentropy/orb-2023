import { hashText } from '$lib/orbitalVelocity/random';
import type { FactionId, OutfitId, ShipClassId } from '$lib/types/orbitalVelocity';
import { FACTIONS } from './factions';
import { GOODS, isContraband } from './goods';
import { LAW } from './law';
import type { Booty } from './plunder';
import { SHIPS } from './ships';
import { temperamentOf } from './temperaments';

/** The share of pirates that carry a cargo scanner. */
const PIRATE_SCANNERS = 0.35;

/** Where a ship falls among those that may carry a scanner, 0 to 1. The same ship always gets the same. */
export const scannerLuck = (id: string) => (hashText(`scan:${id}`) % 100) / 100;

/**
 * The scanner on a ship nobody is playing, or null: contraband scanners on some of the lawful
 * factions' warships, cargo scanners on some pirates.
 */
export function npcScanner(
	id: string,
	shipClass: ShipClassId,
	faction?: FactionId | null
): OutfitId | null {
	if (!faction) return null;
	if (faction === 'pirates') return scannerLuck(id) < PIRATE_SCANNERS ? 'cargo-scanner' : null;
	const patrols = temperamentOf(SHIPS[shipClass], faction).id === 'warship';
	return patrols && scannerLuck(id) < LAW.scans ? 'contraband-scanner' : null;
}

/**
 * What's illegal in a ship's hold by the law of whoever runs the system, or null. Where nobody
 * lawful does, it's whatever any lawful faction minds.
 */
export function contrabandIn(
	cargo: Booty['cargo'],
	rules: FactionId | null | undefined
): Booty['cargo'] {
	if (!cargo) return null;
	const lawful = !!rules && rules !== 'pirates' && rules in FACTIONS;
	const illegal = lawful ? isContraband(cargo.good, rules) : !!GOODS[cargo.good].illegal?.length;
	return illegal ? cargo : null;
}
