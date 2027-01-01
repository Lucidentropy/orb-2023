import { seededRandom, type Random } from '$lib/orbitalVelocity/random';
import type {
	DamageType,
	FactionId,
	MountKind,
	OutfitId,
	ShipClassId,
	ShipFit,
	TemperamentId,
	WeaponEditionId
} from '$lib/types/orbitalVelocity';
import {
	clearingTurret,
	hardpointsOf,
	OUTFITS,
	partnersOf,
	spaceUsed,
	stockFit,
	type MountedWeapon
} from './outfits';
import { behaviorOf } from './behaviorClasses';
import { isMiningShip } from './shipCareers';
import { SHIP_KINDS } from './shipKinds';
import { kitOf } from './fighterKits';
import { SHIPS } from './ships';
import { temperamentOf } from './temperaments';
import { SHIP_ARMS } from './shipArms';
import { armedCount, tierArms } from './tierArms';
import { WEAPON_EDITIONS, WEAPONS } from './weapons';

/**
 * What a ship that nobody is playing arms itself from. Most follow their tier (`tierArms`), and a kit
 * with its own lists arms every hardpoint from those instead. Weapons are picked at random.
 */
interface Kit {
	gun?: OutfitId[];
	turret?: OutfitId[];
	/** Keeps to the tier's weapons of these kinds, where it has any. */
	damage?: DamageType[];
	/** The chance that each weapon is one of these editions rather than the usual one. */
	editions?: Partial<Record<WeaponEditionId, number>>;
	/** The chance that each secondary is filled, in place of the usual odds for its temperament. */
	filled?: number;
	/** What goes in its secondaries, in place of the usual. */
	secondary?: OutfitId[];
	/** Turrets inside its hull, on top of what its hardpoints hold. */
	bays?: OutfitId[];
}

export type KitId =
	| 'energy'
	| 'kinetic'
	| 'mixed'
	| 'pirates'
	| 'hunters'
	| 'breakers'
	| 'tethers'
	| 'siege'
	| 'support'
	| 'drones'
	| 'screens'
	| 'lances'
	| 'racks'
	| 'wing'
	| 'guard'
	| 'stock';

const KITS: Record<KitId, Kit> = {
	energy: { damage: ['energy', 'thermal', 'emp'] },
	kinetic: { damage: ['kinetic', 'explosive'] },
	mixed: {},
	pirates: {
		editions: { salvaged: 0.3, damaged: 0.2, smuggled: 0.1 }
	},
	hunters: {
		gun: [
			'autocannon',
			'pulse-laser',
			'needler',
			'phase-cannon',
			'melter',
			'scrambler',
			'corroder',
			'tank-piercer'
		],
		turret: ['autocannon-turret', 'melter-turret', 'prism-turret', 'helix-turret', 'phase-turret'],
		editions: { tuned: 0.2, smuggled: 0.2, salvaged: 0.1 },
		filled: 1,
		secondary: [
			'hornet-pod',
			'javelin-launcher',
			'breaker-launcher',
			'snare-launcher',
			'scorcher-launcher',
			'emp-launcher',
			'anchor-launcher',
			'emp-mine-layer',
			'repair-bot-bay'
		]
	},
	/** Hunters that open a shield up and put slugs through the hole. */
	breakers: {
		gun: ['melter', 'needler', 'phase-cannon', 'disruptor'],
		turret: ['melter-turret', 'breach-turret', 'helix-turret'],
		editions: { tuned: 0.2, smuggled: 0.2 },
		filled: 1,
		secondary: ['breaker-launcher', 'javelin-launcher', 'scorcher-launcher', 'repair-bot-bay']
	},
	/** Small hunters that slow their quarry down and keep it from leaving. */
	tethers: {
		gun: ['scrambler', 'needler', 'tank-piercer'],
		turret: ['ion-turret'],
		filled: 1,
		secondary: ['snare-launcher', 'anchor-launcher', 'emp-mine-layer']
	},
	/** Hunters that stand off and wear a big ship down with long beams and heavy missiles. */
	siege: {
		gun: ['longbow', 'phase-cannon', 'melter', 'shadow-rail', 'furnace-cannon'],
		turret: [
			'furnace-turret',
			'shadow-turret',
			'prism-turret',
			'helix-turret',
			'breach-turret',
			'phase-turret',
			'melter-turret'
		],
		editions: { tuned: 0.3 },
		filled: 1,
		secondary: [
			'cruise-launcher',
			'emp-launcher',
			'breaker-launcher',
			'scorcher-launcher',
			'anchor-launcher',
			'hornet-pod'
		]
	},
	/** Ships that come along to mend the others. */
	support: {
		gun: ['pulse-laser', 'scrambler'],
		turret: ['repair-turret'],
		filled: 1,
		secondary: ['repair-bot-bay', 'interceptor-launcher', 'emp-mine-layer', 'snare-launcher'],
		bays: ['repair-turret', 'repair-turret', 'point-defense']
	},
	drones: { gun: ['laser', 'pulse-laser', 'autocannon', 'rotary-cannon'], turret: [], filled: 0 },
	/** Drones that guard their carrier with point defense and interceptors. */
	screens: {
		gun: [],
		turret: ['point-defense'],
		filled: 1,
		secondary: ['interceptor-launcher'],
		bays: ['point-defense']
	},
	/** Drones built around one beam. */
	lances: { gun: ['particle-beam', 'heavy-laser'], turret: [], filled: 0 },
	/** Drones that are a pair of missile racks. */
	racks: {
		gun: [],
		turret: [],
		filled: 1,
		secondary: ['rocket-pod', 'dart-launcher', 'hornet-pod']
	},
	/** Fighters launched from a carrier. */
	wing: {
		gun: ['laser', 'pulse-laser', 'autocannon'],
		turret: ['laser-turret', 'autocannon-turret'],
		filled: 0.6
	},
	/** Craft that stay by their carrier, with point defense inside and interceptors. */
	guard: {
		gun: ['laser', 'pulse-laser'],
		turret: [],
		filled: 1,
		secondary: ['interceptor-launcher', 'dart-launcher'],
		bays: ['point-defense']
	},
	/** Whatever the class comes with, the same on every one. */
	stock: {}
};

