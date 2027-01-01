import { AMMO, ammoOf, fullRounds, magazinesOf } from '$lib/data/orbitalVelocity/ammo';
import { careerNames } from '$lib/data/orbitalVelocity/careers';
import { passengersAboard } from '$lib/data/orbitalVelocity/missions';
import {
	canCarry,
	fuelCapacityOf,
	hardpointsOf,
	isBuiltIn,
	jumpDistanceOf,
	massOf,
	mountMass,
	mountName,
	MOUNTS,
	OUTFITS,
	passengerRoomOf,
	spaceOf,
	spaceUsed,
	spareMass,
	isGunOnMiner,
	suitsCareer,
	toughnessOf
} from '$lib/data/orbitalVelocity/outfits';
import { statsOf } from '$lib/data/orbitalVelocity/pilotSave';
import { sizeClassById } from '$lib/data/orbitalVelocity/sizeClasses';
import { comesOff, spareOn } from '$lib/data/orbitalVelocity/spares';
import { outfitClass } from '$lib/data/orbitalVelocity/systemClasses';
import { findSystem } from '$lib/data/orbitalVelocity/systems';
import { damageRate, rangeOf, WEAPON_EDITIONS, WEAPONS } from '$lib/data/orbitalVelocity/weapons';
import { toHex } from '$lib/orbitalVelocity/colors';
import type {
	MountKind,
	Outfit,
	OutfitEffects,
	OutfitId,
	PilotHoldings,
	SavedShip,
	ShipClassId,
	ShipFit,
	Spare,
	SpareChange,
	SparePlace,
	SpareStore,
	Weapon
} from '$lib/types/orbitalVelocity';
import type { Gauge } from './ui/Gauges.svelte';

/** Blocks in the bars for upgrade space. */
export const SPACE_BLOCKS = 20;

export const spaceBlocks = (tons: number, space: number): number =>
	space ? Math.min(SPACE_BLOCKS, Math.ceil((tons / space) * SPACE_BLOCKS)) : 0;

export interface Hardpoint {
	index: number;
	mount: MountKind;
	/** Which one of its kind it is, from 1. */
	number: number;
	name: string;
}

/** A ship's hardpoints and slots, named by kind, such as "Gun 2" and "Slot 1". */
export const namedHardpoints = (id: ShipClassId): Hardpoint[] =>
	hardpointsOf(id).map(({ mount }, index, all) => {
		const number = all.slice(0, index + 1).filter((other) => other.mount === mount).length;
		return {
			index,
			mount,
			number,
			name: `${mount === 'secondary' ? 'Slot' : MOUNTS[mount]} ${number}`
		};
	});
/** The letter of the size of ship an outfit is made for, or nothing if it's for any. */
export function letterOf(outfit: Outfit): string {
	const size = outfitClass(outfit);
	return size ? sizeClassById(size).letter : '';
}

/** What a secondary fires, and how many of them a ship has room for. */
export function storesOf(ship: SavedShip, { weapon: id }: Outfit) {
	const weapon = WEAPONS[id!];
	const ammo = AMMO[ammoOf(weapon)!];
	return { ammo, count: fullRounds(ship.shipClass, weapon) ?? 0, tone: toHex(weapon.color) };
}

/** What a ship is fitted with once a hardpoint has something else on it. */
export function mounted(ship: SavedShip, index: number, id: OutfitId | null): ShipFit {
	const mounts = ship.mounts.map((old, i) => (i === index ? id : old));
	// A weapon that's swapped out takes whatever was special about it along.
	const editions = ship.editions?.map((old, i) => (i === index ? null : old));
	return { mounts, outfits: ship.outfits, editions };
}

/** What a ship is fitted with once something inside it is taken out. */
export const without = ({ mounts, outfits, editions }: SavedShip, id: OutfitId): ShipFit => ({
	mounts,
	outfits: outfits.filter((other) => other !== id),
	editions
});

