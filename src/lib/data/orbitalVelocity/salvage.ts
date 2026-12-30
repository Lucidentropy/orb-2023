import { between, hashText, seededRandom, type Random } from '$lib/orbitalVelocity/random';
import type {
	GoodId,
	Hulk,
	RegionKind,
	ShipClass,
	ShipClassId,
	StarSystem,
	SystemObject,
	Weapon
} from '$lib/types/orbitalVelocity';
import { isDissonant } from './dissonant';
import { GOODS } from './goods';
import { OUTFITS } from './outfits';
import { regionOf } from './regions';
import { SHIPS } from './ships';
import { findSystem, pathBetween, STARTING_SYSTEM } from './systems';
import { WEAPONS } from './weapons';

export const SALVAGE = {
	/** Seconds the wreck of a ship that was just destroyed lasts, and one that was already there. */
	life: 12 * 60,
	oldLife: 45 * 60,
	/** The least it still lasts once someone works on it. */
	worked: 90,
	/** The most wrecks in a system. The oldest go first. */
	most: 24,
	/** Tons of salvage in a ship, from its mass. Big ones have less for their size. */
	tons: { share: 0.6, power: 0.9 },
	/** The most a player's own wreck is worth, as a share of what losing the ship cost them. */
	ownShare: 0.5,
	/** What cuts turn out to be. */
	yields: { scrap: 0.82, machinery: 0.1, electronics: 0.08 } as Partial<Record<GoodId, number>>,
	/** Tons in a piece that comes off, and how many pieces a big wreck comes to at the most. */
	piece: { least: 3, most: 20, count: 30 },
	/** Pixels a tool's reach is stretched by for a game that's a little behind. */
	slack: 250,
	/** Seconds that what's cut off gets to reach the ship before its salvage gear pulls it in. */
	drifts: 10,
	/** The share of a wreck's scrap that a port pays for when it's towed in whole. */
	towed: 0.75,
	/** How many times its own mass a ship can tow. */
	pulls: 8,
	/** Pixels from bow to stern within which a line can be hooked. */
	hook: 260
};

/** The share of its top speed a ship has while its salvage gear is on. */
export const GEAR_PACE = 0.75;

/** Where wrecks from before anyone came are found: this many jumps out, and up to how many of them. */
export const WRECKAGE = {
	jumps: 4,
	most: { lawless: 4, frontier: 3, border: 3, free: 1, science: 1 } as Partial<
		Record<RegionKind, number>
	>,
	/** The share of those systems that have any. */
	chance: 0.7,
	dissonant: 3,
	/** How much of one is left. */
	left: [0.45, 1] as [number, number],
	/** The shortest ship that's still there, in pixels. */
	smallest: 90
};

/** The share of its pieces a wreck has lost when it's whole, and how many more by the time it's all cut up. */
const LOST_PIECES = { whole: 0.16, cut: 0.7 };

/** Craft off a carrier are too small to leave a wreck. */
export const leavesHulk = (shipClass: ShipClassId): boolean => !SHIPS[shipClass].escortOf;

/** Which of its `count` pieces a wreck has lost, the same ones for everyone. `key` is the ship it was. */
export function missingPieces(key: string, count: number, left: number): Set<number> {
	const random = seededRandom(hashText(`pieces:${key}`));
	const order = Array.from({ length: count }, (_, i) => ({ i, at: random() })).sort(
		(a, b) => a.at - b.at
	);
	const share = LOST_PIECES.whole + LOST_PIECES.cut * (1 - left);
	return new Set(order.slice(0, Math.round(count * share)).map(({ i }) => i));
}

/** Seconds a ship takes to break up, the bigger the longer. */
export const breakupSeconds = (length: number) => 2.6 + Math.min(3, length / 180);

/** What to call a wreck in the middle of a sentence. */
export function hulkName({ name, shipClass }: Pick<Hulk, 'name' | 'shipClass'>): string {
	const ship = SHIPS[shipClass].name;
	return `the wreck of ${name || `${/^[aeiou]/i.test(ship) ? 'an' : 'a'} ${ship}`}`;
}

/** Tons of salvage in a whole ship. */
export const salvageIn = (shipClass: ShipClassId): number =>
	Math.max(1, Math.round(SALVAGE.tons.share * SHIPS[shipClass].specs.mass ** SALVAGE.tons.power));

export const salvageLeft = ({ shipClass, left }: Pick<Hulk, 'shipClass' | 'left'>): number =>
	Math.max(1, Math.round(salvageIn(shipClass) * left));

/** What a wreck weighs, with what has been cut off it gone. */
export const hulkMass = ({ shipClass, left }: Pick<Hulk, 'shipClass' | 'left'>): number =>
	SHIPS[shipClass].specs.mass * Math.max(0.1, left);

