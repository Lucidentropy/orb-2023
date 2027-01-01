import type { CargoGroupId, GoodId, ShipSpecs } from '$lib/types/orbitalVelocity';

/**
 * Goods that need the same kind of hold. Every ship is built for one group, its specialty. Scrap
 * is in two, and space fish aren't a market good, so theirs lists none.
 */
export const CARGO_GROUPS: Record<CargoGroupId, { name: string; goods: GoodId[] }> = {
	minerals: {
		name: 'Ore, metals and minerals',
		goods: [
			'ore',
			'metals',
			'scrap',
			'copper',
			'helium',
			'titanium',
			'earths',
			'gemstones',
			'platinum',
			'voidglass'
		]
	},
	liquids: {
		name: 'Water, chemicals and gas',
		goods: ['water', 'chemicals', 'hydrogen', 'xenon', 'plasma']
	},
	provisions: {
		name: 'Food and textiles',
		goods: ['food', 'textiles', 'fruit', 'compost', 'wine', 'vintage', 'vinegar']
	},
	equipment: { name: 'Machinery and electronics', goods: ['machinery', 'electronics'] },
	valuables: {
		name: 'Medical supplies and luxury goods',
		goods: [
			'medical',
			'luxuries',
			'hotsauce',
			'gaugeblocks',
			'singingsalt',
			'lanternglass',
			'bluehoney',
			'papercharts',
			'pickles',
			'trucequilts'
		]
	},
	contraband: { name: 'Small arms and stimulants', goods: ['arms', 'stims'] },
	salvage: { name: 'Scrap', goods: ['scrap'] },
	fish: { name: 'Space fish', goods: [] }
};

/** Tons of its specialty that fill a ship's hold. */
export const specialtyTons = ({ cargo, specialtyRoom }: ShipSpecs) => cargo * specialtyRoom;

export const isCargoGroup = (value: unknown): value is CargoGroupId =>
	typeof value === 'string' && Object.hasOwn(CARGO_GROUPS, value);
