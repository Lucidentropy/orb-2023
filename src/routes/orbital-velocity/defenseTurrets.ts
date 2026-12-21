import { turretPlace, turretWeapon } from '$lib/data/orbitalVelocity/defenses';
import { SHIPS } from '$lib/data/orbitalVelocity/ships';
import type { MountedWeapon } from '$lib/data/orbitalVelocity/outfits';
import type {
	DefenseTurret,
	ShipLook,
	ShipState,
	Station,
	StarSystem
} from '$lib/types/orbitalVelocity';
import type { AsteroidRenderer } from './asteroidRenderer';
import type { Effects } from './effects/effects';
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

/** The guns guarding a system's stations. For now they only aim at rocks. */
export class DefenseTurrets {
	private shots = new Map<string, Shots>();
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

	/** Aims and fires every working turret, and moves their shots on. Returns what they hit. */
	step(
		turrets: PlacedTurret[],
		dt: number,
		rocks: AsteroidRenderer,
		ships: ShipRenderer
	): ShotHit[] {
		return turrets.flatMap(({ id, turret, state, mounted, shots }) => {
			const weapons = turret.broken ? [] : [mounted];
			shots.fire(state, weapons, true, dt, rocks, (weapon, shot) =>
				ships.muzzle(id, state, weapon, shot)
			);
			return shots.step(dt, rocks, () => null);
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
