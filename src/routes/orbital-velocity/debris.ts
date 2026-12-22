/** A loose piece of a damaged station, in the station's own units as it's seen. */
export interface Debris {
	/** Which model it has. */
	shape: number;
	at: [number, number, number];
	size: number;
	/** A rotation matrix, by column. */
	tumble: number[];
}

const MOST = 72;
/** How much is missing from the pieces themselves, 0 to 1. */
export const DEBRIS_DAMAGE = 0.4;
/** Radians per second that they drift around the station. */
const DRIFT = 0.012;

/** A number from 0 to 1 that's always the same for a seed and an index. */
function pick(seed: number, i: number): number {
	const value = Math.sin(seed * 127.1 + i * 311.7) * 43758.5453;
	return value - Math.floor(value);
}

/** How far out pieces float, as a share of the station's radius. */
const farthest = (damage: number) => 0.95 + damage * 0.75;

/** How much of the station's surroundings has to be drawn. */
export const debrisReach = (damage: number) => (damage > 0 ? farthest(damage) + 0.12 : 0);

/** Turned by `angle` around a direction. */
export function rotation([x, y, z]: number[], angle: number): number[] {
	const [c, s] = [Math.cos(angle), Math.sin(angle)];
	const t = 1 - c;
	return [
		t * x * x + c,
		t * x * y + s * z,
		t * x * z - s * y,
		t * x * y - s * z,
		t * y * y + c,
		t * y * z + s * x,
		t * x * z + s * y,
		t * y * z - s * x,
		t * z * z + c
	];
}

/** The pieces floating around a station. The more it's damaged, the more there are and the further out. */
export function debrisAround(
	seed: number,
	damage: number,
	basis: ArrayLike<number>,
	seconds: number
): Debris[] {
	const shown = damage ** 1.2 * MOST;
	return Array.from({ length: Math.ceil(shown) }, (_, i) => {
		const random = (salt: number) => pick(seed + salt * 17.3, i);
		const angle = random(1) * Math.PI * 2 + seconds * DRIFT * (0.4 + random(2));
		const height = (random(3) * 2 - 1) * 0.8;
		const r = 0.7 + (farthest(damage) - 0.7) * random(4);
		const flat = Math.sqrt(1 - height * height) * r;
		const spot = [Math.cos(angle) * flat, height * r, Math.sin(angle) * flat];
		const tilt = random(5) * Math.PI * 2;
		const up = random(6) * 2 - 1;
		const side = Math.sqrt(1 - up * up);
		// A few big pieces, and many small ones. The newest is still breaking off.
		const size = (0.03 + 0.26 * random(7) ** 3) * Math.min(1, shown - i);
		return {
			shape: Math.floor(random(8) * 100),
			at: [0, 1, 2].map(
				(row) => basis[row] * spot[0] + basis[row + 3] * spot[1] + basis[row + 6] * spot[2]
			) as Debris['at'],
			size,
			tumble: rotation(
				[Math.cos(tilt) * side, up, Math.sin(tilt) * side],
				random(9) * 6 + seconds * (0.05 + 0.25 * random(10))
			)
		};
	});
}
