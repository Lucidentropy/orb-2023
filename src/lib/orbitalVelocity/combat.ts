import type {
	AilmentKind,
	DamageType,
	ShipPart,
	Weapon,
	WeaponEffect
} from '$lib/types/orbitalVelocity';
import { ENERGY } from './energy';
import { cool, heatEffects, heatIn, warm, type Heat } from './heat';
import { coolStrain, strainHit, type ShieldStrain } from './shieldStrain';

/**
 * The parts of a ship that hull damage wears down along with the hull. Internals are everything
 * else, the wiring and electronics, and unlike the rest they don't mend in flight.
 */
export const SHIP_PARTS = ['engines', 'steering', 'weapons', 'generator', 'internals'] as const;
export type { ShipPart };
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

/** Something a hit left a ship with: seconds until it starts to wear off, and how strong it is, 0 to 1. */
export interface Ailment {
	left: number;
	level: number;
}
export type Ailments = Partial<Record<AilmentKind, Ailment>>;

/** The share of its whole hull that acid eats each second, so big ships feel it as much as small ones. */
export const CORRODES = 0.006;
/** Fuel a holed tank loses each second, and the share of its thrust the ship loses with it. */
export const LEAKS = { fuel: 4, drive: 0.2 };
/** How much more a hit takes off a disrupted shield, as a share. */
export const DISRUPTED = 0.5;
/** Effects that only get to a ship where a hit reaches its hull. */
export const ON_HULL: AilmentKind[] = ['corrode', 'leak'];
/** The most a ship can be slowed, as a share of its speed. */
export const MOST_SLOW = 0.75;
/** The share of an ailment's strength that wears off each second, once its time is up. */
const WEARS_OFF = 1.4;
/** A ship of this many tons feels all of a tractor's hold. Heavier ones feel less, never under `LEAST_HOLD`. */
const HOLD_MASS = 60;
const LEAST_HOLD = 0.12;
/** How much of an effect, or of a hit's heat, reaches a ship through a shield that holds. */
export const SHIELDED = 0.5;

/** What a hit works on: how much shield and hull are left, and how long the shield is kept from recharging. */
export interface Toughness {
	shield: number;
	health: number;
	stalled: number;
	rest?: number;
	/** The full hull, which part damage and the breakup reserve are measured against. */
	hull: number;
	/** Hull damage taken since the hull ran out. Past `WRECK_RESERVE` of `hull`, the ship breaks up. */
	breach: number;
	parts: PartHealth;
	/** How hot each zone of its shield is, for ships whose shields wear in one place. */
	strain?: ShieldStrain;
	/** What hits have left it with for a while. */
	ailments: Ailments;
	/** Fire on its hull: seconds it has left, and the hull it takes off each second. */
	burning: { left: number; rate: number };
	heat: Heat;
	/** In tons, for how much of a tractor's hold it feels. */
	mass: number;
}

/** The parts of a weapon that decide what its hit does. */
export type HitWeapon = Pick<
	Weapon,
	| 'damage'
	| 'type'
	| 'stall'
	| 'bypass'
	| 'strain'
	| 'breach'
	| 'ricochet'
	| 'burn'
	| 'sparesWrecks'
	| 'effect'
	| 'heat'
>;

export type Resistance = Partial<Record<DamageType, number>>;

/** A hull at 0: no power, no shield and nobody flying it, so it can be boarded. */
export const isDerelict = ({ health }: Toughness) => health <= 0;

/** A derelict that has taken more than it can and is coming apart. */
export const isBreaking = (ship: Toughness) => ship.breach >= ship.hull * WRECK_RESERVE;

/** Takes damage off the hull, wearing down its parts, and past an empty hull off the reserve unless it `spares` that. */
function hurtHull(ship: Toughness, amount: number, spares = false): void {
	if (amount <= 0) return;
	const taken = Math.min(ship.health, amount);
	if (!spares) ship.breach += amount - taken;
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
	weapon: HitWeapon,
	share = 1,
	resist: Resistance = {},
	zone?: number
): 'shield' | 'hull' {
	const { damage, type, stall = 0, burn, effect, sparesWrecks } = weapon;
	const part = share * (1 - (resist[type] ?? 0));
	ship.stalled = Math.max(ship.stalled, stall * part);
	if (ship.rest !== undefined && part > 0) ship.rest = ENERGY.rest;
	const heats = heatIn(weapon) * part * (1 - ship.heat.resist);
	/** What only a hit on the hull itself does: it catches fire, and gets all of the weapon's heat and effect. */
	const bare = () => {
		warm(ship.heat, heats);
		if (burn && burn.seconds > 0) {
			const rate = (burn.hull * part) / burn.seconds;
			const still = ship.burning.left > 0 ? ship.burning.rate : 0;
			ship.burning = {
				left: Math.max(ship.burning.left, burn.seconds),
				rate: Math.max(still, rate)
			};
		}
		if (effect) afflict(ship, effect, part);
	};
	if (ship.shield <= 0) {
		hurtHull(ship, damage.hull * part, sparesWrecks);
		bare();
		return 'hull';
	}
	// A shot that glances off keeps most of its force.
	let onShield =
		damage.shield * part * (weapon.ricochet ?? 1) * (1 + DISRUPTED * ailing(ship).disrupted);
	let bleed = 0;
	if (ship.strain && zone !== undefined)
		({ drain: onShield, bleed } = strainHit(ship.strain, zone, onShield, weapon.strain));
	const through = onShield > ship.shield ? 1 - ship.shield / onShield : 0;
	ship.shield = Math.max(0, ship.shield - onShield);
	const holed = bleed * (weapon.breach ?? 1);
	const past = Math.max(through, holed, weapon.bypass ?? 0);
	hurtHull(ship, damage.hull * part * past, sparesWrecks);
	if (bleed) bare();
	else {
		warm(ship.heat, heats * SHIELDED);
		if (effect && !ON_HULL.includes(effect.kind))
			afflict(ship, effect, part * (effect.kind === 'disrupt' ? 1 : SHIELDED));
	}
	return bleed ? 'hull' : 'shield';
}

