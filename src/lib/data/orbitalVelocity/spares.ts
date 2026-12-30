import type {
	GameRules,
	Outfit,
	OutfitId,
	PilotSave,
	SavedShip,
	ShipFit,
	Spare,
	SpareChange,
	SparePlace,
	SpareStore,
	SystemObject
} from '$lib/types/orbitalVelocity';
import { keptRounds } from './ammo';
import { cantCarry } from './hangar';
import { formatCredits } from './goods';
import { discountAt } from './law';
import { isObject } from './lookTuning';
import { roomFor } from './missions';
import { hardpointsOf, OUTFITS, readFit, spareMass } from './outfits';
import { afterPaying, canPay, cantBuyOutfit, SHOP } from './prices';
import { counted } from './record';
import { findSystem } from './systems';
import { WEAPON_EDITIONS } from './weapons';

/** The most spares an outfitter keeps for one pilot, and the most that go in a hold. */
export const MOST_SPARES = 60;

const editionOf = ({ edition }: Spare) => (edition ? WEAPON_EDITIONS[edition] : null);

export function spareName(spare: Spare): string {
	const { name } = OUTFITS[spare.id];
	const edition = editionOf(spare);
	return edition ? `${edition.name} ${name.toLowerCase()}` : name;
}

const sparePrice = (spare: Spare): number =>
	Math.round(OUTFITS[spare.id].price * (editionOf(spare)?.price ?? 1));

/** What an outfitter gives for a spare. */
export const spareResale = (spare: Spare): number =>
	Math.round(OUTFITS[spare.id].price * (editionOf(spare)?.price ?? 1) * SHOP.resale);

export const sameSpare = (a: Spare, b: Spare): boolean =>
	a.id === b.id && (a.edition ?? null) === (b.edition ?? null);

/** Spares of a kind together, with how many there are, in the order they came. */
export function stacked(spares: Spare[]): { spare: Spare; count: number }[] {
	const stacks: { spare: Spare; count: number }[] = [];
	for (const spare of spares) {
		const same = stacks.find((stack) => sameSpare(stack.spare, spare));
		if (same) same.count++;
		else stacks.push({ spare, count: 1 });
	}
	return stacks;
}

type At = Pick<SpareStore, 'system' | 'port'>;

/** What a pilot has stored at a port. */
export const storedAt = (storage: SpareStore[], port: string): Spare[] =>
	storage.find((store) => store.port === port)?.spares ?? [];

function withStore(storage: SpareStore[], { system, port }: At, spares: Spare[]): SpareStore[] {
	const others = storage.filter((store) => store.port !== port);
	return spares.length ? [...others, { system, port, spares }] : others;
}

/** Puts a spare in the hold or in storage, or says why it can't go there. */
function put(save: PilotSave, spare: Spare, to: SparePlace, at: At): PilotSave | string {
	if (to === 'hold') {
		const over = spareMass(spare) - roomFor(save, null);
		if (over > 0) return `Needs ${over} t more space in the hold`;
		if (save.spares.length >= MOST_SPARES) return 'There are too many spares in the hold already';
		return { ...save, spares: [...save.spares, spare] };
	}
	const here = storedAt(save.storage, at.port);
	if (here.length >= MOST_SPARES) return 'Your storage here is full';
	return { ...save, storage: withStore(save.storage, at, [...here, spare]) };
}

function take(save: PilotSave, spare: Spare, from: SparePlace, at: At): PilotSave | string {
	const spares = from === 'hold' ? save.spares : storedAt(save.storage, at.port);
	const index = spares.findIndex((one) => sameSpare(one, spare));
	if (index < 0) return 'That isn’t there any more';
	const left = spares.filter((_, i) => i !== index);
	return from === 'hold'
		? { ...save, spares: left }
		: { ...save, storage: withStore(save.storage, at, left) };
}

