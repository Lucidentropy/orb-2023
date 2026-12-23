import type { Random } from '$lib/orbitalVelocity/random';
import type {
	DamageType,
	FactionId,
	MountKind,
	OutfitId,
	ShipClassId,
	ShipFit,
	WeaponEditionId
} from '$lib/types/orbitalVelocity';
import { hardpointsOf, OUTFITS, partnersOf, type MountedWeapon } from './outfits';
import { SHIPS } from './ships';
import { temperamentOf, type TemperamentId } from './temperaments';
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
	/** Guns it might have on top of its tier's. */
	extra?: OutfitId[];
	/** The chance that each weapon is one of these editions rather than the usual one. */
	editions?: Partial<Record<WeaponEditionId, number>>;
	/** The chance that its last gun is a launcher, in place of the usual odds for its temperament. */
	launcher?: number;
	/** What that launcher is, and what goes in its launch bays, in place of the usual. */
	launchers?: OutfitId[];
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
	| 'guard';

const KITS: Record<KitId, Kit> = {
	energy: { damage: ['energy', 'thermal', 'emp'] },
	kinetic: { damage: ['kinetic', 'explosive'] },
	mixed: {},
	pirates: {
		extra: ['rocket-pod'],
		editions: { salvaged: 0.3, damaged: 0.2, smuggled: 0.1 }
	},
	hunters: {
		gun: ['autocannon', 'pulse-laser', 'needler', 'phase-cannon', 'melter', 'scrambler'],
		turret: ['autocannon-turret', 'melter-turret', 'prism-turret', 'helix-turret', 'phase-turret'],
		editions: { tuned: 0.2, smuggled: 0.2, salvaged: 0.1 },
		launcher: 1,
		launchers: [
			'hornet-pod',
			'javelin-launcher',
			'breaker-launcher',
			'snare-launcher',
			'scorcher-launcher',
			'emp-launcher',
			'anchor-launcher'
		],
		bays: [
			'hornet-pod',
			'javelin-launcher',
			'breaker-launcher',
			'anchor-launcher',
			'scorcher-launcher',
			'emp-launcher',
			'snare-launcher',
			'cruise-launcher'
		]
	},
	/** Hunters that open a shield up and put slugs through the hole. */
	breakers: {
		gun: ['melter', 'needler', 'phase-cannon'],
		turret: ['melter-turret', 'breach-turret', 'helix-turret'],
		editions: { tuned: 0.2, smuggled: 0.2 },
		launcher: 1,
		launchers: ['breaker-launcher', 'javelin-launcher'],
		bays: ['breaker-launcher', 'javelin-launcher', 'scorcher-launcher']
	},
	/** Small hunters that hang on with a tractor beam and keep their quarry from leaving. */
	tethers: {
		gun: ['tractor-beam', 'tractor-beam', 'scrambler', 'needler'],
		turret: ['tractor-turret'],
		launcher: 1,
		launchers: ['snare-launcher', 'anchor-launcher'],
		bays: ['snare-launcher', 'anchor-launcher']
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
			'tractor-turret',
			'melter-turret'
		],
		editions: { tuned: 0.3 },
		launcher: 1,
		launchers: ['cruise-launcher', 'emp-launcher', 'anchor-launcher', 'scorcher-launcher'],
		bays: [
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
		launcher: 0,
		bays: ['repair-turret', 'repair-turret', 'point-defense']
	},
	drones: { gun: ['laser', 'pulse-laser', 'autocannon', 'rotary-cannon'], turret: [], launcher: 0 },
	/** Drones that guard their carrier: a point defense turret, and interceptors in a bay. */
	screens: {
		gun: [],
		turret: ['point-defense'],
		launcher: 0,
		bays: ['interceptor-launcher', 'point-defense']
	},
	/** Drones built around one beam. */
	lances: { gun: ['particle-beam', 'heavy-laser'], turret: [], launcher: 0 },
	/** Drones that are a pair of missile racks. */
	racks: { gun: ['rocket-pod', 'dart-launcher', 'hornet-pod'], turret: [], launcher: 0 },
	/** Fighters launched from a carrier. */
	wing: {
		gun: ['laser', 'pulse-laser', 'autocannon'],
		turret: ['laser-turret', 'autocannon-turret'],
		launcher: 0.4
	},
	/** Craft that stay by their carrier, with point defense and interceptors in their bays. */
	guard: { gun: ['laser', 'pulse-laser'], turret: [], launcher: 0 }
};

export const KIT_IDS = Object.keys(KITS) as KitId[];

export const isKit = (value: unknown): value is KitId =>
	KIT_IDS.some((id) => id === value);

