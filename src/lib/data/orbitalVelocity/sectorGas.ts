import { between, hashText, seededRandom, type Random } from '$lib/orbitalVelocity/random';
import type {
	GasClouds,
	GasMix,
	GasShape,
	LinearColor,
	NebulaWeather,
	SectorId
} from '$lib/types/orbitalVelocity';
import { DISSONANT_PLACES, isSettled, LIVABLE } from './dissonant';

type Range = [number, number];
type Odds<T> = [T, weight: number][];
type Weathers = NebulaWeather[];

/** What the gas in a part of dissonant space is made from. Colors are as they are on screen, 0 to 255. */
export interface SectorGas {
	amount: Range;
	/** Its main colors, and the one that's out of place, which shows in patches. */
	colors: [main: LinearColor, accent: LinearColor, odd: LinearColor][];
	/** The share of the gas with the odd color, and how sharp the change is, 0 to 1. */
	odds: Range;
	sharp: number;
	/** Degrees that the hue strays either way, and how much paler or richer it gets in places. */
	stray: Range;
	rich: number;
	weathers: Odds<Weathers>;
	shapes: Odds<GasShape>;
	/** How many times as fast it moves, and how bright it is, next to a nebula. */
	churn: Range;
	light: Range;
}

/** Lightning in dissonant space: rarer and weaker, as ships lose their shield there anyway. */
export const SECTOR_STORM = {
	strikes: [9, 19] as Range,
	hits: 0.3,
	/** What a hit takes, as a share of what the sector's own danger does. */
	damage: 0.2
};

/** The share of systems where the gas is unlike the rest of its sector. */
export const ODDITIES = 0.1;

