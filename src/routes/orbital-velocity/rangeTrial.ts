import { AILMENTS } from '$lib/data/orbitalVelocity/ailments';
import type { MountedWeapon } from '$lib/data/orbitalVelocity/outfits';
import { SHIPS } from '$lib/data/orbitalVelocity/ships';
import { ailing, partEffects } from '$lib/orbitalVelocity/combat';
import { heatEffects, heatShare, warmByFiring } from '$lib/orbitalVelocity/heat';
import type {
	AilmentKind,
	SavedShip,
	ShipClass,
	ShipClassId,
	Weapon
} from '$lib/types/orbitalVelocity';
import { Magazine } from './npcWeapons';
import { Condition } from './shipCondition';
import type { Shots } from './shots';

/** Seconds a target that's out of hull stays before there's a new one. */
const PAUSE = 1.5;
/** Seconds before the first shot, so the full and cold meters can be seen. */
const HOLD = 0.7;
/** The longest that a weapon should take to finish its target if nothing misses, in seconds. */
const LONGEST = 20;
const STEP = 1 / 60;
/** A weapon with less than this share of its shield damage on hulls is only made to take shields down. */
const BARELY = 0.15;
/** From these shares on, a meter shows red, as on the flight instruments. */
const LOW = 0.25;
const HIGH = 0.85;

/** One line under a ship on the range. */
export interface RangeMeter {
	label: string;
	/** 0 to 1. */
	share: number;
	text: string;
	color: string;
	alarm: boolean;
}

/** A ship as its class comes, without anything that has been added to it. */
const bare = (shipClass: ShipClassId): SavedShip => ({
	shipClass,
	stats: {},
	mounts: [],
	outfits: []
});

/**
 * A ship with one weapon firing at another one, by the rules a fight in the game goes by: `Condition`
 * for both, and `Magazine` for the rounds and power.
 */
export class RangeTrial {
	private shooter: SavedShip;
	private mark: SavedShip | null;
	own!: Condition;
	foe: Condition | null = null;
	magazine!: Magazine;
	/** Seconds since it was over, or null while it isn't. */
	private over: number | null = null;
	/** Seconds left before it may fire. */
	private hold = HOLD;

	constructor(
		shooter: ShipClassId,
		private mounted: MountedWeapon,
		target: ShipClassId | null
	) {
		this.shooter = bare(shooter);
		this.mark = target && bare(target);
		this.reset();
	}

	/** Starts over with a cool ship, full magazines and an unharmed target. */
	reset(): void {
		const { shooter, mark, mounted } = this;
		this.own = new Condition(shooter);
		this.foe = mark && new Condition(mark);
		this.magazine = new Magazine(
			[mounted],
			SHIPS[shooter.shipClass].stats.length,
			[],
			true,
			this.own.rest === undefined ? null : this.own
		);
		// It only notices a shot by the weapon having been ready before it.
		this.magazine.watch({ readyOf: () => 1 }, [mounted], 0);
		this.over = null;
		this.hold = HOLD;
	}

	/** Whether the weapon is done with the target: it's out of hull, or out of shield for one that only takes those down. */
	get finished(): boolean {
		const { foe } = this;
		return !!foe && (foe.derelict || (strips(this.mounted.weapon) && foe.shield <= 0));
	}

	/** Whether the trigger is held. */
	get firing(): boolean {
		return this.over === null && this.hold <= 0;
	}

	/** Whether the weapon has rounds or power for a shot. */
	loaded = (mounted: MountedWeapon): boolean => this.magazine.loaded(mounted);

	/** How many times as long as usual the weapon takes to reload, for how hot the ship is. */
	get reloadScale(): number {
		return partEffects(this.own.parts).reload * heatEffects(this.own.heat).reload;
	}

	/**
	 * Uses up what the weapon fired since the last time, and moves both ships on. Call it right after
	 * `shots` has fired, and with `idle` once none of its shots are on their way. Returns true when it
	 * starts over.
	 */
	step(shots: Pick<Shots, 'readyOf'>, dt: number, idle: boolean): boolean {
		const { own, foe, magazine, mounted } = this;
		this.hold = Math.max(0, this.hold - dt);
		const { power } = heatEffects(own.heat);
		magazine.watch(shots, [mounted], dt, power);
		warmByFiring(own.heat, magazine.drawn);
		own.step(dt, this.shooter);
		if (foe && this.mark) foe.step(dt, this.mark);
		const dry = magazine.roundsOf(mounted.index)?.left === 0;
		if (this.over === null) {
			if (this.finished || (dry && idle)) this.over = 0;
			return false;
		}
		this.over += dt;
		if (this.over < PAUSE) return false;
		this.reset();
		return true;
	}

	/** One hit on the target. Returns whether its shield or its hull took it. */
	hit(weapon: Weapon, share: number, zone?: number): 'shield' | 'hull' {
		if (!this.foe || !this.mark) return 'hull';
		const on = this.foe.hit(weapon, share, this.mark, zone);
		if (this.finished) this.over ??= 0;
		return on;
	}

