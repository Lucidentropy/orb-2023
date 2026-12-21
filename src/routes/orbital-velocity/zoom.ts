import { isCalm } from './graphics';

const CLOSEST = 4;
/** Small ships can get closer than that, until they're this many pixels long. */
const CLOSEST_LENGTH = 400;
const FARTHEST = 0.5;
/** Big ships can go farther than that, until they're this many pixels long. */
const FARTHEST_LENGTH = 450;
/** How much each pixel the wheel scrolls zooms, and how many pixels a line and a page of it are. */
const SPEED = 0.0015;
const UNIT_PIXELS = [1, 33, 400];
/** Anything this close to normal size is shown at it, so that it's easy to get back to. */
const SNAP = 0.06;
/** Seconds that most of a change takes. */
const EASE = 0.09;

/** How many times closer turning the wheel gets. */
export const wheelFactor = ({ deltaY, deltaMode }: WheelEvent): number =>
	Math.exp(-deltaY * UNIT_PIXELS[deltaMode] * SPEED);

/** The next step from one zoom to another, which gets there at once with reduced motion. */
export function easeZoom(now: number, goal: number, dt: number): number {
	const left = Math.log(goal / now);
	if (isCalm() || Math.abs(left) < 0.002) return goal;
	return now * Math.exp(left * (1 - Math.exp(-dt / EASE)));
}

/** How close the view is to the ship. 1 is normal size. */
export class Zoom {
	now = 1;
	/** What the wheel has been turned to. */
	private wanted = 1;

	wheel(event: WheelEvent): void {
		this.wanted = Math.max(0.01, this.wanted * wheelFactor(event));
	}

	/** `length` is how long the ship is at normal size, which limits how close the view can get. */
	step(dt: number, length: number): void {
		const [nearest, farthest] = [
			Math.max(CLOSEST, CLOSEST_LENGTH / length),
			Math.min(FARTHEST, FARTHEST_LENGTH / length)
		];
		this.wanted = Math.min(nearest, Math.max(farthest, this.wanted));
		const goal = Math.abs(Math.log(this.wanted)) < SNAP ? 1 : this.wanted;
		this.now = easeZoom(this.now, goal, dt);
	}
}
