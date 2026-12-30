/**
 * The gas of a nebula at a place in its picture, which is 1 high with its middle at 0. `look` is its
 * brightness, zoom and softness. The shader it goes in needs a `noise`, and a `uLoops` that stays 0,
 * which keeps the Windows compiler from writing the loop out in full.
 */
export const NEBULA = `
float gasNoise(vec2 p, float softness) {
	float sum = 0.0;
	float weight = 1.0;
	float total = 0.0;
	for (int i = 0; i < 6 + uLoops; i++) {
		sum += weight * noise(p);
		total += weight;
		p = mat2(1.6, 1.2, -1.2, 1.6) * p + 17.3;
		weight *= 0.5 - 0.3 * softness;
	}
	return sum / total;
}

vec3 nebula(vec2 at, vec2 offset, vec3 look, vec3 cloud, vec3 accent, vec3 core) {
	vec2 p = at / look.y;
	vec2 q = p * 2.4 + offset;
	vec2 warp = vec2(gasNoise(q, look.z), gasNoise(q + 5.2, look.z)) - 0.5;
	float gas = gasNoise(q + warp * 2.2, look.z);
	float wisps = gasNoise(q * 2.3 + warp * 3.5 + 11.0, look.z);

	// A loose diagonal river of gas, so there are bright regions and properly empty ones.
	float across = dot(p, normalize(vec2(-0.45, 1.0))) + warp.x * 0.55;
	float river = exp(-across * across * 11.0);
	float density = smoothstep(0.32, 0.8, gas) * (0.12 + 0.88 * river);
	density *= 0.55 + 0.9 * wisps;

	float dust = smoothstep(0.5, 0.72, gasNoise(q * 1.5 - warp * 3.0 + 31.0, look.z)) * river;
	float hue = smoothstep(0.4, 0.62, gasNoise(q * 0.7 + 47.0, look.z));
	float hot = pow(smoothstep(0.5, 0.82, gas * 0.65 + wisps * 0.4), 2.0) * river;

	vec3 light = mix(cloud, accent, hue) * density * 1.9 + core * hot * 0.5;
	return light * (1.0 - 0.8 * dust) * look.x;
}
`;
