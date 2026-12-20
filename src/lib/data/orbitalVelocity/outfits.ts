import { applyCodexEdits } from './codexEdits';
import type {
	Hardpoint,
	MountKind,
	Outfit,
	OutfitEffects,
	OutfitId,
	SavedShip,
	ShipClassId,
	ShipFit,
	ShipLook,
	ShipSpecs,
	Weapon
} from '$lib/types/orbitalVelocity';
import { isObject } from './lookTuning';
import { SHIPS } from './ships';
import { JUMP_DISTANCE } from './space';
import { WEAPONS } from './weapons';

/** Everything a ship can be fitted with, in the order the outfitter lists it. */
export const OUTFITS: Record<OutfitId, Outfit> = {
	laser: {
		id: 'laser',
		name: 'Laser',
		description: 'Fires straight ahead. Good for small rocks, and large ones with some patience.',
		mass: 1,
		price: 5000,
		mount: 'gun',
		weapon: 'laser',
		effects: {}
	},
	'laser-turret': {
		id: 'laser-turret',
		name: 'Laser turret',
		description: 'Turns to face the closest rock on its own, whichever way the ship points.',
		mass: 3,
		price: 22000,
		mount: 'turret',
		weapon: 'laser-turret',
		effects: {}
	},
	afterburner: {
		id: 'afterburner',
		name: 'Afterburner',
		description: 'A short, hard push past top speed. Press Z, then give it a moment to recharge.',
		mass: 3,
		price: 30000,
		mount: null,
		weapon: null,
		effects: { afterburner: true }
	},
	'mass-damper': {
		id: 'mass-damper',
		name: 'Mass damper',
		description:
			'Hides most of the ship’s weight from hyperspace, so it can jump from much closer in.',
		mass: 3,
		price: 45000,
		mount: null,
		weapon: null,
		effects: { jumpMass: 0.2 }
	},
	'shield-booster': {
		id: 'shield-booster',
		name: 'Shield booster',
		description: 'A bigger shield that also comes back faster.',
		mass: 4,
		price: 28000,
		mount: null,
		weapon: null,
		effects: { shield: 40, shieldRecharge: 2 }
	},
	'hull-plating': {
		id: 'hull-plating',
		name: 'Hull plating',
		description: 'Extra plates bolted over the important parts. Heavy.',
		mass: 5,
		price: 18000,
		mount: null,
		weapon: null,
		effects: { health: 60 }
	},
	'mass-scanner': {
		id: 'mass-scanner',
		name: 'Mass scanner',
		description: 'Shows heavy ships as larger dots on the radar, and light ones as smaller dots.',
		mass: 1,
		price: 9000,
		mount: null,
		weapon: null,
		effects: { scanMass: true }
	},
	'faction-scanner': {
		id: 'faction-scanner',
		name: 'Faction scanner',
		description: 'Colors ships on the radar by who they fly for. Other pilots are bright green.',
		mass: 1,
		price: 16000,
		mount: null,
		weapon: null,
		effects: { scanFaction: true }
	},
	'retro-thrusters': {
		id: 'retro-thrusters',
		name: 'Retro thrusters',
		description:
			'Small engines that point every way but back. Hold S or Down to brake to a stop without turning around.',
		mass: 8,
		price: 70000,
		mount: null,
		weapon: null,
		needs: 'canUseRetroThrusters',
		effects: { retroThrusters: true }
	}
};

/** Whether a ship is built in a way that takes an outfit, whatever room it has left. */
export function canCarry(id: ShipClassId, { needs, effects }: Outfit): boolean {
	const { flags } = SHIPS[id];
	if (effects.retroThrusters && flags.hasRetroThrusters) return false;
	return !needs || flags[needs];
}

/** What an afterburner does. It burns for `seconds`, then takes `recharge` more to be ready again. */
export const AFTERBURNER = {
	seconds: 1.6,
	recharge: 7,
	/** Multiplies the ship's acceleration and top speed. */
	acceleration: 3,
	speed: 1.7,
	/** Pixels per second lost each second once it's out, until the ship is back at its top speed. */
	slowing: 260
};

/** Tons of a ship that jumps from exactly `JUMP_DISTANCE`. */
const JUMP_MASS = 60;
/** The least and most it can be, in pixels from the middle of a system. */
const JUMP_LIMITS = [400, 2500];

const points = new Map<ShipClassId, { look: ShipLook; specs: ShipSpecs; list: Hardpoint[] }>();

/** Where a ship's weapons go: its guns, then its turrets. A ship's mounts are in the same order. */
export function hardpointsOf(id: ShipClassId): Hardpoint[] {
	const { look, specs, model } = SHIPS[id];
	const known = points.get(id);
	if (known?.look === look && known.specs === specs) return known.list;
	const { guns, turrets } = model.build(look.details).hardpoints;
	const list = [
		...guns.slice(0, specs.guns).map((at): Hardpoint => ({ mount: 'gun', at })),
		...turrets.slice(0, specs.turrets).map((at): Hardpoint => ({ mount: 'turret', at }))
	];
	points.set(id, { look, specs, list });
	return list;
}

/** A weapon on one of a ship's hardpoints. */
export interface MountedWeapon extends Hardpoint {
	/** Which of the ship's hardpoints it's on. */
	index: number;
	weapon: Weapon;
}