export const canTow = (own: number, hulk: Pick<Hulk, 'shipClass' | 'left'>): boolean =>
	hulkMass(hulk) <= own * SALVAGE.pulls;

/** Tons a second that tools cut together. */
export const cutRate = (weapons: Pick<Weapon, 'salvage' | 'reload'>[]): number =>
	weapons.reduce((sum, { salvage, reload }) => sum + (salvage?.tons ?? 0) / reload, 0);

/** The chance that equipment survives being cut out, going by what does most of the cutting. */
export function careOf(weapons: Pick<Weapon, 'salvage' | 'reload'>[]): number {
	const rate = cutRate(weapons);
	if (!rate) return 0;
	return weapons.reduce(
		(sum, weapon) => sum + (weapon.salvage?.care ?? 0) * (cutRate([weapon]) / rate),
		0
	);
}

/** The share of a player's own wreck that's any good, so that nobody blows up ships for the scrap. */
export const ownWorth = (shipClass: ShipClassId, fee: number): number =>
	Math.min(1, (fee * SALVAGE.ownShare) / (salvageIn(shipClass) * GOODS.scrap.base));

/** How many old wrecks a system has when pilots come to it. It's always the same for the same system. */
export function wreckageOf(system: StarSystem): number {
	if (findSystem(system.id) !== system) return 0;
	if (isDissonant(system.id)) return WRECKAGE.dissonant;
	const most = WRECKAGE.most[regionOf(system.id)?.kind ?? 'lawless'] ?? 0;
	const random = seededRandom(hashText(`wrecks:${system.id}`));
	if (!most || random() >= WRECKAGE.chance) return 0;
	const jumps = (pathBetween(STARTING_SYSTEM, system)?.length ?? 0) - 1;
	return jumps < WRECKAGE.jumps ? 0 : 1 + Math.floor(random() * most);
}

const OLD_SHIPS = Object.values(SHIPS).filter(
	({ special, escortOf, notSold, flags, stats }) =>
		!special &&
		!escortOf &&
		!notSold &&
		!flags.stationary &&
		stats.length >= WRECKAGE.smallest
);

/** How often each ship turns up as an old wreck. The dearer it was, the rarer, but less so than in traffic. */
const commonness = ({ specs }: ShipClass) => specs.price ** -0.35;

export function oldWreckClass(random: Random = Math.random): ShipClassId {
	let left = random() * OLD_SHIPS.reduce((sum, ship) => sum + commonness(ship), 0);
	return (OLD_SHIPS.find((ship) => (left -= commonness(ship)) < 0) ?? OLD_SHIPS[0]).id;
}

/** Somewhere out of the way of a system's objects, up to `out` pixels from its middle. */
export function wreckPlace(
	objects: Pick<SystemObject, 'x' | 'y' | 'radius'>[],
	out: number,
	random: Random = Math.random
): { x: number; y: number } {
	let spot = { x: 0, y: -out };
	for (let tries = 0; tries < 20; tries++) {
		const way = random() * Math.PI * 2;
		const far = between(random, [Math.min(1800, out * 0.4), out]);
		spot = { x: Math.sin(way) * far, y: -Math.cos(way) * far };
		if (objects.every(({ x, y, radius }) => Math.hypot(x - spot.x, y - spot.y) > radius + 400))
			break;
	}
	return spot;
}

/**
 * How cutters draw a wreck in: the fastest it comes, in pixels per second, how far off its hull that
 * is and where they let it be, how quickly it follows, and the least of that speed for heavy ones.
 */
export const DRAWS = { speed: 60, far: 420, near: 45, gives: 1.5, least: 0.25 };

/** Changes how a wreck moves after a cutter has been on it for some seconds, with `gap` pixels between the hulls. */
export function drawIn(
	hulk: { x: number; y: number; vx: number; vy: number },
	to: { x: number; y: number },
	gap: number,
	seconds: number,
	masses: { own: number; hulk: number }
): void {
	const share = Math.min(1, (gap - DRAWS.near) / (DRAWS.far - DRAWS.near));
	if (share <= 0) return;
	const heavy = Math.max(DRAWS.least, Math.min(1, Math.sqrt(masses.own / masses.hulk)));
	const [dx, dy] = [to.x - hulk.x, to.y - hulk.y];
	const far = Math.hypot(dx, dy) || 1;
	const speed = DRAWS.speed * share * heavy;
	const gives = 1 - Math.exp(-DRAWS.gives * seconds);
	hulk.vx += ((dx / far) * speed - hulk.vx) * gives;
	hulk.vy += ((dy / far) * speed - hulk.vy) * gives;
}

/** The tools for taking wrecks apart, the cheapest first. */
export const SALVAGE_TOOLS = Object.values(OUTFITS)
	.filter(({ weapon }) => weapon && WEAPONS[weapon].salvage)
	.sort((a, b) => a.price - b.price);
