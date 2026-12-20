import { graphics } from './graphics';

/**
 * How far the camera leans back from straight overhead. Only the models lean: positions stay flat,
 * one world unit to one pixel, so flying feels the same in every direction.
 */
export const VIEW_TILT = (35 * Math.PI) / 180;

/** How much larger than shown to draw models, for smooth edges. Sharp screens need less of it, and the player sets the most. */
export function supersample(dpr: number): number {
	if (graphics.pixelated) return 1;
	return Math.min(graphics.smoothing, Math.max(1, 3 / dpr));
}

/** Canvas pixels for each CSS pixel of the game view. */
export function viewScale(): number {
	const dpr = window.devicePixelRatio || 1;
	return graphics.pixelated ? dpr / 2 : (dpr * graphics.resolution) / 100;
}

/** Sunlight, for every model. */
export const SUN_GLSL = `
/** Points at the light: x right, y up the screen, z toward the viewer. */
uniform vec3 uSun;
uniform vec3 uSunColor;
`;

/** The shadow of a planet between a model and the light, in the model's own radii. */
export const SHADE_GLSL = `
uniform vec3 uShadeAt;
/** 0 for no shadow. */
uniform float uShadeSize;
uniform vec3 uShadeFrom;

/** How much light reaches a point of the model, 0 to 1. */
float outOfShade(vec3 point) {
	if (uShadeSize <= 0.0) return 1.0;
	vec3 off = point - uShadeAt;
	float along = dot(off, uShadeFrom);
	float lit = smoothstep(0.86, 1.08, length(off - uShadeFrom * along) / uShadeSize);
	return mix(lit, 1.0, step(0.0, along));
}
`;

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
