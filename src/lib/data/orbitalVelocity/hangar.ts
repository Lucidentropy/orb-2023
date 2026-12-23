import type { PilotSave, SavedShip, StoredShip } from '$lib/types/orbitalVelocity';
import { cargoSpaceOf, heldTons, passengersAboard } from './missions';
import { passengerRoomOf } from './outfits';
import { findSystem } from './systems';

/** How many ships a pilot can own, counting the one they fly. */
export const FLEET = { most: 5 };

export const fleetFull = (hangar: StoredShip[]): boolean => hangar.length + 1 >= FLEET.most;

const nextId = (hangar: StoredShip[]): string => {
	let number = 1;
	while (hangar.some(({ id }) => id === `ship-${number}`)) number++;
	return `ship-${number}`;
};

/** A hangar with one more ship in it, left at a port. */
export const withStored = (
	hangar: StoredShip[],
	ship: SavedShip,
	at: Pick<StoredShip, 'system' | 'port'>
): StoredShip[] => [...hangar, { id: nextId(hangar), ship, system: at.system, port: at.port }];

/** A pilot's save once they've left the ship they fly at a port and taken another. */
export function afterSwap(
	save: PilotSave,
	next: SavedShip,
	at: Pick<StoredShip, 'system' | 'port'>,
	hangar = save.hangar
): PilotSave {
	// Ports fill the tanks, so a ship that's left at one is full when it's next flown.
	const left = { ...save.ship };
	delete left.fuel;
	return { ...save, ship: next, hangar: withStored(hangar, left, at) };
}

/** Why what a pilot has aboard can't go over to another ship, or null if it all fits. */
export function cantCarry(
	load: Pick<PilotSave, 'cargo' | 'missions' | 'spares'>,
	ship: SavedShip
): string | null {
	const tons = heldTons(load) - cargoSpaceOf({ ...load, ship });
	if (tons > 0) return `Its hold is ${tons} t too small for what you’re carrying`;
	const seats = passengersAboard(load) - passengerRoomOf(ship);
	if (seats > 0)
		return `It has ${seats} ${seats === 1 ? 'seat' : 'seats'} too few for your passengers`;
	return null;
}

/** The names of the port and the system a ship was left in. */
export function whereStored({ system, port }: StoredShip): { port: string; system: string } {
	const star = findSystem(system);
	return {
		port: star?.objects.find(({ id }) => id === port)?.name ?? port,
		system: star?.name ?? system
	};
}
