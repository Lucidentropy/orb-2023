import { roundsFor } from '$lib/data/orbitalVelocity/ammo';
import type { MountedWeapon } from '$lib/data/orbitalVelocity/outfits';
import { rangeOf } from '$lib/data/orbitalVelocity/weapons';
import type { Weapon } from '$lib/types/orbitalVelocity';
import type { Shots } from './shots';

/** What a weapon is good for, which decides when a ship that flies itself fires it. */
export type WeaponUse =
	| 'defense'
	| 'mining'
	| 'repair'
	| 'tractor'
	| 'push'
	| 'beam'
	| 'rapid'
	| 'heavy'
	| 'scatter'
	| 'ion'
	| 'rocket'
	| 'missile'
	| 'torpedo'
	| 'bomb';

export function useOf(weapon: Weapon): WeaponUse {
	if (weapon.auto || weapon.turret?.intercepts) return 'defense';
	if ((weapon.rocks ?? 1) > 2 || weapon.turret?.targets === 'rocks') return 'mining';
	if (weapon.mends) return 'repair';
	if (weapon.tractor) return 'tractor';
	if (!weapon.damage.shield && !weapon.damage.hull) return 'push';
	if (weapon.guidance === 'bomb') return 'bomb';
	if (weapon.guidance === 'torpedo') return 'torpedo';
	if (weapon.guidance === 'missile') return 'missile';
	if (weapon.guidance === 'rocket') return 'rocket';
	if (weapon.type === 'emp' || weapon.stall) return 'ion';
	if (weapon.pellets) return 'scatter';
	if (weapon.guidance === 'beam') return 'beam';
	return weapon.reload <= 0.3 ? 'rapid' : 'heavy';
}

/** What a ship can see of what it's shooting at. */
export interface Sighting {
	/** Pixels to the target's edge. */
	distance: number;
	/** The target's length, in pixels. */
	size: number;
	/** How fast the target moves next to the shooter, in pixels per second. */
	relative: number;
	/** Radians from the shooter's nose to the target, 0 to π. */
	off: number;
	/** How much of its shield the target has left, 0 to 1. */
	shield: number;
	/** In seconds, for the shooter's bursts. */
	time: number;
	/** Pixels from the target's middle to the edge of each other ship near it, which a blast there would catch. */
	crowd: number[];
}

/** Weapons that fire on the ship's own power, which runs low in a long fight. */
export const drawsPower = (weapon: Weapon): boolean =>
	!LAUNCHED.has(weapon.guidance) &&
	!weapon.auto &&
	(weapon.type === 'energy' || weapon.type === 'thermal' || weapon.type === 'emp');

const LAUNCHED = new Set(['rocket', 'missile', 'torpedo', 'bomb']);

/** Seconds of steady fire from every power weapon that a full charge holds, and refills in. */
const CHARGE = 2.5;
const REFILL = 10;
/** Seconds a ship sticks to holding back a weapon because others are too close to the blast. */
const DOUBT: [number, number] = [0.6, 1.4];

/** What a launch or a shot uses up: rounds from its magazine, or power. */
const powerOf = (weapon: Weapon) =>
	((weapon.damage.shield + weapon.damage.hull) / 2) *
	(weapon.pellets ?? 1) *
	(weapon.salvo?.count ?? 1);

/** Rapid fire comes in bursts at range: this many seconds on, out of every `BURST`. */
const BURST_ON = 1.6;
const BURST = 3;
/** Seconds to wait between missiles, and between torpedoes, on top of their reload. */
const MISSILE_GAP: [number, number] = [1.5, 4];
const TORPEDO_GAP: [number, number] = [4, 9];

/** Dropped weapons that last longer than this many seconds are mines, laid while the target is within `MINE_REACH` px. */
const MINE_LIFE = 20;
const MINE_REACH = 500;

const between = ([low, high]: [number, number]) => low + Math.random() * (high - low);

/**
 * Rounds in each launcher and the charge that energy, thermal and EMP weapons fire on. A launcher
 * carries more rounds on a longer ship, and the charge holds `CHARGE` seconds of steady fire from
 * every power weapon at once and refills in `REFILL`. Weapons that need neither never run out.
 */
