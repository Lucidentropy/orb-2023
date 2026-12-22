import type { SavedShip, ShipClassId, Weapon, WeaponId } from '$lib/types/orbitalVelocity';
import { weaponsOn } from './outfits';
import { SHIPS } from './ships';

/** What a weapon fires that has to be bought, as Escape Velocity's ammunition outfits are. */
export type AmmoId =
	| 'rockets'
	| 'hammers'
	| 'missiles'
	| 'darts'
	| 'stilettos'
	| 'swarms'
	| 'deluges'
	| 'clusters'
	| 'interceptors'
	| 'hornets'
	| 'cruiseMissiles'
	| 'javelins'
	| 'breakers'
	| 'empMissiles'
	| 'scorchers'
	| 'snares'
	| 'anchors'
	| 'breachSlugs'
	| 'blackSlugs'
	| 'torpedoes'
	| 'heavyTorpedoes'
	| 'empTorpedoes'
	| 'bombs'
	| 'mines'
	| 'charges'
	| 'slugs'
	| 'heavySlugs'
	| 'driverSlugs'
	| 'shells'
	| 'artilleryShells'
	| 'mortarShells'
	| 'flak';

export interface Ammo {
	/** Plural, as it's counted. */
	name: string;
	/** Credits a round. */
	price: number;
}

export const AMMO: Record<AmmoId, Ammo> = {
	rockets: { name: 'Rockets', price: 30 },
	hammers: { name: 'Hammer rockets', price: 90 },
	missiles: { name: 'Missiles', price: 150 },
	darts: { name: 'Dart missiles', price: 45 },
	stilettos: { name: 'Stilettos', price: 120 },
	swarms: { name: 'Swarm packs', price: 260 },
	deluges: { name: 'Deluge racks', price: 900 },
	clusters: { name: 'Cluster missiles', price: 300 },
	interceptors: { name: 'Interceptors', price: 60 },
	hornets: { name: 'Hornet packs', price: 110 },
	cruiseMissiles: { name: 'Cruise missiles', price: 2400 },
	javelins: { name: 'Javelins', price: 320 },
	breakers: { name: 'Breaker missiles', price: 240 },
	empMissiles: { name: 'EMP missiles', price: 380 },
	scorchers: { name: 'Scorcher missiles', price: 280 },
	snares: { name: 'Snare missiles', price: 180 },
	anchors: { name: 'Anchor missiles', price: 450 },
	breachSlugs: { name: 'Breach slugs', price: 70 },
	blackSlugs: { name: 'Black slugs', price: 60 },
	torpedoes: { name: 'Torpedoes', price: 600 },
	heavyTorpedoes: { name: 'Heavy torpedoes', price: 1500 },
	empTorpedoes: { name: 'EMP torpedoes', price: 900 },
	bombs: { name: 'Bombs', price: 100 },
	mines: { name: 'Mines', price: 140 },
	charges: { name: 'Breaching charges', price: 400 },
	slugs: { name: 'Railgun slugs', price: 35 },
	heavySlugs: { name: 'Heavy rail slugs', price: 120 },
	driverSlugs: { name: 'Mass driver slugs', price: 12 },
	shells: { name: 'Naval shells', price: 20 },
	artilleryShells: { name: 'Artillery shells', price: 90 },
	mortarShells: { name: 'Mortar shells', price: 50 },
	flak: { name: 'Flak shells', price: 4 }
};

/**
 * What each weapon fires and how many a hardpoint holds on a small ship, before `roundsFor` adds
 * more for longer ones. Weapons left out need nothing: lasers and the like fire on power, and light
 * cannons carry more than a fight uses.
 */
export const WEAPON_AMMO: Partial<Record<WeaponId, { ammo: AmmoId; rounds: number }>> = {
	rocket: { ammo: 'rockets', rounds: 14 },
	'hammer-rocket': { ammo: 'hammers', rounds: 8 },
	missile: { ammo: 'missiles', rounds: 8 },
	'dart-missile': { ammo: 'darts', rounds: 16 },
	stiletto: { ammo: 'stilettos', rounds: 10 },
	swarm: { ammo: 'swarms', rounds: 6 },
	deluge: { ammo: 'deluges', rounds: 3 },
	cluster: { ammo: 'clusters', rounds: 6 },
	'missile-turret': { ammo: 'missiles', rounds: 10 },
	interceptor: { ammo: 'interceptors', rounds: 16 },
	hornet: { ammo: 'hornets', rounds: 10 },
	'cruise-missile': { ammo: 'cruiseMissiles', rounds: 2 },
	javelin: { ammo: 'javelins', rounds: 8 },
	breaker: { ammo: 'breakers', rounds: 8 },
	'emp-missile': { ammo: 'empMissiles', rounds: 5 },
	scorcher: { ammo: 'scorchers', rounds: 6 },
	snare: { ammo: 'snares', rounds: 8 },
	anchor: { ammo: 'anchors', rounds: 4 },
	'breach-turret': { ammo: 'breachSlugs', rounds: 20 },
	'shadow-rail': { ammo: 'blackSlugs', rounds: 24 },
	'shadow-turret': { ammo: 'blackSlugs', rounds: 20 },
	torpedo: { ammo: 'torpedoes', rounds: 4 },
	'heavy-torpedo': { ammo: 'heavyTorpedoes', rounds: 2 },
	'emp-torpedo': { ammo: 'empTorpedoes', rounds: 3 },
	bomb: { ammo: 'bombs', rounds: 8 },
	mine: { ammo: 'mines', rounds: 6 },
	'breaching-charge': { ammo: 'charges', rounds: 4 },
	railgun: { ammo: 'slugs', rounds: 30 },
	'rail-turret': { ammo: 'slugs', rounds: 24 },
	'rail-battery': { ammo: 'heavySlugs', rounds: 16 },
	'mass-driver': { ammo: 'driverSlugs', rounds: 60 },
	'naval-gun': { ammo: 'shells', rounds: 40 },
	artillery: { ammo: 'artilleryShells', rounds: 18 },
	'mortar-battery': { ammo: 'mortarShells', rounds: 24 },
	'flak-turret': { ammo: 'flak', rounds: 150 }
};

