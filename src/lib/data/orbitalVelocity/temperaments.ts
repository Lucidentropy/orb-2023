import { hashText } from '$lib/orbitalVelocity/random';
import type { FactionId, ShipClass, ShipGroupId } from '$lib/types/orbitalVelocity';
import { FACTIONS } from './factions';
import { SHIP_GROUPS } from './traffic';

export const SKILL = {
	/** How far a pilot's skill strays from the usual either way, unless their ship's class says. */
	varies: 0.08
};

/**
 * How well the pilot of a ship nobody is playing flies: a multiplier on how quickly it speeds up
 * and turns, from its faction's drill and its own luck. The same ship always gets the same pilot.
 */
export function pilotSkill(id: string, ship: ShipClass, faction?: FactionId | null): number {
	const drill = faction ? FACTIONS[faction].law.skill : 1;
	const luck = (hashText(`skill:${id}`) % 2001) / 1000 - 1;
	return drill * (1 + luck * (ship.skillVaries ?? SKILL.varies));
}

/** How a ship that nobody is playing takes to a fight, like the AI types of EV's `düde`. */
export type TemperamentId = 'warship' | 'raider' | 'trader' | 'hauler' | 'civilian';

export interface Temperament {
	id: TemperamentId;
	/** The chance that it joins in when a ship of its own faction close by is attacked. */
	joins: number;
	/** The chance that, once provoked, it runs for it with its turrets firing rather than turning to fight. */
	runs: number;
	/** The share of its hull left when it stops fighting and runs. 0 never runs. */
	breaks: number;
	/** Seconds it keeps after a target that stays out of its reach before giving up. */
	patience: number;
	/** How much more than the usual it puts up with being hit before it fires back. */
	temper: number;
}

export const TEMPERAMENTS: Record<TemperamentId, Temperament> = {
	warship: { id: 'warship', joins: 1, runs: 0, breaks: 0, patience: 30, temper: 1.3 },
	raider: { id: 'raider', joins: 1, runs: 0, breaks: 0.2, patience: 22, temper: 0.6 },
	trader: { id: 'trader', joins: 0.3, runs: 0.6, breaks: 0.45, patience: 12, temper: 1.4 },
	hauler: { id: 'hauler', joins: 0, runs: 1, breaks: 1, patience: 8, temper: 2 },
	civilian: { id: 'civilian', joins: 0.05, runs: 0.9, breaks: 0.6, patience: 8, temper: 1.5 }
};

/** The temperament of the ships in each traffic group, strongest first where a ship is in several. */
const BY_GROUP: [TemperamentId, ShipGroupId[]][] = [
	['warship', ['military-patrols', 'capital-fleets']],
	['raider', ['attack-raiders']],
	['hauler', ['traders-heavy']],
	['trader', ['traders-light', 'miners', 'smugglers']],
	['civilian', ['passengers', 'explorers', 'port-services']]
];

/** Goes by its traffic groups, or by its guns and cargo for ships that aren't in any. */
export function temperamentOf(ship: ShipClass, faction?: FactionId | null): Temperament {
	if ((faction ?? ship.faction) === 'pirates') return TEMPERAMENTS.raider;
	if (ship.escortOf) return TEMPERAMENTS.warship;
	const grouped = BY_GROUP.find(([, groups]) =>
		groups.some((id) => ship.id in SHIP_GROUPS[id].ships)
	);
	if (grouped) return TEMPERAMENTS[grouped[0]];
	const { guns, turrets, cargo } = ship.specs;
	if (turrets >= 16) return TEMPERAMENTS.warship;
	if (cargo >= 300) return TEMPERAMENTS.hauler;
	if (guns + turrets >= 4 && cargo <= 160) return TEMPERAMENTS.warship;
	if (ship.stats.length < 75 && guns >= 2 && cargo <= 10) return TEMPERAMENTS.warship;
	return cargo >= 40 ? TEMPERAMENTS.trader : TEMPERAMENTS.civilian;
}
