import type { SavedShip, ShipClassId, SystemObject } from '$lib/types/orbitalVelocity';
import { fuelCapacityOf, JUMP_FUEL } from './outfits';
import { isDerelict } from './projects';
import { isNomad, NOMAD } from './shipCareers';
import { SHIPS } from './ships';

/** What the lightest ships pay for a jump of fuel, how heavy they are, and how fast it goes up from there. */
const FUEL = { least: 50, mass: 20, rise: 0.7 };

/** Whether a place sells fuel. Nobody does at a station that's still being rebuilt. */
export function sellsFuel(place: SystemObject): boolean {
	if (!place.landable || place.gateway || isDerelict(place)) return false;
	const { fuel = 'auto', quiet, waystation } = place;
	return fuel === 'auto' ? !quiet || !!waystation : fuel === 'yes';
}

/** What a port charges for a jump of fuel, by how heavy the ship is. Passenger pilots don't pay, and nomads pay a share. */
export function fuelPrice(id: ShipClassId): number {
	const { career, specs } = SHIPS[id];
	if (career === 'passengers') return 0;
	const price =
		Math.round((FUEL.least * Math.max(1, specs.mass / FUEL.mass) ** FUEL.rise) / 10) * 10;
	return isNomad(id) ? Math.round(price * NOMAD.pays) : price;
}

/**
 * Fills a ship's tanks as far as the credits go, and up to one jump for nothing, so that nobody is
 * stuck at a port. `gratis` fills them for free.
 */
export function refuelOf(
	ship: SavedShip,
	credits: number,
	gratis = false
): { fuel: number; cost: number; full: boolean } {
	const most = fuelCapacityOf(ship);
	const now = Math.min(most, ship.fuel ?? most);
	const price = gratis ? 0 : fuelPrice(ship.shipClass);
	const whole = Math.ceil(((most - now) * price) / JUMP_FUEL);
	if (whole <= credits) return { fuel: most, cost: whole, full: true };
	const bought = Math.floor((Math.max(0, credits) * JUMP_FUEL) / price);
	const cost = Math.ceil((bought * price) / JUMP_FUEL);
	return { fuel: Math.max(now + bought, Math.min(most, JUMP_FUEL)), cost, full: false };
}