export class Magazine {
	/** How ready each hardpoint was last time, to notice when it has fired. */
	private ready: number[] = [];
	private rounds: number[] = [];
	private full: number[] = [];
	private power: number;
	readonly capacity: number;
	private readonly refill: number;
	/** Hardpoints whose rounds ran out since `emptied` was last asked. */
	private spent: number[] = [];

	/**
	 * Counts rounds and power for `weapons`, on a ship `length` long. Left out, nothing runs out.
	 * `left` is the rounds each hardpoint starts with, by index, where null is full.
	 */
	constructor(
		private readonly weapons: MountedWeapon[] = [],
		private readonly length = 0,
		left: (number | null)[] = []
	) {
		let drain = 0;
		for (const { weapon } of weapons)
			if (drawsPower(weapon)) drain += powerOf(weapon) / Math.max(weapon.reload, 0.05);
		this.capacity = this.power = drain * CHARGE;
		this.refill = this.capacity / REFILL;
		this.restock(left);
	}

	/** Rounds left on each hardpoint, by index, with null for full or for weapons that need none. */
	get left(): (number | null)[] {
		return this.weapons.reduce<(number | null)[]>((all, { index }) => {
			const left = this.rounds[index];
			all[index] = left === undefined || left === this.full[index] ? null : left;
			return all;
		}, []);
	}

	/** How much power is left, 0 to 1, or 1 for ships that don't fire on power. */
	get charge(): number {
		return this.capacity ? this.power / this.capacity : 1;
	}

	/** Rounds left on a hardpoint and how many it holds, or null for a weapon that doesn't use them. */
	roundsOf(index: number): { left: number; most: number } | null {
		const left = this.rounds[index];
		return left === undefined ? null : { left, most: this.full[index] };
	}

	/** Whether a weapon still has something to fire. */
	loaded({ index, weapon }: MountedWeapon): boolean {
		if (this.rounds[index] !== undefined) return this.rounds[index] > 0;
		return !this.capacity || !drawsPower(weapon) || this.power >= powerOf(weapon);
	}

	/** The launchers that ran out since the last time. */
	emptied(): number[] {
		const spent = this.spent;
		this.spent = [];
		return spent;
	}

	/** Fills the power, and the magazines to `left` (by index, null for full), or all the way. */
	restock(left: (number | null)[] = []): void {
		this.rounds = [];
		this.full = [];
		for (const { index, weapon } of this.weapons) {
			const full = roundsFor(weapon, this.length);
			if (full === null) continue;
			this.full[index] = full;
			this.rounds[index] = Math.max(0, Math.min(full, left[index] ?? full));
		}
		this.power = this.capacity;
	}

	/** Notices what fired since last time and uses up its rounds or power. Returns the hardpoints that fired. */
	watch(shots: Shots, weapons: MountedWeapon[], dt: number): number[] {
		this.power = Math.min(this.capacity, this.power + this.refill * dt);
		const fired: number[] = [];
		for (const { index, weapon } of weapons) {
			const ready = shots.readyOf(index, weapon);
			if (ready < (this.ready[index] ?? 1)) {
				fired.push(index);
				if (this.rounds[index] !== undefined) {
					this.rounds[index] = Math.max(0, this.rounds[index] - 1);
					if (!this.rounds[index]) this.spent.push(index);
				} else if (drawsPower(weapon)) this.power = Math.max(0, this.power - powerOf(weapon));
			}
			this.ready[index] = ready;
		}
		return fired;
	}
}

/**
 * When a ship that flies itself fires each of its weapons. Rapid guns fire in bursts at range and
 * all the time up close, slow guns wait for a good shot, missiles are spaced out, torpedoes wait
 * for a target they can follow, bombs are dropped on whatever is behind, and ion guns stop once
 * the shield is down.
 */
export class WeaponSense {
	/** When each hardpoint may fire again, in seconds, on top of its reload. */
	private holds: number[] = [];
	/** Where in a burst it started, so that ships don't all fire together. */
	private readonly offset = Math.random() * BURST;
	private readonly magazine: Magazine;

	/** When each blast weapon may next think about who else is near the target. */
	private cleared: number[] = [];

	/** Counts rounds and power for `weapons`, on a ship `length` long. Left out, nothing runs out. */
	constructor(weapons: MountedWeapon[] = [], length = 0) {
		this.magazine = new Magazine(weapons, length);
	}