/**
 * For testing how ships use each weapon: fighters arm every hardpoint with anything that fits it,
 * whatever its weight.
 */
const FIGHTERS_TRY_EVERYTHING = false;
/** Ships shorter than this with guns count as fighters, as `tacticFor` flies them. */
const FIGHTER_LENGTH = 100;

/** Every weapon for each kind of hardpoint, but the mining tools, which never fire at ships. */
const ANYTHING: Record<'gun' | 'turret', OutfitId[]> = {
	gun: anyFor('gun'),
	turret: anyFor('turret')
};

function anyFor(mount: MountKind): OutfitId[] {
	return Object.values(OUTFITS)
		.filter((outfit) => outfit.mount === mount && outfit.weapon && !outfit.needs)
		.filter(({ weapon }) => {
			const { rocks = 1, turret } = WEAPONS[weapon!];
			return rocks <= 2 && turret?.targets !== 'rocks';
		})
		.map(({ id }) => id);
}

/** Launchers for a ship's last gun, for ships shorter than `BIG_LAUNCHERS` and the rest. */
const LAUNCHERS: Record<'small' | 'big', OutfitId[]> = {
	small: [
		'rocket-pod',
		'missile-launcher',
		'dart-launcher',
		'stiletto-launcher',
		'bomb-rack',
		'hornet-pod',
		'javelin-launcher',
		'snare-launcher',
		'breaker-launcher'
	],
	big: [
		'missile-launcher',
		'torpedo-tube',
		'swarm-rack',
		'emp-torpedo-tube',
		'stiletto-launcher',
		'javelin-launcher',
		'breaker-launcher',
		'scorcher-launcher',
		'emp-launcher',
		'cruise-launcher'
	]
};
const BIG_LAUNCHERS = 150;
/** Ships below this tier never carry a launcher, unless their kit says otherwise. */
const LAUNCHERS_FROM = 3;
/** The chance that a ship has a launcher in place of its last gun. */
const LAUNCHER_ODDS: Record<TemperamentId, number> = {
	warship: 0.45,
	raider: 0.35,
	trader: 0.1,
	hauler: 0.05,
	civilian: 0.05
};
/**
 * Ships from `MEDIUM` long nearly all carry a launcher, from tier 2, on a turret if they have no
 * guns. From `LARGE` they always do, and one turret in four is a launcher as well.
 */
const MEDIUM = 100;
const LARGE = 400;
const MEDIUM_LAUNCHER_ODDS: Record<TemperamentId, number> = {
	warship: 0.95,
	raider: 0.9,
	trader: 0.7,
	hauler: 0.6,
	civilian: 0.5
};
/** What the launcher turrets on large ships carry. Swarms come up most, for the volleys. */
const BATTERY_LAUNCHERS: OutfitId[] = [
	'swarm-rack',
	'swarm-rack',
	'deluge-rack',
	'missile-launcher',
	'missile-turret',
	'torpedo-tube',
	'heavy-torpedo-tube',
	'emp-torpedo-tube',
	'cluster-launcher',
	'hornet-pod',
	'javelin-launcher',
	'breaker-launcher',
	'cruise-launcher'
];

/** Ships with at least this many turrets give some of them over to point defense. */
const POINT_DEFENSE_FROM = 6;
/** The share of a ship's upgrade space that its weapons can take, leaving room for what a trader really carries. */
const WEAPON_SPACE = 0.7;

const pickFrom = <T>(list: T[], random: Random): T => list[Math.floor(random() * list.length)];

/** The tier's weapons of the kit's kinds, or all of them if it has none of those. */
function poolOf(list: OutfitId[], kit: Kit, extra: OutfitId[] = []): OutfitId[] {
	const { damage } = kit;
	const kept = damage
		? list.filter((id) => damage.includes(WEAPONS[OUTFITS[id].weapon!].type))
		: list;
	return [...(kept.length ? kept : list), ...extra];
}

/**
 * The weapons on a ship that nobody is playing: as many and as good as its tier and role give it,
 * as far as there's room. `random` should come from the ship's own ID, so that everyone sees the
 * same guns.
 */
