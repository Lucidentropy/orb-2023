import { hashText, seededRandom } from '$lib/orbitalVelocity/random';
import type {
	AgingGoodId,
	CaughtGoodId,
	FactionId,
	Good,
	GoodId,
	MarketPrice,
	MineralId,
	PriceLevel,
	RegionKind,
	StarSystem,
	StationClassId,
	SystemObject,
	TradeGoodId
} from '$lib/types/orbitalVelocity';
import { LODES, MINERS } from './mining';
import { isDerelict } from './projects';
import { RARE, RARE_GOODS } from './rareGoods';
import { factionOf, regionOf } from './regions';
import { apartWith, findSystem, pathBetween, SYSTEMS } from './systems';

/** The goods ports buy and sell, cheapest first, much as Escape Velocity lists its commodities. */
const TRADED: Record<TradeGoodId, Good> = {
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
	},
	arms: {
		id: 'arms',
		name: 'Small arms',
		base: 1100,
		description: 'Crates stencilled “farm tools”. They rattle. Most patrols will want a word.',
		illegal: ['blue', 'white', 'gold']
	},
	stims: {
		id: 'stims',
		name: 'Stimulants',
		base: 1500,
		description:
			'Keeps a shift crew awake for three days. Banned nearly everywhere, wanted nearly everywhere.',
		illegal: ['blue', 'white', 'gold', 'red']
	},
	seed: {
		id: 'seed',
		name: 'Copied seed',
		base: 1250,
		description:
			'Ostrander’s best wheat, grown from a packet nobody paid for. It comes up just the same.',
		illegal: ['green', 'gold', 'white']
	},
	relics: {
		id: 'relics',
		name: 'Stolen artifacts',
		base: 1900,
		description: 'Old things with the museum tag cut off. Collectors don’t ask, and Farcall does.',
		illegal: ['rose', 'blue', 'white']
	}
};

const MINERALS: Record<MineralId, Good> = {
	hydrogen: {
		id: 'hydrogen',
		name: 'Hydrogen',
		base: 260,
		description: 'Most of the universe is made of it. Somebody still has to go and get it.',
		mined: true,
		gas: true
	},
	xenon: {
		id: 'xenon',
		name: 'Xenon',
		base: 620,
		description: 'Small engines run on it, and so do the better signs. Found deep in nebulae.',
		mined: true,
		gas: true
	},
	plasma: {
		id: 'plasma',
		name: 'Nebula plasma',
		base: 1400,
		description:
			'Gas with lightning still in it. Labs pay well, then ask you to park further away.',
		mined: true,
		gas: true
	},
	scrap: {
		id: 'scrap',
		name: 'Scrap',
		base: 450,
		description: 'Hull plate, frames and wiring, cut out of ships that won’t miss them.',
		mined: true
	},
	copper: {
		id: 'copper',
		name: 'Copper',
		base: 340,
		description: 'Green on the outside, wiring on the inside.',
		mined: true
	},
	helium: {
		id: 'helium',
		name: 'Helium-3 ice',
		base: 620,
		description: 'Reactors run on it. Keep it cold or it leaves.',
		mined: true
	},
	titanium: {
		id: 'titanium',
		name: 'Titanium',
		base: 780,
		description: 'Light, strong and in every hull worth flying.',
		mined: true
	},
	earths: {
		id: 'earths',
		name: 'Rare earths',
		base: 1300,
		description: 'Seventeen metals nobody can tell apart, all of them in your scanner.',
		mined: true
	},
	gemstones: {
		id: 'gemstones',
		name: 'Raw gemstones',
		base: 2400,
		description: 'They look like gravel until somebody cuts them.',
		mined: true
	},
	platinum: {
		id: 'platinum',
		name: 'Platinum',
		base: 3600,
		description: 'Heavy, dull and worth more than the ship that found it.',
		mined: true
	},
	voidglass: {
		id: 'voidglass',
		name: 'Voidglass',
		base: 6500,
		description: 'A black glass that’s warm in the dark. Labs buy it and won’t say why.',
		mined: true
	}
};

