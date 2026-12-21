import type { Random } from '$lib/orbitalVelocity/random';
import type {
	FactionId,
	MountKind,
	OutfitId,
	ShipClassId,
	ShipFit,
	WeaponEditionId
} from '$lib/types/orbitalVelocity';
import { hardpointsOf, OUTFITS } from './outfits';
import { SHIPS } from './ships';
import { temperamentOf, type TemperamentId } from './temperaments';
import { WEAPON_EDITIONS, WEAPONS } from './weapons';

/** What a ship that nobody is playing arms itself from. Guns and turrets are picked from the lists at random. */
interface Kit {
	gun: OutfitId[];
	turret: OutfitId[];
	/** The chance that each weapon is one of these editions rather than the usual one. */
	editions?: Partial<Record<WeaponEditionId, number>>;
	/** The chance that its last gun is a launcher, in place of the usual odds for its temperament. */
	launcher?: number;
}

export type KitId = 'energy' | 'kinetic' | 'mixed' | 'pirates' | 'hunters' | 'drones';

/** Plain weapons only: enough to shoot back with, and nothing a new pilot can't survive. */
const KITS: Record<KitId, Kit> = {
	energy: { gun: ['laser'], turret: ['laser-turret'] },
	kinetic: { gun: ['autocannon'], turret: ['autocannon-turret'] },
	mixed: { gun: ['laser', 'autocannon'], turret: ['laser-turret', 'autocannon-turret'] },
	pirates: {
		gun: ['autocannon', 'laser', 'rocket-pod'],
		turret: ['autocannon-turret', 'laser-turret'],
		editions: { salvaged: 0.3, damaged: 0.2, smuggled: 0.1 }
	},
	hunters: {
		gun: ['autocannon', 'pulse-laser', 'laser', 'scatter-gun'],
		turret: ['autocannon-turret', 'laser-turret'],
		editions: { tuned: 0.2, smuggled: 0.2, salvaged: 0.1 },
		launcher: 0.8
	},
	drones: { gun: ['laser', 'pulse-laser', 'autocannon', 'rotary-cannon'], turret: [] }
};

/**
 * For testing how ships use each weapon: fighters arm every hardpoint with anything that fits it,
 * whatever its weight.
 */
const FIGHTERS_TRY_EVERYTHING = true;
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

/**
 * The weapons on a ship that nobody is playing: something basic on every hardpoint, as far as
 * there's room. `random` should come from the ship's own ID, so that everyone sees the same guns.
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
	const turrets = hardpoints.filter(({ mount }) => mount === 'turret').length;
	const odds = kit.launcher ?? LAUNCHER_ODDS[temperamentOf(ship, faction).id];
	const launcherAt =
		random() < odds ? hardpoints.findLastIndex(({ mount }) => mount === 'gun') : -1;
	const launchers = LAUNCHERS[ship.stats.length < BIG_LAUNCHERS ? 'small' : 'big'];
	let room = ship.specs.upgradeSpace * WEAPON_SPACE;
	let turret = 0;
	let at = 0;
	const choose: Record<MountKind, () => OutfitId> = {
		gun: () =>
			pickFrom(tries ? ANYTHING.gun : at === launcherAt ? launchers : kit.gun, random),
		turret: () =>
			tries
				? pickFrom(ANYTHING.turret, random)
				: turrets >= POINT_DEFENSE_FROM && turret++ % 4 === 3
					? 'point-defense'
					: pickFrom(kit.turret, random),
		heavy: () => 'naval-battery'
	};
	const editions: (WeaponEditionId | null)[] = [];
	const mounts = hardpoints.map(({ mount, outfit: own }, index) => {
		at = index;
		const outfit = own ?? choose[mount]();
		const roll = random();
		let odds = 0;
		const edition = (Object.entries(kit.editions ?? {}) as [WeaponEditionId, number][]).find(
			([, chance]) => roll < (odds += chance)
		)?.[0];
		// A main battery is part of the ship, so it's there whatever else has to go.
		const mass = OUTFITS[outfit].mass * (edition ? WEAPON_EDITIONS[edition].mass : 1);
		if (mount !== 'heavy' && !tries && mass > room) return null;
		room -= mount === 'heavy' ? 0 : mass;
		editions[index] = (mount !== 'heavy' && edition) || null;
		return outfit;
	});
	return {
		mounts,
		outfits: [],
		...(editions.some(Boolean) && { editions: mounts.map((_, i) => editions[i] ?? null) })
	};
}
