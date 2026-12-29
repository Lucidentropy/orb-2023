import { canPick, DISSONANT, visibilityOf } from '$lib/data/orbitalVelocity/dissonant';

const NOISE = '/\\|-_=+#%·:01';
/** Seconds garbled letters stay the same. */
export const TICK = 0.09;
export const RED = 'rgb(255 60 170 / 0.7)';
export const BLUE = 'rgb(60 210 255 / 0.7)';
/** The share of letters lost when a system has just faded too far to jump to, and when it's gone. */
const LOST = [0.35, 0.85];

/** How garbled a name is now. The same `tick` always looks the same. */
export interface Garbling {
	/** The share of its letters that are lost, 0 to 1. */
	lost: number;
	tick: number;
}

/** The same made-up number from 0 to 1 for the same two numbers. */
export function chance(one: number, other: number): number {
	const value = Math.sin(one * 127.1 + other * 311.7) * 43758.5453;
	return value - Math.floor(value);
}

export const garbleText = (text: string, { lost, tick }: Garbling, seed = 0): string =>
	[...text]
		.map((letter, i) =>
			letter !== ' ' && chance(tick * 31 + i, seed) < lost
				? NOISE[Math.floor(chance(tick, i * 7 + seed) * NOISE.length)]
				: letter
		)
		.join('');

/** How garbled the name of a system on the course is, or null while ships can jump there from the system `from`. */
export function garblingOf(id: string, from: string, now: number, calm: boolean): Garbling | null {
	if (canPick(id, from, now, calm)) return null;
	const [least, most] = LOST;
	const gone = 1 - visibilityOf(id, from, now, calm) / DISSONANT.fade.picked;
	return {
		lost: least + (most - least) * gone,
		tick: calm ? 0 : Math.floor(now / 1000 / TICK) % 10_000
	};
}

/** Writes text with its colors come apart by some pixels, in the font that's set. */
export function writeApart(
	ctx: CanvasRenderingContext2D,
	text: string,
	x: number,
	y: number,
	apart: number,
	color: string,
	width?: number
): void {
	for (const [fill, by] of [
		[RED, -apart],
		[BLUE, apart],
		[color, 0]
	] as const) {
		ctx.fillStyle = fill;
		ctx.fillText(text, x + by, y, width);
	}
}
