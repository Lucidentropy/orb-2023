import type { DamageType, Weapon } from '$lib/types/orbitalVelocity';

/** What a hit works on: how much shield and hull are left, and how long the shield is kept from recharging. */
export interface Toughness {
	shield: number;
	health: number;
	stalled: number;
}

export type Resistance = Partial<Record<DamageType, number>>;

/**
 * Takes one hit off a ship. The shield takes it while there's any left, and what it can't stop goes
 * on to the hull as the same share of the weapon's hull damage. The hull always keeps its last
 * point, as ships can't be destroyed yet. `share` is how much of the weapon's damage arrived.
 * Returns which of the two the shot landed on.
 */
export function takeHit(
	ship: Toughness,
	{ damage, type, stall = 0 }: Pick<Weapon, 'damage' | 'type' | 'stall'>,
	share = 1,
	resist: Resistance = {}
): 'shield' | 'hull' {
	const part = share * (1 - (resist[type] ?? 0));
	ship.stalled = Math.max(ship.stalled, stall * part);
	if (ship.shield <= 0) {
		ship.health = Math.max(1, ship.health - damage.hull * part);
		return 'hull';
	}
	const onShield = damage.shield * part;
	const through = onShield > ship.shield ? 1 - ship.shield / onShield : 0;
	ship.shield = Math.max(0, ship.shield - onShield);
	ship.health = Math.max(1, ship.health - damage.hull * part * through);
	return 'shield';
}

/** Recharges a shield and mends a hull over `dt` seconds, unless something is keeping the shield down. */
export function recover(
	ship: Toughness,
	most: { shield: number; health: number; shieldRecharge: number; healthRepair: number },
	dt: number
): void {
	ship.stalled = Math.max(0, ship.stalled - dt);
	if (!ship.stalled) ship.shield = Math.min(most.shield, ship.shield + most.shieldRecharge * dt);
	ship.health = Math.min(most.health, ship.health + most.healthRepair * dt);
}
