import {
	AFTERBURNER,
	effectsOf,
	fuelCapacityOf,
	JUMP_FUEL,
	toughnessOf
} from '$lib/data/orbitalVelocity/outfits';
import { recover, takeHit } from '$lib/orbitalVelocity/combat';
import type { SavedShip, Weapon } from '$lib/types/orbitalVelocity';

/** Damage for each pixel per second that a collision changes the ship's speed by, past the first few. */
const BUMP_DAMAGE = 0.04;
const HARMLESS_BUMP = 50;

/** How much shield and hull a ship has left. */
export class Condition {
	shield = 0;
	health = 0;
	fuel = 0;
	/** Seconds that the shield is kept from recharging, after an ion or EMP hit. */
	stalled = 0;

	constructor(ship: SavedShip) {
		this.restore(ship);
		this.fuel = ship.fuel ?? fuelCapacityOf(ship);
	}

	restore(ship: SavedShip): void {
		const { shield, health } = toughnessOf(ship);
		Object.assign(this, { shield, health, stalled: 0 });
	}

	step(dt: number, ship: SavedShip): void {
		recover(this, toughnessOf(ship), dt);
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
	hit(weapon: Weapon, share: number, ship: SavedShip): 'shield' | 'hull' {
		return takeHit(this, weapon, share, effectsOf(ship).resist);
	}

	/** Takes damage off the shield first. The hull always keeps its last point, as ships can't be destroyed yet. */
	bump(change: number): void {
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
