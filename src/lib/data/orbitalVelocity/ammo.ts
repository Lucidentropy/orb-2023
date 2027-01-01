import type { SavedShip, ShipClassId, Weapon, WeaponId } from '$lib/types/orbitalVelocity';
import { weaponsOn } from './outfits';
import { isNomad, NOMAD } from './shipCareers';
import { SHIPS } from './ships';
import { WEAPONS } from './weapons';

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
	| 'disablingTorpedoes'
	| 'bombs'
	| 'mines'
	| 'empMines'
	| 'repairBots'
	| 'charges'
	| 'slugs'
	| 'heavySlugs'
	| 'driverSlugs'
	| 'shells'
	| 'artilleryShells'
	| 'mortarShells'
	| 'flak';

/** The icons that stand for every kind, by what they look like. */
export type AmmoShape =
	| 'rocket'
	| 'missile'
	| 'pack'
	| 'torpedo'
	| 'bomb'
	| 'mine'
	| 'empMine'
	| 'charge'
	| 'cluster'
	| 'emp'
	| 'interceptor'
	| 'snare'
	| 'bot'
	| 'slug'
	| 'shell'
	| 'flak';

export interface Ammo {
	/** Plural, as it's counted. */
	name: string;
	/** What a secondary's button calls it. */
	one?: string;
	/** Credits a round. */
	price: number;
	shape: AmmoShape;
}

export const AMMO: Record<AmmoId, Ammo> = {
	rockets: { name: 'Rockets', one: 'Rocket', price: 30, shape: 'rocket' },
	hammers: { name: 'Hammer rockets', one: 'Hammer rocket', price: 90, shape: 'rocket' },
	missiles: { name: 'Missiles', one: 'Missile', price: 150, shape: 'missile' },
	darts: { name: 'Dart missiles', one: 'Dart missile', price: 45, shape: 'missile' },
	stilettos: { name: 'Stilettos', one: 'Stiletto missile', price: 120, shape: 'missile' },
	swarms: { name: 'Swarm packs', one: 'Swarm missiles', price: 260, shape: 'pack' },
	deluges: { name: 'Deluge racks', one: 'Deluge missiles', price: 900, shape: 'pack' },
	clusters: { name: 'Cluster missiles', one: 'Cluster missile', price: 300, shape: 'cluster' },
	interceptors: { name: 'Interceptors', one: 'Interceptor', price: 60, shape: 'interceptor' },
	hornets: { name: 'Hornet packs', one: 'Hornet missiles', price: 110, shape: 'pack' },
	cruiseMissiles: { name: 'Cruise missiles', one: 'Cruise missile', price: 2400, shape: 'missile' },
	javelins: { name: 'Javelins', one: 'Javelin missile', price: 320, shape: 'missile' },
	breakers: { name: 'Breaker missiles', one: 'Breaker missile', price: 240, shape: 'missile' },
	empMissiles: { name: 'EMP missiles', one: 'EMP missile', price: 380, shape: 'emp' },
	scorchers: { name: 'Scorcher missiles', one: 'Scorcher missile', price: 280, shape: 'missile' },
	snares: { name: 'Snare missiles', one: 'Snare missile', price: 180, shape: 'snare' },
	anchors: { name: 'Anchor missiles', one: 'Anchor missile', price: 450, shape: 'snare' },
	breachSlugs: { name: 'Breach slugs', price: 70, shape: 'slug' },
	blackSlugs: { name: 'Black slugs', price: 60, shape: 'slug' },
	torpedoes: { name: 'Torpedoes', one: 'Torpedo', price: 600, shape: 'torpedo' },
	heavyTorpedoes: { name: 'Heavy torpedoes', one: 'Heavy torpedo', price: 1500, shape: 'torpedo' },
	empTorpedoes: { name: 'EMP torpedoes', one: 'EMP torpedo', price: 900, shape: 'emp' },
	disablingTorpedoes: {
		name: 'Disabling torpedoes',
		one: 'Disabling torpedo',
		price: 1000,
		shape: 'emp'
	},
	bombs: { name: 'Bombs', one: 'Bomb', price: 100, shape: 'bomb' },
	mines: { name: 'Mines', one: 'Mine', price: 140, shape: 'mine' },
	empMines: { name: 'EMP mines', one: 'EMP mine', price: 220, shape: 'empMine' },
	repairBots: { name: 'Repair bots', one: 'Repair bot', price: 250, shape: 'bot' },
	charges: { name: 'Breaching charges', one: 'Breaching charge', price: 400, shape: 'charge' },
	slugs: { name: 'Railgun slugs', price: 35, shape: 'slug' },
	heavySlugs: { name: 'Heavy rail slugs', price: 120, shape: 'slug' },
	driverSlugs: { name: 'Mass driver slugs', price: 12, shape: 'slug' },
	shells: { name: 'Naval shells', price: 20, shape: 'shell' },
	artilleryShells: { name: 'Artillery shells', price: 90, shape: 'shell' },
	mortarShells: { name: 'Mortar shells', price: 50, shape: 'shell' },
	flak: { name: 'Flak shells', price: 4, shape: 'flak' }
};

