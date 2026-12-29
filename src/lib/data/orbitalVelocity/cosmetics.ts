import type {
	CosmeticId,
	CosmeticKind,
	LinearColor,
	PilotCosmetics,
	ShipColors,
	ShipLook
} from '$lib/types/orbitalVelocity';

export const MERCHANT = 'barnaby-plume';

export const CONFETTI_GAP = 4000;

export interface FancyExhaust {
	lasts: number;
	endWidth: number;
	heat: number;
	sparks: number;
	color: (born: number) => LinearColor;
	flakes?: LinearColor[];
}

export interface Cosmetic {
	name: string;
	kind: CosmeticKind;
	price: number;
	about: string;
	exhaust?: FancyExhaust;
	paint?: Partial<Omit<ShipLook, 'colors'>> & { colors: Partial<ShipColors> };
}

export const COSMETIC_KINDS: Record<CosmeticKind, string> = {
	exhaust: 'Exhaust',
	paint: 'Paint jobs',
	screen: 'Viewscreens',
	gadget: 'Gadgets',
	keepsake: 'Curiosities'
};

const EMBER: LinearColor = [0.8, 0.3, 0.03];
const GOLD_LEAF: LinearColor[] = [
	[1, 0.5, 0.05],
	[1, 0.66, 0.16],
	[0.85, 0.34, 0.02],
	[1, 0.86, 0.45]
];

function hue(turn: number): LinearColor {
	const at = (shift: number) => {
		const wave = Math.abs(((((turn + shift) % 1) * 6 + 6) % 6) - 3) - 1;
		return Math.max(0.015, Math.min(1, wave)) ** 1.8;
	};
	return [at(0), at(2 / 3), at(1 / 3)];
}

const PARTY: LinearColor[] = [
	[1, 0.03, 0.42],
	[0.03, 0.75, 1],
	[1, 0.72, 0.03],
	[0.42, 0.06, 1],
	[0.1, 1, 0.22]
];

export const COSMETICS: Record<CosmeticId, Cosmetic> = {
	'rainbow-exhaust': {
		name: 'Rainbow exhaust',
		kind: 'exhaust',
		price: 12_000_000,
		about:
			'Every color there is, out of the back of your ship. It’s no faster, whatever people say.',
		exhaust: {
			lasts: 3.2,
			endWidth: 1.1,
			heat: 0.12,
			sparks: 1.5,
			color: (born) => hue(born / 900)
		}
	},
	'party-exhaust': {
		name: 'Party exhaust',
		kind: 'exhaust',
		price: 8_500_000,
		about: 'Changes color to a beat that only the engine can hear.',
		exhaust: {
			lasts: 2.4,
			endWidth: 0.9,
			heat: 0.35,
			sparks: 2,
			color: (born) => PARTY[Math.floor(born / 230) % PARTY.length]
		}
	},
	'gold-exhaust': {
		name: 'Gold dust exhaust',
		kind: 'exhaust',
		price: 20_000_000,
		about: 'Real gold, ground up and thrown out behind you. Please don’t ask how much per second.',
		exhaust: {
			lasts: 2.2,
			endWidth: 1,
			heat: 0.05,
			sparks: 18,
			color: () => EMBER,
			flakes: GOLD_LEAF
		}
	},
	'gold-plating': {
		name: 'Solid gold plating',
		kind: 'paint',
		price: 75_000_000,
		about: 'Covers any ship you fly in gold, every last bolt. It stops nothing.',
		paint: {
			finish: 6,
			texture: 0.92,
			shine: 1.4,
			wear: 0,
			colors: {
				hull: [0.86, 0.49, 0.075],
				plating: [0.42, 0.21, 0.025],
				trim: [1, 0.74, 0.28],
				nozzles: [0.16, 0.085, 0.018],
				crates: [0.68, 0.34, 0.04],
				otherCrates: [0.95, 0.62, 0.16]
			}
		}
	},
	'pink-lacquer': {
		name: 'Bubblegum lacquer',
		kind: 'paint',
		price: 15_000_000,
		about:
			'Forty coats of the pinkest pink on the market. Nobody will ever lose you in a car park.',
		paint: {
			finish: 2,
			texture: 0.6,
			shine: 1.8,
			wear: 0,
			colors: {
				hull: [0.9, 0.16, 0.42],
				plating: [0.42, 0.035, 0.17],
				trim: [1, 0.72, 0.82],
				nozzles: [0.12, 0.02, 0.06],
				crates: [0.66, 0.05, 0.28],
				otherCrates: [0.95, 0.42, 0.62]
			}
		}
	},
	'vintage-viewscreen': {
		name: 'Vintage viewscreen',
		kind: 'screen',
		price: 6_000_000,
		about:
			'Shows ships the way screens did in the old days: 36 positions each, 30 pictures a second, nothing in between. He swears it was better.'
	},
	'confetti-cannon': {
		name: 'Confetti cannon',
		kind: 'gadget',
		price: 4_000_000,
		about:
			'Fire it from Social on the radial menu (Q). It does no damage, except to the mood of pirates.'
	},
	'plain-rock': {
		name: 'A rock',
		kind: 'keepsake',
		price: 1_000_000,
		about: 'It’s a rock. It doesn’t do anything. He says it’s a very good one.'
	},
	'star-deed': {
		name: 'Deed to a star',
		kind: 'keepsake',
		price: 2_500_000,
		about:
			'This paper says a star is yours. It doesn’t say which one, and nobody has told the star.'
	},
	'jar-of-space': {
		name: 'Jar of space',
		kind: 'keepsake',
		price: 750_000,
		about: 'Genuine vacuum, bottled by hand. Open it and all you have is a jar.'
	}
};