export function npcFit(
	id: ShipClassId,
	random: Random,
	faction?: FactionId,
	kitId?: KitId
): ShipFit {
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
	const known = kitId || pirate || tries ? undefined : SHIP_ARMS[id];
	const launcher = (outfit: OutfitId) => !!WEAPONS[OUTFITS[outfit].weapon!]?.secondary;
	const ownGuns = known?.gun?.filter((outfit) => !launcher(outfit)) ?? [];
	const ownLaunchers = known?.gun?.filter(launcher) ?? [];
	const pools = {
		gun: kit.gun ?? (ownGuns.length ? ownGuns : poolOf(arms.gun, kit, kit.extra)),
		turret: kit.turret ?? known?.turret ?? poolOf(arms.turret, kit)
	};
	const { length } = ship.stats;
	const temperament = temperamentOf(ship, faction).id;
	const odds =
		kit.launcher ??
		(length >= LARGE
			? 1
			: length >= MEDIUM
				? ship.tier < 2
					? 0
					: MEDIUM_LAUNCHER_ODDS[temperament]
				: ship.tier < LAUNCHERS_FROM
					? 0
					: LAUNCHER_ODDS[temperament]);
	const launches = random() < odds;
	const batteries = length >= LARGE && !tries && kit.launcher !== 0;
	// Large ships with only a pair of guns keep them as guns, having launcher turrets.
	const launcherAt = launches && !(batteries && armed.gun <= 2) ? armed.gun - 1 : -1;
	const launchers =
		kit.launchers ??
		(ownLaunchers.length ? ownLaunchers : LAUNCHERS[length < BIG_LAUNCHERS ? 'small' : 'big']);
	// Ships without guns to give over put their launcher on their first turret instead.
	const turretLauncher = launches && !armed.gun;
	const turrets = has('turret');
	if (turretLauncher && !armed.turret && turrets) armed.turret = turrets % 2 ? 1 : 2;
	let turretPicks = 0;
	let room = ship.specs.upgradeSpace * WEAPON_SPACE;
	const used = { gun: 0, turret: 0 };
	const choose: Record<MountKind, (count: number) => OutfitId | null> = {
		gun: (count) => {
			const at = used.gun;
			used.gun += count;
			if (at + count > armed.gun) return null;
			const launches = at <= launcherAt && launcherAt < at + count;
			return pickFrom(tries ? ANYTHING.gun : launches ? launchers : pools.gun, random);
		},
		turret: (count) => {
			const at = used.turret;
			used.turret += count;
			if (at + count > armed.turret || !pools.turret.length) return null;
			if (tries) return pickFrom(ANYTHING.turret, random);
			if (armed.turret >= POINT_DEFENSE_FROM && (at % 4 === 3 || (at + count - 1) % 4 === 3))
				return 'point-defense';
			const pick = turretPicks++;
			if (batteries && pick % 3 === 1) return pickFrom(BATTERY_LAUNCHERS, random);
			if (turretLauncher && !pick)
				return pickFrom(
					launchers.filter((id) => id !== 'bomb-rack'),
					random
				);
			return pickFrom(pools.turret, random);
		},
		heavy: () => 'naval-battery'
	};
	const partners = partnersOf(hardpoints);
	const editions: (WeaponEditionId | null)[] = [];
	const mounts: (OutfitId | null)[] = hardpoints.map(() => null);
	hardpoints.forEach(({ mount, outfit: own }, index) => {
		const partner = partners[index];
		// The second of a pair gets whatever the first one got.
		if (partner !== null && partner < index) return;
		const count = partner === null ? 1 : 2;
		let outfit = own ?? choose[mount](count);
		if (!outfit) return;
		const roll = random();
		let odds = 0;
		const edition = (Object.entries(kit.editions ?? {}) as [WeaponEditionId, number][]).find(
			([, chance]) => roll < (odds += chance)
		)?.[0];
		const massOf = (id: OutfitId) =>
			OUTFITS[id].mass * (edition ? WEAPON_EDITIONS[edition].mass : 1) * count;
		// A launcher too heavy for the room left gives way to a gun.
		if (!tries && !own && massOf(outfit) > room && OUTFITS[outfit].weapon) {
			const gun = mount === 'gun' && WEAPONS[OUTFITS[outfit].weapon!].secondary;
			if (gun) outfit = pickFrom(pools.gun, random);
		}
		// A main battery is part of the ship, so it's there whatever else has to go.
		const mass = massOf(outfit);
		if (mount !== 'heavy' && !tries && mass > room) return;
		room -= mount === 'heavy' ? 0 : mass;
		for (const at of partner === null ? [index] : [index, partner]) {
			mounts[at] = at === index ? outfit : (hardpoints[at].outfit ?? outfit);
			editions[at] = (mount !== 'heavy' && edition) || null;
		}
	});
	return {
		mounts,
		outfits: [],
		...(editions.some(Boolean) && { editions: mounts.map((_, i) => editions[i] ?? null) })
	};
}