/**
 * What each weapon fires and how many a hardpoint holds: on a ship 100 long for secondaries, and on
 * a small one for the rest. `roundsFor` works out how many more a longer ship holds. Weapons left out need nothing: lasers and the like fire on power, and light
 * cannons carry more than a fight uses.
 */
export const WEAPON_AMMO: Partial<Record<WeaponId, { ammo: AmmoId; rounds: number }>> = {
	rocket: { ammo: 'rockets', rounds: 30 },
	'hammer-rocket': { ammo: 'hammers', rounds: 14 },
	missile: { ammo: 'missiles', rounds: 15 },
	'dart-missile': { ammo: 'darts', rounds: 30 },
	stiletto: { ammo: 'stilettos', rounds: 18 },
	swarm: { ammo: 'swarms', rounds: 10 },
	deluge: { ammo: 'deluges', rounds: 5 },
	cluster: { ammo: 'clusters', rounds: 12 },
	'missile-turret': { ammo: 'missiles', rounds: 10 },
	interceptor: { ammo: 'interceptors', rounds: 30 },
	hornet: { ammo: 'hornets', rounds: 18 },
	'cruise-missile': { ammo: 'cruiseMissiles', rounds: 3 },
	javelin: { ammo: 'javelins', rounds: 14 },
	breaker: { ammo: 'breakers', rounds: 14 },
	'emp-missile': { ammo: 'empMissiles', rounds: 9 },
	scorcher: { ammo: 'scorchers', rounds: 11 },
	snare: { ammo: 'snares', rounds: 14 },
	anchor: { ammo: 'anchors', rounds: 7 },
	'breach-turret': { ammo: 'breachSlugs', rounds: 20 },
	'shadow-rail': { ammo: 'blackSlugs', rounds: 24 },
	'shadow-turret': { ammo: 'blackSlugs', rounds: 20 },
	torpedo: { ammo: 'torpedoes', rounds: 6 },
	'heavy-torpedo': { ammo: 'heavyTorpedoes', rounds: 3 },
	'emp-torpedo': { ammo: 'empTorpedoes', rounds: 5 },
	'disabling-torpedo': { ammo: 'disablingTorpedoes', rounds: 5 },
	bomb: { ammo: 'bombs', rounds: 14 },
	mine: { ammo: 'mines', rounds: 5 },
	'emp-mine': { ammo: 'empMines', rounds: 5 },
	'repair-bot': { ammo: 'repairBots', rounds: 6 },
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

const FIRED_BY = Object.fromEntries(
	Object.entries(WEAPON_AMMO)
		.reverse()
		.map(([weapon, { ammo }]) => [ammo, weapon])
) as Record<AmmoId, WeaponId>;

/** The first weapon that fires a kind of ammunition. */
export const weaponFiring = (id: AmmoId): Weapon => WEAPONS[FIRED_BY[id]];

/** Shots that don't make a picture: black slugs only show in front of something, and flak is a gray speck. */
const PLAIN_SHOTS: Weapon['shot'][] = ['dark', 'flak'];

/** The kinds that there's a picture of. The rest have their icon. */
export const PICTURED_AMMO = (Object.keys(AMMO) as AmmoId[]).filter(
	(id) => !PLAIN_SHOTS.includes(weaponFiring(id).shot)
);

/** The share of a secondary's rounds that even the smallest ship has room for. */
const LEAST_STORES = 0.4;

/** Rounds a hardpoint holds with a weapon on a ship `length` long, or null for one that needs none. */
export function roundsFor({ id }: Pick<Weapon, 'id'>, length: number): number | null {
	const known = WEAPON_AMMO[id];
	if (!known) return null;
	const share = WEAPONS[id].secondary ? Math.max(LEAST_STORES, length / 100) : 1 + length / 300;
	return Math.max(1, Math.round(known.rounds * share));
}

/** Rounds a pilot's hardpoint holds when full. */
export const fullRounds = (shipClass: ShipClassId, weapon: Pick<Weapon, 'id'>) =>
	roundsFor(weapon, SHIPS[shipClass].stats.length);

/**
 * Rounds left on each hardpoint, kept on the saved ship. Null is full, so ships and weapons start
 * full. A weapon that moved to another hardpoint takes its rounds along, and one that's new comes
 * loaded.
 */
export function keptRounds(before: SavedShip, after: SavedShip): SavedShip['rounds'] {
	if (before.shipClass !== after.shipClass || !before.rounds) return undefined;
	const stayed = (index: number) => after.mounts[index] === before.mounts[index];
	const moved = before.mounts.flatMap((outfit, index) =>
		outfit && !stayed(index) ? [{ outfit, left: before.rounds?.[index] ?? null }] : []
	);
	const rounds = after.mounts.map((outfit, index) => {
		if (stayed(index)) return before.rounds?.[index] ?? null;
		const from = moved.findIndex((one) => one.outfit === outfit);
		return from < 0 ? null : moved.splice(from, 1)[0].left;
	});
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

/** What a round costs for a ship. Nomads pay a share. */
export const roundPrice = (shipClass: ShipClassId, ammo: AmmoId): number =>
	isNomad(shipClass) ? Math.ceil(AMMO[ammo].price * NOMAD.pays) : AMMO[ammo].price;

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
		cost += missing * roundPrice(ship.shipClass, magazine.ammo);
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
