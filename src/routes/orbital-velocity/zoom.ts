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

/** How close the view is to the ship. 1 is normal size. */
export class Zoom {
	now = 1;
	/** What the wheel has been turned to. */
	private wanted = 1;

	wheel({ deltaY, deltaMode }: WheelEvent): void {
		const turned = this.wanted * Math.exp(-deltaY * UNIT_PIXELS[deltaMode] * SPEED);
		this.wanted = Math.max(0.01, turned);
	}

	/** `length` is how long the ship is at normal size, which limits how close the view can get. */
	step(dt: number, length: number): void {
		const [nearest, farthest] = [
			Math.max(CLOSEST, CLOSEST_LENGTH / length),
			Math.min(FARTHEST, FARTHEST_LENGTH / length)
		];
		this.wanted = Math.min(nearest, Math.max(farthest, this.wanted));
		const goal = Math.abs(Math.log(this.wanted)) < SNAP ? 1 : this.wanted;
		const left = Math.log(goal / this.now);
		if (isCalm() || Math.abs(left) < 0.002) this.now = goal;
		else this.now *= Math.exp(left * (1 - Math.exp(-dt / EASE)));
	}
}
