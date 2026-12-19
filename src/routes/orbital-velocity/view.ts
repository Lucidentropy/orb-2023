import { graphics } from './graphics';

/**
 * How far the camera leans back from straight overhead. Only the models lean: positions stay flat,
 * one world unit to one pixel, so flying feels the same in every direction.
 */
export const VIEW_TILT = (35 * Math.PI) / 180;

/** How much larger than shown to draw models, for smooth edges. Sharp screens need less of it, and the player sets the most. */
export function supersample(dpr: number): number {
	return Math.min(graphics.smoothing, Math.max(1, 3 / dpr));
}

/** Where sunlight comes from, for every model: x right, y up the screen, z toward the viewer. */
export const SUN_GLSL = 'const vec3 SUN = normalize(vec3(-0.66, 0.6, 0.36));';

/** Spin axis and two directions square to it, as a column-major matrix. */
export function axisBasis([x, y, z]: [number, number, number]): number[] {
	const length = Math.hypot(x, y, z);
	const up = [x / length, y / length, z / length];
	const side = Math.hypot(up[1], up[0]);
	const right = side ? [up[1] / side, -up[0] / side, 0] : [1, 0, 0];
	const front = [
		right[1] * up[2] - right[2] * up[1],
		right[2] * up[0] - right[0] * up[2],
		right[0] * up[1] - right[1] * up[0]
	];
	return [...right, ...up, ...front];
}
