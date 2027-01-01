import { seededRandom } from '$lib/orbitalVelocity/random';
import type { GasShape } from '$lib/types/orbitalVelocity';
import { makeNoise, NOISE_SIZE } from './fog';

let noise: Uint8Array | null = null;
/** The noise all nebulae are made of, each from another part of it. It takes a while to make the first time. */
export const nebulaNoise = (): Uint8Array => (noise ??= makeNoise(11));

/** Places to a side of a nebula's outline. */
export const SHAPE_SIZE = 64;
/** How wide its edge is, in radii of the system. */
const SOFT = 0.3;

const smooth = (from: number, to: number, value: number): number => {
	const t = Math.max(0, Math.min(1, (value - from) / (to - from)));
	return t * t * (3 - 2 * t);
};

/**
 * The outline of a nebula over a square that goes `reach` radii of the system from its middle: 1
 * inside, and 0 out of it. It bulges past the edge of the system in some directions and stays short of
 * it in others.
 */
export function nebulaShape(
	seed: number,
	amount: number,
	reach: number,
	kind: GasShape = 'mass'
): Float32Array {
	const noise = nebulaNoise();
	const random = seededRandom(seed * 31 + 5);
	const [aside, off] = [random() * Math.PI * 2, random() * 0.2];
	const middle = { x: Math.cos(aside) * off, y: Math.sin(aside) * off };
	const [across, along] = [random() * NOISE_SIZE, random() * NOISE_SIZE];
	const waves = [1, 2, 3, 5].map((times) => ({
		times,
		high: (0.6 + random() * 0.4) / times ** 0.7,
		from: random() * Math.PI * 2
	}));
	const waveAt = (turn: number) =>
		waves.reduce((sum, { times, high, from }) => sum + high * Math.sin(turn * times + from), 0);
	const all = Array.from({ length: 120 }, (_, i) => waveAt((i / 60) * Math.PI));
	const [low, high] = [Math.min(...all), Math.max(...all)];
	const [nearest, furthest] = [0.6 + 0.12 * amount, 1.22 + 0.16 * amount];
	const look = (x: number, y: number) => {
		const [column, row] = [Math.floor(x), Math.floor(y)];
		const [right, down] = [x - column, y - row];
		const at = (i: number, j: number) =>
			noise[((row + j) & (NOISE_SIZE - 1)) * NOISE_SIZE + ((column + i) & (NOISE_SIZE - 1))] / 255;
		const above = at(0, 0) * (1 - right) + at(1, 0) * right;
		return above * (1 - down) + (at(0, 1) * (1 - right) + at(1, 1) * right) * down;
	};
	const [lean, count, ahead] = [random() * Math.PI, 3.5 + random() * 2.5, random() * Math.PI * 2];
	/** How much of the gas is left at a place, for what isn't one mass. */
	const keeps = (x: number, y: number, one: number, two: number): number => {
		const away = Math.hypot(x + one * 0.35, y + two * 0.35);
		if (kind === 'bands') {
			const across = x * Math.cos(lean) + y * Math.sin(lean) + one * 0.45;
			return smooth(-0.35, 0.45, Math.sin(across * count * Math.PI + ahead) + two * 1.2);
		}
		if (kind === 'islands') return smooth(0.02, 0.2, look(x * 62 + along, y * 62 + across) - 0.5);
		if (kind === 'ring') return smooth(0.32, 0.62, away);
		if (kind === 'hollow') return Math.max(1 - smooth(0.22, 0.42, away), smooth(0.62, 0.84, away));
		return 1;
	};
	const shape = new Float32Array(SHAPE_SIZE * SHAPE_SIZE);
	for (let row = 0, i = 0; row < SHAPE_SIZE; row++)
		for (let column = 0; column < SHAPE_SIZE; column++, i++) {
			const x = ((column + 0.5) / SHAPE_SIZE - 0.5) * 2 * reach;
			const y = ((row + 0.5) / SHAPE_SIZE - 0.5) * 2 * reach;
			const one = look(x * 34 + across, y * 34 + along) - 0.5;
			const two = look(x * 34 + along, y * 34 + across + 90) - 0.5;
			const small = look(x * 85 + across + one * 40, y * 85 + along + two * 40) - 0.5;
			const dx = x + one * 0.35 + small * 0.12 - middle.x;
			const dy = y + two * 0.35 - small * 0.12 - middle.y;
			const share = Math.max(0, (waveAt(Math.atan2(dy, dx)) - low) / (high - low));
			const edge = nearest + (furthest - nearest) * share ** 0.9;
			const away = Math.hypot(x, y);
			if (away > reach - 0.03) continue;
			const inside = 1 - smooth(edge - SOFT, edge, Math.hypot(dx, dy));
			const core = kind === 'mass' ? 1 - smooth(0.25, 0.5, away) : 0;
			shape[i] =
				Math.max(inside, core) *
				keeps(x, y, one, two) *
				(1 - smooth(reach - 0.14, reach - 0.03, away));
		}
	return shape;
}
