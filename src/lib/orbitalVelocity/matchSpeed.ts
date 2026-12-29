import { motionOf } from '$lib/data/orbitalVelocity/orbits';
import type { ShipState, ShipStats, SystemObject } from '$lib/types/orbitalVelocity';
import { Autopilot } from './autopilot';
import { keepPlace } from './formation';

/** Below this difference in speed, in pixels per second, a ship is in its place. */
const SETTLED = 3;
/** A ship this many pixels from where it was left has been knocked out of its place. */
const KNOCKED = 0.5;

/** Slows a ship down next to a place that moves, then keeps it exactly there until it's called off. */
export class MatchSpeed extends Autopilot {
	private heading: number | null = null;
	/** From the middle of the place to the ship, once that's settled. */
	private beside: { x: number; y: number } | null = null;
	private left = { x: 0, y: 0 };

	constructor(private readonly place: SystemObject) {
		super(place);
	}

	override get object(): SystemObject {
		return this.place;
	}

	override steer(ship: ShipState, stats: ShipStats, dt: number): boolean {
		const { place, left } = this;
		const { vx, vy } = motionOf(place);
		this.heading ??= ship.angle;
		ship.retro = false;
		if (this.beside && Math.hypot(ship.x - left.x, ship.y - left.y) > KNOCKED) this.beside = null;
		if (!this.beside && Math.hypot(ship.vx - vx, ship.vy - vy) < SETTLED)
			this.beside = { x: ship.x - place.x, y: ship.y - place.y };
		if (!this.beside) {
			keepPlace(ship, stats, { x: ship.x, y: ship.y, vx, vy }, this.heading, 1, dt);
			return false;
		}
		this.left = { x: place.x + this.beside.x, y: place.y + this.beside.y };
		// The ship still moves by its speed after this, which brings it to its place.
		Object.assign(ship, {
			x: this.left.x - vx * dt,
			y: this.left.y - vy * dt,
			vx,
			vy,
			thrust: false
		});
		return false;
	}
}