/** A pilot's save with their ship fitted differently, or why it can't be. */
function refitted(save: PilotSave, fit: ShipFit): PilotSave | string {
	const { shipClass, stats, fuel, name } = save.ship;
	const checked = readFit(shipClass, fit);
	if (!checked) return 'There isn’t enough upgrade space for that';
	const ship: SavedShip = { shipClass, stats, ...checked };
	if (name) ship.name = name;
	if (fuel !== undefined) ship.fuel = fuel;
	const rounds = keptRounds(save.ship, ship);
	if (rounds) ship.rounds = rounds;
	return cantCarry(save, ship) && !cantCarry(save, save.ship)
		? 'What you’re carrying wouldn’t fit without it'
		: { ...save, ship };
}

/** A ship's fit with something else on a hardpoint, or nothing. */
function mounted(ship: SavedShip, index: number, spare: Spare | null): ShipFit {
	const mounts = ship.mounts.map((old, i) => (i === index ? (spare?.id ?? null) : old));
	const editions = mounts.map((_, i) =>
		i === index ? (spare?.edition ?? null) : (ship.editions?.[i] ?? null)
	);
	return { mounts, outfits: ship.outfits, editions };
}

/** What's on a hardpoint, as a spare. */
export function spareOn({ mounts, editions }: ShipFit, index: number): Spare | null {
	const id = mounts[index];
	if (!id) return null;
	const edition = editions?.[index];
	return edition ? { id, edition } : { id };
}

/** Whether something can come off a ship to be kept. Main batteries are part of the hull. */
export const comesOff = ({ mount, onlyOn }: Outfit): boolean => mount !== 'heavy' && !onlyOn;

/**
 * Buys something and leaves it in the pilot's storage at the port that sells it. Returns the save
 * after that, or why it can't be done.
 */
export function buySpare(
	save: PilotSave,
	id: OutfitId,
	system: string,
	port: SystemObject,
	rules: GameRules
): PilotSave | string {
	const outfit = OUTFITS[id];
	if (!comesOff(outfit)) return 'That’s built into the ship, so it can’t be stored';
	const { licenses, day, standing, credits } = save;
	const unsold = cantBuyOutfit(port, outfit, licenses, day, standing);
	if (unsold) return `${outfit.name}: ${unsold.toLowerCase()}`;
	const cost = Math.round(outfit.price * (1 - discountAt(port, standing)));
	if (!canPay(credits, cost, rules))
		return `Costs ${formatCredits(cost)}, and you have ${formatCredits(credits)}`;
	const stored = put(save, { id }, 'port', { system, port: port.id });
	if (typeof stored === 'string') return stored;
	return {
		...stored,
		credits: afterPaying(credits, cost),
		record: counted(save.record, { outfitSpend: cost })
	};
}

/**
 * Moves equipment between a pilot's ship, their hold and their storage at the outfitter they're
 * landed at, or sells a spare there. What a spare replaces on the ship goes into storage. Returns
 * the save after that, or why it can't be done.
 */
export function changeSpares(
	save: PilotSave,
	change: Exclude<SpareChange, { do: 'buy' }>,
	at: At
): PilotSave | string {
	if (change.do === 'stow') {
		const { index, id, to } = change;
		const spare = index === undefined ? { id } : spareOn(save.ship, index);
		const aboard = index === undefined ? save.ship.outfits.includes(id) : spare?.id === id;
		if (!spare || !aboard) return 'That isn’t on your ship any more';
		if (!comesOff(OUTFITS[id])) return 'That’s built into the ship';
		const { mounts, outfits, editions } = save.ship;
		const off =
			index === undefined
				? { mounts, outfits: outfits.filter((other) => other !== id), editions }
				: mounted(save.ship, index, null);
		const without = refitted(save, off);
		return typeof without === 'string' ? without : put(without, spare, to, at);
	}
	const { spare, from } = change;
	const taken = take(save, spare, from, at);
	if (typeof taken === 'string') return taken;
	if (change.do === 'move') return put(taken, spare, from === 'hold' ? 'port' : 'hold', at);
	if (change.do === 'sell') return { ...taken, credits: taken.credits + spareResale(spare) };
	const { ship } = taken;
	const { mount } = OUTFITS[spare.id];
	if (!mount) {
		if (ship.outfits.includes(spare.id)) return 'Your ship already has one';
		return refitted(taken, { ...ship, outfits: [...ship.outfits, spare.id] });
	}
	const { index } = change;
	if (index === undefined || hardpointsOf(ship.shipClass)[index]?.mount !== mount)
		return 'It doesn’t go there';
	const old = spareOn(ship, index);
	if (old && !comesOff(OUTFITS[old.id])) return 'That’s built into the ship';
	const fitted = refitted(taken, mounted(ship, index, spare));
	return typeof fitted === 'string' || !old ? fitted : put(fitted, old, 'port', at);
}

