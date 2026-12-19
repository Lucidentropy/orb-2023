import type { ShipState } from '$lib/types/orbitalVelocity';

/** How far behind the newest updates other ships are drawn, so there is usually an update on each side. */
const DELAY_MS = 150;
const MAX_EXTRAPOLATE_MS = 1000;
const KEEP_MS = 2000;

type Sample = ShipState & { at: number };

/** Radians from one heading to another the short way round, negative for a left turn. */
export function shortestTurn(from: number, to: number): number {
	return ((((to - from) % (Math.PI * 2)) + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
}

/**
 * Plays back other players' ships a little in the past, blending between their real updates
 * (cubic Hermite on position and velocity) instead of guessing ahead and snapping back.
 */
export class ShipPlayback {
	private samples = new Map<string, Sample[]>();
	private offset: number | null = null;

	/** Feeds one server message. `localNow` is performance.now() when it arrived. */
	receive(serverNow: number, localNow: number, ships: (Sample & { id: string })[]): void {
		// Network delay only ever adds to the gap, so the smallest gap seen is the best clock estimate.
		// It relaxes upward slowly in case the clocks drift apart.
		const gap = localNow - serverNow;
		this.offset =
			this.offset === null || gap < this.offset ? gap : this.offset + (gap - this.offset) * 0.01;

		for (const { id, ...ship } of ships) {
			let list = this.samples.get(id);
			if (!list) this.samples.set(id, (list = []));
			if (list.length && list[list.length - 1].at >= ship.at) continue;
			list.push(ship);
			const cutoff = ship.at - KEEP_MS;
			while (list.length > 2 && list[1].at < cutoff) list.shift();
		}
	}

	keep(ids: Set<string>): void {
		for (const id of this.samples.keys()) if (!ids.has(id)) this.samples.delete(id);
	}

	clear(): void {
		this.samples.clear();
	}

	/** Each ship's position at `localNow`, played back DELAY_MS behind. */
	*positions(localNow: number): Generator<[string, ShipState]> {
		if (this.offset === null) return;
		const t = localNow - this.offset - DELAY_MS;
		for (const [id, list] of this.samples) {
			const state = sampleAt(list, t);
			if (state) yield [id, state];
		}
	}
}

function sampleAt(list: Sample[], t: number): ShipState | null {
	if (!list.length) return null;
	const first = list[0];
	if (t <= first.at) return first;

	for (let i = list.length - 1; i > 0; i--) {
		const a = list[i - 1];
		const b = list[i];
		if (t < a.at || t > b.at) continue;
		const span = (b.at - a.at) / 1000;
		const s = (t - a.at) / (b.at - a.at);
		const s2 = s * s;
		const s3 = s2 * s;
		const h00 = 2 * s3 - 3 * s2 + 1;
		const h10 = s3 - 2 * s2 + s;
		const h01 = -2 * s3 + 3 * s2;
		const h11 = s3 - s2;
		return {
			shipClass: b.shipClass,
			x: h00 * a.x + h10 * span * a.vx + h01 * b.x + h11 * span * b.vx,
			y: h00 * a.y + h10 * span * a.vy + h01 * b.y + h11 * span * b.vy,
			vx: a.vx + (b.vx - a.vx) * s,
			vy: a.vy + (b.vy - a.vy) * s,
			angle: a.angle + shortestTurn(a.angle, b.angle) * s,
			thrust: s < 0.5 ? a.thrust : b.thrust,
			landed: s < 0.5 ? a.landed : b.landed,
			jumping: b.jumping
		};
	}

	const last = list[list.length - 1];
	const ahead = Math.min(t - last.at, MAX_EXTRAPOLATE_MS) / 1000;
	return { ...last, x: last.x + last.vx * ahead, y: last.y + last.vy * ahead };
}
