import type { ShipClass } from '$lib/types/orbitalVelocity';
import type { Toughness } from './combat';

/**
 * A fighter's shield, guns and afterburner share one bar of energy. It refills only while the ship
 * isn't shooting, boosting or being hit. Times are in seconds, and the rest are shares of a full bar,
 * except `shot`, the energy per point of damage.
 */
export const ENERGY = {
	shot: 0.25,
	boost: 0.12,
	reserve: 0.1,
	rest: 2.5,
	kill: 0.5,
	low: 0.1,
	ready: 0.5
};

export const sharesEnergy = ({ id, career }: Pick<ShipClass, 'id' | 'career'>): boolean =>
	career === 'fighter-pilot' || id === 'picket';

const fullBar = (ship: Toughness) => ship.strain?.full ?? 0;

export const energyShare = (ship: Toughness) => ship.shield / (fullBar(ship) || 1);

export function spendEnergy(ship: Toughness, amount: number): void {
	ship.shield = Math.max(0, ship.shield - amount);
	ship.rest = ENERGY.rest;
}

export function burnEnergy(ship: Toughness, dt: number, rate = 1): boolean {
	spendEnergy(ship, fullBar(ship) * ENERGY.boost * rate * dt);
	return canBurn(ship);
}

export const canBurn = (ship: Toughness) => energyShare(ship) > ENERGY.reserve;

export function rewardKill(ship: Toughness): void {
	if (ship.rest === undefined || ship.health <= 0) return;
	ship.shield = Math.min(fullBar(ship), ship.shield + fullBar(ship) * ENERGY.kill);
}
