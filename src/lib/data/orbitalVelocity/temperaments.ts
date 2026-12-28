import { hashText } from '$lib/orbitalVelocity/random';
import type {
	BehaviorClassId,
	FactionId,
	ShipClass,
	TemperamentId
} from '$lib/types/orbitalVelocity';
import { BEHAVIOR_CLASSES, behaviorOf } from './behaviorClasses';
import { FACTIONS } from './factions';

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

export function temperamentIn(id: BehaviorClassId): Temperament {
	const { temperament, fights } = BEHAVIOR_CLASSES[id];
	return { ...TEMPERAMENTS[temperament], ...fights };
}

export const temperamentOf = (
	ship: ShipClass,
	faction?: FactionId | null,
	id?: string
): Temperament => temperamentIn(behaviorOf(ship, faction, id));
