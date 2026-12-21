import { applyCodexEdits } from './codexEdits';
import type {
	Hardpoint,
	MountKind,
	Outfit,
	OutfitGroup,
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
		group: 'guns',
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
		group: 'turrets',
		name: 'Laser turret',
		description: 'Turns to face the closest rock on its own, whichever way the ship points.',
		mass: 3,
		price: 22000,
		mount: 'turret',
		weapon: 'laser-turret',
		effects: {}
	},
	'point-defense': {
		id: 'point-defense',
		group: 'turrets',
		name: 'Point defense gun',
		description:
			'A tiny, twitchy turret for close range. It goes for small rocks first and barely scratches the big ones.',
		mass: 2,
		price: 18000,
		mount: 'turret',
		weapon: 'point-defense',
		effects: {}
	},
	'naval-battery': {
		id: 'naval-battery',
		group: 'turrets',
		name: 'Naval battery',
		description:
			'Two very large guns in one very heavy turret. It takes its time turning, picks the biggest rock around and stays on it.',
		mass: 45,
		price: 600000,
		mount: 'heavy',
		weapon: 'naval-gun',
		effects: {}
	},
	'particle-beam': {
		id: 'particle-beam',
		group: 'guns',
		name: 'Particle beam',
		description:
			'A beam that reaches its whole range the moment it fires. Hold it on a rock to cut it apart.',
		mass: 4,
		price: 38000,
		mount: 'gun',
		weapon: 'particle-beam',
		effects: {}
	},
	'rocket-pod': {
		id: 'rocket-pod',
		group: 'launchers',
		name: 'Rocket pod',
		description: 'Rockets that leave slowly and keep speeding up. They hit hard, if you aim well.',
		mass: 4,
		price: 26000,
		mount: 'gun',
		weapon: 'rocket',
		effects: {}
	},
	'missile-launcher': {
		id: 'missile-launcher',
		group: 'launchers',
		name: 'Missile launcher',
		description: 'Missiles that pick the closest rock ahead and steer after it.',
		mass: 6,
		price: 60000,
		mount: 'gun',
		weapon: 'missile',
		effects: {}
	},
	'dart-launcher': {
		id: 'dart-launcher',
		group: 'launchers',
		name: 'Dart launcher',
		description:
			'Very fast little missiles that barely turn. Get them pointed roughly right first.',
		mass: 4,
		price: 44000,
		mount: 'gun',
		weapon: 'dart-missile',
		effects: {}
	},
	'torpedo-tube': {
		id: 'torpedo-tube',
		group: 'launchers',
		name: 'Torpedo tube',
		description:
			'Slow, heavy torpedoes for big things. They take their time, and can’t follow anything small.',
		mass: 14,
		price: 140000,
		mount: 'gun',
		weapon: 'torpedo',
		effects: {}
	},
	'bomb-rack': {
		id: 'bomb-rack',
		group: 'launchers',
		name: 'Bomb rack',
		description: 'Drops bombs that drift along behind the ship and go off when a rock comes close.',
		mass: 5,
		price: 32000,
		mount: 'gun',
		weapon: 'bomb',
		effects: {}
	},
	afterburner: {
		id: 'afterburner',
		group: 'engines',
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
		group: 'engines',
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
		group: 'defense',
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
		group: 'defense',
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
		group: 'electronics',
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
		group: 'electronics',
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
		group: 'engines',
		name: 'Retro thrusters',
		description:
			'Small engines that point every way but back. Hold S or Down to brake to a stop without turning around.',
		mass: 8,
		price: 70000,
		mount: null,
		weapon: null,
		needs: 'canUseRetroThrusters',
		effects: { retroThrusters: true }
	},
	'inertia-dampeners': {
		id: 'inertia-dampeners',
		group: 'engines',
		name: 'Inertia dampeners',
		description: 'Slowly brings the ship to a stop on its own whenever you let off the thrust.',
		mass: 4,
		price: 30000,
		mount: null,
		weapon: null,
		effects: { inertiaDampeners: true }
	},
	'fuel-tank': {
		id: 'fuel-tank',
		group: 'engines',
		name: 'Fuel tank',
		description: 'Room for another jump’s worth of fuel.',
		mass: 3,
		price: 8000,
		mount: null,
		weapon: null,
		effects: { fuel: 100 }
	},
	'fuel-scoop': {
		id: 'fuel-scoop',
		group: 'engines',
		name: 'Fuel scoop',
		description: 'Gathers the thin gas between planets into the tanks. Slowly, but it never stops.',
		mass: 4,
		price: 24000,
		mount: null,
		weapon: null,
		effects: { fuelRegen: 0.25 }
	},
	'engine-tune': {
		id: 'engine-tune',
		group: 'engines',
		name: 'Engine tune-up',
		description: 'A good clean and some careful adjusting. A little faster everywhere.',
		mass: 0,
		price: 12000,
		mount: null,
		weapon: null,
		effects: { speed: 0.08, acceleration: 0.08, turning: 0.05 }
	},
	overdrive: {
		id: 'overdrive',
		group: 'engines',
		name: 'Overdrive',
		description: 'Runs the engines well past what they were built for. Much faster, and heavy.',
		mass: 6,
		price: 40000,
		mount: null,
		weapon: null,
		effects: { speed: 0.25, acceleration: 0.2 }
	},
	'vectored-thrusters': {
		id: 'vectored-thrusters',
		group: 'engines',
		name: 'Vectored thrusters',
		description: 'Engines that swivel, so the ship turns a lot faster.',
		mass: 3,
		price: 25000,
		mount: null,
		weapon: null,
		effects: { turning: 0.3 }
	},
	'repair-drones': {
		id: 'repair-drones',
		group: 'defense',
		name: 'Repair drones',
		description: 'Little robots that crawl over the hull mending it, even in flight.',
		mass: 3,
		price: 35000,
		mount: null,
		weapon: null,
		effects: { healthRepair: 1 }
	},
	'shield-capacitor': {
		id: 'shield-capacitor',
		group: 'defense',
		name: 'Shield capacitor',
		description: 'Brings the shield back much faster, without making it any bigger.',
		mass: 2,
		price: 20000,
		mount: null,
		weapon: null,
		effects: { shieldRecharge: 3 }
	},
	'nav-computer': {
		id: 'nav-computer',
		group: 'electronics',
		name: 'Nav computer',
		description: 'Click anywhere in space, or on a planet, and the ship flies itself there.',
		mass: 1,
		price: 12000,
		mount: null,
		weapon: null,
		effects: { clickToFly: true }
	}
};

