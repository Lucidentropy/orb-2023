import { PRESETS } from '$lib/data/orbitalVelocity/options';
import type { GameOptions, GraphicsQuality } from '$lib/types/orbitalVelocity';
import { graphics } from './graphics';

/** Frames further apart than this many milliseconds count as slow: under 40 a second. */
const SLOW_MS = 25;
/** How long frames are watched before deciding, and how many it takes at least. */
const WATCH_MS = 3000;
const LEAST_FRAMES = 30;
/** After a change the first frames are spent making things again, so they don't count. */
const SETTLE_MS = 1500;
/** A gap this long is the game having been away, not a slow frame. */
const AWAY_MS = 1000;
/** The share of each frame's time that a lower preset has to save to be kept. */
const GAIN = 0.2;

/** The preset to use now. */
export interface QualityChange {
	name: string;
	quality: GraphicsQuality;
	/** Whether this is where it stays for now, which is worth telling the player. */
	tell: boolean;
}

/**
 * Finds the graphics preset a computer can run, for a player who hasn't chosen any. While frames
 * come slowly it tries the next preset down, and the one below that if it doesn't help. When none do,
 * it goes back, as something else is holding the frames up, such as a screen that shows 30 a second.
 */
export class QualityWatch {
	private gaps: number[] = [];
	private since = 0;
	private waitUntil = 0;
	/** The preset to go back to if none below it help, and how far apart its frames were. */
	private tried: { preset: number; gap: number } | null = null;
	private lowered = false;
	private done = false;

	/** Call every frame the player can see, with the time since the one before. */
	frame(now: number, gap: number): QualityChange | null {
		if (this.done || now < this.waitUntil) return null;
		if (gap > AWAY_MS) {
			this.gaps = [];
			return null;
		}
		if (!this.gaps.length) this.since = now;
		this.gaps.push(gap);
		if (now - this.since < WATCH_MS || this.gaps.length < LEAST_FRAMES) return null;
		const typical = this.gaps.sort((a, b) => a - b)[this.gaps.length >> 1];
		this.gaps = [];
		const preset = PRESETS.findIndex(({ quality }) =>
			Object.entries(quality).every(([key, value]) => graphics[key as keyof GameOptions] === value)
		);
		if (preset < 0) return null;

		const { tried } = this;
		if (tried && typical > tried.gap * (1 - GAIN)) {
			if (preset > 0) {
				this.waitUntil = now + SETTLE_MS;
				return { ...PRESETS[preset - 1], tell: false };
			}
			this.done = true;
			return { ...PRESETS[tried.preset], tell: this.lowered };
		}
		this.tried = null;
		if (tried) this.lowered = true;
		if (typical > SLOW_MS && preset > 0) {
			this.tried = { preset, gap: typical };
			this.waitUntil = now + SETTLE_MS;
			return { ...PRESETS[preset - 1], tell: false };
		}
		return tried ? { ...PRESETS[preset], tell: true } : null;
	}
}