	/** What the ship that fires has left, and how hot it is. */
	get ownMeters(): RangeMeter[] {
		const { own, magazine, mounted } = this;
		const { charge, capacity } = magazine;
		const energy = own.rest !== undefined;
		const rounds = magazine.roundsOf(mounted.index);
		const hot = heatShare(own.heat);
		const percent = (share: number) => `${Math.round(share * 100)}%`;
		const meters: RangeMeter[] = [];
		if (energy && !rounds)
			meters.push({
				label: 'Energy',
				share: charge,
				text: percent(charge),
				color: 'var(--game-shield)',
				alarm: charge < LOW
			});
		else if (capacity)
			meters.push({
				label: 'Power',
				share: charge,
				text: charge ? percent(charge) : 'Stalled',
				color: 'var(--game-power)',
				alarm: charge < LOW
			});
		meters.push({
			label: 'Heat',
			share: hot,
			text: own.heat.over ? 'Too hot' : percent(hot),
			color: 'var(--game-heat)',
			alarm: own.heat.over || hot > HIGH
		});
		if (rounds)
			meters.push({
				label: 'Ammo',
				share: rounds.left / rounds.most,
				text: `${rounds.left}`,
				color: 'var(--orb-highlight)',
				alarm: rounds.left / rounds.most < LOW
			});
		return meters;
	}

	/** What the target has left, for a weapon that harms it. */
	get foeMeters(): RangeMeter[] {
		const { foe, mark } = this;
		if (!foe || !mark || !harms(this.mounted.weapon)) return [];
		const line = (label: string, value: number, most: number, color: string): RangeMeter => ({
			label,
			share: most ? value / most : 0,
			text: Math.ceil(value).toLocaleString('en-US'),
			color,
			alarm: value < most * LOW
		});
		return [
			line('Shield', foe.shield, foe.strain.full, 'var(--game-shield)'),
			line('Hull', foe.health, foe.hull, 'var(--game-hull)')
		];
	}

	/** What the target has been left with, in a few words. */
	get state(): string {
		const { foe } = this;
		if (!foe) return '';
		if (foe.derelict) return 'Disabled';
		if (this.finished) return 'Shield down';
		const [kind] = Object.keys(foe.ailments) as AilmentKind[];
		if (kind) return ailing(foe).offline ? 'Weapons offline' : AILMENTS[kind].name;
		if (foe.burning.left > 0) return 'On fire';
		return '';
	}
}

/** Whether a weapon takes anything off a ship. */
export const harms = ({ damage }: Weapon): boolean => damage.shield > 0 || damage.hull > 0;

/** Whether a weapon is only good for taking shields down, as ion guns are. */
const strips = ({ damage }: Weapon): boolean => damage.hull < damage.shield * BARELY;

/** How a weapon's shots get to a target: seconds on the way, the share that hit, and the share of the damage they do. */
export interface Reach {
	flight: number;
	hits: number;
	share: number;
}

const AT_ONCE: Reach = { flight: 0, hits: 1, share: 1 };

/** About how many seconds a weapon that's held down takes to be done with a ship, `limit` if it's not by then. */
export function secondsToDisable(
	shooter: ShipClassId,
	mounted: MountedWeapon,
	target: ShipClassId,
	{ flight, hits, share }: Reach = AT_ONCE,
	limit = LONGEST * 2
): number {
	const trial = new RangeTrial(shooter, mounted, target);
	const { index, weapon } = mounted;
	const { count = 1, gap = 0 } = weapon.salvo ?? {};
	const due: number[] = [];
	let reload = 0;
	let landed = 0;
	const clock = { readyOf: () => 1 - Math.min(1, reload / weapon.reload) };
	for (let t = 0; t < limit; t += STEP) {
		reload = Math.max(0, reload - STEP);
		if (!reload && trial.loaded(mounted)) {
			reload = weapon.reload * trial.reloadScale;
			for (let nth = 0; nth < count; nth++) due.push(t + flight + nth * gap);
		}
		const left = trial.magazine.roundsOf(index)?.left;
		trial.step(clock, STEP, false);
		while (due.length && due[0] <= t) {
			due.shift();
			for (landed += (weapon.pellets ?? 1) * hits; landed >= 1; landed--)
				trial.hit(weapon, share, 2);
		}
		if (trial.finished) return t;
		if (left === 0 && !due.length && !trial.foe!.burning.left) return limit;
	}
	return limit;
}

/**
 * What a weapon is tried on: the first of `ships` that it's done with in time, or else the
 * one it's quickest with. That's the first if it would never be done with any.
 * `setUp` says which ship fires at each of them, and how its shots get there.
 */
export function targetInTime(
	ships: ShipClass[],
	setUp: (target: ShipClass) => { shooter: ShipClassId; mounted: MountedWeapon; reach: Reach }
): ShipClass {
	let least = Infinity;
	let [quickest, record] = [ships[0], LONGEST * 2];
	for (const ship of ships) {
		const { shield, health } = ship.specs;
		// Whatever has more to it than one that took too long would too.
		if (shield + health >= least) continue;
		const { shooter, mounted, reach } = setUp(ship);
		const seconds = secondsToDisable(shooter, mounted, ship.id, reach);
		if (seconds < LONGEST) return ship;
		if (seconds < record) [quickest, record] = [ship, seconds];
		least = shield + health;
	}
	return quickest;
}