/** What each kind of hardpoint is called. */
export const MOUNTS: Record<MountKind, string> = {
	gun: 'Gun',
	turret: 'Turret',
	heavy: 'Heavy turret'
};

/** Fuel every ship carries before tanks, and what one jump burns. */
export const BASE_FUEL = 400;
export const JUMP_FUEL = 100;

export function fuelCapacityOf(ship: ShipFit & { shipClass?: ShipClassId }): number {
	return BASE_FUEL + effectsOf(ship).fuel;
}

/** The outfitter's sections, in the order it shows them, much as Escape Velocity sorts its outfits. */
/** The groups that hold weapons. The rest are the ship's own systems. */
export const WEAPON_GROUPS: OutfitGroup[] = ['guns', 'turrets', 'launchers'];

export const OUTFIT_GROUPS: Record<OutfitGroup, string> = {
	guns: 'Guns',
	turrets: 'Turrets',
	launchers: 'Launchers',
	defense: 'Shields and armor',
	engines: 'Engines',
	electronics: 'Electronics'
};

/** Whether a ship is built in a way that takes an outfit, whatever room it has left. */
export function canCarry(id: ShipClassId, { needs, effects }: Outfit): boolean {
	const { flags } = SHIPS[id];
	if (effects.retroThrusters && flags.hasRetroThrusters) return false;
	if (effects.inertiaDampeners && flags.hasInertiaDampeners) return false;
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

/** Where a ship's weapons go: its guns, its turrets, then its main battery. A ship's mounts are in the same order. */
export function hardpointsOf(id: ShipClassId): Hardpoint[] {
	const { look, specs, model } = SHIPS[id];
	const known = points.get(id);
	if (known?.look === look && known.specs === specs) return known.list;
	const { guns, turrets, heavy = [] } = model.build(look.details).hardpoints;
	const list = [
		...guns.slice(0, specs.guns).map((at): Hardpoint => ({ mount: 'gun', at })),
		...turrets.slice(0, specs.turrets).map((at): Hardpoint => ({ mount: 'turret', at })),
		...heavy.map((place): Hardpoint => ({ mount: 'heavy', ...place }))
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

/** What a ship of a class comes with: its main battery, and weapons on about half of the rest, as far as there's room. */
export function stockFit(id: ShipClassId): ShipFit {
	const { upgradeSpace } = SHIPS[id].specs;
	const left = { gun: 0, turret: 0, heavy: 0 };
	const hardpoints = hardpointsOf(id);
	for (const { mount } of hardpoints) left[mount]++;
	left.gun = Math.ceil(left.gun / 2);
	left.turret = Math.floor(left.turret / 2);
	const stock: Record<MountKind, OutfitId> = {
		gun: 'laser',
		turret: 'laser-turret',
		heavy: 'naval-battery'
	};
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
		retroThrusters: !!ship.shipClass && SHIPS[ship.shipClass].flags.hasRetroThrusters,
		inertiaDampeners: !!ship.shipClass && SHIPS[ship.shipClass].flags.hasInertiaDampeners,
		fuel: 0,
		fuelRegen: 0,
		speed: 0,
		acceleration: 0,
		turning: 0,
		healthRepair: 0,
		clickToFly: false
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
		all.inertiaDampeners ||= effects.inertiaDampeners ?? false;
		all.fuel += effects.fuel ?? 0;
		all.fuelRegen += effects.fuelRegen ?? 0;
		all.speed += effects.speed ?? 0;
		all.acceleration += effects.acceleration ?? 0;
		all.turning += effects.turning ?? 0;
		all.healthRepair += effects.healthRepair ?? 0;
		all.clickToFly ||= effects.clickToFly ?? false;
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
		healthRepair: healthRepair + extra.healthRepair,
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
