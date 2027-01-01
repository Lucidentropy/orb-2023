import { chance } from './garble';

interface Point {
	x: number;
	y: number;
}

/** Lightning on its way through a place, or that went through it. `turn` is the way it goes, and `age` is in seconds. */
export interface Strike extends Point {
	turn: number;
	age: number;
	seed: number;
}

/** The sizes of the bends in its path, and how far each takes it to the side, in pixels. */
const BENDS = [
	[700, 105],
	[260, 52],
	[90, 34],
	[34, 16]
];

function sway(seed: number, along: number): number {
	let off = 0;
	for (const [i, [size, far]] of BENDS.entries()) {
		const at = along / size;
		const before = Math.floor(at);
		const own = Math.floor(seed * 1000) + i * 17;
		const [one, other] = [chance(before, own), chance(before + 1, own)];
		off += (one + (other - one) * (at - before) - 0.5) * 2 * far;
	}
	return off;
}

/** Where its path is this many pixels past the place it was aimed at, or before that if it's below 0. */
export function boltAt({ x, y, turn, seed }: Strike, along: number): Point {
	const off = sway(seed, along) - sway(seed, 0);
	const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
	return { x: x + cos * along - sin * off, y: y + sin * along + cos * off };
}

/** The part of its path that's closest to a place, and how far that is. */
export function nearestOnBolt(strike: Strike, { x, y }: Point): Point & { far: number } {
	const [dx, dy] = [x - strike.x, y - strike.y];
	const along = dx * Math.cos(strike.turn) + dy * Math.sin(strike.turn);
	let best = { x: 0, y: 0, far: Infinity };
	for (let past = -400; past <= 400; past += 12) {
		const at = boltAt(strike, along + past);
		const far = Math.hypot(at.x - x, at.y - y);
		if (far < best.far) best = { ...at, far };
	}
	return best;
}
