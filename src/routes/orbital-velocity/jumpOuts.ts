import type { LinearColor } from '$lib/types/orbitalVelocity';
import type { Stage } from './stage';

/** How long a jump-out shows, in seconds. */
const LIFE = 0.8;
const WHITE: LinearColor = [1, 1, 1];
/** The lens flare's ghosts: how far toward the middle of the view, their size and strength. */
const GHOSTS: [toward: number, radius: number, strength: number][] = [
	[0.35, 10, 0.35],
	[0.7, 26, 0.18],
	[1.25, 16, 0.3],
	[1.6, 40, 0.12]
];
/** Where the streaks sit across the ship's path, as shares of its length, and how long each is. */
const STREAKS: [across: number, long: number][] = [
	[0, 1],
	[-0.18, 0.75],
	[0.18, 0.8],
	[-0.34, 0.5],
	[0.34, 0.55]
];

interface JumpOut {
	x: number;
	y: number;
	/** Which way it went, in radians clockwise from up. */
	heading: number;
	/** Its length, in pixels. */
	length: number;
	color: LinearColor;
	age: number;
}

/** Ships leaving the system: a flash with a lens flare, and lines of light where it went, then nothing. */
export class JumpOuts {
	private shown: JumpOut[] = [];

	add(x: number, y: number, heading: number, length: number, color: LinearColor): void {
		this.shown.push({ x, y, heading, length, color, age: 0 });
	}

	step(dt: number): void {
		for (const jump of this.shown) jump.age += dt;
		this.shown = this.shown.filter(({ age }) => age < LIFE);
	}

	clear(): void {
		this.shown = [];
	}

	/** Adds their light, where the middle of the system is at (`cx`, `cy`) and the view's at (`mx`, `my`). */
	addLights({ lights }: Stage, cx: number, cy: number, mx: number, my: number): void {
		for (const { x, y, heading, length, color, age } of this.shown) {
			const [px, py] = [cx + x, cy + y];
			const flash = Math.exp(-age * 10);
			const fade = (1 - age / LIFE) ** 2;
			const size = length / 40;

			// Soft layers rather than one bright disc, so it reads as light and not a shape.
			lights.glow(px, py, size * (12 + 20 * flash), WHITE, flash * 0.9);
			lights.glow(px, py, size * (40 + 50 * flash), WHITE, flash * 0.35);
			lights.glow(px, py, size * 200, color, flash * 0.3);

			// A flat streak across the view, as a camera lens draws a bright light.
			const wide = size * 520 * (0.3 + 0.7 * Math.min(1, age * 10));
			for (const side of [-1, 1]) {
				lights.add('haze', px, py, px + side * wide, py, size * 2, color, fade * 0.9);
				lights.add('haze', px, py, px + side * wide * 0.6, py, size * 9, color, fade * 0.25);
			}
			for (const [toward, radius, strength] of GHOSTS) {
				const [gx, gy] = [px + (mx - px) * toward, py + (my - py) * toward];
				lights.glow(gx, gy, size * radius, color, strength * fade);
			}

			// Lines that shoot off the way it went, stretching as they fade.
			const [ax, ay] = [Math.sin(heading), -Math.cos(heading)];
			const reach = size * 2400 * Math.sqrt(age / LIFE);
			for (const [across, long] of STREAKS) {
				const [sx, sy] = [px - ay * across * length, py + ax * across * length];
				const far = reach * long;
				const near = far * 0.15;
				lights.add(
					'line',
					sx + ax * near,
					sy + ay * near,
					sx + ax * far,
					sy + ay * far,
					size * (across ? 0.8 : 1.4),
					across ? color : WHITE,
					fade * 1.4
				);
			}
		}
	}
}