/** Some of an outfit that a pilot owns, all in one place. */
interface OwnedPart {
	count: number;
	/** Such as "on your ship". */
	where: string;
	/** The hardpoints they're on, such as "on gun 1, gun 2". */
	exactly?: string;
	/** What's special about some of them, such as "1 tuned". */
	editions: string;
}

export interface Owned {
	count: number;
	parts: OwnedPart[];
}

const words = new Intl.ListFormat('en-GB');

function editionsOf(spares: Spare[]): string {
	const names = spares.flatMap(({ edition }) =>
		edition ? [WEAPON_EDITIONS[edition].name.toLowerCase()] : []
	);
	if (spares.length === 1) return names.join();
	return [...new Set(names)]
		.map((name) => `${names.filter((other) => other === name).length} ${name}`)
		.join(', ');
}

function storedIn({ system, port }: SpareStore): string {
	const star = findSystem(system);
	const name = star?.objects.find(({ id }) => id === port)?.name ?? port;
	return `stored at ${name} in ${star?.name ?? system}`;
}

/** How many of an outfit a pilot owns, whatever its edition, and where they are. `port` is where they're landed. */
export function ownedOf(
	id: OutfitId,
	ship: SavedShip,
	{
		spares,
		storage,
		hangar,
		quest
	}: Pick<PilotHoldings, 'spares' | 'storage' | 'hangar' | 'quest'>,
	port: string | null
): Owned {
	const aboard = (one: SavedShip): Spare[] => [
		...one.mounts.flatMap((_, index) => spareOn(one, index) ?? []),
		...one.outfits.map((outfit) => ({ id: outfit }))
	];
	const points = namedHardpoints(ship.shipClass).filter(({ index }) => ship.mounts[index] === id);
	const preposition = points[0]?.mount === 'secondary' ? 'in' : 'on';
	const others = [...hangar.map((stored) => stored.ship), ...(quest ? [quest.kept.ship] : [])];
	const places: { where: string; exactly?: string; all: Spare[] }[] = [
		{
			where: 'on your ship',
			exactly: points.length
				? `${preposition} ${words.format(points.map(({ name }) => name.toLowerCase()))}`
				: undefined,
			all: aboard(ship)
		},
		{ where: 'in your hold', all: spares },
		...storage.map((store) => ({
			where: store.port === port ? 'stored here' : storedIn(store),
			all: store.spares
		})),
		{
			where: 'with your other ships',
			all: [...others.flatMap(aboard), ...(quest?.kept.spares ?? [])]
		}
	];
	const parts = places.flatMap(({ where, exactly, all }): OwnedPart[] => {
		const same = all.filter((spare) => spare.id === id);
		return same.length ? [{ count: same.length, where, exactly, editions: editionsOf(same) }] : [];
	});
	return { count: parts.reduce((sum, { count }) => sum + count, 0), parts };
}

/** Where a pilot's own ones are, such as "1 on your ship, 1 stored here", or by hardpoint. */
export const ownedWhere = ({ parts }: Owned, byHardpoint = false): string =>
	parts
		.map(({ count, where, exactly, editions }) => {
			const place = (byHardpoint && exactly) || where;
			return `${count} ${place}${editions && ` (${editions})`}`;
		})
		.join(', ');

/** The rounds left in the ones on a ship, such as "12 of 14 rockets loaded", or nothing for what needs none. */
export function roundsIn(ship: SavedShip, id: OutfitId): string {
	const magazines = magazinesOf(ship).filter(({ index }) => ship.mounts[index] === id);
	if (!magazines.length) return '';
	const [left, most] = (['left', 'most'] as const).map((key) =>
		magazines.reduce((sum, one) => sum + one[key], 0)
	);
	return `${left} of ${most} ${AMMO[magazines[0].ammo].name.toLowerCase()} loaded`;
}

