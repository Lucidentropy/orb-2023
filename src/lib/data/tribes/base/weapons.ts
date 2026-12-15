// Values from the game's item.cs and baseProjData.cs. Damage is scaled by the victim's armor (armors.ts).
import type { DamageType } from './armors';

export type WeaponName = 'blaster' | 'disc' | 'chaingun';

export type Weapon = {
	/** Ms between shots, and the wait before the first one. */
	fireMs: number;
	spinUpMs: number;
	/** Projectile speed in m/s and how long it flies. */
	speed: number;
	lifeMs: number;
	/** Damage on a hit (damageValue) and its damageType. */
	damage: number;
	type: DamageType;
	/** Splash radius in meters; 0 for a direct-hit weapon. */
	radius: number;
};

export const WEAPONS: Record<WeaponName, Weapon> = {
	blaster: {
		fireMs: 300,
		spinUpMs: 0,
		speed: 200,
		lifeMs: 1125,
		damage: 0.125,
		type: 'blaster',
		radius: 0
	},
	disc: {
		fireMs: 1250,
		spinUpMs: 250,
		speed: 65,
		lifeMs: 6000,
		damage: 0.5,
		type: 'explosion',
		radius: 7.5
	},
	chaingun: {
		fireMs: 200,
		spinUpMs: 500,
		speed: 425,
		lifeMs: 1500,
		damage: 0.11,
		type: 'bullet',
		radius: 0
	}
};

/** PlasmaTurret (turret.cs) and the FusionBolt it fires. */
export const PLASMA_TURRET = {
	range: 100,
	reloadMs: 800,
	/** Turn rate in radians per second. */
	speed: 2,
	bolt: { speed: 50, lifeMs: 4000, damage: 0.25, type: 'energy' as DamageType }
};