	/** How much power is left, 0 to 1, or 1 for ships that don't fire on power. */
	get charge(): number {
		return this.magazine.charge;
	}

	/** Whether a weapon still has something to fire. */
	loaded(mounted: MountedWeapon): boolean {
		return this.magazine.loaded(mounted);
	}

	/** The launchers that ran out since the last time. */
	emptied(): number[] {
		return this.magazine.emptied();
	}

	/** Notices what fired since last time, uses up its rounds or power, and spaces out launchers. */
	watch(shots: Shots, weapons: MountedWeapon[], time: number, dt: number): void {
		for (const index of this.magazine.watch(shots, weapons, dt)) {
			const use = useOf(weapons.find((mounted) => mounted.index === index)!.weapon);
			if (use === 'missile') this.holds[index] = time + between(MISSILE_GAP);
			if (use === 'torpedo') this.holds[index] = time + between(TORPEDO_GAP);
		}
	}

	/**
	 * Whether a blast at the target would catch ships it isn't fighting. The bigger the blast and
	 * the more ships near it, the likelier it holds back for a moment and waits for a clearer shot.
	 */
	private wary(index: number, weapon: Weapon, seen: Sighting): boolean {
		const blast = weapon.blast ?? 0;
		if (!blast || (this.cleared[index] ?? 0) > seen.time) return false;
		const caught = seen.crowd.filter((edge) => edge < blast * 1.25 + 20).length;
		if (!caught) return false;
		// Decided once for a moment, or it would roll again every frame and never fire.
		const doubts = Math.random() < Math.min(0.95, caught * (0.25 + blast / 250));
		(doubts ? this.holds : this.cleared)[index] = seen.time + between(DOUBT);
		return doubts;
	}

	/** Whether a weapon is worth firing at the target just now. */
	wants(mounted: MountedWeapon, seen: Sighting): boolean {
		const { index, weapon } = mounted;
		if ((this.holds[index] ?? 0) > seen.time || !this.loaded(mounted)) return false;
		if (useOf(weapon) !== 'defense' && this.wary(index, weapon, seen)) return false;
		const range = rangeOf(weapon);
		const share = seen.distance / range;
		const { seeker } = weapon;
		// A turret turns to the target by itself, wherever the nose points.
		const off = mounted.mount === 'gun' ? seen.off : 0;
		const follows =
			!seeker ||
			(seeker.ships && seen.size >= seeker.smallest && seen.size <= (seeker.largest ?? Infinity));
		switch (useOf(weapon)) {
			case 'defense':
				return true;
			case 'mining':
				return false;
			case 'repair':
				// Its turret only fires once it has found someone on its side to mend.
				return true;
			case 'tractor':
				return share < 0.95;
			case 'push':
				return share < 0.4;
			case 'beam':
			case 'heavy':
				return share < 0.9;
			case 'rapid':
				return share < 0.35 || (share < 0.85 && (seen.time + this.offset) % BURST < BURST_ON);
			case 'scatter':
				return share < 0.45;
			case 'ion':
				return share < 0.85 && seen.shield > 0.2;
			case 'rocket':
				return share < 0.35 || (share < 0.6 && seen.relative < 250);
			case 'missile':
				// Too close and it can't turn in time; one that can't follow the target is only fired straight at it.
				return follows ? share > 0.12 && share < 0.8 : share < 0.3 && off < 0.1;
			case 'torpedo': {
				// A turret leads a target its torpedo can't follow, so it tries from further off.
				if (!follows && mounted.mount !== 'gun') return share < 0.45 && seen.relative < 300;
				if (!follows) return share < 0.25 && off < 0.06 && seen.relative < 150;
				if (weapon.type === 'emp') return share < 0.7 && seen.shield > 0.5;
				return share > 0.15 && share < 0.7 && (seen.shield < 0.5 || seen.size > 150);
			}
			case 'bomb':
				// Mines wait a long while, so they're laid wherever the target is about.
				if (weapon.life > MINE_LIFE) return seen.distance < MINE_REACH;
				// Bombs drift off behind, so they're for whatever is following close.
				return seen.distance < (weapon.blast ?? 60) * 1.5 + 60 && seen.off > 2;
		}
	}
}