export const KIT_IDS = Object.keys(KITS) as KitId[];

export const isKit = (value: unknown): value is KitId => KIT_IDS.some((id) => id === value);

/**
 * For testing how ships use each weapon: fighters arm every hardpoint with anything that fits it,
 * whatever its weight.
 */
const FIGHTERS_TRY_EVERYTHING = false;
/** Ships shorter than this with guns count as fighters, as `tacticFor` flies them. */
const FIGHTER_LENGTH = 100;

/** Every weapon for each kind of hardpoint, but the mining and salvage tools and tractor beams, which never fire at ships. */
const ANYTHING: Record<'gun' | 'turret', OutfitId[]> = {
	gun: anyFor('gun'),
	turret: anyFor('turret')
};

function anyFor(mount: MountKind): OutfitId[] {
	return Object.values(OUTFITS)
		.filter((outfit) => outfit.mount === mount && outfit.weapon && !outfit.needs)
		.filter(({ weapon }) => {
			const { rocks = 1, turret, tractor, salvage } = WEAPONS[weapon!];
			return !tractor && !salvage && rocks <= 2 && turret?.targets !== 'rocks';
		})
		.map(({ id }) => id);
}

/** What goes in secondaries, for ships shorter than `BIG_SECONDARIES` and the rest. */
const SECONDARIES: Record<'small' | 'big', OutfitId[]> = {
	small: [
		'rocket-pod',
		'missile-launcher',
		'dart-launcher',
		'stiletto-launcher',
		'swarm-rack',
		'bomb-rack',
		'hornet-pod',
		'javelin-launcher',
		'snare-launcher',
		'breaker-launcher',
		'mine-layer',
		'repair-bot-bay'
	],
	big: [
		'missile-launcher',
		'torpedo-tube',
		'heavy-torpedo-tube',
		'emp-torpedo-tube',
		'swarm-rack',
		'deluge-rack',
		'cluster-launcher',
		'stiletto-launcher',
		'javelin-launcher',
		'breaker-launcher',
		'scorcher-launcher',
		'emp-launcher',
		'anchor-launcher',
		'cruise-launcher',
		'mine-layer',
		'emp-mine-layer',
		'interceptor-launcher',
		'repair-bot-bay'
	]
};
const BIG_SECONDARIES = 150;
/** The chance that each of a ship's secondaries is filled. */
const FILLED: Record<TemperamentId, number> = {
	warship: 1,
	raider: 1,
	trader: 0.5,
	hauler: 0.35,
	civilian: 0.25
};
/** The chance that a secondary holds what the ship's class is known for, rather than anything of its size. */
const KEEPS_OWN = 0.7;

/** Ships with at least this many turrets give some of them over to point defense. */
const POINT_DEFENSE_FROM = 6;
/** The share of a ship's upgrade space that its weapons can take, leaving room for what a trader really carries. */
const WEAPON_SPACE = 0.7;

const pickFrom = <T>(list: T[], random: Random): T => list[Math.floor(random() * list.length)];

