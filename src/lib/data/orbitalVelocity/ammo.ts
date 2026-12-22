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

/** The few icons that stand for every kind, by what they look like. */
export type AmmoShape =
	| 'rocket'
	| 'missile'
	| 'pack'
	| 'torpedo'
	| 'bomb'
	| 'mine'
	| 'slug'
	| 'shell'
	| 'flak';

export interface Ammo {
	/** Plural, as it's counted. */
	name: string;
	/** Credits a round. */
	price: number;
	shape: AmmoShape;
}

export const AMMO: Record<AmmoId, Ammo> = {
	rockets: { name: 'Rockets', price: 30, shape: 'rocket' },
	hammers: { name: 'Hammer rockets', price: 90, shape: 'rocket' },
	missiles: { name: 'Missiles', price: 150, shape: 'missile' },
	darts: { name: 'Dart missiles', price: 45, shape: 'missile' },
	stilettos: { name: 'Stilettos', price: 120, shape: 'missile' },
	swarms: { name: 'Swarm packs', price: 260, shape: 'pack' },
	deluges: { name: 'Deluge racks', price: 900, shape: 'pack' },
	clusters: { name: 'Cluster missiles', price: 300, shape: 'missile' },
	interceptors: { name: 'Interceptors', price: 60, shape: 'missile' },
	hornets: { name: 'Hornet packs', price: 110, shape: 'pack' },
	cruiseMissiles: { name: 'Cruise missiles', price: 2400, shape: 'missile' },
	javelins: { name: 'Javelins', price: 320, shape: 'missile' },
	breakers: { name: 'Breaker missiles', price: 240, shape: 'missile' },
	empMissiles: { name: 'EMP missiles', price: 380, shape: 'missile' },
	scorchers: { name: 'Scorcher missiles', price: 280, shape: 'missile' },
	snares: { name: 'Snare missiles', price: 180, shape: 'missile' },
	anchors: { name: 'Anchor missiles', price: 450, shape: 'missile' },
	breachSlugs: { name: 'Breach slugs', price: 70, shape: 'slug' },
	blackSlugs: { name: 'Black slugs', price: 60, shape: 'slug' },
	torpedoes: { name: 'Torpedoes', price: 600, shape: 'torpedo' },
	heavyTorpedoes: { name: 'Heavy torpedoes', price: 1500, shape: 'torpedo' },
	empTorpedoes: { name: 'EMP torpedoes', price: 900, shape: 'torpedo' },
	bombs: { name: 'Bombs', price: 100, shape: 'bomb' },
	mines: { name: 'Mines', price: 140, shape: 'mine' },
	charges: { name: 'Breaching charges', price: 400, shape: 'mine' },
	slugs: { name: 'Railgun slugs', price: 35, shape: 'slug' },
	heavySlugs: { name: 'Heavy rail slugs', price: 120, shape: 'slug' },
	driverSlugs: { name: 'Mass driver slugs', price: 12, shape: 'slug' },
	shells: { name: 'Naval shells', price: 20, shape: 'shell' },
	artilleryShells: { name: 'Artillery shells', price: 90, shape: 'shell' },
	mortarShells: { name: 'Mortar shells', price: 50, shape: 'shell' },
	flak: { name: 'Flak shells', price: 4, shape: 'flak' }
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

/** Every kind of ammunition a ship carries, with its hardpoints added up. */
export function suppliesOf(ship: SavedShip) {
	const kinds = new Map<AmmoId, Loaded[]>();
	for (const magazine of magazinesOf(ship))
		kinds.set(magazine.ammo, [...(kinds.get(magazine.ammo) ?? []), magazine]);
	return [...kinds].map(([ammo, magazines]) => ({
		ammo,
		magazines,
		left: magazines.reduce((sum, { left }) => sum + left, 0),
		most: magazines.reduce((sum, { most }) => sum + most, 0)
	}));
}

/** Roughly how much is left, 0 to 3. At 1 or less it won't last another fight. */
export const supplyLevel = (left: number, most: number) => Math.ceil((left / most) * 3);
export const SUPPLY_WORDS = ['Empty', 'Low', 'Some used', 'Plenty'];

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