export function weaponsOn({
	shipClass,
	mounts
}: Pick<SavedShip, 'shipClass' | 'mounts'>): MountedWeapon[] {
	return hardpointsOf(shipClass).flatMap((hardpoint, index) => {
		const outfit = mounts[index];
		const weapon = outfit && OUTFITS[outfit].weapon;
		return weapon ? [{ ...hardpoint, index, weapon: WEAPONS[weapon] }] : [];
	});
}

function isOutfit(id: unknown): id is OutfitId {
	return typeof id === 'string' && Object.hasOwn(OUTFITS, id);
}

const fitted = ({ mounts, outfits }: ShipFit): Outfit[] =>
	[...mounts, ...outfits].flatMap((id) => (id ? [OUTFITS[id]] : []));

/** Tons of upgrades on a ship. */
export function spaceUsed(fit: ShipFit): number {
	return fitted(fit).reduce((sum, { mass }) => sum + mass, 0);
}

/** What a ship of a class comes with: weapons on about half of its hardpoints, as far as there's room. */
export function stockFit(id: ShipClassId): ShipFit {
	const { upgradeSpace } = SHIPS[id].specs;
	const left = { gun: 0, turret: 0 };
	const hardpoints = hardpointsOf(id);
	for (const { mount } of hardpoints) left[mount]++;
	left.gun = Math.ceil(left.gun / 2);
	left.turret = Math.floor(left.turret / 2);
	const stock: Record<MountKind, OutfitId> = { gun: 'laser', turret: 'laser-turret' };
	let room = upgradeSpace;
	const mounts = hardpoints.map(({ mount }) => {
		const outfit = stock[mount];
		if (!left[mount] || OUTFITS[outfit].mass > room) return null;
		left[mount]--;
		room -= OUTFITS[outfit].mass;
		return outfit;
	});
	return { mounts, outfits: [] };
}

/** Reads what a ship is fitted with, or null if it isn't something the class can carry. */
export function readFit(id: ShipClassId, value: unknown): ShipFit | null {
	if (!isObject(value) || !Array.isArray(value.mounts) || !Array.isArray(value.outfits))
		return null;
	const hardpoints = hardpointsOf(id);
	const given: unknown[] = value.mounts;
	if (given.length > hardpoints.length) return null;
	const mounts: (OutfitId | null)[] = [];
	for (const [i, { mount }] of hardpoints.entries()) {
		const outfit = given[i] ?? null;
		if (outfit !== null && (!isOutfit(outfit) || OUTFITS[outfit].mount !== mount)) return null;
		mounts.push(outfit);
	}
	const outfits: OutfitId[] = [];
	for (const outfit of value.outfits as unknown[]) {
		if (!isOutfit(outfit) || OUTFITS[outfit].mount || outfits.includes(outfit)) return null;
		if (!canCarry(id, OUTFITS[outfit])) return null;
		outfits.push(outfit);
	}
	const fit = { mounts, outfits };
	return spaceUsed(fit) <= SHIPS[id].specs.upgradeSpace ? fit : null;
}

/** Everything a ship's outfits do, added up, with what its class has built in. */
export function effectsOf(ship: ShipFit & { shipClass?: ShipClassId }): Required<OutfitEffects> {
	const all = {
		afterburner: false,
		jumpMass: 1,
		shield: 0,
		shieldRecharge: 0,
		health: 0,
		scanMass: false,
		scanFaction: false,
		retroThrusters: !!ship.shipClass && SHIPS[ship.shipClass].flags.hasRetroThrusters
	};
	for (const { effects } of fitted(ship)) {
		all.afterburner ||= effects.afterburner ?? false;
		all.jumpMass *= effects.jumpMass ?? 1;
		all.shield += effects.shield ?? 0;
		all.shieldRecharge += effects.shieldRecharge ?? 0;
		all.health += effects.health ?? 0;
		all.scanMass ||= effects.scanMass ?? false;
		all.scanFaction ||= effects.scanFaction ?? false;
		all.retroThrusters ||= effects.retroThrusters ?? false;
	}
	return all;
}

/** What a pilot's ship can take, its outfits included. */
export function toughnessOf(
	ship: SavedShip
): Pick<ShipSpecs, 'health' | 'healthRepair' | 'shield' | 'shieldRecharge'> {
	const { health, healthRepair, shield, shieldRecharge } = SHIPS[ship.shipClass].specs;
	const extra = effectsOf(ship);
	return {
		health: health + extra.health,
		healthRepair,
		shield: shield + extra.shield,
		shieldRecharge: shieldRecharge + extra.shieldRecharge
	};
}

/** What a pilot's ship weighs with everything on it, in tons. */
export function massOf(ship: SavedShip): number {
	return SHIPS[ship.shipClass].specs.mass + spaceUsed(ship);
}

/** How far from the middle of a system a ship has to be to jump. Heavier ships have to go further out. */
export function jumpDistanceOf(ship: SavedShip): number {
	const mass = massOf(ship) * effectsOf(ship).jumpMass;
	const [least, most] = JUMP_LIMITS;
	const distance = JUMP_DISTANCE * Math.cbrt(mass / JUMP_MASS);
	return Math.round(Math.min(most, Math.max(least, distance)));
}

applyCodexEdits('outfit', OUTFITS);
