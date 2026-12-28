import { PING } from '$lib/data/orbitalVelocity/ping';
import type { PingStats } from '$lib/types/orbitalVelocity';
import { VIEW_TILT } from './view';

/** What a wave is squashed by from top to bottom, as it lies in the plane the ships lean in. */
export const PING_SQUASH = Math.cos(VIEW_TILT);

/** A wave on its way out. It stays centered on where it was sent from. */
export interface Ping extends PingStats {
	/** The ship that sent it. */
	from: string;
	x: number;
	y: number;
	/** Whether it's from a ship looking for someone who cloaked. */
	hunts: boolean;
	/** How far out the wave is to either side, in pixels, and how far out it was a step ago. */
	radius: number;
	before: number;
}

/** Seconds between the pings of a ship nobody is playing: looking for someone, looking for ore, and on a survey. */
const EVERY = { hunt: [16, 22], ore: [50, 110], survey: [8, 12] } as const;
/** Seconds until a ship that just lost someone pings for them. */
const SEARCH = [0.6, 2.5] as const;

const between = ([low, high]: readonly [number, number]) => low + Math.random() * (high - low);

/** Every radar ping in the system, and when the ships nobody is playing send their next. */
export class Pings {
	waves: Ping[] = [];
	/** When each ship nobody is playing pings next. */
	private due = new Map<string, number>();
	private sent = new Map<string, number>();
	private time = 0;

	send(from: string, { x, y }: { x: number; y: number }, stats: PingStats, hunts = false): void {
		this.waves.push({ ...stats, from, x, y, hunts, radius: 0, before: 0 });
		this.sent.set(from, this.time);
	}

	step(dt: number): void {
		this.time += dt;
		const { start, gain, most } = PING.speed;
		for (const wave of this.waves) {
			wave.before = wave.radius;
			wave.radius += Math.min(most, start + wave.radius * gain) * dt;
		}
		this.waves = this.waves.filter(({ before, reach }) => before < reach);
	}

	/** Whether it's time for a ship nobody is playing to ping. Ask once a frame for each that does. */
	wants(id: string, what: keyof typeof EVERY): boolean {
		const at = this.due.get(id);
		if (at === undefined) {
			// Anywhere in the wait, so that ships that arrive together don't all ping at once.
			this.due.set(id, this.time + Math.random() * EVERY[what][1]);
			return false;
		}
		if (this.time < at) return false;
		this.due.set(id, this.time + between(EVERY[what]));
		return true;
	}

	/** Has a ship that just lost someone ping for them, as soon as it can again. */
	search(id: string): void {
		const ready = (this.sent.get(id) ?? -Infinity) + PING.rest;
		this.due.set(id, Math.max(ready, this.time + between(SEARCH)));
	}

	/** Forgets the ships that are gone. */
	keep(present: (id: string) => boolean): void {
		for (const times of [this.due, this.sent])
			for (const id of times.keys()) if (!present(id)) times.delete(id);
	}

	clear(): void {
		this.waves = [];
		this.due.clear();
		this.sent.clear();
	}
}

/** Whether a wave went over a place in the last step, no further out than `most`. */
export function passes({ x, y, before, radius }: Ping, at: { x: number; y: number }, most: number) {
	const away = Math.hypot(at.x - x, (at.y - y) / PING_SQUASH);
	return away >= before && away < radius && away <= most;
}

/** Things a ping found, each until it goes out of sight again. */
export class Found<Key> {
	private until = new Map<Key, number>();

	add(key: Key, seconds: number): void {
		this.until.set(key, performance.now() + seconds * 1000);
	}

	has(key: Key): boolean {
		return (this.until.get(key) ?? 0) > performance.now();
	}

	/** Whether there's anything left. Lets go of what's over. */
	get any(): boolean {
		for (const key of this.until.keys()) if (!this.has(key)) this.until.delete(key);
		return this.until.size > 0;
	}

	clear(): void {
		this.until.clear();
	}
}
