import type { OutfitId, PilotSave, ShipClassId, ShipFit, Spare } from '$lib/types/orbitalVelocity';
import { isObject } from './lookTuning';
import { OUTFITS, stockFit } from './outfits';
import { WEAPON_EDITIONS } from './weapons';

/** What a pilot paid for the equipment they own that cost them less than its full price, lowest first. */
type Deals = PilotSave['deals'];

export const fullPrice = ({ id, edition }: Spare): number =>
	Math.round(OUTFITS[id].price * (edition ? WEAPON_EDITIONS[edition].price : 1));

export const lessDiscount = (price: number, discount: number): number =>
	Math.round(price * (1 - discount));

/** What outfitters give for something: what the pilot paid for it, or its full price if that isn't known. */
export const resaleOf = (deals: Deals, spare: Spare): number =>
	(spare.edition ? undefined : deals[spare.id]?.[0]) ?? fullPrice(spare);

/** The deals left once something is sold or lost. Of several, the cheapest goes first. */
export function dealsWithout(deals: Deals, { id, edition }: Spare): Deals {
	const paid = deals[id];
	if (edition || !paid) return deals;
	const others = { ...deals };
	delete others[id];
	return paid.length > 1 ? { ...others, [id]: paid.slice(1) } : others;
}

export const dealsWith = (deals: Deals, id: OutfitId, paid: number): Deals =>
	paid < OUTFITS[id].price
		? { ...deals, [id]: [...(deals[id] ?? []), paid].toSorted((a, b) => a - b) }
		: deals;

/** Everything on a ship, each as a spare. */
const partsOf = ({ mounts, outfits, editions }: ShipFit): Spare[] => [
	...mounts.flatMap((id, index): Spare[] => {
		const edition = editions?.[index];
		return id ? [edition ? { id, edition } : { id }] : [];
	}),
	...outfits.map((id) => ({ id }))
];

/** What's in one list of equipment and not in another, one for one. */
function extra(these: Spare[], those: Spare[]): Spare[] {
	const left = [...those];
	return these.filter(({ id, edition }) => {
		const at = left.findIndex((one) => one.id === id && one.edition === edition);
		if (at >= 0) left.splice(at, 1);
		return at < 0;
	});
}

/** Credits to change what a ship is fitted with, below 0 when more is sold than bought, and the deals after it. */
export function refitBill(
	before: Deals,
	old: ShipFit,
	next: ShipFit,
	discount = 0
): { cost: number; deals: Deals } {
	const [had, has] = [partsOf(old), partsOf(next)];
	let cost = 0;
	let deals = before;
	for (const sold of extra(had, has)) {
		cost -= resaleOf(deals, sold);
		deals = dealsWithout(deals, sold);
	}
	for (const bought of extra(has, had)) {
		// Shops don't sell editions, so there's no discount on one.
		const paid = lessDiscount(fullPrice(bought), bought.edition ? 0 : discount);
		cost += paid;
		if (!bought.edition) deals = dealsWith(deals, bought.id, paid);
	}
	return { cost, deals };
}

/** The deals after buying a ship, whose equipment is as much cheaper as the ship was. */
export const dealsWithShip = (deals: Deals, shipClass: ShipClassId, discount: number): Deals =>
	partsOf(stockFit(shipClass)).reduce(
		(all, { id }) => dealsWith(all, id, lessDiscount(OUTFITS[id].price, discount)),
		deals
	);

/** The deals after a ship is handed in with everything on it. */
export const dealsWithoutShip = (deals: Deals, ship: ShipFit): Deals =>
	partsOf(ship).reduce(dealsWithout, deals);

/** The deals once a ship turns out to be free, equipment and all. What it came with sells for nothing. */
export const dealsWithGift = (deals: Deals, ship: ShipFit): Deals =>
	partsOf(ship).reduce((all, { id, edition }) => (edition ? all : dealsWith(all, id, 0)), deals);

/** What the equipment on a ship that the pilot paid nothing for would have cost. */
export function giftsOn(deals: Deals, ship: ShipFit): number {
	const left = new Map<OutfitId, number>();
	return partsOf(ship).reduce((sum, part) => {
		if (part.edition) return sum;
		const free = left.get(part.id) ?? (deals[part.id] ?? []).filter((paid) => !paid).length;
		left.set(part.id, Math.max(0, free - 1));
		return free ? sum + fullPrice(part) : sum;
	}, 0);
}

type Belongings = Pick<PilotSave, 'ship' | 'quest' | 'spares' | 'storage' | 'hangar'>;

/** How many of each outfit are the pilot's, wherever they are, without editions and what's on a lent ship. */
function ownedCounts({ ship, quest, spares, storage, hangar }: Belongings): Map<OutfitId, number> {
	const counts = new Map<OutfitId, number>();
	for (const { id, edition } of [
		...partsOf(quest?.kept.ship ?? ship),
		...(quest?.kept.spares ?? []),
		...spares,
		...storage.flatMap((store) => store.spares),
		...hangar.flatMap((stored) => partsOf(stored.ship))
	])
		if (!edition) counts.set(id, (counts.get(id) ?? 0) + 1);
	return counts;
}

/**
 * A pilot's save after a change to it, without the deals on equipment that was lost or went with a
 * ship. Buying and selling change the deals themselves, so those are left alone.
 */
export function withoutLostDeals(before: PilotSave, next: PilotSave): PilotSave {
	const ids = Object.keys(next.deals) as OutfitId[];
	if (!ids.length) return next;
	const [had, has] = [ownedCounts(before), ownedCounts(next)];
	const deals: Deals = {};
	let lost = false;
	for (const id of ids) {
		const paid = next.deals[id]!;
		const owned = has.get(id) ?? 0;
		const gone = paid === before.deals[id] ? Math.max(0, (had.get(id) ?? 0) - owned) : 0;
		const left = paid.slice(Math.max(gone, paid.length - owned));
		if (left.length) deals[id] = left;
		if (left.length !== paid.length) lost = true;
	}
	return lost ? { ...next, deals } : next;
}

/** Reads saved deals, leaving out those no longer below the full price and any for more than the pilot owns. */
export function readPaid(value: unknown, belongings: Belongings): Deals {
	const deals: Deals = {};
	if (!isObject(value)) return deals;
	for (const [id, count] of ownedCounts(belongings)) {
		const paid = value[id];
		if (!Array.isArray(paid)) continue;
		const kept = paid
			.filter((one) => Number.isInteger(one) && one >= 0 && one < OUTFITS[id].price)
			.toSorted((a, b) => a - b)
			.slice(0, count);
		if (kept.length) deals[id] = kept;
	}
	return deals;
}
