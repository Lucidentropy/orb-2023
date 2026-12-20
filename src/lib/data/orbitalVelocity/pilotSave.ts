import type { PilotSave, SavedShip, ShipStats } from '$lib/types/orbitalVelocity';
import { isObject } from './lookTuning';
import { isShipClass, SHIPS, STARTING_SHIP } from './ships';
import { findSystem, STARTING_SYSTEM } from './systems';

export const NEW_PILOT: PilotSave = {
	system: STARTING_SYSTEM.id,
	landed: null,
	ship: { shipClass: STARTING_SHIP, stats: {} }
};

/** Reads a saved pilot. Anything missing, or no longer in the game, goes back to how pilots start. */
export function readPilotSave(value: unknown): PilotSave {
	if (!isObject(value)) return NEW_PILOT;
	const system = findSystem(value.system) ?? STARTING_SYSTEM;
	const port = system.objects.find(({ id, landable }) => landable && id === value.landed);
	return { system: system.id, landed: port?.id ?? null, ship: readShip(value.ship) };
}

function readShip(value: unknown): SavedShip {
	if (!isObject(value) || !isShipClass(value.shipClass)) return NEW_PILOT.ship;
	const given = isObject(value.stats) ? value.stats : {};
	const stats: SavedShip['stats'] = {};
	for (const key of ['maxSpeed', 'acceleration', 'turnRate'] as const) {
		const stat = given[key];
		if (typeof stat === 'number' && Number.isFinite(stat) && stat > 0) stats[key] = stat;
	}
	return { shipClass: value.shipClass, stats };
}

/** What a pilot's ship weighs, in tons. */
export function massOf({ shipClass }: SavedShip): number {
	return SHIPS[shipClass].specs.mass;
}

/** What a pilot's ship can do: its class's stats, apart from those that are its own. */
export function statsOf({ shipClass, stats }: SavedShip): ShipStats {
	return { ...SHIPS[shipClass].stats, ...stats };
}
