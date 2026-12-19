import type { TrailStyle } from '$lib/types/orbitalVelocity';

/** Points a trail is made of, however long it lasts. */
const POINTS = 24;
const CAPACITY = POINTS + 4;
/** Place, drift in pixels per second, when it came out and how strongly. */
const FIELDS = 6;

/**
 * Remembers where something came out and which way it was going, so the line through those points
 * bends when the source turns. Places are relative to whatever the trail is drawn around: a ship for
 * exhaust, or the system for something that should stay behind.
 */
export class Trail {
	count = 0;
	/** Oldest first. */
	private points = new Float64Array(CAPACITY * FIELDS);

	constructor(public style: TrailStyle) {}

	/** Adds where the source is now. Call it every frame, with a strength of 0 while it's off. */
	push(now: number, x: number, y: number, driftX: number, driftY: number, strength: number): void {
		const { points } = this;
		const life = this.style.life * 1000;
		let gone = 0;
		while (gone < this.count && now - points[gone * FIELDS + 4] > life) gone++;
		if (gone) {
			points.copyWithin(0, gone * FIELDS, this.count * FIELDS);
			this.count -= gone;
		}
		// The newest point stays at the source until it's far enough from the one before.
		const before = (this.count - 2) * FIELDS + 4;
		const settled = this.count < 2 || now - points[before] >= life / POINTS;
		if (settled && this.count === CAPACITY) {
			points.copyWithin(0, FIELDS);
			this.count--;
		}
		if (settled) this.count++;
		const at = (this.count - 1) * FIELDS;
		points[at] = x;
		points[at + 1] = y;
		points[at + 2] = driftX;
		points[at + 3] = driftY;
		points[at + 4] = now;
		points[at + 5] = strength;
	}

	/** Whether any of it can be seen. */
	get lit(): boolean {
		for (let i = 0; i < this.count; i++) if (this.points[i * FIELDS + 5] > 0.01) return true;
		return false;
	}

	/** Writes point `i` as it is now: place, age from 0 to 1, strength, then drift. */
	read(i: number, now: number, into: Float64Array): void {
		const { points } = this;
		const at = i * FIELDS;
		const age = Math.max(0, now - points[at + 4]) / 1000;
		into[0] = points[at] + points[at + 2] * age;
		into[1] = points[at + 1] + points[at + 3] * age;
		into[2] = Math.min(1, age / this.style.life);
		into[3] = points[at + 5];
		into[4] = points[at + 2];
		into[5] = points[at + 3];
	}
}
