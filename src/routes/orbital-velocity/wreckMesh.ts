import { seededRandom } from '$lib/orbitalVelocity/random';
import { SHIP_FLOATS } from './modelMesh';

/** A piece of a ship that can come off it, in the model's own units. */
export interface MeshPiece {
	data: Float32Array;
	/** Its middle, which it turns around once it's loose. */
	pivot: [number, number, number];
	/** How far its farthest corner is from that. */
	radius: number;
}

/** How many triangles are looked at when spreading out where the pieces are, at most. */
const SAMPLE = 500;

/**
 * Cuts a ship's mesh into about `count` pieces of neighboring triangles, spread evenly over the
 * hull. The first `vertices` of `data` are used, which leaves out the see-through parts at the end.
 */
export function splitMesh(
	data: Float32Array,
	vertices: number,
	count: number,
	seed: number
): MeshPiece[] {
	const triangles = Math.floor(vertices / 3);
	if (!triangles) return [];
	const centers = new Float32Array(triangles * 3);
	for (let t = 0; t < triangles; t++)
		for (let axis = 0; axis < 3; axis++) {
			let sum = 0;
			for (let corner = 0; corner < 3; corner++) sum += data[(t * 3 + corner) * SHIP_FLOATS + axis];
			centers[t * 3 + axis] = sum / 3;
		}
	const distance = (t: number, [x, y, z]: number[]) =>
		(centers[t * 3] - x) ** 2 +
		(centers[t * 3 + 1] - y) ** 2 +
		((centers[t * 3 + 2] - z) * 0.6) ** 2;

	// Each new middle is the sampled triangle farthest from those picked so far.
	const random = seededRandom(seed);
	const step = Math.max(1, Math.floor(triangles / SAMPLE));
	const sampled: number[] = [];
	for (let t = Math.floor(random() * step); t < triangles; t += step) sampled.push(t);
	const first = sampled[Math.floor(random() * sampled.length)];
	const middles: number[][] = [[...centers.subarray(first * 3, first * 3 + 3)]];
	const nearest = sampled.map((t) => distance(t, middles[0]));
	while (middles.length < Math.min(count, sampled.length)) {
		let far = 0;
		for (let i = 1; i < sampled.length; i++) if (nearest[i] > nearest[far]) far = i;
		const t = sampled[far];
		const middle = [...centers.subarray(t * 3, t * 3 + 3)];
		middles.push(middle);
		sampled.forEach((other, i) => (nearest[i] = Math.min(nearest[i], distance(other, middle))));
	}

	const owner = new Uint8Array(triangles);
	const sizes = new Array(middles.length).fill(0);
	for (let t = 0; t < triangles; t++) {
		let best = 0;
		let bestDistance = Infinity;
		middles.forEach((middle, i) => {
			const d = distance(t, middle);
			if (d < bestDistance) [best, bestDistance] = [i, d];
		});
		owner[t] = best;
		sizes[best]++;
	}
	const floats = 3 * SHIP_FLOATS;
	const pieces = sizes.map((size) => ({
		data: new Float32Array(size * floats),
		filled: 0,
		sum: [0, 0, 0]
	}));
	for (let t = 0; t < triangles; t++) {
		const piece = pieces[owner[t]];
		piece.data.set(data.subarray(t * floats, (t + 1) * floats), piece.filled * floats);
		piece.filled++;
		for (let axis = 0; axis < 3; axis++) piece.sum[axis] += centers[t * 3 + axis];
	}
	return pieces
		.filter(({ filled }) => filled)
		.map(({ data, filled, sum }) => {
			const pivot = sum.map((value) => value / filled) as MeshPiece['pivot'];
			let radius = 0;
			for (let i = 0; i < data.length; i += SHIP_FLOATS)
				radius = Math.max(
					radius,
					Math.hypot(data[i] - pivot[0], data[i + 1] - pivot[1], data[i + 2] - pivot[2])
				);
			return { data, pivot, radius };
		});
}