const AGING: Record<AgingGoodId, Good> = {
	fruit: {
		id: 'fruit',
		name: 'Fresh fruit',
		base: 320,
		description: 'Picked this morning. Sell it before it can walk off by itself.',
		turns: { into: 'compost', days: 5, label: 'Spoils' }
	},
	compost: {
		id: 'compost',
		name: 'Compost',
		base: 25,
		description: 'It used to be fruit. Some farms will take it off your hands.',
		made: true
	},
	wine: {
		id: 'wine',
		name: 'Young wine',
		base: 420,
		description: 'Sharp enough to clean a hull with. Give it a week or so.',
		turns: { into: 'vintage', days: 8, label: 'Ready' }
	},
	vintage: {
		id: 'vintage',
		name: 'Aged wine',
		base: 800,
		description: 'Worth the wait, but don’t wait too long.',
		made: true,
		turns: { into: 'vinegar', days: 10, label: 'Goes sour' }
	},
	vinegar: {
		id: 'vinegar',
		name: 'Vinegar',
		base: 70,
		description: 'You held on to the wine for too long. Good on chips.',
		made: true
	}
};

const CAUGHT: Record<CaughtGoodId, Good> = {
	fusedplasma: {
		id: 'fusedplasma',
		name: 'Fused nebula plasma',
		base: 1400,
		description: 'Nebula plasma that lightning fused into a solid lump.',
		notTraded: true
	}
};

export const GOODS: Record<GoodId, Good> = {
	...TRADED,
	...MINERALS,
	...AGING,
	...RARE_GOODS,
	...CAUGHT
};

/** Whether ports only buy a good and never sell it. */
export const onlyBought = (good: GoodId): boolean => !!(GOODS[good].mined || GOODS[good].made);

export const onlyFromRocks = (good: GoodId): boolean =>
	onlyBought(good) && Object.values(LODES).some((inside) => good in inside);

export const TRADE_GOODS = Object.keys(TRADED) as TradeGoodId[];
export const GOOD_IDS = Object.keys(GOODS) as GoodId[];

/** The goods any market might deal in. The rest are contraband, sold only where a port's kind says so. */
const OPEN_GOODS = TRADE_GOODS.filter((id) => !GOODS[id].illegal);

/** Whether a faction's patrols mind a good. */
export const isContraband = (good: GoodId, faction: FactionId | null | undefined): boolean =>
	!!faction && !!GOODS[good].illegal?.includes(faction);

export const isGood = (value: unknown): value is GoodId =>
	typeof value === 'string' && Object.hasOwn(GOODS, value);

/** A market's prices as the server sent them, or null if it has none or any of them makes no sense. */
export const checkedPrices = (prices: MarketPrice[] | null): MarketPrice[] | null =>
	prices?.every(({ good, price }) => isGood(good) && Number.isFinite(price) && price > 0)
		? prices
		: null;

/** How markets behave. Escape Velocity's levels are 80%, 100% and 125% of a good's usual price. */
export const MARKET = {
	levels: { low: 0.8, medium: 1, high: 1.25 } satisfies Record<PriceLevel, number>,
	/**
	 * How much each ton bought raises the price, or each ton sold lowers it, as a share. Small enough
	 * that a low to high run earns the most with about 22,500 t of one good. The biggest freighters
	 * hold more than that, so they have to mix goods.
	 */
	impact: 0.00001,
	/** How far trading can push a price from its level, as shares. */
	pressure: [-0.5, 1] as [number, number],
	/** How long it takes a pushed price to get halfway back to its level, in ms. */
	halfLife: 4 * 3600_000,
	/** Credits a new pilot starts with. */
	startingCredits: 10_000
};

type Levels = Partial<Record<GoodId, PriceLevel>>;