export const SECTOR_GAS: Record<SectorId, SectorGas> = {
	null: {
		amount: [0.7, 0.95],
		colors: [
			[
				[160, 158, 185],
				[105, 92, 135],
				[200, 95, 55]
			],
			[
				[140, 148, 178],
				[84, 84, 118],
				[150, 185, 90]
			],
			[
				[168, 145, 182],
				[100, 90, 124],
				[85, 190, 200]
			]
		],
		odds: [0.08, 0.25],
		sharp: 0.3,
		stray: [6, 16],
		rich: 0.3,
		weathers: [
			[['storm', 'murk'], 4],
			[['storm'], 3],
			[['murk'], 2],
			[[], 1]
		],
		shapes: [
			['mass', 3],
			['hollow', 2],
			['islands', 2],
			['bands', 1]
		],
		churn: [0.6, 1.2],
		light: [0.75, 1]
	},
	barren: {
		amount: [0.4, 0.7],
		colors: [
			[
				[235, 95, 30],
				[150, 40, 20],
				[140, 60, 200]
			],
			[
				[245, 150, 60],
				[190, 50, 20],
				[60, 180, 170]
			],
			[
				[200, 60, 30],
				[90, 25, 35],
				[240, 210, 90]
			]
		],
		odds: [0.05, 0.2],
		sharp: 0.2,
		stray: [8, 22],
		rich: 0.4,
		weathers: [
			[['gale'], 6],
			[[], 2],
			[['murk', 'gale'], 1]
		],
		shapes: [
			['bands', 6],
			['islands', 1],
			['hollow', 1],
			['mass', 1]
		],
		churn: [1.4, 2.4],
		light: [1, 1.2]
	},
	abyss: {
		amount: [0.9, 1],
		colors: [
			[
				[20, 170, 190],
				[20, 80, 140],
				[120, 40, 190]
			],
			[
				[30, 120, 160],
				[15, 62, 92],
				[40, 220, 150]
			],
			[
				[40, 190, 170],
				[24, 80, 120],
				[230, 80, 110]
			]
		],
		odds: [0.03, 0.1],
		sharp: 0.1,
		stray: [8, 20],
		rich: 0.5,
		weathers: [
			[['murk', 'gale'], 6],
			[['murk'], 3],
			[['gale'], 1]
		],
		shapes: [
			['mass', 6],
			['hollow', 1],
			['ring', 1]
		],
		churn: [0.3, 0.6],
		light: [0.55, 0.85]
	},
	absent: {
		amount: [0.55, 0.85],
		colors: [
			[
				[170, 185, 225],
				[120, 130, 170],
				[240, 150, 60]
			],
			[
				[195, 200, 215],
				[90, 130, 255],
				[120, 210, 90]
			],
			[
				[150, 170, 215],
				[140, 130, 170],
				[230, 70, 110]
			]
		],
		odds: [0.15, 0.35],
		sharp: 0.5,
		stray: [4, 14],
		rich: 0.3,
		weathers: [
			[[], 4],
			[['gale'], 2],
			[['murk'], 2],
			[['storm'], 1]
		],
		shapes: [
			['mass', 2],
			['ring', 2],
			['islands', 2],
			['bands', 1],
			['hollow', 1]
		],
		churn: [0.4, 1],
		light: [0.8, 1.05]
	},
	void: {
		amount: [0.1, 0.28],
		colors: [
			[
				[70, 70, 85],
				[40, 40, 60],
				[90, 50, 110]
			],
			[
				[60, 75, 85],
				[35, 45, 60],
				[110, 60, 50]
			],
			[
				[80, 70, 80],
				[50, 40, 55],
				[50, 90, 90]
			]
		],
		odds: [0.05, 0.3],
		sharp: 0.1,
		stray: [0, 15],
		rich: 0.2,
		weathers: [
			[['murk'], 3],
			[[], 2]
		],
		shapes: [
			['islands', 7],
			['ring', 1],
			['bands', 1]
		],
		churn: [0.1, 0.4],
		light: [0.3, 0.5]
	},
	forsaken: {
		amount: [0.85, 1],
		colors: [
			[
				[235, 70, 160],
				[110, 20, 90],
				[60, 200, 180]
			],
			[
				[190, 50, 130],
				[80, 20, 110],
				[240, 120, 50]
			],
			[
				[150, 60, 140],
				[60, 20, 70],
				[200, 220, 240]
			]
		],
		odds: [0.03, 0.09],
		sharp: 0.1,
		stray: [6, 20],
		rich: 0.5,
		weathers: [
			[['murk'], 7],
			[[], 2]
		],
		shapes: [
			['mass', 6],
			['hollow', 1],
			['ring', 1],
			['islands', 1]
		],
		churn: [0.08, 0.2],
		light: [0.55, 0.85]
	},
	lacuna: {
		amount: [0.6, 0.85],
		colors: [
			[
				[230, 190, 60],
				[180, 90, 30],
				[60, 90, 220]
			],
			[
				[220, 160, 50],
				[130, 50, 30],
				[150, 50, 190]
			],
			[
				[210, 200, 110],
				[200, 120, 40],
				[40, 180, 170]
			]
		],
		odds: [0.3, 0.5],
		sharp: 0.95,
		stray: [6, 20],
		rich: 0.5,
		weathers: [
			[['storm'], 5],
			[[], 3],
			[['storm', 'gale'], 2],
			[['gale'], 1]
		],
		shapes: [
			['islands', 5],
			['bands', 3],
			['ring', 2],
			['hollow', 1]
		],
		churn: [0.8, 1.6],
		light: [0.9, 1.1]
	},
	blank: {
		amount: [0.75, 1],
		colors: [
			[
				[215, 235, 205],
				[175, 212, 160],
				[120, 215, 90]
			],
			[
				[232, 238, 232],
				[198, 216, 198],
				[230, 60, 200]
			],
			[
				[222, 234, 218],
				[172, 206, 196],
				[60, 120, 255]
			]
		],
		odds: [0.04, 0.12],
		sharp: 0.75,
		stray: [0, 8],
		rich: 0.15,
		weathers: [
			[[], 4],
			[['gale'], 3],
			[['storm'], 2]
		],
		shapes: [
			['mass', 4],
			['ring', 3],
			['bands', 2]
		],
		churn: [0.6, 1.4],
		light: [0.62, 0.78]
	}
};

