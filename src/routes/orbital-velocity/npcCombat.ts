import { npcFit } from '$lib/data/orbitalVelocity/loadouts';
import { weaponsOn, type MountedWeapon } from '$lib/data/orbitalVelocity/outfits';
import { SHIPS } from '$lib/data/orbitalVelocity/ships';
import { recover, takeHit, type Toughness } from '$lib/orbitalVelocity/combat';
import { seededRandom } from '$lib/orbitalVelocity/random';
import type {
	FactionId,
	ShipClassId,
	ShipFit,
	ShipState,
	Weapon
} from '$lib/types/orbitalVelocity';
import type { AsteroidRenderer } from './asteroidRenderer';
import type { Effects } from './effects/effects';
import type { ShipRenderer, ShownWeapon } from './shipRenderer';
import { Shots, type SeenShip, type ShotHit, type Threat } from './shots';
import type { Stage } from './stage';

/** The share of its shield and hull that a ship puts up with being shot at before it shoots back. */
const GRACE = 0.06;
/** The least damage that counts as more than an accident. */
const LEAST_GRACE = 10;
/** Seconds for a grudge that didn't come to anything to be forgotten. */
const FORGIVEN = 20;
/** Seconds a ship stays hostile after it was last hit. */
const CALM = 30;
/** They fire in bursts: this many seconds on, out of every `BURST`. */
const BURST_ON = 1.4;
const BURST = 3.2;
/** How hard their hits land next to a player's, while there's no way to lose a fight or run from one. */
const EASE = 0.5;
/** Ships of the same faction this close to one that's attacked join in, in pixels. */
const FRIENDS = 900;

/** A ship that nobody is playing, as far as fighting goes. */
interface Fighter extends Toughness {
	shipClass: ShipClassId;
	fit: ShipFit;
	weapons: MountedWeapon[];
	/** Damage it has taken from the player that it hasn't answered or forgotten yet. */
	grudge: number;
	/** When it stops being hostile, in ms. */
	hostileUntil: number;
	/** Where in a burst it started, in seconds, so that ships don't all fire together. */
	offset: number;
	shots: Shots;
}

/** What a hit did to a ship: which part took it, and whether that made the ship turn on the player. */
export interface HitResult {
	on: 'shield' | 'hull';
	provoked: boolean;
}

/**
 * The weapons of the ships that nobody is playing, and their side of a fight. Like the player's own
 * shots, all of it only happens in this browser: the server doesn't know a ship was hit, so it keeps
 * to its route while it shoots back, and other players see none of it.
 */
export class NpcCombat {
	private fighters = new Map<string, Fighter>();

	private fighter(id: string, shipClass: ShipClassId, faction?: FactionId): Fighter {
		let known = this.fighters.get(id);
		if (known?.shipClass === shipClass) return known;
		// Comes from the ship's ID, so that everyone sees the same guns on it.
		const random = seededRandom(Number(id.replace(/\D/g, '')) * 7919 + 13);
		const fit = npcFit(shipClass, random, faction);
		const { shield, health } = SHIPS[shipClass].specs;
		known = {
			shipClass,
			fit,
			weapons: weaponsOn({ shipClass, ...fit }),
			shield,
			health,
			stalled: 0,
			grudge: 0,
			hostileUntil: 0,
			offset: random() * BURST,
			shots: new Shots()
		};
		known.shots.ignoreRocks = true;
		known.shots.careful = true;
		this.fighters.set(id, known);
		return known;
	}

	/** The weapons to draw on a ship, turned as they are. */
	shown(id: string, shipClass: ShipClassId, faction?: FactionId): ShownWeapon[] {
		const { weapons, shots } = this.fighter(id, shipClass, faction);
		return weapons.map((mounted) => ({
			...mounted,
			aim: shots.aimOf(mounted.index),
			recoil: shots.recoilOf(mounted.index)
		}));
	}

	isHostile(id: string): boolean {
		return (this.fighters.get(id)?.hostileUntil ?? 0) > performance.now();
	}

	/** How much of its shield and hull a ship has left, 0 to 1, once it has been in a fight. */
	conditionOf(id: string): { shield: number; hull: number } | null {
		const fighter = this.fighters.get(id);
		if (!fighter) return null;
		const { shield, health } = SHIPS[fighter.shipClass].specs;
		const whole = fighter.shield >= shield && fighter.health >= health;
		if (whole && !this.isHostile(id)) return null;
		return { shield: shield ? fighter.shield / shield : 0, hull: fighter.health / health };
	}