export const COSMETIC_IDS = Object.keys(COSMETICS) as CosmeticId[];

export const isCosmetic = (id: unknown): id is CosmeticId =>
	typeof id === 'string' && Object.hasOwn(COSMETICS, id);

const WEARABLE: CosmeticKind[] = ['exhaust', 'paint', 'screen'];

export const canWear = (id: CosmeticId): boolean => WEARABLE.includes(COSMETICS[id].kind);

export const onlyForYou = (id: CosmeticId): boolean => COSMETICS[id].kind === 'screen';

export const isVintage = (worn: CosmeticId[]): boolean => worn.includes('vintage-viewscreen');

export const VINTAGE_FPS = 30;

export function withWorn(worn: CosmeticId[], id: CosmeticId, on: boolean): CosmeticId[] {
	const others = worn.filter((one) => one !== id && COSMETICS[one].kind !== COSMETICS[id].kind);
	return on ? [...others, id] : worn.filter((one) => one !== id);
}

export const NO_COSMETICS: PilotCosmetics = { owned: [], worn: [] };

export function readCosmetics(value: unknown): PilotCosmetics {
	if (!value || typeof value !== 'object') return NO_COSMETICS;
	const { owned, worn } = value as Record<string, unknown>;
	const read = (list: unknown) =>
		Array.isArray(list) ? [...new Set(list.filter(isCosmetic))] : [];
	const mine = read(owned);
	return {
		owned: mine,
		worn: read(worn)
			.filter((id) => mine.includes(id) && canWear(id))
			.reduce<CosmeticId[]>((on, id) => withWorn(on, id, true), [])
	};
}

export const exhaustOf = (worn: CosmeticId[] = []): FancyExhaust | undefined =>
	worn.map((id) => COSMETICS[id].exhaust).find(Boolean);

export function paintedLook(look: ShipLook, worn: CosmeticId[] = []): ShipLook | null {
	const paint = worn.map((id) => COSMETICS[id].paint).find(Boolean);
	return paint ? { ...look, ...paint, colors: { ...look.colors, ...paint.colors } } : null;
}