/** The tier's weapons of the kit's kinds, or all of them if it has none of those. */
function poolOf(list: OutfitId[], kit: Kit): OutfitId[] {
	const { damage } = kit;
	const kept = damage
		? list.filter((id) => damage.includes(WEAPONS[OUTFITS[id].weapon!].type))
		: list;
	return kept.length ? kept : list;
}

function withoutTractors(list: OutfitId[] = []): OutfitId[] | undefined {
	const kept = list.filter((id) => {
		const { tractor, salvage } = WEAPONS[OUTFITS[id].weapon!];
		return !tractor && !salvage;
	});
	return kept.length ? kept : undefined;
}

/** What a ship's weapons are picked with. It comes from its ID, so that everyone sees the same guns on it. */
export const fitRandom = (id: string): Random =>
	seededRandom(Number(id.replace(/\D/g, '')) * 7919 + 13);

/**
 * The share of ships nobody is playing that have a tractor turret for holding ships, among the ones
 * built for battle, which are at least this long with this many turrets, and among patrol ships.
 */
export const SHIP_HOLDERS = { battle: 0.75, patrol: 0.4, length: 225, turrets: 4 };

/** How likely a ship of a class is to have a tractor turret for holding ships. */
export function holdsShips(id: ShipClassId, faction?: FactionId): number {
	const ship = SHIPS[id];
	const { length } = ship.stats;
	const { turrets } = ship.specs;
	const fights = ['warship', 'raider'].includes(temperamentOf(ship).id);
	if (!fights || !SHIP_KINDS[id]?.includes('bounty-hunter')) return 0;
	if (length >= SHIP_HOLDERS.length && turrets >= SHIP_HOLDERS.turrets) return SHIP_HOLDERS.battle;
	const pirate = (faction ?? ship.faction) === 'pirates';
	return !pirate && turrets > 1 && behaviorOf(ship) === 'patrol' ? SHIP_HOLDERS.patrol : 0;
}

/** Armed ships from this tier up have a heat sink this often. */
const SINKS_FROM = 4;
const SINKS = 0.4;

/**
 * The weapons on a ship that nobody is playing: as many and as good as its tier and role give it,
 * as far as there's room. `random` should come from the ship's own ID, so that everyone sees the
 * same guns. One whose class comes with a tractor beam for crates has that too, and warships and
 * patrols often have one for ships (`holdsShips`).
 */
