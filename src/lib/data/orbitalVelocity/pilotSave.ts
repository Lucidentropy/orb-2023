import type { PilotSave, SavedShip, ShipClassId, ShipStats } from '$lib/types/orbitalVelocity';
import { isObject } from './lookTuning';
import { effectsOf, fuelCapacityOf, readFit, stockFit } from './outfits';
import { flownStats, isShipClass, SHIPS, STARTING_SHIP } from './ships';
import { findSystem, STARTING_SYSTEM } from './systems';

/** A ship straight from the shipyard. */
export function newShip(shipClass: ShipClassId): SavedShip {
	return { shipClass, stats: {}, ...stockFit(shipClass) };
}

export const NEW_PILOT: PilotSave = {
	system: STARTING_SYSTEM.id,
	landed: null,
	ship: newShip(STARTING_SHIP)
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
	const fit = readFit(value.shipClass, value) ?? stockFit(value.shipClass);
	const ship: SavedShip = { shipClass: value.shipClass, stats, ...fit };
	const { fuel } = value;
	if (typeof fuel === 'number' && Number.isFinite(fuel))
		ship.fuel = Math.max(0, Math.min(fuelCapacityOf(ship), fuel));
	return ship;
}

/** What a pilot's ship can do: its class's stats, apart from those that are its own. */
export function statsOf(ship: SavedShip): ShipStats {
	const own = { ...SHIPS[ship.shipClass].stats, ...ship.stats };
	const { speed, acceleration, turning } = effectsOf(ship);
	return flownStats(SHIPS[ship.shipClass], {
		...own,
		maxSpeed: own.maxSpeed * (1 + speed),
		acceleration: own.acceleration * (1 + acceleration),
		turnRate: own.turnRate * (1 + turning)
	});
}
