/** Noise, and how well each spot of a ship or station held up. */
export const DAMAGE_GLSL = `
float hash(vec2 p) {
	vec3 q = fract(vec3(p.xyx) * 0.1031);
	q += dot(q, q.yzx + 33.33);
	return fract((q.x + q.y) * q.z);
}

float hash(vec3 p) {
	p = fract(p * 0.1031);
	p += dot(p, p.zyx + 31.32);
	return fract((p.x + p.y) * p.z);
}

float noise(vec3 p) {
	vec3 i = floor(p);
	vec3 f = fract(p);
	f = f * f * (3.0 - 2.0 * f);
	vec2 e = vec2(0.0, 1.0);
	return mix(
		mix(mix(hash(i), hash(i + e.yxx), f.x), mix(hash(i + e.xyx), hash(i + e.yyx), f.x), f.y),
		mix(mix(hash(i + e.xxy), hash(i + e.yxy), f.x), mix(hash(i + e.xyy), hash(i + e.yyy), f.x), f.y),
		f.z
	);
}

/** How well each spot held up, 0 to 1. Damage reaches the lowest first. */
float strength(vec3 p) {
	return noise(p * 2.7) * 0.6 + noise(p * 7.0) * 0.28 + noise(p * 19.0) * 0.12;
}`;

/** Where in the noise something is, which decides the places its damage shows up. */
export function scarOffset(seed: number): [number, number, number] {
	return [20 + (seed % 10) * 7.3, 20 + (seed % 37) * 3.1, 20 + seed * 0.37];
}