/** Goods a kind of station always deals in, and at which level. */
export const STATION_GOODS: Partial<Record<StationClassId, Levels>> = {
	mine: { ore: 'low', metals: 'medium', food: 'high', machinery: 'high', stims: 'high' },
	refinery: { ore: 'high', metals: 'low', chemicals: 'low', water: 'high', stims: 'high' },
	shipyard: { metals: 'high', machinery: 'high', electronics: 'medium' },
	drydock: { metals: 'high', machinery: 'medium', electronics: 'high' },
	habitat: {
		food: 'high',
		water: 'high',
		textiles: 'medium',
		luxuries: 'medium',
		stims: 'high'
	},
	market: {
		textiles: 'low',
		luxuries: 'low',
		electronics: 'medium',
		food: 'medium',
		relics: 'high'
	},
	observatory: { electronics: 'high', food: 'high', medical: 'medium' },
	fortress: { food: 'high', medical: 'high', machinery: 'medium' },
	depot: {
		water: 'low',
		food: 'low',
		ore: 'medium',
		chemicals: 'medium',
		arms: 'high',
		seed: 'high'
	},
	outpost: {
		water: 'high',
		food: 'high',
		medical: 'high',
		stims: 'low',
		arms: 'medium',
		seed: 'high'
	},
	ring: { food: 'high', water: 'high', textiles: 'medium', electronics: 'medium' },
	spaceport: { food: 'medium', metals: 'medium', machinery: 'medium', luxuries: 'medium' },
	hulk: { metals: 'low', food: 'high', machinery: 'high', arms: 'low', stims: 'low' },
	diner: { food: 'high', water: 'high', luxuries: 'medium', stims: 'low' },
	wheel: {
		food: 'high',
		water: 'medium',
		textiles: 'medium',
		luxuries: 'high',
		stims: 'high',
		relics: 'high'
	},
	relay: { electronics: 'high', food: 'high', water: 'medium' },
	starbase: { food: 'high', metals: 'medium', machinery: 'high', medical: 'medium' }
};

const STATION_MINERALS: Partial<Record<StationClassId, Levels>> = {
	mine: { copper: 'low', helium: 'low', titanium: 'low', earths: 'low', scrap: 'medium' },
	refinery: {
		copper: 'medium',
		helium: 'high',
		titanium: 'medium',
		earths: 'medium',
		platinum: 'medium',
		scrap: 'high',
		hydrogen: 'high',
		xenon: 'medium',
		plasma: 'medium'
	},
	shipyard: { copper: 'medium', titanium: 'high', scrap: 'high', xenon: 'high' },
	drydock: { titanium: 'high', platinum: 'medium', scrap: 'high' },
	market: { copper: 'medium', gemstones: 'medium', platinum: 'medium', voidglass: 'medium' },
	observatory: { earths: 'high', voidglass: 'high', xenon: 'medium', plasma: 'high' },
	depot: {
		copper: 'low',
		helium: 'medium',
		titanium: 'low',
		earths: 'low',
		gemstones: 'low',
		scrap: 'medium',
		hydrogen: 'medium',
		xenon: 'low'
	},
	outpost: { scrap: 'low' },
	hulk: { scrap: 'low' },
	spaceport: {
		copper: 'medium',
		helium: 'medium',
		gemstones: 'medium',
		scrap: 'medium',
		hydrogen: 'medium',
		xenon: 'medium'
	},
	starbase: {
		helium: 'high',
		titanium: 'medium',
		earths: 'medium',
		scrap: 'medium',
		hydrogen: 'high',
		plasma: 'medium'
	}
};
const PLANET_MINERALS: Levels = {
	copper: 'medium',
	helium: 'medium',
	gemstones: 'high',
	scrap: 'medium',
	hydrogen: 'medium'
};
const ALL_MINERALS_HIGH = Object.fromEntries(
	Object.keys(MINERALS).map((id) => [id, 'high'])
) as Levels;

/** Who buys and sells goods that turn into something else. Planets with cities grow the fruit and make the wine. */
const STATION_AGING: Partial<Record<StationClassId, Levels>> = {
	mine: { fruit: 'high', vinegar: 'medium' },
	habitat: { fruit: 'high', vintage: 'medium', vinegar: 'medium' },
	market: { fruit: 'medium', wine: 'low', vintage: 'high', vinegar: 'medium', compost: 'low' },
	observatory: { fruit: 'high' },
	fortress: { fruit: 'high', vintage: 'medium' },
	outpost: { fruit: 'high', compost: 'high' },
	diner: { fruit: 'high', vinegar: 'high', compost: 'low' },
	ring: { fruit: 'medium', vintage: 'high', compost: 'medium' },
	spaceport: { fruit: 'medium', wine: 'medium', vintage: 'medium' },
	wheel: { fruit: 'high', vintage: 'high' },
	starbase: { fruit: 'high', vintage: 'high' }
};
const PLANET_AGING: Levels = { fruit: 'low', compost: 'high', vinegar: 'medium' };
const WINERIES = 0.6;

