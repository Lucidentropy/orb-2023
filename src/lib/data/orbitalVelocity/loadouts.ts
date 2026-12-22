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
import { hardpointsOf, OUTFITS, partnersOf } from './outfits';
import { SHIPS } from './ships';
import { temperamentOf, type TemperamentId } from './temperaments';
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
}

export type KitId = 'energy' | 'kinetic' | 'mixed' | 'pirates' | 'hunters' | 'drones';

const KITS: Record<KitId, Kit> = {
	energy: { damage: ['energy', 'thermal', 'emp'] },
	kinetic: { damage: ['kinetic', 'explosive'] },
	mixed: {},
	pirates: {
		extra: ['rocket-pod'],
		editions: { salvaged: 0.3, damaged: 0.2, smuggled: 0.1 }
	},
	hunters: {
		gun: ['autocannon', 'pulse-laser', 'laser', 'scatter-gun'],
		turret: ['autocannon-turret', 'laser-turret'],
		editions: { tuned: 0.2, smuggled: 0.2, salvaged: 0.1 },
		launcher: 0.8
	},
	drones: { gun: ['laser', 'pulse-laser', 'autocannon', 'rotary-cannon'], turret: [], launcher: 0 }
};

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
	small: ['rocket-pod', 'missile-launcher', 'dart-launcher', 'stiletto-launcher', 'bomb-rack'],
	big: ['missile-launcher', 'torpedo-tube', 'swarm-rack', 'emp-torpedo-tube', 'stiletto-launcher']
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
	const pools = {
		gun: kit.gun ?? poolOf(arms.gun, kit, kit.extra),
		turret: kit.turret ?? poolOf(arms.turret, kit)
	};
	const odds =
		kit.launcher ??
		(ship.tier < LAUNCHERS_FROM ? 0 : LAUNCHER_ODDS[temperamentOf(ship, faction).id]);
	const launcherAt = random() < odds ? armed.gun - 1 : -1;
	const launchers = LAUNCHERS[ship.stats.length < BIG_LAUNCHERS ? 'small' : 'big'];
	let room = ship.specs.upgradeSpace * WEAPON_SPACE;
	const used = { gun: 0, turret: 0 };
	const choose: Record<MountKind, (count: number) => OutfitId | null> = {
		gun: (count) => {
			const at = used.gun;
			used.gun += count;
			if (at + count > armed.gun) return null;
			const launcher = at <= launcherAt && launcherAt < at + count;
			return pickFrom(tries ? ANYTHING.gun : launcher ? launchers : pools.gun, random);
		},
		turret: (count) => {
			const at = used.turret;
			used.turret += count;
			if (at + count > armed.turret || !pools.turret.length) return null;
			if (tries) return pickFrom(ANYTHING.turret, random);
			return armed.turret >= POINT_DEFENSE_FROM && (at % 4 === 3 || (at + count - 1) % 4 === 3)
				? 'point-defense'
				: pickFrom(pools.turret, random);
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
		const outfit = own ?? choose[mount](count);
		if (!outfit) return;
		const roll = random();
		let odds = 0;
		const edition = (Object.entries(kit.editions ?? {}) as [WeaponEditionId, number][]).find(
			([, chance]) => roll < (odds += chance)
		)?.[0];
		// A main battery is part of the ship, so it's there whatever else has to go.
		const mass = OUTFITS[outfit].mass * (edition ? WEAPON_EDITIONS[edition].mass : 1) * count;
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