/** Where launch bays are numbered from, past every hardpoint a ship could have. */
export const BAY_INDEX = 1000;
/** Ships from this long carry launch bays, two of them, and one more for every `BAY_EVERY` px past `LARGE`. */
const BAYS_FROM = MEDIUM;
const BAY_EVERY = 200;
const MOST_BAYS = 10;
/** What goes in the bays: something to fire at a ship, something for close in, and on large ships more of both. */
const BAY_ATTACK: OutfitId[] = [
	'missile-launcher',
	'swarm-rack',
	'swarm-rack',
	'dart-launcher',
	'stiletto-launcher',
	'rocket-pod',
	'cluster-launcher',
	'hornet-pod',
	'javelin-launcher',
	'breaker-launcher',
	'scorcher-launcher',
	'snare-launcher'
];
const BAY_HEAVY: OutfitId[] = [
	'cruise-launcher',
	'emp-launcher',
	'anchor-launcher',
	'swarm-rack',
	'deluge-rack',
	'torpedo-tube',
	'heavy-torpedo-tube',
	'emp-torpedo-tube',
	'missile-launcher'
];
/** What fighters that aren't drones carry beside their guns: light missiles, and the odd swarm. */
const BAY_FIGHTER: OutfitId[] = [
	'missile-launcher',
	'missile-launcher',
	'dart-launcher',
	'stiletto-launcher',
	'rocket-pod',
	'swarm-rack',
	'hornet-pod',
	'javelin-launcher',
	'snare-launcher'
];
/** Fighters with these temperaments carry missile bays. */
const FIGHTER_BAYS: TemperamentId[] = ['warship', 'raider'];
const BAY_CLOSE: OutfitId[] = [
	'mine-layer',
	'interceptor-launcher',
	'torpedo-tube',
	'emp-torpedo-tube'
];

/** Craft that carry only what's on their hardpoints. */
const NO_BAYS: KitId[] = ['drones', 'lances', 'racks', 'wing'];

/**
 * The launch bays of a ship that nobody is playing: launchers in the hull, past its hardpoints, that
 * it only opens up with once it's fighting. They aren't drawn, and fire from the hull as turrets do.
 * Fighters of warships and raiders get two of missiles, medium ships two and large ones more, always
 * with interceptors and mines among them.
 */
export function npcBays(
	id: ShipClassId,
	random: Random,
	kitId?: KitId,
	faction?: FactionId
): MountedWeapon[] {
	const ship = SHIPS[id];
	const { length } = ship.stats;
	if (kitId === 'guard') return guardBays(random);
	if (kitId && NO_BAYS.includes(kitId)) return [];
	const fighter = length < BAYS_FROM;
	if (fighter && !FIGHTER_BAYS.includes(temperamentOf(ship, faction).id)) return [];
	const large = length >= LARGE;
	const count = large ? Math.min(MOST_BAYS, 4 + Math.floor((length - LARGE) / BAY_EVERY)) : 2;
	const own = kitId && KITS[kitId].bays;
	const picks: OutfitId[] = own
		? []
		: fighter
			? [pickFrom(BAY_FIGHTER, random), pickFrom(BAY_FIGHTER, random)]
			: large
				? ['interceptor-launcher', 'mine-layer']
				: [pickFrom(BAY_ATTACK, random), pickFrom(BAY_CLOSE, random)];
	// A kit with bays of its own carries a spread of them, starting anywhere in its list.
	const first = own ? Math.floor(random() * own.length) : 0;
	while (picks.length < count)
		picks.push(
			own
				? own[(first + picks.length) % own.length]
				: pickFrom(picks.length % 2 ? BAY_ATTACK : BAY_HEAVY, random)
		);
	const spots = hardpointsOf(id);
	return picks.map((outfit, i) => {
		const spot = spots.length ? spots[Math.floor((i * spots.length) / count)] : null;
		const weapon = WEAPONS[OUTFITS[outfit].weapon!];
		return {
			// Mines are dropped where the ship is, so they don't need a turret to aim.
			mount: weapon.guidance === 'bomb' ? 'gun' : 'turret',
			at: spot?.at ?? [0, 0, 0],
			size: spot?.size,
			index: BAY_INDEX + i,
			weapon
		};
	});
}

/** The chance that a guard carries a repair beam for its carrier. */
const GUARD_MENDS = 0.5;

/** A guard's bays: point defense, interceptors for what gets past it, and often a repair beam for its carrier. */
function guardBays(random: Random): MountedWeapon[] {
	const outfits: OutfitId[] = ['point-defense', 'interceptor-launcher'];
	if (random() < GUARD_MENDS) outfits.push('repair-turret');
	return outfits.map((outfit, i) => ({
		mount: 'turret',
		at: [0, 0, 0],
		index: BAY_INDEX + i,
		weapon: WEAPONS[OUTFITS[outfit].weapon!]
	}));
}
