import { weaponsOn, type MountedWeapon } from '$lib/data/orbitalVelocity/outfits';
import type { FightNews, ShipFit, ShipState } from '$lib/types/orbitalVelocity';
import type { AsteroidRenderer } from './asteroidRenderer';
import type { Effects } from './effects/effects';
import type { ShipRenderer, ShownWeapon } from './shipRenderer';
import { PLAYBACK_DELAY_MS } from './shipPlayback';
import { Shots, type SeenShip, type ShipFinder, type ShotHit } from './shots';
import type { Stage } from './stage';

/** How late a shot can still be fired before it's left out, in ms. */
const LATE_MS = 400;

/** Which hardpoints of a ship that another browser flies fire next, held back as long as the ship is. */
export class FiringOrders {
	private due: { index: number; at: number }[] = [];

	add(hardpoints: number[]): void {
		const at = performance.now() + PLAYBACK_DELAY_MS;
		for (const index of hardpoints) this.due.push({ index, at });
	}

	/** Whether a hardpoint fires now. Each order is only given once. */
	take = (index: number): boolean => {
		const now = performance.now();
		if (this.due.length && this.due[0].at < now - LATE_MS)
			this.due = this.due.filter(({ at }) => at >= now - LATE_MS);
		const next = this.due.findIndex((order) => order.index === index && order.at <= now);
		if (next < 0) return false;
		this.due.splice(next, 1);
		return true;
	};

	get waiting(): boolean {
		return this.due.length > 0;
	}
}

const unharmed = new WeakMap<AsteroidRenderer, AsteroidRenderer>();

/** The rocks as shots from another browser meet them: they stop there, but do no damage. */
export function unharmedRocks(rocks: AsteroidRenderer): AsteroidRenderer {
	let same = unharmed.get(rocks);
	if (!same) {
		same = Object.create(rocks, { damage: { value: () => false } }) as AsteroidRenderer;
		unharmed.set(rocks, same);
	}
	return same;
}

interface Gunner {
	shots: Shots;
	weapons: MountedWeapon[];
	fitted: string;
	aim: string | null;
	orders: FiringOrders;
}

/** The weapons and shots of the other players in the system, which only show here. */
export class OtherShots {
	private gunners = new Map<string, Gunner>();

	/** Notes what's on a player's ship. */
	fit(id: string, shipClass: ShipState['shipClass'], fit: ShipFit): void {
		const fitted = JSON.stringify([shipClass, fit]);
		const known = this.gunners.get(id);
		if (known?.fitted === fitted) return;
		const weapons = weaponsOn({ shipClass, ...fit });
		if (known) Object.assign(known, { fitted, weapons });
		else
			this.gunners.set(id, {
				shots: new Shots(),
				weapons,
				fitted,
				aim: null,
				orders: new FiringOrders()
			});
	}

	heard(id: string, { own, aim, plotted, broadside }: FightNews): void {
		const gunner = this.gunners.get(id);
		if (!gunner) return;
		gunner.aim = aim;
		gunner.orders.add(own);
		if (broadside) gunner.shots.startBroadside(broadside);
		for (const index of own) gunner.shots.plots[index] = null;
		for (const [index, x, y] of plotted ?? []) gunner.shots.plots[index] = { x, y };
	}

	/** The weapons to draw on a player's ship, turned as they are. */
	shown(id: string): ShownWeapon[] {
		const gunner = this.gunners.get(id);
		if (!gunner) return [];
		const { shots, weapons } = gunner;
		return weapons.map((mounted) => ({
			...mounted,
			aim: shots.aimOf(mounted.index),
			recoil: shots.recoilOf(mounted.index)
		}));
	}

	/** Fires what they fired and moves it on. `seenBy` gives the ships around a player, as they'd aim at them. */
	step(
		dt: number,
		players: [string, ShipState][],
		seenBy: (id: string) => SeenShip[],
		finderFor: (id: string) => ShipFinder,
		rocks: AsteroidRenderer,
		renderer: ShipRenderer
	): ShotHit[] {
		const hits: ShotHit[] = [];
		const field = unharmedRocks(rocks);
		const here = new Map(players);
		for (const [id, { shots, weapons, aim, orders }] of this.gunners) {
			shots.dim(dt);
			const state = here.get(id);
			if (!shots.busy && !(state && (aim || orders.waiting))) continue;
			shots.ships = seenBy(id);
			shots.locked = aim;
			shots.finder = finderFor(id);
			const trigger = { guns: true, secondaries: true, told: orders.take };
			if (state)
				shots.fire(state, weapons, trigger, dt, field, (weapon, shot) =>
					renderer.muzzle(id, state, weapon, shot)
				);
			for (const hit of shots.step(dt, field)) hits.push({ ...hit, seen: true });
		}
		return hits;
	}

	shotsOf(id: string): Shots | null {
		return this.gunners.get(id)?.shots ?? null;
	}

	smoke(effects: Effects, now: number, dt: number): void {
		for (const { shots } of this.gunners.values()) if (shots.busy) shots.smoke(effects, now, dt);
	}

	/** Adds every shot, where the middle of the system is at (`cx`, `cy`). */
	addShots(stage: Stage, cx: number, cy: number): void {
		for (const { shots } of this.gunners.values()) shots.addShots(stage, cx, cy);
	}

	/** Throws the shots near a place away from it. */
	shove(from: { x: number; y: number }, reach: number, push: number): void {
		for (const { shots } of this.gunners.values()) shots.shove(from, reach, push);
	}

	keep(ids: Set<string>): void {
		for (const id of this.gunners.keys()) if (!ids.has(id)) this.gunners.delete(id);
	}

	clear(): void {
		this.gunners.clear();
	}
}
