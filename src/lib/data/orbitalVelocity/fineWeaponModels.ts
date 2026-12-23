import type { WeaponLook } from '$lib/types/orbitalVelocity';
import { FINE_GUNS } from './fineGuns';
import { FINE_LAUNCHERS } from './fineLaunchers';
import { FINE_TURRETS } from './fineTurrets';
import type { FineWeaponModel } from './weaponParts';

/** The detailed model of each weapon, for when it's large on screen. `WEAPON_MODELS` has the plain ones. */
export const FINE_WEAPON_MODELS: Record<WeaponLook, FineWeaponModel> = {
	...FINE_GUNS,
	...FINE_TURRETS,
	...FINE_LAUNCHERS
};
