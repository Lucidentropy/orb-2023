import { AFTERBURNER, toughnessOf } from '$lib/data/orbitalVelocity/outfits';
import type { SavedShip } from '$lib/types/orbitalVelocity';

/** Damage for each pixel per second that a collision changes the ship's speed by, past the first few. */
const BUMP_DAMAGE = 0.04;
const HARMLESS_BUMP = 50;

/** How much shield and hull a ship has left. */
export class Condition {
	shield = 0;
	health = 0;

	constructor(ship: SavedShip) {
		this.restore(ship);
	}

	restore(ship: SavedShip): void {
		const { shield, health } = toughnessOf(ship);
		Object.assign(this, { shield, health });
	}

	step(dt: number, ship: SavedShip): void {
		const { shield, health, shieldRecharge, healthRepair } = toughnessOf(ship);
		this.shield = Math.min(shield, this.shield + shieldRecharge * dt);
		this.health = Math.min(health, this.health + healthRepair * dt);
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
