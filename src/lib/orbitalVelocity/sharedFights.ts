import { BEHAVIOR_CLASSES, behaviorOf } from '$lib/data/orbitalVelocity/behaviorClasses';
import { FACTIONS } from '$lib/data/orbitalVelocity/factions';
import { isKit } from '$lib/data/orbitalVelocity/loadouts';
import { isShipClass, SHIPS } from '$lib/data/orbitalVelocity/ships';
import { WEAPONS } from '$lib/data/orbitalVelocity/weapons';
import type {
	BehaviorClassId,
	FactionId,
	FightHit,
	FightMove,
	FightReport,
	FightShip,
	FightShots,
	WeaponId
} from '$lib/types/orbitalVelocity';

/** What the bits of a `FightMove`'s flags stand for, from the lowest up. */
export const FIGHT_FLAGS = [
	'thrust',
	'boost',
	'retro',
	'fighting',
	'running',
	'leaving',
	'derelict',
	'wrecked',
	'boarded'
] as const;
export type FightFlag = (typeof FIGHT_FLAGS)[number];

/** The most ships one browser tells the others about, which keeps a report well under what a message can be. */
export const MOST_SHARED = 40;
const MOST_FOES = 12;
const MOST_FIRED = 60;
export const MOST_HITS = 60;
const MOST_SHARE = 100;
/** The furthest out and fastest anything in a fight can be. */
const FURTHEST = 100_000;

export const packFlags = (on: Partial<Record<FightFlag, boolean>>): number =>
	FIGHT_FLAGS.reduce((bits, flag, i) => (on[flag] ? bits | (1 << i) : bits), 0);

export const hasFlag = (bits: number, flag: FightFlag): boolean =>
	!!(bits & (1 << FIGHT_FLAGS.indexOf(flag)));

const isObject = (value: unknown): value is Record<string, unknown> =>
	typeof value === 'object' && value !== null && !Array.isArray(value);
const list = (value: unknown, most: number): unknown[] =>
	Array.isArray(value) ? value.slice(0, most) : [];
const text = (value: unknown, most = 100): string | undefined =>
	typeof value === 'string' && value && value.length <= most ? value : undefined;
const whole = (value: unknown, most: number): value is number =>
	Number.isInteger(value) && (value as number) >= 0 && (value as number) <= most;
const real = (value: unknown, most = FURTHEST): value is number =>
	typeof value === 'number' && Math.abs(value) <= most;

function readFightShip(value: unknown): FightShip | null {
	if (!isObject(value)) return null;
	const { shipClass, kit, behaviorClass } = value;
	const id = text(value.id);
	if (!id || !isShipClass(shipClass)) return null;
	const known = typeof value.faction === 'string' && Object.hasOwn(FACTIONS, value.faction);
	const faction = known ? (value.faction as FactionId) : undefined;
	const behaves =
		typeof behaviorClass === 'string' && Object.hasOwn(BEHAVIOR_CLASSES, behaviorClass);
	return {
		id,
		shipClass,
		name: text(value.name) ?? '',
		faction,
		pilot: text(value.pilot),
		behaviorClass: behaves
			? (behaviorClass as BehaviorClassId)
			: behaviorOf(SHIPS[shipClass], faction),
		kit: isKit(kit) ? kit : undefined,
		look: text(value.look),
		carrier: text(value.carrier),
		own: value.own === true || undefined,
		friend: value.friend === true || undefined,
		foes: list(value.foes, MOST_FOES).flatMap((foe) => text(foe) ?? []),
		feuding: value.feuding === true || undefined,
		taken: value.taken === true || undefined
	};
}

function readMove(value: unknown): FightMove[] {
	if (!Array.isArray(value) || value.length !== 10) return [];
	const [ship, x, y, vx, vy, angle, flags, shield, hull, target] = value as unknown[];
	if (!whole(ship, MOST_SHARED) || !whole(flags, 2 ** FIGHT_FLAGS.length - 1)) return [];
	if (!real(x) || !real(y) || !real(vx) || !real(vy) || !real(angle)) return [];
	if (!real(shield, 1) || !real(hull, 1)) return [];
	return [[ship, x, y, vx, vy, angle, flags, shield, hull, text(target) ?? null]];
}

/** Hardpoints by their index. Those inside a hull count from 1000. */
const readFired = (value: unknown): number[] =>
	list(value, MOST_FIRED).filter((one) => whole(one, 1100));

function readShots(value: unknown): FightShots[] {
	const [ship, ...fired] = list(value, MOST_FIRED);
	const shots = readFired(fired);
	return whole(ship, MOST_SHARED) && shots.length ? [[ship, ...shots]] : [];
}

function readHit(value: unknown): FightHit[] {
	if (!isObject(value)) return [];
	const { weapon, share, zone } = value;
	const [to, id] = [text(value.to), text(value.id)];
	if (!to || !id || typeof weapon !== 'string' || !Object.hasOwn(WEAPONS, weapon)) return [];
	if (!real(share, MOST_SHARE) || share < 0) return [];
	const from = text(value.from);
	return [
		{
			to,
			id,
			weapon: weapon as WeaponId,
			share,
			zone: whole(zone, 7) ? zone : null,
			...(from ? { from } : {})
		}
	];
}

function readPlotted(value: unknown): NonNullable<FightReport['plotted']> {
	return list(value, MOST_FIRED).flatMap((one): [number, number, number][] => {
		const [index, x, y] = list(one, 3);
		return whole(index, 1100) && real(x) && real(y) ? [[index, x, y]] : [];
	});
}

function readPlots(value: unknown): NonNullable<FightReport['plots']> {
	return list(value, MOST_FIRED).flatMap((one): [number, number, number, number][] => {
		const [ship, ...plot] = list(one, 4);
		return whole(ship, MOST_SHARED)
			? readPlotted([plot]).map((spot): [number, number, number, number] => [ship, ...spot])
			: [];
	});
}

function readBroadsides(value: unknown): NonNullable<FightReport['broadsides']> {
	return list(value, MOST_SHARED).flatMap((one): [number, 1 | -1][] => {
		const [ship, side] = list(one, 2);
		return whole(ship, MOST_SHARED) && (side === 1 || side === -1) ? [[ship, side]] : [];
	});
}

/** Checks what a browser says about its fights, as the others draw it as it comes. */
export function readFight(value: unknown): FightReport | null {
	if (!isObject(value) || !whole(value.list, Number.MAX_SAFE_INTEGER)) return null;
	const report: FightReport = {
		list: value.list,
		moves: list(value.moves, MOST_SHARED).flatMap(readMove),
		shots: list(value.shots, MOST_SHARED).flatMap(readShots),
		own: readFired(value.own),
		aim: text(value.aim) ?? null,
		out: value.out === true
	};
	const plotted = readPlotted(value.plotted);
	if (plotted.length) report.plotted = plotted;
	if (value.broadside === 1 || value.broadside === -1) report.broadside = value.broadside;
	const plots = readPlots(value.plots);
	if (plots.length) report.plots = plots;
	const broadsides = readBroadsides(value.broadsides);
	if (broadsides.length) report.broadsides = broadsides;
	const hits = list(value.hits, MOST_HITS).flatMap(readHit);
	if (hits.length) report.hits = hits;
	if (Array.isArray(value.ships)) {
		const ships = value.ships.slice(0, MOST_SHARED).map(readFightShip);
		if (ships.some((ship) => !ship)) return null;
		report.ships = ships as FightShip[];
	}
	return report;
}