function pick<T>(random: Random, odds: Odds<T>): T {
	let left = random() * odds.reduce((sum, [, weight]) => sum + weight, 0);
	return (odds.find(([, weight]) => (left -= weight) < 0) ?? odds[0])[0];
}

const toLinear = (color: LinearColor): LinearColor =>
	color.map((part) => Math.max(0, part / 255) ** 2.2) as LinearColor;

/** A color with its hue turned by some degrees. */
function turned([r, g, b]: LinearColor, degrees: number): LinearColor {
	const angle = (degrees * Math.PI) / 180;
	const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
	const grey = ((r + g + b) / 3) * (1 - cos);
	const side = sin / Math.sqrt(3);
	return [
		r * cos + grey + (b - g) * side,
		g * cos + grey + (r - b) * side,
		b * cos + grey + (g - r) * side
	].map((part) => Math.max(0, Math.min(255, part))) as LinearColor;
}

const greyed = (color: LinearColor): LinearColor => {
	const grey = color.reduce((sum, part) => sum + part, 0) / 3;
	return color.map((part) => grey + (part - grey) * 0.12) as LinearColor;
};

/** Makes up the gas of a system from nothing but its ID and sector. */
export function buildSectorGas(id: string, sector: SectorId): GasClouds {
	const random = seededRandom(hashText(`gas:${id}`));
	const own = SECTOR_GAS[sector];
	const seed = Math.floor(random() * 100_000) + 1;
	const [main, accent, odd] = own.colors[Math.floor(random() * own.colors.length)];
	const lean = between(random, [-12, 12]);
	const [weather = null, more] = pick(random, own.weathers);
	const mix: GasMix = {
		sector,
		shape: pick(random, own.shapes),
		odd: toLinear(turned(odd, lean)),
		odds: between(random, own.odds),
		sharp: own.sharp,
		stray: between(random, own.stray),
		rich: own.rich,
		churn: between(random, own.churn),
		light: between(random, own.light)
	};
	const gas: GasClouds = {
		seed,
		amount: between(random, own.amount),
		color: toLinear(turned(main, lean)),
		accent: toLinear(turned(accent, lean)),
		gas: 'hydrogen',
		weather,
		...(more && { more }),
		mix
	};
	if (id === LIVABLE || isSettled(id)) {
		const calm: GasMix = { ...mix, churn: 0.2 };
		return { ...gas, amount: 0.25, weather: null, more: undefined, mix: calm };
	}
	if (random() >= ODDITIES) return gas;
	const kind = random();
	if (kind < 0.4) {
		const clash = toLinear(turned(main, between(random, [130, 230])));
		return { ...gas, mix: { ...mix, oddity: 'clash', odd: clash, odds: 0.5, sharp: 0.7 } };
	}
	if (kind < 0.7)
		return {
			...gas,
			color: toLinear(greyed(turned(main, lean))),
			accent: toLinear(greyed(turned(accent, lean))),
			mix: { ...mix, oddity: 'faded', odds: 0.06, sharp: 0.3, stray: 0 }
		};
	return {
		...gas,
		amount: sector === 'void' ? 0.05 : between(random, [0.12, 0.2]),
		weather: null,
		more: undefined,
		mix: { ...mix, oddity: 'clear' }
	};
}

const built = new Map<string, GasClouds>();

/** The gas in a system of dissonant space, which is the same each time and for everyone, or null anywhere else. */
export function sectorGasOf(id: string): GasClouds | null {
	const known = built.get(id);
	if (known) return known;
	const sector = DISSONANT_PLACES.get(id)?.sector;
	if (!sector) return null;
	const gas = buildSectorGas(id, sector);
	built.set(id, gas);
	return gas;
}