/** Goods that inhabited planets tend to make. */
const PLANET_GOODS: Levels = { food: 'low', water: 'low', textiles: 'low' };

/** A planet nobody lives on can't feed whoever is camped there, and nobody checks what they buy. */
const BARREN_GOODS: Levels = { food: 'high', arms: 'high' };

/** What a whole region tends to sell cheap and pay well for, so goods flow between regions. */
export const REGION_GOODS: Record<RegionKind, Levels> = {
	core: { electronics: 'low', medical: 'low', ore: 'high', metals: 'high' },
	maker: { machinery: 'low', metals: 'low', electronics: 'high', chemicals: 'high' },
	military: { chemicals: 'low', textiles: 'low', medical: 'high', luxuries: 'high' },
	frontier: { ore: 'low', water: 'low', machinery: 'high', medical: 'high' },
	lawless: {},
	science: { medical: 'low', chemicals: 'low', luxuries: 'high', food: 'high' },
	farm: { food: 'low', textiles: 'low', machinery: 'high', chemicals: 'high' },
	free: { luxuries: 'low', textiles: 'medium', medical: 'high', electronics: 'high' },
	border: { ore: 'low', food: 'high', medical: 'high', machinery: 'high' }
};

/** How likely a port is to deal in a good its system, its region or nobody in particular trades. */
const SHARE = { system: 0.85, region: 0.6, other: 0.3 };

/** A system's own trade: two goods it sells cheap and two it pays well for, picked from its ID. */
function systemGoods(system: StarSystem): Levels {
	const random = seededRandom(hashText(`trade:${system.id}`));
	const left = [...OPEN_GOODS];
	const take = () => left.splice(Math.floor(random() * left.length), 1)[0];
	return { [take()]: 'low', [take()]: 'low', [take()]: 'high', [take()]: 'high' };
}

let systemOfPort: Map<string, StarSystem> | null = null;

/** The system a port is in. */
export function systemOf(port: SystemObject): StarSystem | null {
	systemOfPort ??= new Map(
		SYSTEMS.flatMap((system) => system.objects.map(({ id }) => [id, system] as const))
	);
	return systemOfPort.get(port.id) ?? null;
}

function mineralsAt(port: SystemObject): Levels {
	if (port.kind === 'planet' && !port.cities) return {};
	const system = systemOf(port) ?? apartWith(port);
	if (system && factionOf(system) === MINERS.faction) return ALL_MINERALS_HIGH;
	if (port.kind === 'station') return STATION_MINERALS[port.stationClass] ?? {};
	return port.kind === 'planet' ? PLANET_MINERALS : {};
}

function agingAt(port: SystemObject): Levels {
	if (port.kind === 'station') return STATION_AGING[port.stationClass] ?? {};
	if (port.kind !== 'planet' || !port.cities) return {};
	const makesWine = seededRandom(hashText(`wine:${port.id}`))() < WINERIES;
	return { ...PLANET_AGING, ...(makesWine ? { wine: 'low' } : { vintage: 'high' }) };
}

/**
 * Which goods a port trades and at what level. Its kind decides first, then its system, then its
 * region, so the dearer runs are between systems. Anything else it trades is at the usual price,
 * and only a big market has any of that.
 */
