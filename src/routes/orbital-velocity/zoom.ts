import { isCalm } from './graphics';

/** Where the view starts for the Shuttlecraft. Every other ship's start keeps its proportion to it. */
const SHUTTLE_ZOOM = 2.45;
const SHUTTLE_LENGTH = 29;
/** How strongly the view makes up for a ship's size: 0 not at all, and 1 until all look equally long. */
const EVENING = 0.15;
const TINY_BELOW = 15;
const TINY_LENGTH = 62.5 * SHUTTLE_ZOOM;
/** How many times closer and farther than where the view starts the wheel can get. */
const CLOSER = 2.25;
const FARTHER = 1.6;
/** How much each pixel the wheel scrolls zooms, and how many pixels a line and a page of it are. */
const SPEED = 0.0015;
const UNIT_PIXELS = [1, 33, 400];
/** Anything this close to the starting zoom is shown at it, so that it's easy to get back to. */
const SNAP = 0.06;
/** How far past either end the wheel can stretch the view, as a log of the zoom. */
const STRETCH = 0.12;
/** Seconds without the wheel before a stretched view settles back to the end it passed. */
const SETTLE_AFTER = 0.12;
/** Seconds that most of a change takes while the wheel turns, and once it has stopped. */
const EASE = 0.09;
const SETTLE_EASE = 0.16;

/** How far and how close the view can get in the Sandbox, whatever the ship. */
const FREE = { farthest: 0.03, closest: 12 };

/** How many times closer turning the wheel gets. */
export const wheelFactor = ({ deltaY, deltaMode }: WheelEvent): number =>
	Math.exp(-deltaY * UNIT_PIXELS[deltaMode] * SPEED);

/** Seconds the view takes to pull back from the ship for the command grid, and to come back. */
const PULL_BACK = 0.8;

/** The next step from one zoom to another, which gets there at once with reduced motion. */
export function easeZoom(now: number, goal: number, dt: number, ease = EASE): number {
	const left = Math.log(goal / now);
	if (isCalm() || Math.abs(left) < 0.002) return goal;
	return now * Math.exp(left * (1 - Math.exp(-dt / ease)));
}

/** How close the view starts to a ship `length` long, which the wheel snaps back to. */
const startZoom = (length: number): number =>
	length < TINY_BELOW ? TINY_LENGTH / length : SHUTTLE_ZOOM * (SHUTTLE_LENGTH / length) ** EVENING;

/** How close the view is to the ship. 1 is normal size. */
export class Zoom {
	/** Ordinary flight zoom, including the wheel and Sandbox framing. */
	flight = 1;
	private closeUp = 1;
	/** The log of what the wheel has been turned to, against where the view starts for the ship. */
	private wanted = 0;
	private sinceWheel = Infinity;
	/** A zoom that has nothing to do with the ship, or null to go by the ship's. */
	private held: number | null = null;
	/** What zoom the view is pulled back to, and how much of the way there it is, 0 to 1. */
	private far = 1;
	private pulled = 0;

	/** `free` lets the wheel go past the limits, as in the Sandbox. */
	constructor(private free = false) {}

	get now(): number {
		const near = this.flight * this.closeUp;
		const share = this.pulled ** 2 * (3 - 2 * this.pulled);
		return near * (this.far / near) ** share;
	}

	/** How much of the way to where `pullBack` wants it the view is, 0 to 1. */
	get away(): number {
		return this.pulled;
	}

	/** Pulls the view back to a zoom past what the wheel can do, or with null brings it back to the pilot's own. */
	pullBack(far: number | null, dt: number): void {
		if (far) this.far = far;
		const step = isCalm() ? 1 : dt / PULL_BACK;
		this.pulled = Math.max(0, Math.min(1, this.pulled + (far ? step : -step)));
	}

	/** A temporary camera move layered over the pilot's selected zoom. */
	frameShip(dt: number, length: number, pixels = 0): void {
		const goal = isCalm() ? 1 : Math.max(1, pixels / (length * this.flight));
		this.closeUp = easeZoom(this.closeUp, goal, dt, pixels ? 0.17 : 0.3);
	}

	/** Zooms to anything, or back to what suits the ship. */
	hold(zoom: number | null): void {
		this.held = zoom && Math.min(FREE.closest, Math.max(FREE.farthest, zoom));
		if (!zoom) this.wanted = 0;
	}

	wheel(event: WheelEvent): void {
		if (this.free) return this.hold((this.held ?? this.flight) * wheelFactor(event));
		this.wanted += Math.log(wheelFactor(event));
		this.sinceWheel = 0;
	}

	/** `length` is how long the ship is at normal size, which sets where the view starts and its limits. */
	step(dt: number, length: number): void {
		if (this.held !== null) {
			this.flight = easeZoom(this.flight, this.held, dt, SETTLE_EASE);
			return;
		}
		const start = startZoom(length);
		const [nearest, farthest] = [Math.log(CLOSER), -Math.log(FARTHER)];
		this.sinceWheel += dt;
		const settling = this.sinceWheel > SETTLE_AFTER || isCalm();
		const room = settling ? 0 : 2 * STRETCH;
		this.wanted = Math.min(nearest + room, Math.max(farthest - room, this.wanted));
		// Past an end the view gives less and less, up to STRETCH beyond it.
		const past =
			this.wanted > nearest ? this.wanted - nearest : Math.min(0, this.wanted - farthest);
		const shown = this.wanted - past + STRETCH * Math.tanh(past / (2 * STRETCH));
		const snaps = Math.abs(shown) < SNAP;
		const goal = start * Math.exp(snaps ? 0 : shown);
		this.flight = easeZoom(this.flight, goal, dt, settling ? SETTLE_EASE : EASE);
	}
}
