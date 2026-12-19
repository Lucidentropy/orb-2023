/** Middle of the view in the system, then what to multiply by to get to -1 to 1. */
export type EffectView = [number, number, number, number];

/** Colored light with a white-hot core, the same for every effect. */
export const TONE_GLSL = `
vec4 tone(vec3 tint, float light, float core, float opacity) {
	float white = min(core, 1.0);
	vec3 shown = mix(tint, vec3(1.0), white) * light + core * 0.4;
	shown = min(pow(shown, vec3(0.8)), 1.0);
	return vec4(shown, max(shown.r, max(shown.g, shown.b)) * opacity);
}`;