export function marketOf(port: SystemObject): Levels {
	if (!port.landable || port.gateway || port.market === 'none' || isDerelict(port)) return {};
	const random = seededRandom(hashText(`market:${port.id}`));
	const fixed =
		port.kind === 'station'
			? (STATION_GOODS[port.stationClass] ?? {})
			: port.kind === 'planet'
				? port.cities
					? PLANET_GOODS
					: BARREN_GOODS
				: {};
	const system = systemOf(port);
	const local = system ? systemGoods(system) : {};
	const regional = system ? REGION_GOODS[regionOf(system.id)?.kind ?? 'lawless'] : {};
	const market: Levels = {};
	for (const id of TRADE_GOODS) {
		const pick = random();
		if (fixed[id]) market[id] = fixed[id];
		else if (local[id]) {
			if (pick < SHARE.system) market[id] = local[id];
		} else if (regional[id]) {
			if (pick < (port.market === 'small' ? SHARE.other : SHARE.region)) market[id] = regional[id];
		} else if (pick < SHARE.other && !GOODS[id].illegal && port.market !== 'small')
			market[id] = 'medium';
	}
	for (const id of port.sells ?? []) market[id] = 'low';
	const aging = Object.entries(agingAt(port)).filter(
		() => port.market !== 'small' || random() < SHARE.region
	);
	return { ...market, ...mineralsAt(port), ...Object.fromEntries(aging) };
}

const jumpsFromHome = new Map<string, number>();

/** How many jumps a system is from the one a rare good comes from. */
function jumpsFrom(home: string, to: StarSystem): number {
	const key = `${home}:${to.id}`;
	let jumps = jumpsFromHome.get(key);
	if (jumps === undefined) {
		const from = findSystem(home);
		jumps = (from && pathBetween(from, to)?.length) ?? 0;
		jumpsFromHome.set(key, jumps);
	}
	return jumps;
}

/**
 * What a port with a market asks or pays for each rare good. Kept out of `marketOf`, so missions,
 * traders and tips in bars leave them alone. The distance is in `pressure`, which trading never moves.
 */
export function raresAt(port: SystemObject): MarketPrice[] {
	const system = systemOf(port) ?? apartWith(port);
	if (!system || !Object.keys(marketOf(port)).length) return [];
	return Object.values(RARE_GOODS).map(({ id: good, rare }) => {
		const sold = rare!.port === port.id;
		const jumps = Math.min(RARE.farthest, jumpsFrom(rare!.system, system));
		const pressure = sold ? 0 : jumps ? jumps * RARE.perJump : RARE.atHome;
		const level = sold ? 'low' : 'high';
		return { good, level, pressure, price: priceOf(good, level, pressure) };
	});
}

/** The port a rare good comes from. */
export const homeOf = ({ rare }: Good): SystemObject | undefined =>
	rare && findSystem(rare.system)?.objects.find(({ id }) => id === rare.port);

/** Pressure that's had time to ease back toward nothing. */
export function easedPressure(pressure: number, since: number, now: number): number {
	return pressure * 0.5 ** (Math.max(0, now - since) / MARKET.halfLife);
}

const clampPressure = (value: number) =>
	Math.max(MARKET.pressure[0], Math.min(MARKET.pressure[1], value));

export const priceOf = (good: GoodId, level: PriceLevel, pressure: number) =>
	Math.max(
		1,
		Math.round(GOODS[good].base * (GOODS[good].rare ? 1 : MARKET.levels[level]) * (1 + pressure))
	);

/**
 * What buying `tons` costs, or selling them earns when it's below 0, and the pressure after. The
 * price moves along with each ton, so the trade is charged at the average, which makes buying and
 * selling the same amount straight back come out even. A rare good's price stays put, and the port
 * that sells it takes it back for less.
 */
export function tradeAt(
	{ good, level, pressure }: Pick<MarketPrice, 'good' | 'level' | 'pressure'>,
	tons: number
): { credits: number; pressure: number } {
	if (GOODS[good].rare) {
		const share = tons < 0 && level === 'low' ? RARE.atHome : pressure;
		return { credits: Math.abs(tons) * priceOf(good, level, share), pressure };
	}
	const after = clampPressure(pressure + tons * MARKET.impact);
	const average = (pressure + after) / 2;
	const credits = Math.abs(tons) * GOODS[good].base * MARKET.levels[level] * (1 + average);
	return { credits: tons > 0 ? Math.ceil(credits) : Math.floor(credits), pressure: after };
}

export const formatCredits = (credits: number) =>
	`${Math.round(credits).toLocaleString('en-US')} cr`;
