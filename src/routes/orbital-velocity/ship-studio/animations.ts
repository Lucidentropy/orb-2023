import { fitted } from '$lib/data/orbitalVelocity/fittings';
import { stockFit, weaponsOn, type MountedWeapon } from '$lib/data/orbitalVelocity/outfits';
import { SHIPS } from '$lib/data/orbitalVelocity/ships';
import type { ShipClassId, ShipShape } from '$lib/types/orbitalVelocity';

export type Animation =
	| 'engines'
	| 'boost'
	| 'retros'
	| 'gear'
	| 'wreck'
	| 'guns'
	| 'shield'
	| 'damage';

export const ANIMATION_NAMES: Record<Animation, string> = {
	engines: 'Engines',
	boost: 'Afterburner',
	retros: 'Retro thrusters',
	gear: 'Mining and salvage gear',
	wreck: 'Cut up a wreck',
	guns: 'Fire guns',
	shield: 'Shield hits',
	damage: 'Hull damage'
};

/** A ship's shape as the game draws it, with the nozzles of built-in retro thrusters. */
export function shapeOf(id: ShipClassId, details = SHIPS[id].look.details): ShipShape {
	const { model, flags, stats } = SHIPS[id];
	return fitted(model.build(details), flags.hasRetroThrusters ? ['retro-thrusters'] : [], stats);
}

/** The guns, turrets and tools a ship comes with. */
export const gunsOf = (id: ShipClassId): MountedWeapon[] =>
	weaponsOn({ shipClass: id, mounts: stockFit(id).mounts }).filter(
		({ mount }) => mount !== 'secondary'
	);

export const isTool = ({ weapon }: MountedWeapon): boolean =>
	!!(weapon.salvage || weapon.tractor || weapon.mends);

/** What a ship has to show, in the order of its buttons. */
export function animationsOf(id: ShipClassId): Animation[] {
	const shape = shapeOf(id);
	const guns = gunsOf(id);
	const salvages = guns.some(({ weapon }) => weapon.salvage);
	const gear =
		salvages ||
		!!(shape.rolling || shape.belt || shape.arms || shape.beacons) ||
		!!shape.turning?.some((turner) => turner.speed !== undefined && turner.geared);
	const has: Record<Animation, boolean> = {
		engines: shape.engines.length > 0,
		boost: shape.engines.length > 0,
		retros: !!shape.retros?.length,
		gear,
		wreck: salvages,
		guns: guns.some((mounted) => !isTool(mounted)),
		shield: true,
		damage: true
	};
	return (Object.keys(has) as Animation[]).filter((one) => has[one]);
}
