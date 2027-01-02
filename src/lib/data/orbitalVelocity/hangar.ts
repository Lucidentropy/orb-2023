import type { PilotSave, SavedShip, StoredShip } from '$lib/types/orbitalVelocity';
import { passengersAboard, spaceShort } from './missions';
import { passengerRoomOf } from './outfits';
import { SHIPS } from './ships';
import { findSystem } from './systems';

/** How many ships a pilot can own, counting the one they fly. */
export const FLEET = { most: 5 };

/** The most characters in a ship's name. */
export const SHIP_NAME_MOST = 24;

/** A ship's name on one line, without control or invisible characters. Undefined if nothing is left. */
export function readShipName(value: unknown): string | undefined {
	if (typeof value !== 'string') return undefined;
	const plain = value.slice(0, 200).replace(/\s+/g, ' ').replace(/\p{C}/gu, '');
	return [...plain.trim()].slice(0, SHIP_NAME_MOST).join('').trim() || undefined;
}

/** What a ship is called: the name its pilot gave it, or its class. */
export const shipNameOf = ({ name, shipClass }: Pick<SavedShip, 'name' | 'shipClass'>): string =>
	name ?? SHIPS[shipClass].name;

/** The same ship under another name, or with none. */
export function renamed(ship: SavedShip, name: string | undefined): SavedShip {
	const next = { ...ship, name };
	if (!name) delete next.name;
	return next;
}

/** How many of a pilot's ships count toward the most they can own. */
export const fleetSize = ({ ship, hangar }: Pick<PilotSave, 'ship' | 'hangar'>): number =>
	[ship, ...hangar.map((stored) => stored.ship)].filter(({ notForSale }) => !notForSale).length;

export const fleetFull = (pilot: Pick<PilotSave, 'ship' | 'hangar'>): boolean =>
	fleetSize(pilot) >= FLEET.most;

/** Why a yard won't give anything for a ship, or null if it will. */
export const cantSell = (ship: SavedShip): string | null =>
	ship.notForSale
		? `No yard will take the ${shipNameOf(ship)}. Its papers still have somebody else’s name on them`
		: null;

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
	load: Pick<PilotSave, 'cargo' | 'missions' | 'spares' | 'escorts'> &
		Partial<Pick<PilotSave, 'fish'>>,
	ship: SavedShip
): string | null {
	const tons = spaceShort({ ...load, ship }, null, 0);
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
