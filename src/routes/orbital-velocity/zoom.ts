import { isCalm } from './graphics';

/** How many times closer than where the view starts the wheel can get. */
const CLOSEST = 2;
/** Big ships can't get closer than this many pixels long, or the view is all hull. */
const LONGEST_LENGTH = 1700;
const FARTHEST = 0.5;
/** Big ships can't go farther than this many pixels long, so they still fill the view. */
const FARTHEST_LENGTH = 700;
/** Ships that start zoomed in can only go out to this share of where they start. */
const FARTHEST_FROM_START = 0.6;
/** How much each pixel the wheel scrolls zooms, and how many pixels a line and a page of it are. */
const SPEED = 0.0015;
const UNIT_PIXELS = [1, 33, 400];
/** Ships at least this long start zoomed in until they're `START_LENGTH` pixels long. */
const START_FROM = 100;
const START_LENGTH = 550;
/** Ships shorter than this start zoomed in until they're `TINY_LENGTH` pixels long, or they'd be a speck. */
const TINY_BELOW = 15;
const TINY_LENGTH = 80;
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

/** The next step from one zoom to another, which gets there at once with reduced motion. */
export function easeZoom(now: number, goal: number, dt: number, ease = EASE): number {
	const left = Math.log(goal / now);
	if (isCalm() || Math.abs(left) < 0.002) return goal;
	return now * Math.exp(left * (1 - Math.exp(-dt / ease)));
}

/** How close the view starts to a ship `length` long, which the wheel snaps back to. */
function startZoom(length: number): number {
	if (length < TINY_BELOW) return TINY_LENGTH / length;
	return length < START_FROM ? 1 : Math.max(1, START_LENGTH / length);
}

/** How close the view is to the ship. 1 is normal size. */
export class Zoom {
	now = 1;
	/** The log of what the wheel has been turned to, against where the view starts for the ship. */
	private wanted = 0;
	private sinceWheel = Infinity;
	/** A zoom that has nothing to do with the ship, or null to go by the ship's. */
	private held: number | null = null;

	/** `free` lets the wheel go past the limits, as in the Sandbox. */
	constructor(private free = false) {}

	/** Zooms to anything, or back to what suits the ship. */
	hold(zoom: number | null): void {
		this.held = zoom && Math.min(FREE.closest, Math.max(FREE.farthest, zoom));
		if (!zoom) this.wanted = 0;
	}

	wheel(event: WheelEvent): void {
		if (this.free) return this.hold((this.held ?? this.now) * wheelFactor(event));
		this.wanted += Math.log(wheelFactor(event));
		this.sinceWheel = 0;
	}

	/** `length` is how long the ship is at normal size, which limits how close the view can get. */
	step(dt: number, length: number): void {
		if (this.held !== null) {
			this.now = easeZoom(this.now, this.held, dt, SETTLE_EASE);
			return;
		}
		const start = startZoom(length);
		const nearest = Math.log(Math.min(CLOSEST * start, LONGEST_LENGTH / length) / start);
		const out =
			start > 1 ? start * FARTHEST_FROM_START : Math.min(FARTHEST, FARTHEST_LENGTH / length);
		const farthest = Math.log(out / start);
		this.sinceWheel += dt;
		const settling = this.sinceWheel > SETTLE_AFTER || isCalm();
		const room = settling ? 0 : 2 * STRETCH;
		this.wanted = Math.min(nearest + room, Math.max(farthest - room, this.wanted));
		// Past an end the view gives less and less, up to STRETCH beyond it.
		const past =
			this.wanted > nearest ? this.wanted - nearest : Math.min(0, this.wanted - farthest);
		const shown = this.wanted - past + STRETCH * Math.tanh(past / (2 * STRETCH));
		const snaps = Math.abs(shown) < SNAP && farthest <= 0 && nearest >= 0;
		const goal = start * Math.exp(snaps ? 0 : shown);
		this.now = easeZoom(this.now, goal, dt, settling ? SETTLE_EASE : EASE);
	}
}
