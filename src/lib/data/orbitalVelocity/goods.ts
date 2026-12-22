import { hashText, seededRandom } from '$lib/orbitalVelocity/random';
import type {
	Good,
	GoodId,
	MarketPrice,
	PriceLevel,
	StationClassId,
	SystemObject
} from '$lib/types/orbitalVelocity';

/** Every good, cheapest first, much as Escape Velocity lists its commodities. */
export const GOODS: Record<GoodId, Good> = {
	water: {
		id: 'water',
		name: 'Water',
		base: 60,
		description: 'Ice, filtered and tanked. Stations go through a lot of it.'
	},
	ore: {
		id: 'ore',
		name: 'Ore',
		base: 90,
		description: 'Raw rock with something worth melting out of it.'
	},
	food: {
		id: 'food',
		name: 'Food',
		base: 110,
		description: 'Grain, protein blocks and the odd crate of real fruit.'
	},
	textiles: {
		id: 'textiles',
		name: 'Textiles',
		base: 150,
		description: 'Cloth, rope and pressure-suit liners.'
	},
	metals: {
		id: 'metals',
		name: 'Metals',
		base: 230,
		description: 'Refined plate, bar and wire.'
	},
	chemicals: {
		id: 'chemicals',
		name: 'Chemicals',
		base: 280,
		description: 'Solvents, fertilizer and reactor coolant, mostly in barrels.'
	},
	machinery: {
		id: 'machinery',
		name: 'Machinery',
		base: 400,
		description: 'Pumps, drills, recyclers and spare parts for all of them.'
	},
	electronics: {
		id: 'electronics',
		name: 'Electronics',
		base: 560,
		description: 'Chips, displays and sensor parts.'
	},
	medical: {
		id: 'medical',
		name: 'Medical supplies',
		base: 640,
		description: 'Drugs, dressings and the machines that go with them.'
	},
	luxuries: {
		id: 'luxuries',
		name: 'Luxury goods',
		base: 900,
		description: 'Wine, jewellery, good coffee. Nobody needs it, plenty of people want it.'
	}
};

export const GOOD_IDS = Object.keys(GOODS) as GoodId[];

export const isGood = (value: unknown): value is GoodId =>
	typeof value === 'string' && Object.hasOwn(GOODS, value);

/** How markets behave. Escape Velocity's levels are 80%, 100% and 125% of a good's usual price. */
export const MARKET = {
	levels: { low: 0.8, medium: 1, high: 1.25 } satisfies Record<PriceLevel, number>,
	/** How much each ton bought raises the price, or each ton sold lowers it, as a share. */
	impact: 0.003,
	/** How far trading can push a price from its level, as shares. */
	pressure: [-0.5, 1] as [number, number],
	/** How long it takes a pushed price to get halfway back to its level, in ms. */
	halfLife: 4 * 3600_000,
	/** Credits a new pilot starts with. */
	startingCredits: 10_000
};

/** Goods a kind of station always deals in, and at which level. */
const STATION_GOODS: Partial<Record<StationClassId, Partial<Record<GoodId, PriceLevel>>>> = {
	mine: { ore: 'low', metals: 'medium', food: 'high', machinery: 'high' },
	refinery: { ore: 'high', metals: 'low', chemicals: 'low', water: 'high' },
	shipyard: { metals: 'high', machinery: 'high', electronics: 'medium' },
	drydock: { metals: 'high', machinery: 'medium', electronics: 'high' },
	habitat: { food: 'high', water: 'high', textiles: 'medium', luxuries: 'medium' },
	market: { textiles: 'low', luxuries: 'low', electronics: 'medium', food: 'medium' },
	observatory: { electronics: 'high', food: 'high', medical: 'medium' },
	fortress: { food: 'high', medical: 'high', machinery: 'medium' },
	depot: { water: 'low', food: 'low', ore: 'medium', chemicals: 'medium' },
	outpost: { water: 'high', food: 'high', medical: 'high' }
};

/** Goods that inhabited planets tend to make. */
const PLANET_GOODS: Partial<Record<GoodId, PriceLevel>> = {
	food: 'low',
	water: 'low',
	textiles: 'low'
};

/** Which goods a port trades and at what level: those its kind always has, then some picked from its ID. */
export function marketOf(port: SystemObject): Partial<Record<GoodId, PriceLevel>> {
	if (!port.landable || port.gateway) return {};
	const random = seededRandom(hashText(`market:${port.id}`));
	const fixed =
		port.kind === 'station'
			? (STATION_GOODS[port.stationClass] ?? {})
			: port.kind === 'planet' && port.cities
				? PLANET_GOODS
				: {};
	const levels: PriceLevel[] = ['low', 'medium', 'high'];
	const market: Partial<Record<GoodId, PriceLevel>> = {};
	for (const id of GOOD_IDS) {
		const pick = random();
		const level = levels[Math.floor(random() * 3)];
		if (fixed[id]) market[id] = fixed[id];
		else if (pick < 0.55) market[id] = level;
	}
	return market;
}

/** Pressure that's had time to ease back toward nothing. */
export function easedPressure(pressure: number, since: number, now: number): number {
	return pressure * 0.5 ** (Math.max(0, now - since) / MARKET.halfLife);
}

const clampPressure = (value: number) =>
	Math.max(MARKET.pressure[0], Math.min(MARKET.pressure[1], value));

export const priceOf = (good: GoodId, level: PriceLevel, pressure: number) =>
	Math.max(1, Math.round(GOODS[good].base * MARKET.levels[level] * (1 + pressure)));

/**
 * What buying `tons` costs, or selling them earns when it's below 0, and the pressure after. The
 * price moves along with each ton, so the trade is charged at the average, which makes buying and
 * selling the same amount straight back come out even.
 */
export function tradeAt(
	{ good, level, pressure }: Pick<MarketPrice, 'good' | 'level' | 'pressure'>,
	tons: number
): { credits: number; pressure: number } {
	const after = clampPressure(pressure + tons * MARKET.impact);
	const average = (pressure + after) / 2;
	const credits = Math.abs(tons) * GOODS[good].base * MARKET.levels[level] * (1 + average);
	return { credits: tons > 0 ? Math.ceil(credits) : Math.floor(credits), pressure: after };
}

export const formatCredits = (credits: number) =>
	`${Math.round(credits).toLocaleString('en-US')} cr`;
