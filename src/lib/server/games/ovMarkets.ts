import { priceShift } from '$lib/data/orbitalVelocity/conditions';
import {
	easedPressure,
	GOODS,
	isGood,
	marketOf,
	priceOf,
	raresAt,
	tradeAt
} from '$lib/data/orbitalVelocity/goods';
import { stillTaken } from '$lib/data/orbitalVelocity/rareGoods';
import { sql } from '$lib/server/db';
import { runMigrations } from '$lib/server/migrate';
import type { GoodId, MarketPrice, SystemObject } from '$lib/types/orbitalVelocity';

interface Pushed {
	/** For a rare good, the tons bought from the port that sells it, rather than a price. */
	pressure: number;
	/** When it was that much, in ms. It eases back from there. */
	at: number;
}

/** How long it waits before reading the prices again after that failed, in ms. */
const RETRY_MS = 30_000;

const keyOf = (port: string, good: GoodId) => `${port}:${good}`;

/**
 * Every port's prices, shared by all players, so what one pilot buys or sells moves the price for
 * everyone. Kept in memory and written to `ov_markets` a little after each trade.
 */
export class Markets {
	private pushed = new Map<string, Pushed>();
	private unsaved = new Set<string>();
	private writing = false;
	private loading = false;
	private triedAt = 0;
	/** Trades wait for this, so they never start from prices that haven't been read, or write over them. */
	loaded = false;

	/** Ones that are `apart` start at the usual prices and are never written down. */
	constructor(
		private apart = false,
		private onload: () => void = () => {}
	) {
		if (apart) this.loaded = true;
		else void this.load();
	}

	private async load(): Promise<void> {
		this.loading = true;
		this.triedAt = Date.now();
		try {
			await runMigrations();
			const rows = await sql<{ port: string; good: string; pressure: number; at: Date }[]>`
				SELECT port, good, pressure, updated_at AS at FROM ov_markets
			`;
			for (const { port, good, pressure, at } of rows)
				if (isGood(good)) this.pushed.set(keyOf(port, good), { pressure, at: at.getTime() });
			this.loaded = true;
			this.onload();
		} catch (err) {
			console.error('[orbital-velocity] reading the markets failed:', err);
		} finally {
			this.loading = false;
		}
	}

	/** Reads the prices again if that failed a while ago. */
	async retry(now = Date.now()): Promise<void> {
		if (!this.loaded && !this.loading && now - this.triedAt >= RETRY_MS) await this.load();
	}

	private pressureOf(port: string, good: GoodId, now: number): number {
		const pushed = this.pushed.get(keyOf(port, good));
		return pushed ? easedPressure(pushed.pressure, pushed.at, now) : 0;
	}

	private takenOf(port: string, good: GoodId, stock: number, now: number): number {
		const taken = this.pushed.get(keyOf(port, good));
		return taken ? stillTaken(taken.pressure, stock, taken.at, now) : 0;
	}

	/** Whole tons of a rare good left at the port that sells it, or null anywhere else. */
	leftAt(port: SystemObject, good: GoodId, now = Date.now()): number | null {
		const { rare } = GOODS[good];
		if (!rare || rare.port !== port.id) return null;
		// Rounding would otherwise hold back a ton that has just come in.
		return Math.floor(rare.stock - this.takenOf(port.id, good, rare.stock, now) + 1e-6);
	}

	/** What a port trades, at today's prices: what trading has done to them, and whatever is going on in its system. */
	pricesAt(port: SystemObject, now = Date.now()): MarketPrice[] {
		const usual = Object.entries(marketOf(port)).map(([id, level]): MarketPrice => {
			const good = id as GoodId;
			const pressure = this.pressureOf(port.id, good, now) + priceShift(port, good, now);
			return { good, level, pressure, price: priceOf(good, level, pressure) };
		});
		const rares = raresAt(port).map((price) => {
			const left = this.leftAt(port, price.good, now);
			return left === null ? price : { ...price, left };
		});
		return [...usual, ...rares];
	}

	/** What buying `tons` would cost, or selling them below 0 would earn. Null if the port doesn't trade it. */
	quote(port: SystemObject, good: GoodId, tons: number, now = Date.now()) {
		if (GOODS[good].rare) {
			const price = raresAt(port).find((one) => one.good === good);
			return price ? tradeAt(price, tons) : null;
		}
		const level = marketOf(port)[good];
		if (!level) return null;
		const pressure = this.pressureOf(port.id, good, now) + priceShift(port, good, now);
		return tradeAt({ good, level, pressure }, tons);
	}

	/** Makes a trade, moving the price for everyone. Returns the credits as `quote` does. */
	trade(port: SystemObject, good: GoodId, tons: number, now = Date.now()): number | null {
		const quote = this.quote(port, good, tons, now);
		if (!quote) return null;
		const key = keyOf(port.id, good);
		const { rare } = GOODS[good];
		if (rare) {
			if (rare.port !== port.id) return quote.credits;
			const taken = this.takenOf(port.id, good, rare.stock, now) + tons;
			this.pushed.set(key, { pressure: Math.max(0, Math.min(rare.stock, taken)), at: now });
			this.unsaved.add(key);
			return quote.credits;
		}
		// Only what trading did is kept, as an event's share passes with the event.
		this.pushed.set(key, { pressure: quote.pressure - priceShift(port, good, now), at: now });
		this.unsaved.add(key);
		return quote.credits;
	}

	/** Writes the prices that trades have moved. One write at a time, so they land in order. */
	async save(): Promise<void> {
		if (this.apart || this.writing || !this.unsaved.size) return;
		this.writing = true;
		const keys = [...this.unsaved];
		this.unsaved.clear();
		const rows = keys.map((key) => {
			const at = key.lastIndexOf(':');
			const { pressure, at: when } = this.pushed.get(key)!;
			return {
				port: key.slice(0, at),
				good: key.slice(at + 1),
				pressure,
				updated_at: new Date(when)
			};
		});
		try {
			await sql`
				INSERT INTO ov_markets ${sql(rows)}
				ON CONFLICT (port, good) DO UPDATE
				SET pressure = EXCLUDED.pressure, updated_at = EXCLUDED.updated_at
			`;
		} catch (err) {
			for (const key of keys) this.unsaved.add(key);
			console.error('[orbital-velocity] saving the markets failed:', err);
		} finally {
			this.writing = false;
		}
	}
}
