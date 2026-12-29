import { GOODS } from '$lib/data/orbitalVelocity/goods';
import type { MarketPrice } from '$lib/types/orbitalVelocity';

/** Prices a pilot saw at a port, and when, in milliseconds since 1970. */
export interface SeenMarket {
	at: number;
	prices: Pick<MarketPrice, 'good' | 'level' | 'price'>[];
}

/** Kept in the browser, like the systems the pilot has been to. */
const STORAGE_KEY = 'orbital-velocity:prices';

/** The last prices seen at each port, by port ID. */
export function loadPrices(): Record<string, SeenMarket> {
	try {
		const saved: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}');
		return saved && typeof saved === 'object' ? (saved as Record<string, SeenMarket>) : {};
	} catch {
		return {};
	}
}

/** Adds what a port's market showed just now to the known prices, and stores them unless `keeps` is false. */
export function rememberPrices(
	known: Record<string, SeenMarket>,
	port: string,
	prices: MarketPrice[],
	keeps = true
): Record<string, SeenMarket> {
	const all = {
		...known,
		[port]: {
			at: Date.now(),
			prices: prices
				.filter(({ good, left }) => !GOODS[good].rare || left !== undefined)
				.map(({ good, level, price }) => ({ good, level, price }))
		}
	};
	if (!keeps) return all;
	try {
		localStorage.setItem(STORAGE_KEY, JSON.stringify(all));
	} catch {
		// Then it only lasts until the page closes.
	}
	return all;
}
