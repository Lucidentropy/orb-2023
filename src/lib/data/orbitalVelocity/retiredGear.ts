import { isObject } from './lookTuning';

/** Equipment that has left the game and is paid back to whoever still has it, with its full price. */
const RETIRED: Record<string, number> = { 'fishing-rig': 3000 };

/**
 * Takes retired equipment out of a pilot as it was saved, before the rest is read. `refund` is what
 * the pilot paid for it all, or the full price where that isn't known. Nothing is paid for what's on a lent ship.
 */
export function withoutRetired(saved: Record<string, unknown>): {
	value: Record<string, unknown>;
	refund: number;
} {
	const counts = new Map<string, number>();
	const strip = (list: unknown, owned: boolean) =>
		Array.isArray(list)
			? list.filter((one) => {
					const id: unknown = isObject(one) ? one.id : one;
					if (typeof id !== 'string' || !Object.hasOwn(RETIRED, id)) return true;
					if (owned) counts.set(id, (counts.get(id) ?? 0) + 1);
					return false;
				})
			: list;
	const ship = (one: unknown, owned = true) =>
		isObject(one) && 'outfits' in one ? { ...one, outfits: strip(one.outfits, owned) } : one;
	const each = (list: unknown, change: (one: Record<string, unknown>) => object) =>
		Array.isArray(list) ? list.map((one) => (isObject(one) ? change(one) : one)) : list;

	const { quest, deals } = saved;
	const kept = isObject(quest) && isObject(quest.kept) ? quest.kept : null;
	const value = {
		...saved,
		ship: ship(saved.ship, !kept),
		spares: strip(saved.spares, true),
		hangar: each(saved.hangar, (one) => ({ ...one, ship: ship(one.ship) })),
		storage: each(saved.storage, (one) => ({ ...one, spares: strip(one.spares, true) })),
		...(isObject(quest) && kept
			? {
					quest: {
						...quest,
						kept: { ...kept, ship: ship(kept.ship), spares: strip(kept.spares, true) }
					}
				}
			: {})
	};
	let refund = 0;
	for (const [id, count] of counts) {
		const list = isObject(deals) ? deals[id] : null;
		const paid = (Array.isArray(list) ? list : [])
			.filter((one) => Number.isInteger(one) && one > 0 && one < RETIRED[id])
			.slice(0, count);
		refund += paid.reduce((sum, one) => sum + one, 0) + (count - paid.length) * RETIRED[id];
	}
	return counts.size ? { value, refund } : { value: saved, refund };
}