/** What a weapon fires, or null if it never runs out. */
export const ammoOf = ({ id }: Pick<Weapon, 'id'>): AmmoId | null => WEAPON_AMMO[id]?.ammo ?? null;

/** Rounds a hardpoint holds with a weapon on a ship `length` long, or null for one that needs none. */
export function roundsFor({ id }: Pick<Weapon, 'id'>, length: number): number | null {
	const known = WEAPON_AMMO[id];
	return known ? Math.round(known.rounds * (1 + length / 300)) : null;
}

/** Rounds a pilot's hardpoint holds when full. */
export const fullRounds = (shipClass: ShipClassId, weapon: Pick<Weapon, 'id'>) =>
	roundsFor(weapon, SHIPS[shipClass].stats.length);

/**
 * Rounds left on each hardpoint, kept on the saved ship. Null is full, so ships and weapons start
 * full. Hardpoints whose weapon changed are full again, as the outfit comes loaded.
 */
export function keptRounds(before: SavedShip, after: SavedShip): SavedShip['rounds'] {
	if (before.shipClass !== after.shipClass || !before.rounds) return undefined;
	const rounds = after.mounts.map((outfit, index) =>
		outfit === before.mounts[index] ? (before.rounds?.[index] ?? null) : null
	);
	return rounds.some((left) => left !== null) ? rounds : undefined;
}

/** A hardpoint whose weapon takes ammunition: what it fires, how many it has left and holds. */
export interface Loaded {
	index: number;
	ammo: AmmoId;
	left: number;
	most: number;
}

export function magazinesOf(ship: SavedShip): Loaded[] {
	return weaponsOn(ship).flatMap(({ index, weapon }) => {
		const ammo = ammoOf(weapon);
		const most = fullRounds(ship.shipClass, weapon);
		if (!ammo || most === null) return [];
		const left = Math.max(0, Math.min(most, ship.rounds?.[index] ?? most));
		return [{ index, ammo, left, most }];
	});
}

/** The rounds to keep on a saved ship: null where a hardpoint is full, and nothing at all when every one is. */
function tidy(ship: SavedShip, left: Map<number, number>): SavedShip['rounds'] {
	const rounds = ship.mounts.map((_, index) => left.get(index) ?? null);
	return rounds.some((count) => count !== null) ? rounds : undefined;
}

function roundsWith(ship: SavedShip, left: Map<number, number>): SavedShip {
	const next = { ...ship };
	delete next.rounds;
	const rounds = tidy(ship, left);
	return rounds ? { ...next, rounds } : next;
}

/**
 * Takes the rounds a pilot fired since their last update off their ship. Anything that isn't a
 * list of whole numbers is ignored, so rounds only ever go down this way.
 */
export function spendRounds(ship: SavedShip, spent: unknown): SavedShip {
	if (!Array.isArray(spent) || spent.length > ship.mounts.length) return ship;
	if (!spent.some((count) => typeof count === 'number' && count > 0)) return ship;
	const left = new Map<number, number>();
	for (const { index, left: had, most } of magazinesOf(ship)) {
		const count = spent[index];
		const used = typeof count === 'number' && Number.isInteger(count) && count > 0 ? count : 0;
		const now = Math.max(0, had - used);
		if (now < most) left.set(index, now);
	}
	return roundsWith(ship, left);
}

/** What filling up one kind of ammunition, or every kind, costs, and the ship once it's done. */
export function rearmOf(
	ship: SavedShip,
	ammo?: AmmoId | null
): { cost: number; rounds: number; ship: SavedShip } {
	const left = new Map<number, number>();
	let cost = 0;
	let rounds = 0;
	for (const magazine of magazinesOf(ship)) {
		if (ammo && magazine.ammo !== ammo) {
			if (magazine.left < magazine.most) left.set(magazine.index, magazine.left);
			continue;
		}
		const missing = magazine.most - magazine.left;
		rounds += missing;
		cost += missing * AMMO[magazine.ammo].price;
	}
	return { cost, rounds, ship: roundsWith(ship, left) };
}

export const isAmmo = (value: unknown): value is AmmoId =>
	typeof value === 'string' && Object.hasOwn(AMMO, value);

/** Reads the rounds kept on a saved ship. */
export function readRounds(ship: SavedShip, value: unknown): SavedShip['rounds'] {
	if (!Array.isArray(value) || value.length > ship.mounts.length) return undefined;
	const left = new Map<number, number>();
	value.forEach((count, index) => {
		if (typeof count === 'number' && Number.isInteger(count) && count >= 0) left.set(index, count);
	});
	const kept = magazinesOf({ ...ship, rounds: ship.mounts.map((_, i) => left.get(i) ?? null) });
	return tidy(ship, new Map(kept.filter((m) => m.left < m.most).map((m) => [m.index, m.left])));
}