function readSpare(value: unknown): Spare | null {
	if (!isObject(value) || typeof value.id !== 'string' || !Object.hasOwn(OUTFITS, value.id))
		return null;
	const id = value.id as OutfitId;
	const { edition } = value;
	return OUTFITS[id].mount && typeof edition === 'string' && Object.hasOwn(WEAPON_EDITIONS, edition)
		? { id, edition: edition as Spare['edition'] }
		: { id };
}

/** Reads spares, leaving out those no longer in the game. */
export const readSpares = (value: unknown): Spare[] =>
	Array.isArray(value) ? value.flatMap((one) => readSpare(one) ?? []).slice(0, MOST_SPARES) : [];

/** Reads what's stored where. Whatever was at a port that has left the game waits at `home`. */
export function readStorage(value: unknown, home: At): SpareStore[] {
	let storage: SpareStore[] = [];
	if (!Array.isArray(value)) return storage;
	for (const store of value) {
		if (!isObject(store)) continue;
		const system = findSystem(store.system);
		const port = system?.objects.find(({ id, outfitter }) => outfitter && id === store.port);
		const at = system && port ? { system: system.id, port: port.id } : home;
		storage = withStore(storage, at, [...storedAt(storage, at.port), ...readSpares(store.spares)]);
	}
	return storage;
}

/**
 * Stores equipment that no longer fits a pilot's ships at `home`. What there's no room for there is
 * paid back in full.
 */
export function storeRemoved(save: PilotSave, removed: Spare[], home: At): PilotSave {
	if (!removed.length) return save;
	const there = storedAt(save.storage, home.port);
	const room = Math.max(0, MOST_SPARES - there.length);
	const back = removed.slice(room).reduce((sum, spare) => sum + sparePrice(spare), 0);
	return {
		...save,
		credits: save.credits + back,
		storage: withStore(save.storage, home, [...there, ...removed.slice(0, room)])
	};
}

/** Tells a pilot what no longer fits their ships and where it went. */
export function removedNote(removed: Spare[]): string {
	const names = stacked(removed).map(({ spare, count }) =>
		count > 1 ? `${count} × ${spareName(spare)}` : spareName(spare)
	);
	return `Your ships have been changed, and some equipment no longer fits: ${names.join(', ')}. It’s in your storage at Orb Station`;
}

/** Reads a change to a pilot's spares from their game, or null if it makes no sense. */
export function readSpareChange(value: Record<string, unknown>): SpareChange | null {
	const index = Number.isInteger(value.index) ? (value.index as number) : undefined;
	if (value.do === 'buy') {
		const bought = readSpare({ id: value.id });
		return bought && { do: 'buy', id: bought.id };
	}
	if (value.do === 'stow') {
		const spare = readSpare({ id: value.id });
		if (!spare || !!OUTFITS[spare.id].mount !== (index !== undefined)) return null;
		return { do: 'stow', id: spare.id, index, to: value.to === 'hold' ? 'hold' : 'port' };
	}
	const spare = readSpare(value.spare);
	if (!spare) return null;
	const from = value.from === 'hold' ? 'hold' : 'port';
	if (value.do === 'move' || value.do === 'sell') return { do: value.do, spare, from };
	return value.do === 'fit' ? { do: 'fit', spare, from, index } : null;
}

/** Where a store is, by name. */
export function storeName({ system, port }: SpareStore): string {
	const star = findSystem(system);
	return `${star?.objects.find(({ id }) => id === port)?.name ?? port}, ${star?.name ?? system}`;
}
