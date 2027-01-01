import {
	AFTERBURNER,
	effectsOf,
	fuelCapacityOf,
	heatSpecsOf,
	JUMP_FUEL,
	massOf,
	toughnessOf
} from '$lib/data/orbitalVelocity/outfits';
import {
	afflict,
	ailing,
	isBreaking,
	isDerelict,
	LEAKS,
	mend,
	mendsOf,
	recover,
	SHIP_PARTS,
	takeHit,
	wholeParts,
	WRECK_RESERVE,
	type Ailments,
	type PartHealth,
	type Toughness
} from '$lib/orbitalVelocity/combat';
import { burnEnergy, canBurn, rewardKill, sharesEnergy } from '$lib/orbitalVelocity/energy';
import { coldHeat, flushHeat, warm, type Heat } from '$lib/orbitalVelocity/heat';
import { freshStrain, type ShieldStrain } from '$lib/orbitalVelocity/shieldStrain';
import { FLAGSHIP, isNomad, NOMAD } from '$lib/data/orbitalVelocity/shipCareers';
import { SHIPS } from '$lib/data/orbitalVelocity/ships';
import { scoopRate } from '$lib/data/orbitalVelocity/stars';
import type { AilmentKind, SandboxCondition, SavedShip, Weapon } from '$lib/types/orbitalVelocity';

/** Damage for each pixel per second that a collision changes the ship's speed by, past the first few. */
const BUMP_DAMAGE = 0.04;
const HARMLESS_BUMP = 50;
/** Fuel the jump drive gathers each second by itself with less than a jump's worth left, so that nobody is stranded. */
const TRICKLE = 0.5;
/** Seconds a coolant flush takes to be ready again. */
export const FLUSH_REST = 40;
const SET_ON_FIRE = 0.02;

/** How much shield and hull a ship has left, and how well its parts work. */
export class Condition implements Toughness {
	shield = 0;
	health = 0;
	hull = 0;
	breach = 0;
	/** Hull damage past what it took to break the ship up, from the last hit and any that land while it does. */
	overkill = 0;
	parts: PartHealth = wholeParts();
	strain: ShieldStrain = freshStrain(0);
	fuel = 0;
	/** Seconds that the shield is kept from recharging, after an ion or EMP hit. */
	stalled = 0;
	rest?: number;
	ailments: Ailments = {};
	burning = { left: 0, rate: 0 };
	heat: Heat;
	/** Seconds until a coolant flush is ready. */
	flushRest = 0;
	/** The most shield it can have while it drains. */
	private ebb = Infinity;
	mass = 1;
	/** What the crew adds, as shares. */
	crew = { shields: 0, hull: 0, armor: 0, cooling: 0, fuel: 0, afterburner: 0 };

	constructor(ship: SavedShip) {
		this.heat = coldHeat(heatSpecsOf(ship));
		this.restore(ship);
		this.fuel = ship.fuel ?? fuelCapacityOf(ship);
	}

	/** Puts everything back as new, apart from the `internals`, which only a port mends. */
	restore(ship: SavedShip, internals = 1): void {
		const { shield, health } = toughnessOf(ship);
		Object.assign(this, { shield, health, hull: health, stalled: 0, breach: 0, overkill: 0 });
		Object.assign(this, { ailments: {}, burning: { left: 0, rate: 0 }, mass: massOf(ship) });
		this.parts = { ...wholeParts(), internals };
		this.strain = freshStrain(shield);
		this.rest = sharesEnergy(SHIPS[ship.shipClass]) ? 0 : undefined;
		this.heat = coldHeat(heatSpecsOf(ship));
		this.flushRest = 0;
		this.ebb = Infinity;
	}

	/** The hull is gone and the ship has no power. */
	get derelict(): boolean {
		return isDerelict(this);
	}

	get breaking(): boolean {
		return isBreaking(this);
	}

	/**
	 * Moves it on by `dt` seconds, with this much `sunshine` for a scoop to work with. In dissonant
	 * space the shield loses a share of what's full each second, its `drain`, and nothing brings any back.
	 * A ship that's `led` has a fleet captain close by.
	 */
	step(
		dt: number,
		ship: SavedShip,
		sunshine = 0,
		{ drain = 0, gathers = 0, led = false }: { drain?: number; gathers?: number; led?: boolean } = {}
	): void {
		const { crew } = this;
		const most = toughnessOf(ship);
		most.shieldRecharge *= 1 + crew.shields;
		if (led) most.shieldRecharge += most.shield * FLAGSHIP.shield;
		most.healthRepair += (most.health * crew.hull) / 60;
		this.hull = most.health;
		this.mass = massOf(ship);
		Object.assign(this.heat, heatSpecsOf(ship));
		this.heat.cooling *= 1 + crew.cooling;
		this.flushRest = Math.max(0, this.flushRest - dt);
		recover(this, most, dt);
		this.shield = Math.min(this.shield, this.ebb);
		if (drain) this.shield = Math.max(0, this.shield - most.shield * drain * dt);
		this.ebb = drain ? this.shield : Infinity;
		const scooped = effectsOf(ship).fuelRegen * scoopRate(sunshine);
		const leaked = LEAKS.fuel * ailing(this).leaking;
		const refills = isNomad(ship.shipClass) ? NOMAD.fuel : 0;
		const gathered = scooped + gathers + refills + (this.canJump ? 0 : TRICKLE);
		this.fuel = Math.max(0, Math.min(fuelCapacityOf(ship), this.fuel + (gathered - leaked) * dt));
	}