/** Leaves a ship with a weapon's effect, `share` of it. */
export function afflict(ship: Toughness, effect: WeaponEffect, share = 1): void {
	const { kind, seconds, strength = 1 } = effect;
	const had = ship.ailments[kind] ?? { left: 0, level: 0 };
	const most = kind === 'slow' ? MOST_SLOW : 1;
	if (seconds) {
		ship.ailments[kind] = {
			left: Math.max(had.left, seconds * share),
			level: Math.min(most, Math.max(had.level, strength))
		};
		return;
	}
	// A hold that each hit adds to, which a heavy ship shrugs most of off.
	const hold = Math.max(LEAST_HOLD, Math.min(1, Math.sqrt(HOLD_MASS / Math.max(ship.mass, 1))));
	ship.ailments[kind] = {
		left: had.left,
		level: Math.min(most, had.level + strength * share * hold)
	};
}

/** What a ship's ailments do to it just now. */
export function ailing({ ailments }: Pick<Toughness, 'ailments'>) {
	const level = (kind: AilmentKind) => ailments[kind]?.level ?? 0;
	return {
		/** The share of its thrust and top speed it has left. */
		drive: (1 - level('slow')) * (1 - LEAKS.drive * level('leak')),
		/** None of its weapons fire. */
		offline: level('emp') > 0.5,
		/** Held out of hyperspace. */
		grounded: level('interdict') > 0.5,
		/** How badly its instruments and aim are thrown off, 0 to 1. */
		scrambled: level('scramble'),
		/** How far gone its shield is, how badly its hull is being eaten, and how fast it leaks, 0 to 1. */
		disrupted: level('disrupt'),
		corroding: level('corrode'),
		leaking: level('leak')
	};
}

/** Wears a ship's ailments off, and has whatever is burning on its hull burn on. */
function wearOff(ship: Toughness, dt: number): void {
	// A derelict is spared, or the acid would break it up before anyone could board it.
	const { corroding } = ailing(ship);
	if (corroding && !isDerelict(ship)) hurtHull(ship, ship.hull * CORRODES * corroding * dt);
	for (const kind of Object.keys(ship.ailments) as AilmentKind[]) {
		const one = ship.ailments[kind]!;
		if (one.left > 0) one.left -= dt;
		else one.level -= Math.max(one.level, 0.25) * WEARS_OFF * dt;
		if (one.level <= 0.01) delete ship.ailments[kind];
	}
	if (ship.burning.left > 0) {
		const seconds = Math.min(dt, ship.burning.left);
		ship.burning.left -= seconds;
		hurtHull(ship, ship.burning.rate * seconds);
	}
}

/** What a hit that mends gives a ship with this much hull and length, or null for one that harms. */
export function mendsOf(
	{ mends, repairs }: Weapon,
	hull: number,
	length: number
): { shield: number; hull: number } | null {
	if (repairs) return { shield: 0, hull: repairs * hull * Math.min(1, Math.sqrt(100 / length)) };
	return mends ?? null;
}

/**
 * Mends a ship with one hit of a repair beam, `share` of it: its shield, its hull, and its parts
 * along with the hull. It puts out fires, washes off acid and seals leaks too. A derelict is past mending this way.
 */
export function mend(
	ship: Toughness,
	most: { shield: number; health: number },
	{ shield, hull }: { shield: number; hull: number },
	share = 1
): void {
	if (isDerelict(ship)) return;
	ship.shield = Math.min(most.shield, ship.shield + shield * share);
	ship.health += Math.max(0, Math.min(most.health - ship.health, hull * share));
	ship.burning.left = 0;
	for (const kind of ON_HULL) delete ship.ailments[kind];
	for (const part of SHIP_PARTS)
		if (part !== 'internals')
			ship.parts[part] = Math.min(1, ship.parts[part] + (hull * share) / (ship.hull || 1));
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
	wearOff(ship, dt);
	cool(ship.heat, dt);
	if (isDerelict(ship)) return;
	if (ship.strain) {
		ship.strain.full = most.shield;
		coolStrain(ship.strain, dt);
	}
	ship.stalled = Math.max(0, ship.stalled - dt);
	if (ship.rest) ship.rest = Math.max(0, ship.rest - dt);
	const recharge =
		most.shieldRecharge * partEffects(ship.parts).recharge * heatEffects(ship.heat).recharge;
	if (!ship.stalled && !ship.rest) ship.shield = Math.min(most.shield, ship.shield + recharge * dt);
	const mended = Math.min(most.health - ship.health, most.healthRepair * dt);
	if (mended <= 0) return;
	ship.health += mended;
	for (const part of SHIP_PARTS)
		if (part !== 'internals')
			ship.parts[part] = Math.min(1, ship.parts[part] + mended / (ship.hull || 1));
}
