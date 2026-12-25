import { hashText } from '$lib/orbitalVelocity/random';

/** The pattern of an object's rays, from 0 to 100. It's always the same for the same object. */
export const raySeed = (id: string): number => (hashText(id) % 10000) / 100;

/**
 * Uneven rays around something bright. `angle` is in radians, `past` is how far out it is as a share
 * of the longest ray, and `count` is how many go in a full turn, each `width` radians wide.
 */
export const RAYS = `
float rays(float angle, float past, float count, float width, float seed, float time) {
	float at = fract(angle / 6.28318) * count;
	float ray = floor(at);
	vec3 own = fract((ray + seed * 7.23) * vec3(0.1031, 0.103, 0.0973));
	own += dot(own, own.yzx + 33.33);
	own = fract((own.xxy + own.yzz) * own.zyx);
	float off = (at - ray - 0.3 - 0.4 * own.x) * 6.28318 / count;
	float beat = 0.85 + 0.15 * sin(time * (0.4 + own.z) + own.x * 40.0);
	float wide = width * (0.4 + own.z);
	float far = mix(0.15, 1.0, own.y * own.y) * beat;
	return (0.3 + 0.7 * own.y) * exp(-off * off / (wide * wide) - past / far);
}
`;
