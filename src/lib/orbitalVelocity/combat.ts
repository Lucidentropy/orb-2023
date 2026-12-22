import type { DamageType, Weapon } from '$lib/types/orbitalVelocity';
import { coolStrain, strainHit, type ShieldStrain } from './shieldStrain';

/**
 * The parts of a ship that hull damage wears down along with the hull. Internals are everything
 * else, the wiring and electronics, and unlike the rest they don't mend in flight.
 */
export const SHIP_PARTS = ['engines', 'steering', 'weapons', 'generator', 'internals'] as const;
export type ShipPart = (typeof SHIP_PARTS)[number];
/** How well each part still works, 0 to 1. */
export type PartHealth = Record<ShipPart, number>;

export const PART_NAMES: Record<ShipPart, string> = {
	engines: 'Engines',
	steering: 'Steering',
	weapons: 'Weapons',
	generator: 'Shield generator',
	internals: 'Internals'
};

/** How much of the hull's share of damage each part takes, on average. */
const EXPOSURE: PartHealth = {
	engines: 1.25,
	steering: 0.9,
	weapons: 1.05,
	generator: 0.85,
	internals: 0.8
};

/** The share of its hull a derelict ship can still take before it breaks up. */
export const WRECK_RESERVE = 0.3;

export const wholeParts = (): PartHealth => ({
	engines: 1,
	steering: 1,
	weapons: 1,
	generator: 1,
	internals: 1
});

/** What a hit works on: how much shield and hull are left, and how long the shield is kept from recharging. */
export interface Toughness {
	shield: number;
	health: number;
	stalled: number;
	/** The full hull, which part damage and the breakup reserve are measured against. */
	hull: number;
	/** Hull damage taken since the hull ran out. Past `WRECK_RESERVE` of `hull`, the ship breaks up. */
	breach: number;
	parts: PartHealth;
	/** How hot each zone of its shield is, for ships whose shields wear in one place. */
	strain?: ShieldStrain;
}

export type Resistance = Partial<Record<DamageType, number>>;

/** A hull at 0: no power, no shield and nobody flying it, so it can be boarded. */
export const isDerelict = ({ health }: Toughness) => health <= 0;

/** A derelict that has taken more than it can and is coming apart. */
export const isBreaking = (ship: Toughness) => ship.breach >= ship.hull * WRECK_RESERVE;

/** Takes damage off the hull, wearing down its parts, and past an empty hull off the reserve. */
function hurtHull(ship: Toughness, amount: number): void {
	if (amount <= 0) return;
	const taken = Math.min(ship.health, amount);
	ship.breach += amount - taken;
	ship.health -= taken;
	const share = taken / (ship.hull || 1);
	for (const part of SHIP_PARTS)
		ship.parts[part] = Math.max(
			0,
			ship.parts[part] - share * EXPOSURE[part] * (0.35 + Math.random() * 1.3)
		);
	if (ship.health <= 0) for (const part of SHIP_PARTS) ship.parts[part] = 0;
}

/**
 * Takes one hit off a ship. The shield takes it while there's any left, and what it can't stop goes
 * on to the hull as the same share of the weapon's hull damage. `share` is how much of the weapon's
 * damage arrived. With the `zone` of the shield it hit, that zone heats up: a hot zone gives way
 * faster, and some hull damage gets through a broken one. Returns which of the two the shot landed
 * on, the hull for a broken zone.
 */
export function takeHit(
	ship: Toughness,
	{ damage, type, stall = 0 }: Pick<Weapon, 'damage' | 'type' | 'stall'>,
	share = 1,
	resist: Resistance = {},
	zone?: number
): 'shield' | 'hull' {
	const part = share * (1 - (resist[type] ?? 0));
	ship.stalled = Math.max(ship.stalled, stall * part);
	if (ship.shield <= 0) {
		hurtHull(ship, damage.hull * part);
		return 'hull';
	}
	let onShield = damage.shield * part;
	let bleed = 0;
	if (ship.strain && zone !== undefined)
		({ drain: onShield, bleed } = strainHit(ship.strain, zone, onShield));
	const through = onShield > ship.shield ? 1 - ship.shield / onShield : 0;
	ship.shield = Math.max(0, ship.shield - onShield);
	hurtHull(ship, damage.hull * part * Math.max(through, bleed));
	return bleed ? 'hull' : 'shield';
}

/** What worn parts do to a ship: shares of its thrust and top speed, turning, rate of fire and shield recharge. */
export function partEffects({ engines, steering, weapons, generator }: PartHealth) {
	return {
		drive: 0.3 + 0.7 * engines,
		turn: 0.4 + 0.6 * steering,
		reload: 1 / (0.35 + 0.65 * weapons),
		recharge: generator
	};
}

/**
 * Recharges a shield and mends a hull over `dt` seconds, unless something is keeping the shield
 * down. Parts other than the internals mend along with the hull. A derelict does neither.
 */
export function recover(
	ship: Toughness,
	most: { shield: number; health: number; shieldRecharge: number; healthRepair: number },
	dt: number
): void {
	if (isDerelict(ship)) return;
	if (ship.strain) {
		ship.strain.full = most.shield;
		coolStrain(ship.strain, dt);
	}
	ship.stalled = Math.max(0, ship.stalled - dt);
	const recharge = most.shieldRecharge * partEffects(ship.parts).recharge;
	if (!ship.stalled) ship.shield = Math.min(most.shield, ship.shield + recharge * dt);
	const mended = Math.min(most.health - ship.health, most.healthRepair * dt);
	if (mended <= 0) return;
	ship.health += mended;
	for (const part of SHIP_PARTS)
		if (part !== 'internals')
			ship.parts[part] = Math.min(1, ship.parts[part] + mended / (ship.hull || 1));
}