/** One of a ship's numbers. */
export interface Reading {
	label: string;
	value: number;
	unit?: string;
	/** What it was before the change. */
	was: number;
	/** Less of it is better. */
	less?: boolean;
	/** What changes it on purpose, rather than by what it weighs. */
	by?: keyof OutfitEffects;
}

const degrees = (radians: number) => Math.round((radians * 180) / Math.PI);

/** The numbers of a ship that something could change. */
function numbersOf(of: SavedShip): Omit<Reading, 'was'>[] {
	const { maxSpeed, acceleration, turnRate } = statsOf(of);
	const { shield, shieldRecharge, health, healthRepair } = toughnessOf(of);
	return [
		{ label: 'Shield', value: shield, by: 'shield' },
		{ label: 'Hull', value: health, by: 'health' },
		{
			label: 'Shield recharge',
			value: shieldRecharge,
			unit: '/s',
			by: 'shieldRecharge'
		},
		{
			label: 'Hull repair',
			value: healthRepair,
			unit: '/s',
			by: 'healthRepair'
		},
		{ label: 'Top speed', value: Math.round(maxSpeed), unit: 'm/s', by: 'speed' },
		{
			label: 'Acceleration',
			value: Math.round(acceleration),
			unit: 'm/s²',
			by: 'acceleration'
		},
		{ label: 'Turning', value: degrees(turnRate), unit: '°/s', by: 'turning' },
		{ label: 'Fuel', value: fuelCapacityOf(of), by: 'fuel' },
		{ label: 'Passengers', value: passengerRoomOf(of), by: 'passengers' },
		{
			label: 'Distance to jump',
			value: jumpDistanceOf(of),
			unit: 'm',
			less: true,
			by: 'jumpMass'
		},
		{ label: 'Mass', value: massOf(of), unit: 't', less: true },
		{
			label: 'Free space',
			value: spaceOf(of.shipClass, of) - spaceUsed(of),
			unit: 't',
			by: 'space'
		}
	];
}

/** Only the numbers that differ between two ships, each with what it was before. */
export function compare(before: SavedShip, after: SavedShip): Reading[] {
	const old = numbersOf(before);
	return numbersOf(after).flatMap((now, at) =>
		now.value === old[at].value ? [] : [{ ...now, was: old[at].value }]
	);
}

export const amount = (value: number) =>
	value.toLocaleString('en-US', { maximumFractionDigits: 1 });
export const signed = ({ value, was }: Reading) =>
	`${value > was ? '+' : '−'}${amount(Math.abs(value - was))}`;
export const isBetter = ({ value, was, less = false }: Reading) => value > was !== less;

/** A weapon's damage and range against the most that any has, and next to what it would replace. */
export function gaugesOf(weapon: Weapon, old: Weapon | null): Gauge[] {
	const row = (label: string, read: (one: Weapon) => number, more: Partial<Gauge>): Gauge => ({
		label,
		value: Math.round(read(weapon)),
		most: Math.max(
			...Object.values(OUTFITS).map(({ weapon }) => (weapon ? read(WEAPONS[weapon]) : 0))
		),
		was: old ? Math.round(read(old)) : undefined,
		...more
	});
	return [
		row('Shield damage', (one) => damageRate(one).shield, {
			unit: '/s',
			tone: 'var(--game-shield)',
			scale: 'wide'
		}),
		row('Hull damage', (one) => damageRate(one).hull, {
			unit: '/s',
			tone: 'var(--game-hull)',
			scale: 'wide'
		}),
		row('Range', rangeOf, { unit: ' m' })
	];
}

/** One of the pilot's spares, and where it is. */
export interface PlacedSpare {
	spare: Spare;
	from: SparePlace;
}

/** Something that's being moved: a spare, what's on a hardpoint, or something inside the ship. */
export type Carried =
	| ({ kind: 'spare' } & PlacedSpare)
	| { kind: 'mount'; index: number }
	| { kind: 'inside'; id: OutfitId };

