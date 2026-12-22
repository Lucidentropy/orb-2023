import {
	AFTERBURNER,
	effectsOf,
	fuelCapacityOf,
	JUMP_FUEL,
	massOf,
	toughnessOf
} from '$lib/data/orbitalVelocity/outfits';
import {
	isBreaking,
	isDerelict,
	mend,
	recover,
	takeHit,
	wholeParts,
	type Ailments,
	type PartHealth,
	type Toughness
} from '$lib/orbitalVelocity/combat';
import { freshStrain, type ShieldStrain } from '$lib/orbitalVelocity/shieldStrain';
import type { SavedShip, Weapon } from '$lib/types/orbitalVelocity';

/** Damage for each pixel per second that a collision changes the ship's speed by, past the first few. */
const BUMP_DAMAGE = 0.04;
const HARMLESS_BUMP = 50;

/** How much shield and hull a ship has left, and how well its parts work. */
export class Condition implements Toughness {
	shield = 0;
	health = 0;
	hull = 0;
	breach = 0;
	parts: PartHealth = wholeParts();
	strain: ShieldStrain = freshStrain(0);
	fuel = 0;
	/** Seconds that the shield is kept from recharging, after an ion or EMP hit. */
	stalled = 0;
	ailments: Ailments = {};
	burning = { left: 0, rate: 0 };
	mass = 1;

	constructor(ship: SavedShip) {
		this.restore(ship);
		this.fuel = ship.fuel ?? fuelCapacityOf(ship);
	}

	/** Puts everything back as new, apart from the `internals`, which only a port mends. */
	restore(ship: SavedShip, internals = 1): void {
		const { shield, health } = toughnessOf(ship);
		Object.assign(this, { shield, health, hull: health, stalled: 0, breach: 0 });
		Object.assign(this, { ailments: {}, burning: { left: 0, rate: 0 }, mass: massOf(ship) });
		this.parts = { ...wholeParts(), internals };
		this.strain = freshStrain(shield);
	}

	/** The hull is gone and the ship has no power. */
	get derelict(): boolean {
		return isDerelict(this);
	}

	get breaking(): boolean {
		return isBreaking(this);
	}

	step(dt: number, ship: SavedShip): void {
		const most = toughnessOf(ship);
		this.hull = most.health;
		this.mass = massOf(ship);
		recover(this, most, dt);
		this.fuel = Math.min(fuelCapacityOf(ship), this.fuel + effectsOf(ship).fuelRegen * dt);
	}

	/** Fills the tanks, as ports do. */
	refuel(ship: SavedShip): void {
		this.fuel = fuelCapacityOf(ship);
	}

	/** Burns a jump's fuel. Jumping on an empty tank is still allowed for now. */
	burnJump(): void {
		this.fuel = Math.max(0, this.fuel - JUMP_FUEL);
	}

	/** Takes a weapon's hit, less whatever the ship's outfits shrug off. Returns whether the shield or the hull took it. */
	hit(weapon: Weapon, share: number, ship: SavedShip, zone?: number): 'shield' | 'hull' {
		if (this.breaking) return 'hull';
		return takeHit(this, weapon, share, effectsOf(ship).resist, zone);
	}

	/** Takes one hit of a repair beam, `share` of it. */
	mend(weapon: Weapon, share: number, ship: SavedShip): void {
		if (weapon.mends) mend(this, toughnessOf(ship), weapon.mends, share);
	}

	/** Takes damage off the shield first. Rocks never take the hull's last point. */
	bump(change: number): void {
		if (this.derelict) return;
		const damage = Math.max(0, change - HARMLESS_BUMP) * BUMP_DAMAGE;
		const past = Math.max(0, damage - this.shield);
		this.shield = Math.max(0, this.shield - damage);
		this.health = Math.max(1, this.health - past);
	}
}

/** A short burst that has to recharge before the next. */
export class Afterburner {
	/** 0 to 1. It only lights when full. */
	charge = 1;
	burning = false;

	light(): void {
		if (this.charge === 1) this.burning = true;
	}

	stop(): void {
		this.burning = false;
	}

	step(dt: number): void {
		if (this.burning) {
			this.charge = Math.max(0, this.charge - dt / AFTERBURNER.seconds);
			if (!this.charge) this.burning = false;
		} else this.charge = Math.min(1, this.charge + dt / AFTERBURNER.recharge);
	}
}

/** Seconds Fade takes to go out, stays out, takes to come back, and needs before it can go again. */
const FADE_OUT = 0.35;
const FADE_HOLD = 2.5;
const FADE_IN = 0.9;
const FADE_REST = 6;
/** How much of the ship its own pilot still sees while it's faded. */
const FADED = 0.15;

/**
 * The ship fades out of sight for a moment, long enough for everyone after it to lose track of
 * it, and fades back in.
 */
export class Fade {
	/** Seconds since it started, or null while it isn't in use. */
	private since: number | null = null;
	private rest = 0;

	/** Starts it, unless it's in use or resting. Returns whether it did. */
	start(): boolean {
		if (this.since !== null || this.rest > 0) return false;
		this.since = 0;
		return true;
	}

	/** Brings the ship back into sight early. Returns whether it was hidden. */
	drop(): boolean {
		if (!this.hidden) return false;
		this.since = FADE_OUT + FADE_HOLD;
		return true;
	}

	/** Moves it on. Returns true once, at the moment the ship is out of sight. */
	step(dt: number): boolean {
		this.rest = Math.max(0, this.rest - dt);
		if (this.since === null) return false;
		const was = this.since;
		this.since += dt;
		if (this.since > FADE_OUT + FADE_HOLD + FADE_IN) {
			this.since = null;
			this.rest = FADE_REST;
			return false;
		}
		return was < FADE_OUT && this.since >= FADE_OUT;
	}

	/** Whether nobody else can see the ship just now. */
	get hidden(): boolean {
		return this.since !== null && this.since < FADE_OUT + FADE_HOLD;
	}

	/** How much of the ship shows, 0 to 1. */
	get shown(): number {
		const t = this.since;
		if (t === null) return 1;
		if (t < FADE_OUT) return 1 - (1 - FADED) * (t / FADE_OUT);
		if (t < FADE_OUT + FADE_HOLD) return FADED;
		return FADED + (1 - FADED) * Math.min(1, (t - FADE_OUT - FADE_HOLD) / FADE_IN);
	}

	/** Seconds before it can be used again, 0 when it's ready. */
	get resting(): number {
		return this.rest;
	}
}