	/** Fills the tanks, as ports do. */
	refuel(ship: SavedShip): void {
		this.fuel = fuelCapacityOf(ship);
	}

	/** Whether there's enough fuel for a jump. */
	get canJump(): boolean {
		return this.fuel >= JUMP_FUEL;
	}

	/** Burns a jump's fuel. */
	burnJump(systems = 1): void {
		this.fuel = Math.max(0, this.fuel - systems * JUMP_FUEL * (1 - this.crew.fuel));
	}

	get canBoost(): boolean {
		return this.rest === undefined ? this.fuel >= 1 : canBurn(this);
	}

	rewardKill(): void {
		rewardKill(this);
	}

	/** Burns fuel for `dt` seconds of afterburner, or a fighter's energy, and heats the ship. Returns whether there's any left. */
	burnAfterburner(dt: number): boolean {
		const { heat } = this;
		if (heat.now < heat.base * AFTERBURNER.hottest) warm(heat, heat.base * AFTERBURNER.heat * dt);
		const rate = 1 - this.crew.afterburner;
		if (this.rest !== undefined) return burnEnergy(this, dt, rate);
		this.fuel = Math.max(0, this.fuel - AFTERBURNER.fuel * rate * dt);
		return this.fuel > 0;
	}

	/** Vents `share` of the heat, unless the coolant isn't back yet. Returns whether it did. */
	flush(share: number): boolean {
		if (this.flushRest > 0) return false;
		flushHeat(this.heat, share);
		this.flushRest = FLUSH_REST;
		return true;
	}

	set(
		{ shield, hull, fuel, heat, parts, ailments, fire }: SandboxCondition,
		ship: SavedShip
	): void {
		const most = toughnessOf(ship);
		if (shield !== undefined) this.shield = most.shield * shield;
		if (hull !== undefined) {
			this.health = most.health * hull;
			if (!hull) for (const part of SHIP_PARTS) this.parts[part] = 0;
		}
		if (fuel !== undefined) this.fuel = fuelCapacityOf(ship) * fuel;
		if (heat !== undefined) {
			Object.assign(this.heat, { now: 0, over: false });
			warm(this.heat, this.heat.room * heat);
		}
		Object.assign(this.parts, parts);
		for (const [kind, seconds] of Object.entries(ailments ?? {}) as [AilmentKind, number][]) {
			delete this.ailments[kind];
			if (seconds) afflict(this, { kind, seconds });
		}
		if (fire !== undefined)
			this.burning = { left: fire, rate: fire ? most.health * SET_ON_FIRE : 0 };
	}

	/** Breaks the ship up at once, whatever it had left. */
	destroy(): void {
		Object.assign(this, { shield: 0, health: 0, breach: this.hull * WRECK_RESERVE });
		for (const part of SHIP_PARTS) this.parts[part] = 0;
	}

	/** Takes a weapon's hit, less whatever the ship's outfits shrug off. Returns whether the shield or the hull took it. */
	hit(weapon: Weapon, share: number, ship: SavedShip, zone?: number): 'shield' | 'hull' {
		const { resist } = effectsOf(ship);
		const felt = share * (1 - this.crew.armor);
		if (this.breaking) {
			this.overkill += weapon.damage.hull * felt * (1 - (resist[weapon.type] ?? 0));
			return 'hull';
		}
		const on = takeHit(this, weapon, felt, resist, zone);
		if (this.breaking) this.overkill = this.breach - this.hull * WRECK_RESERVE;
		return on;
	}

	/** Takes one hit of a repair beam, `share` of it. */
	mend(weapon: Weapon, share: number, ship: SavedShip): void {
		const most = toughnessOf(ship);
		const mends = mendsOf(weapon, most.health, SHIPS[ship.shipClass].stats.length);
		if (mends) mend(this, most, mends, share);
	}

	/** Takes damage off the shield first. Rocks never take the hull's last point. */
	bump(change: number): void {
		if (this.derelict) return;
		const damage = Math.max(0, change - HARMLESS_BUMP) * BUMP_DAMAGE;
		const past = Math.max(0, damage - this.shield);
		this.shield = Math.max(0, this.shield - damage);
		this.health = Math.max(1, this.health - past);
	}

	/** Takes this much damage off the shield first. The ship breaks up when that's all its hull had left. */
	strike(damage: number): void {
		if (this.derelict) return;
		const past = Math.max(0, damage - this.shield);
		this.shield = Math.max(0, this.shield - damage);
		this.health = Math.max(0, this.health - past);
		if (!this.health) this.destroy();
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
