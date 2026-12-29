import { hashText } from '$lib/orbitalVelocity/random';
import type { Capacity, PilotSave, ShipLook, ShipModel } from '$lib/types/orbitalVelocity';
import { STAGES } from './loads';
import { cargoSpaceOf, passengersAboard, spaceTaken } from './missions';
import { fuelCapacityOf, passengerRoomOf } from './outfits';
import { SHIPS } from './ships';

type Aboard = Pick<PilotSave, 'ship' | 'cargo' | 'missions' | 'spares' | 'escorts' | 'fish'>;

const AMOUNTS: Record<Capacity, (pilot: Aboard) => [aboard: number, room: number]> = {
	cargo: (pilot) => [spaceTaken(pilot), cargoSpaceOf(pilot)],
	passengers: (pilot) => [passengersAboard(pilot), passengerRoomOf(pilot.ship)],
	fuel: ({ ship }) => [ship.fuel ?? fuelCapacityOf(ship), fuelCapacityOf(ship)]
};

export function fullnessOf(pilot: Aboard): number | undefined {
	const { capacity } = SHIPS[pilot.ship.shipClass].model;
	if (!capacity) return undefined;
	const [aboard, room] = AMOUNTS[capacity.of](pilot);
	return aboard > 0 ? Math.min(STAGES, Math.ceil((aboard / (room || 1)) * STAGES - 1e-6)) : 0;
}

export const mixFor = (id: string): number => 1 + (hashText(id) % 999);

export function filledLook(
	look: ShipLook,
	{ capacity, details }: ShipModel,
	full: number,
	mix?: number
): ShipLook {
	if (!capacity) return look;
	const { min, max, step } = details[capacity.detail];
	const amount = min + Math.round(((max - min) * full) / STAGES / step) * step;
	return {
		...look,
		details: {
			...look.details,
			[capacity.detail]: amount,
			...(mix !== undefined && capacity.mix ? { [capacity.mix]: mix } : {})
		}
	};
}