	/**
	 * Takes one of the player's hits off a ship. Past a little that it lets go, the ship turns on
	 * the player, and so do ships of its faction that are close by.
	 */
	struck(
		id: string,
		ship: ShipState,
		weapon: Weapon,
		share: number,
		around: [string, ShipState][],
		factions: Map<string, FactionId>
	): HitResult {
		const faction = factions.get(id);
		const fighter = this.fighter(id, ship.shipClass, faction);
		const before = fighter.shield + fighter.health;
		const on = takeHit(fighter, weapon, share);
		const now = performance.now();
		const was = fighter.hostileUntil > now;
		const { shield, health } = SHIPS[ship.shipClass].specs;
		fighter.grudge += before - fighter.shield - fighter.health;
		const angry = was || fighter.grudge > Math.max(LEAST_GRACE, (shield + health) * GRACE);
		if (!angry) return { on, provoked: false };
		fighter.hostileUntil = now + CALM * 1000;
		if (!was && faction)
			for (const [other, state] of around) {
				const near = Math.hypot(state.x - ship.x, state.y - ship.y) < FRIENDS;
				if (other !== id && near && factions.get(other) === faction)
					this.fighter(other, state.shipClass, faction).hostileUntil = now + CALM * 1000;
			}
		return { on, provoked: !was };
	}

	/**
	 * Recharges shields, and has every hostile ship fire at the player. `ships` are the ones that can
	 * fight just now, `player` is null when there's nobody to shoot at, and `threats` are the player's
	 * own missiles, which point defense goes for. Returns what their shots hit.
	 */
	step(
		dt: number,
		ships: [string, ShipState][],
		player: (SeenShip & { covers: (x: number, y: number) => boolean }) | null,
		threats: Threat[],
		rocks: AsteroidRenderer,
		renderer: ShipRenderer
	): ShotHit[] {
		const here = new Map(ships);
		const now = performance.now();
		const hits: ShotHit[] = [];
		for (const [id, fighter] of this.fighters) {
			const { shots, shipClass } = fighter;
			const state = here.get(id);
			const hostile = fighter.hostileUntil > now;
			recover(fighter, SHIPS[shipClass].specs, dt);
			if (!hostile)
				fighter.grudge = Math.max(0, fighter.grudge - (fighter.grudge / FORGIVEN) * dt - dt);
			if (!hostile && !shots.busy) continue;
			shots.ships = player ? [{ ...player, hostile: true }] : [];
			shots.locked = player?.id ?? null;
			shots.threats = threats;
			shots.finder = (x, y) => (player?.covers(x, y) ? player.id : null);
			const fights = hostile && !!player && state?.shipClass === shipClass;
			const firing = (now / 1000 + fighter.offset) % BURST < BURST_ON;
			if (state)
				shots.fire(state, fights ? fighter.weapons : [], firing, dt, rocks, (weapon, shot) =>
					renderer.muzzle(id, state, weapon, shot)
				);
			for (const hit of shots.step(dt, rocks))
				hits.push(hit.ship ? { ...hit, share: hit.share * EASE } : hit);
		}
		return hits;
	}

	/** Everything the hostile ships have in the air that the player could shoot down. */
	threats(): Threat[] {
		return [...this.fighters.values()].flatMap(({ shots }) => shots.flying());
	}

	smoke(effects: Effects, now: number, dt: number): void {
		for (const { shots } of this.fighters.values()) if (shots.busy) shots.smoke(effects, now, dt);
	}

	/** Adds every ship's shots, where the middle of the system is at (`cx`, `cy`). */
	addShots(stage: Stage, cx: number, cy: number): void {
		for (const { shots } of this.fighters.values()) shots.addShots(stage, cx, cy);
	}

	/** The shots of one ship, for the light at its barrels. */
	shotsOf(id: string): Shots | null {
		return this.fighters.get(id)?.shots ?? null;
	}

	/** Forgets every ship, as when leaving the system they're in. */
	clear(): void {
		this.fighters.clear();
	}

	/** Forgets the ships that have left, once nothing they fired is still around. */
	keep(present: (id: string) => boolean): void {
		for (const [id, { shots }] of this.fighters)
			if (!present(id) && !shots.busy) this.fighters.delete(id);
	}
}
