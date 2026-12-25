import type { CargoGroupId, GoodId } from '$lib/types/orbitalVelocity';

/** Goods that need the same kind of hold. Every ship is built for one group, its specialty. */
export const CARGO_GROUPS: Record<CargoGroupId, { name: string; goods: GoodId[] }> = {
	minerals: {
		name: 'Ore, metals and minerals',
		goods: [
			'ore',
			'metals',
			'copper',
			'helium',
			'titanium',
			'earths',
			'gemstones',
			'platinum',
			'voidglass'
		]
	},
	liquids: { name: 'Water and chemicals', goods: ['water', 'chemicals'] },
	provisions: {
		name: 'Food and textiles',
		goods: ['food', 'textiles', 'fruit', 'compost', 'wine', 'vintage', 'vinegar']
	},
	equipment: { name: 'Machinery and electronics', goods: ['machinery', 'electronics'] },
	valuables: { name: 'Medical supplies and luxury goods', goods: ['medical', 'luxuries'] },
	contraband: { name: 'Small arms and stimulants', goods: ['arms', 'stims'] }
};

/** How many times its usual cargo a ship holds while its specialty is all that's in there. */
export const SPECIALTY_ROOM = 3;

export const isCargoGroup = (value: unknown): value is CargoGroupId =>
	typeof value === 'string' && Object.hasOwn(CARGO_GROUPS, value);
