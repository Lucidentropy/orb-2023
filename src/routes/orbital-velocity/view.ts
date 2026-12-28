import type { Planet } from '$lib/types/orbitalVelocity';
import type { ViewRotation } from './chaseCamera';
import { graphics } from './graphics';
import type { Sunlight } from './lighting';

const IDENTITY = [1, 0, 0, 0, 1, 0, 0, 0, 1];

export function cameraBasis(face?: ViewRotation, basis = IDENTITY): number[] {
	return face
		? [
				...face(basis[0], basis[1], basis[2]),
				...face(basis[3], basis[4], basis[5]),
				...face(basis[6], basis[7], basis[8])
			]
		: basis;
}

export function inCameraLight(sun: Sunlight, face: ViewRotation | undefined): Sunlight {
	if (!face) return sun;
	const { shade } = sun;
	return {
		...sun,
		from: face(...sun.from),
		shade: shade && { ...shade, at: face(...shade.at), from: face(...shade.from) }
	};
}

/**
 * How far the camera leans back from straight overhead. Only the models lean: positions stay flat,
 * one world unit to one pixel, so flying feels the same in every direction.
 */
export const VIEW_TILT = (35 * Math.PI) / 180;

/** Canvas pixels for each CSS pixel of the game view. */
export function viewScale(): number {
	const dpr = window.devicePixelRatio || 1;
	if (graphics.pixelated) return dpr / 2;
	const wanted = (dpr * graphics.resolution) / 100;
	if (!graphics.pixelLimit) return wanted;
	const area = window.innerWidth * window.innerHeight || 1;
	return Math.min(wanted, Math.sqrt((graphics.pixelLimit * 1e6) / area));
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

/**
 * The direction square to something flat around a planet, such as its rings, as seen by the viewer.
 * It follows the equator of `basis` until it's leaned toward the viewer by `tilt` or turned by `angle`.
 */
export function leanedAxis(basis: number[], tilt: number, angle: number): number[] {
	const [x, y, z] = [0, 1, 2].map(
		(i) => basis[3 + i] * Math.cos(tilt) + basis[6 + i] * Math.sin(tilt)
	);
	const [c, s] = [Math.cos(angle), Math.sin(angle)];
	return [x * c + y * s, y * c - x * s, z];
}

/** What everything circling a planet goes around: its rings' axis, or else its rocks', or else its own. */
export function circlingAxis(
	{ rings, moonlets }: Pick<Planet, 'rings' | 'moonlets'>,
	basis: number[]
): number[] {
	const { tilt, angle } = rings ?? moonlets ?? { tilt: 0, angle: 0 };
	return leanedAxis(basis, tilt, angle);
}

/** Spin axis and two directions square to it, turned around it by `turn` radians, as a column-major matrix. */
export function axisBasis([x, y, z]: [number, number, number], turn = 0): number[] {
	const length = Math.hypot(x, y, z);
	const up = [x / length, y / length, z / length];
	const side = Math.hypot(up[1], up[0]);
	const right = side ? [up[1] / side, -up[0] / side, 0] : [1, 0, 0];
	const front = [
		right[1] * up[2] - right[2] * up[1],
		right[2] * up[0] - right[0] * up[2],
		right[0] * up[1] - right[1] * up[0]
	];
	const [c, s] = [Math.cos(turn), Math.sin(turn)];
	return [
		...right.map((part, i) => part * c - front[i] * s),
		...up,
		...front.map((part, i) => part * c + right[i] * s)
	];
}