export type DropPlace = { on: 'slot'; index: number } | { on: 'ship' } | { on: 'gear' };

/** What putting something somewhere does, in words, or why it can't go there if there's no `fit` or `change`. */
export interface Drop {
	label: string;
	fit?: ShipFit;
	change?: SpareChange;
}

/** The hardpoints an outfit goes on, the empty ones first. */
export function slotsFor({ shipClass, mounts }: SavedShip, id: OutfitId): Hardpoint[] {
	const fits = namedHardpoints(shipClass).filter(({ mount }) => mount === OUTFITS[id].mount);
	return [
		...fits.filter(({ index }) => !mounts[index]),
		...fits.filter(({ index }) => mounts[index])
	];
}

/** Where an outfit goes unless the pilot says otherwise: `wanted` if it can, or -1 if it goes inside or nowhere. */
export function slotFor(ship: SavedShip, id: OutfitId, wanted = -1): number {
	const fits = slotsFor(ship, id);
	return (fits.find(({ index }) => index === wanted) ?? fits[0])?.index ?? -1;
}

/** A ship's fit with a spare on it, on the hardpoint `at` if it goes on one. */
export function fittedWith(ship: SavedShip, { id, edition }: Spare, at: number): ShipFit {
	const { mounts, outfits, editions } = ship;
	if (!OUTFITS[id].mount) return { mounts, outfits: [...outfits, id], editions };
	return {
		mounts: mounts.with(at, id),
		outfits,
		editions: mounts.map((_, i) => (i === at ? edition : editions?.[i]) ?? null)
	};
}

/** Why a ship isn't built for an outfit. */
export function misfit(id: ShipClassId, outfit: Outfit): string {
	if (isGunOnMiner(id, outfit)) return 'Miner class ships only take tools, not weapons';
	if (!outfit.careers || suitsCareer(id, outfit)) return 'It doesn’t fit this ship';
	const names = new Intl.ListFormat('en-US').format(careerNames(outfit.careers));
	return `It only fits ${names} class ships`;
}

/** Why a spare can't go on a ship, on the hardpoint `at` if it's for one, or null if it can. */
export function cantFit(ship: SavedShip, spare: Spare, at: number): string | null {
	const outfit = OUTFITS[spare.id];
	if (!canCarry(ship.shipClass, outfit)) return misfit(ship.shipClass, outfit);
	if (outfit.mount && at < 0)
		return outfit.mount === 'secondary'
			? 'This ship has no slots for secondaries'
			: `This ship has no ${MOUNTS[outfit.mount].toLowerCase()} hardpoint`;
	if (!outfit.mount && ship.outfits.includes(spare.id)) return 'Your ship already has one';
	const mass = spareMass(spare);
	const free =
		spaceOf(ship.shipClass, ship) - spaceUsed(ship) + (at >= 0 ? mountMass(ship, at) : 0);
	return mass <= free
		? null
		: `Needs ${mass} t of space, and ${Math.max(0, free)} t is free. Take something off your ship first`;
}

/** Why something inside a ship can't come off, or null if it can. */
export function cantRemove(ship: SavedShip, holdings: PilotHoldings, id: OutfitId): string | null {
	if (isBuiltIn(id)) return 'That’s built into the ship';
	const next = { ...ship, ...without(ship, id) };
	const over = spaceUsed(next) - spaceOf(ship.shipClass, next);
	if (over > 0) return `Take off ${over} t of other upgrades first`;
	const using = Math.min(passengersAboard(holdings), passengerRoomOf(ship));
	return passengerRoomOf(next) < using ? 'Passengers are using it' : null;
}

/** A ship's fit with what's on two hardpoints swapped. */
export function swapped({ mounts, outfits, editions }: SavedShip, a: number, b: number): ShipFit {
	const swap = <T>(list: T[]) =>
		list.map((one, i) => (i === a ? list[b] : i === b ? list[a] : one));
	return {
		mounts: swap(mounts),
		outfits,
		editions: editions && swap(mounts.map((_, i) => editions[i] ?? null))
	};
}

