import { turretPlace, turretWeapon } from '$lib/data/orbitalVelocity/defenses';
import { SHIPS } from '$lib/data/orbitalVelocity/ships';
import type { MountedWeapon } from '$lib/data/orbitalVelocity/outfits';
import type {
	DefenseTurret,
	FactionId,
	ShipLook,
	ShipState,
	Station,
	StarSystem
} from '$lib/types/orbitalVelocity';
import type { AsteroidRenderer } from './asteroidRenderer';
import type { Effects } from './effects/effects';
import type { Foe } from './npcCombat';
import { WeaponSense } from './npcWeapons';
import type { ShipRenderer, ShownWeapon } from './shipRenderer';
import { Shots, type ShotHit } from './shots';

/** One turret in the system, as the game sees it this frame. */
export interface PlacedTurret {
	id: string;
	turret: DefenseTurret;
	state: ShipState;
	mounted: MountedWeapon;
	shots: Shots;
}

const PLATFORM = 'defense-platform';
const AT = SHIPS[PLATFORM].model.build({}).hardpoints.turrets[0];

/** How hard their hits on the player land, as with the ships that fight back. */
const EASE = 0.5;

/**
 * The guns guarding a system's stations. They aim at rocks, and at the player while ships of their
 * faction are fighting them.
 */
export class DefenseTurrets {
	private shots = new Map<string, Shots>();
	private senses = new Map<string, WeaponSense>();
	private time = 0;
	/** The broken look, made again only when the platform's own look is tuned. */
	private broken: { from: ShipLook; look: ShipLook } | null = null;

	/** Every turret in `system`, where it is now. */
	placed(system: StarSystem): PlacedTurret[] {
		return system.objects.flatMap((object) =>
			object.kind === 'station' && object.defenses
				? object.defenses.map((turret, i) => this.place(object, turret, i))
				: []
		);
	}

	private place(station: Station, turret: DefenseTurret, i: number): PlacedTurret {
		const id = `defense:${station.id}:${i}`;
		let shots = this.shots.get(id);
		if (!shots) this.shots.set(id, (shots = new Shots()));
		const state: ShipState = {
			shipClass: PLATFORM,
			...turretPlace(station, turret),
			angle: turret.angle,
			thrust: false,
			boost: false,
			retro: false,
			landed: null,
			jumping: false
		};
		return {
			id,
			turret,
			state,
			mounted: { index: 0, mount: 'turret', at: AT, weapon: turretWeapon(turret) },
			shots
		};
	}

	/**
	 * Aims and fires every working turret, and moves their shots on. Those of the `angry` factions go
	 * for `foe`, and pick their moment as ships do. Returns what they hit.
	 */
	step(
		turrets: PlacedTurret[],
		dt: number,
		rocks: AsteroidRenderer,
		ships: ShipRenderer,
		foe: Foe | null = null,
		angry: Set<FactionId> = new Set()
	): ShotHit[] {
		this.time += dt;
		return turrets.flatMap(({ id, turret, state, mounted, shots }) => {
			const weapons = turret.broken ? [] : [mounted];
			const enemy = foe && angry.has(turret.faction) ? foe : null;
			shots.ships = enemy ? [{ ...enemy, hostile: true, lit: true }] : [];
			shots.locked = enemy?.id ?? null;
			shots.ignoreRocks = !!enemy;
			shots.clearsRocks = true;
			let sense = this.senses.get(id);
			if (!sense) this.senses.set(id, (sense = new WeaponSense()));
			sense.watch(shots, weapons, this.time, dt);
			const seen = enemy && {
				distance: Math.hypot(enemy.x - state.x, enemy.y - state.y) - enemy.size / 2,
				size: enemy.size,
				relative: Math.hypot(enemy.vx - state.vx, enemy.vy - state.vy),
				off: 0,
				shield: enemy.shield,
				hull: 1,
				time: this.time,
				crowd: []
			};
			const trigger = {
				guns: true,
				secondaries: true,
				allows: (one: typeof mounted) => !seen || sense.wants(one, seen)
			};
			shots.fire(state, weapons, trigger, dt, rocks, (weapon, shot) =>
				ships.muzzle(id, state, weapon, shot)
			);
			const hits = shots.step(dt, rocks, (x, y) => (enemy?.covers(x, y) ? enemy.id : null));
			return hits.map((hit) => (hit.ship ? { ...hit, share: hit.share * EASE, by: id } : hit));
		});
	}

	/** Adds the smoke of everything they've fired. */
	smoke(effects: Effects, now: number, dt: number): void {
		for (const shots of this.shots.values()) shots.smoke(effects, now, dt);
	}

	/** How a turret's gun is drawn: still, once it's broken. */
	shown({ turret, mounted, shots }: PlacedTurret): ShownWeapon {
		return {
			...mounted,
			aim: turret.broken ? 0.7 : shots.aimOf(0),
			recoil: turret.broken ? 0 : shots.recoilOf(0)
		};
	}

	/** Gives broken turrets a burnt-out look. */
	dress(ships: ShipRenderer, { id, turret }: PlacedTurret): void {
		const from = SHIPS[PLATFORM].look;
		if (this.broken?.from !== from)
			this.broken = { from, look: { ...from, powered: false, damage: 1, wear: 1 } };
		ships.dress(id, turret.broken ? this.broken.look : from);
	}

	clear(): void {
		for (const shots of this.shots.values()) shots.clear();
	}
}