export function npcFit(
	id: ShipClassId,
	random: Random,
	faction?: FactionId,
	kitId?: KitId
): ShipFit {
	if (kitId === 'stock' || kitOf(id) || isMiningShip(id)) return stockFit(id);
	const ship = SHIPS[id];
	const tries =
		FIGHTERS_TRY_EVERYTHING &&
		kitId !== 'drones' &&
		ship.stats.length < FIGHTER_LENGTH &&
		ship.specs.guns > 0;
	const pirate = (faction ?? ship.faction) === 'pirates';
	const kit =
		KITS[kitId ?? (pirate ? 'pirates' : pickFrom(['energy', 'kinetic', 'mixed'] as const, random))];
	const hardpoints = hardpointsOf(id);
	const listed = !!(kit.gun || kit.turret);
	const has = (kind: MountKind) => hardpoints.filter(({ mount }) => mount === kind).length;
	const armed = {
		gun: tries || listed ? has('gun') : armedCount(ship, 'gun', has('gun'), faction),
		turret: tries || listed ? has('turret') : armedCount(ship, 'turret', has('turret'), faction)
	};
	const arms = tierArms(ship);
	// A ship flying for nobody in particular carries what its class is known for.
	const known = kitId || pirate || tries ? undefined : (SHIP_ARMS[id]?.traffic ?? SHIP_ARMS[id]);
	const pools = {
		gun: kit.gun ?? withoutTractors(known?.gun) ?? poolOf(arms.gun, kit),
		turret: kit.turret ?? withoutTractors(known?.turret) ?? poolOf(arms.turret, kit)
	};
	const filled = kit.filled ?? FILLED[temperamentOf(ship, faction).id];
	const anything =
		kit.secondary ?? SECONDARIES[ship.stats.length < BIG_SECONDARIES ? 'small' : 'big'];
	const carried = new Set<OutfitId>();
	let room = ship.specs.upgradeSpace * WEAPON_SPACE;
	const used = { gun: 0, turret: 0, secondary: 0 };
	const choose: Record<MountKind, (count: number) => OutfitId | null> = {
		gun: (count) => {
			const at = used.gun;
			used.gun += count;
			if (at + count > armed.gun || !pools.gun.length) return null;
			return pickFrom(tries ? ANYTHING.gun : pools.gun, random);
		},
		turret: (count) => {
			const at = used.turret;
			used.turret += count;
			if (at + count > armed.turret || !pools.turret.length) return null;
			if (tries) return pickFrom(ANYTHING.turret, random);
			if (armed.turret >= POINT_DEFENSE_FROM && (at % 4 === 3 || (at + count - 1) % 4 === 3))
				return 'point-defense';
			return pickFrom(pools.turret, random);
		},
		heavy: () => 'naval-battery',
		secondary: () => {
			const own = known?.secondary?.[used.secondary++];
			if (random() >= filled) return null;
			const rest = anything.filter((id) => !carried.has(id));
			const keeps = !!own && !carried.has(own) && random() < KEEPS_OWN;
			const pick = keeps ? own : pickFrom(rest.length ? rest : anything, random);
			carried.add(pick);
			return pick;
		}
	};
	const partners = partnersOf(hardpoints);
	const editions: (WeaponEditionId | null)[] = [];
	const mounts: (OutfitId | null)[] = hardpoints.map(() => null);
	hardpoints.forEach(({ mount, outfit: own }, index) => {
		const partner = partners[index];
		// The second of a pair gets whatever the first one got.
		if (partner !== null && partner < index) return;
		const count = partner === null ? 1 : 2;
		const outfit = own ?? choose[mount](count);
		if (!outfit) return;
		const roll = random();
		let odds = 0;
		const edition = (Object.entries(kit.editions ?? {}) as [WeaponEditionId, number][]).find(
			([, chance]) => roll < (odds += chance)
		)?.[0];
		const massOf = (id: OutfitId) =>
			OUTFITS[id].mass * (edition ? WEAPON_EDITIONS[edition].mass : 1) * count;
		// A main battery is part of the ship, so it's there whatever else has to go.
		const mass = massOf(outfit);
		if (mount !== 'heavy' && !tries && mass > room) return;
		room -= mount === 'heavy' ? 0 : mass;
		for (const at of partner === null ? [index] : [index, partner]) {
			mounts[at] = at === index ? outfit : (hardpoints[at].outfit ?? outfit);
			editions[at] = (mount !== 'heavy' && edition) || null;
		}
	});
	const clearing = known && clearingTurret(id);
	if (clearing) {
		mounts[clearing.index] = clearing.outfit;
		editions[clearing.index] = null;
	}
	if (!kitId && !pirate && !tries)
		stockFit(id).mounts.forEach((outfit, i) => {
			const { tractor, salvage } = (outfit && WEAPONS[OUTFITS[outfit].weapon!]) || {};
			if (!tractor && !salvage) return;
			mounts[i] = outfit;
			editions[i] = null;
		});
	if (!kitId && !tries && random() < holdsShips(id, faction)) {
		const places = hardpoints.flatMap(({ mount, outfit }, i) =>
			mount === 'turret' && !outfit && i !== clearing?.index ? [i] : []
		);
		const haulers = places.filter((i) => mounts[i] === 'tractor-turret');
		const armedPlaces = places.filter((i) => mounts[i] && !haulers.includes(i));
		const at = [
			...places.filter((i) => !mounts[i]),
			...armedPlaces.reverse(),
			...haulers.slice(1)
		].find((i) => {
			const swapped = mounts.with(i, 'tractor-turret-b');
			return spaceUsed({ mounts: swapped, outfits: [] }) <= ship.specs.upgradeSpace;
		});
		if (at !== undefined) {
			mounts[at] = 'tractor-turret-b';
			editions[at] = null;
		}
	}
	const cooled = ship.tier >= SINKS_FROM && armed.gun + armed.turret > 0 && random() < SINKS;
	return {
		mounts,
		outfits: cooled ? ['heat-sink'] : [],
		...(editions.some(Boolean) && { editions: mounts.map((_, i) => editions[i] ?? null) })
	};
}

/** Where weapons inside the hull are numbered from, past every hardpoint a ship could have. */
const BAY_INDEX = 1000;
/** The chance that a guard carries a repair beam for its carrier. */
const GUARD_MENDS = 0.5;

/**
 * Turrets inside the hull of a craft or support ship that nobody is playing, on top of what its
 * hardpoints hold. They aren't drawn.
 */
export function npcBays(random: Random, kitId?: KitId): MountedWeapon[] {
	const outfits = [...((kitId && KITS[kitId].bays) ?? [])];
	if (kitId === 'guard' && random() < GUARD_MENDS) outfits.push('repair-turret');
	return outfits.map((outfit, i) => ({
		mount: 'turret',
		at: [0, 0, 0],
		index: BAY_INDEX + i,
		weapon: WEAPONS[OUTFITS[outfit].weapon!]
	}));
}
