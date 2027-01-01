import { shortestTurn } from '$lib/orbitalVelocity/flight';
import type { ShipState } from '$lib/types/orbitalVelocity';

/** How far behind the newest updates other ships are drawn, so there is usually an update on each side. */
export const PLAYBACK_DELAY_MS = 150;
const MAX_EXTRAPOLATE_MS = 1000;
/** As long as a silent server's ships take to fade out. */
const MAX_COAST_MS = 4500;
const KEEP_MS = 2000;

/** How firmly a calm ship is steered back to where it should be, per second. */
const PULL = 5;
/** The speed it may make up for a difference with, in pixels per second and as a share of its own. */
const CATCH_UP = { least: 60, share: 0.5 };
/** How fast a difference is gone once the exact place matters, per second. */
const SETTLE = 8;
const TURN = 10;
/** Past these, in pixels and seconds, a ship goes straight to where it should be. */
const FAR = 2000;
const LONG = 1;
const STEP = 1 / 60;

type Sample = ShipState & { at: number };

/** How a ship was last shown, and how far that was from where its updates put it. */
interface Track {
	at: number;
	state: ShipState;
	offX: number;
	offY: number;
	turn: number;
}

/**
 * Plays back other players' ships a little in the past, blending between their real updates
 * (cubic Hermite on position and velocity) instead of guessing ahead and snapping back. Calm ships
 * ease toward theirs, so late or uneven updates never make them jump.
 */
export class ShipPlayback {
	private samples = new Map<string, Sample[]>();
	private tracks = new Map<string, Track>();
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
		for (const list of [this.samples, this.tracks])
			for (const id of list.keys()) if (!ids.has(id)) list.delete(id);
	}

	clear(): void {
		this.samples.clear();
		this.tracks.clear();
	}

	/**
	 * Each ship's position at `localNow`, played back PLAYBACK_DELAY_MS behind. Ships that are `calm`
	 * may be a little off that, to look smooth.
	 */
	*positions(
		localNow: number,
		calm: (id: string) => boolean = () => false
	): Generator<[string, ShipState]> {
		if (this.offset === null) return;
		const t = localNow - this.offset - PLAYBACK_DELAY_MS;
		for (const [id, list] of this.samples) {
			const eased = calm(id);
			const state = sampleAt(list, t, eased ? MAX_COAST_MS : MAX_EXTRAPOLATE_MS);
			if (!state) continue;
			const track = follow(this.tracks.get(id), state, localNow, eased);
			this.tracks.set(id, track);
			yield [id, track.state];
		}
	}
}

/** Where to show a ship next that should be at `state`. */
function follow(last: Track | undefined, state: ShipState, now: number, calm: boolean): Track {
	const fresh = { at: now, state, offX: 0, offY: 0, turn: 0 };
	if (!last) return fresh;
	const dt = (now - last.at) / 1000;
	const tookOff = !!last.state.landed && !state.landed;
	if (dt < 0 || dt > LONG || tookOff) return fresh;

	if (!calm || state.jumping || state.landed) {
		if (!last.offX && !last.offY && !last.turn) return fresh;
		const left = Math.exp(-SETTLE * dt);
		const [offX, offY, turn] = [last.offX * left, last.offY * left, last.turn * left];
		const shown = { ...state, x: state.x + offX, y: state.y + offY, angle: state.angle + turn };
		return { at: now, state: shown, offX, offY, turn };
	}

	let { x, y, vx, vy } = last.state;
	if (Math.hypot(state.x - x, state.y - y) > FAR) return fresh;
	const most = ((CATCH_UP.least + Math.hypot(state.vx, state.vy) * CATCH_UP.share) * 2) / PULL;
	for (let left = dt; left > 0;) {
		const step = Math.min(left, STEP);
		left -= step;
		const offX = x + vx * step - (state.x - state.vx * left);
		const offY = y + vy * step - (state.y - state.vy * left);
		const pull = PULL * PULL * Math.min(1, most / (Math.hypot(offX, offY) || 1));
		vx -= (offX * pull + (vx - state.vx) * PULL * 2) * step;
		vy -= (offY * pull + (vy - state.vy) * PULL * 2) * step;
		x += vx * step;
		y += vy * step;
	}
	const turn = shortestTurn(state.angle, last.state.angle) * Math.exp(-TURN * dt);
	return {
		at: now,
		state: { ...state, x, y, vx, vy, angle: state.angle + turn },
		offX: x - state.x,
		offY: y - state.y,
		turn
	};
}

function sampleAt(list: Sample[], t: number, longest: number): ShipState | null {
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
			boost: s < 0.5 ? a.boost : b.boost,
			retro: s < 0.5 ? a.retro : b.retro,
			landed: s < 0.5 ? a.landed : b.landed,
			jumping: b.jumping,
			enginesLit: b.enginesLit,
			unshielded: b.unshielded
		};
	}

	const last = list[list.length - 1];
	const coasts = last.jumping || last.landed ? MAX_EXTRAPOLATE_MS : longest;
	const ahead = Math.min(t - last.at, coasts) / 1000;
	return { ...last, x: last.x + last.vx * ahead, y: last.y + last.vy * ahead };
}