const KINDS: Record<MountKind, string> = {
	gun: 'a gun hardpoint',
	turret: 'a turret hardpoint',
	heavy: 'a heavy turret hardpoint',
	secondary: 'a secondary slot'
};

/** What happens to something that's put somewhere, or null if nothing does. */
export function dropOf(
	ship: SavedShip,
	holdings: PilotHoldings,
	carried: Carried,
	place: DropPlace
): Drop | null {
	const points = namedHardpoints(ship.shipClass);
	const onto = (index: number, verb: string) => {
		const old = mountName(ship, index);
		const { name, mount } = points[index];
		const where = name.toLowerCase();
		return old
			? `Swap with the ${old.toLowerCase()} ${mount === 'secondary' ? 'in' : 'on'} ${where}`
			: `${verb} to ${where}`;
	};
	if (carried.kind === 'inside') {
		if (place.on !== 'gear') return null;
		const { id } = carried;
		if (!comesOff(OUTFITS[id])) return { label: 'That’s built into the ship' };
		const label = cantRemove(ship, holdings, id);
		return label ? { label } : { label: 'Store it here', change: { do: 'stow', id, to: 'port' } };
	}
	if (carried.kind === 'mount') {
		const { index } = carried;
		const id = ship.mounts[index];
		if (!id || place.on === 'ship') return null;
		if (place.on === 'gear')
			return comesOff(OUTFITS[id])
				? { label: 'Store it here', change: { do: 'stow', id, index, to: 'port' } }
				: { label: 'That’s built into the ship' };
		if (place.index === index) return null;
		const { mount } = points[index];
		return points[place.index].mount === mount
			? { label: onto(place.index, 'Move'), fit: swapped(ship, index, place.index) }
			: { label: `It goes on ${KINDS[mount]}` };
	}
	if (place.on === 'gear') return null;
	const { spare, from } = carried;
	const { mount } = OUTFITS[spare.id];
	if (!mount) {
		const label = cantFit(ship, spare, -1);
		return label ? { label } : { label: 'Fit it', change: { do: 'fit', spare, from } };
	}
	const index = place.on === 'slot' ? place.index : slotFor(ship, spare.id);
	if (index >= 0 && points[index].mount !== mount) return { label: `It goes on ${KINDS[mount]}` };
	const label = cantFit(ship, spare, index);
	if (label) return { label };
	if (place.on === 'ship' && ship.mounts[index])
		return {
			label: `There’s no empty ${MOUNTS[mount].toLowerCase()} left. Drop it on one to swap`
		};
	return { label: onto(index, 'Fit'), change: { do: 'fit', spare, from, index } };
}

/** Moves markers on a square picture `size` wide apart until they're `least` from each other, where there's room. */
export function spreadApart(
	spots: [number, number][],
	least: number,
	size: number
): [number, number][] {
	const placed = spots.map(([x, y]): [number, number] => [x, y]);
	const inside = (value: number) => Math.max(least / 2, Math.min(size - least / 2, value));
	for (let pass = 0; pass < 200; pass++) {
		let moved = false;
		for (let a = 0; a < placed.length; a++)
			for (let b = a + 1; b < placed.length; b++) {
				const [dx, dy] = [placed[b][0] - placed[a][0], placed[b][1] - placed[a][1]];
				const far = Math.hypot(dx, dy);
				if (far >= least - 0.01) continue;
				moved = true;
				const [ux, uy] = far > 0.01 ? [dx / far, dy / far] : [Math.cos(b), Math.sin(b)];
				const by = (least - far) / 2;
				placed[a] = [inside(placed[a][0] - ux * by), inside(placed[a][1] - uy * by)];
				placed[b] = [inside(placed[b][0] + ux * by), inside(placed[b][1] + uy * by)];
			}
		if (!moved) break;
	}
	return placed;
}
