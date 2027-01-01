/** Dirt on a hull, more of it the higher `uWear` is. It needs the noise from `DAMAGE_GLSL` before it. */
export const GRIME_GLSL = `
/** Streaks that start at a seam and trail off toward the stern, in lanes a unit wide. 0 to 1. */
float trails(vec2 at, float layer) {
	float lane = floor(at.x);
	float pace = hash(vec2(lane, layer));
	float along = at.y * (0.2 + 0.3 * pace) + pace * 19.0;
	float back = fract(along);
	float own = hash(vec2(lane + floor(along) * 7.0, layer + 13.0));
	float fade = back * back * (1.0 - smoothstep(0.95, 1.0, back));
	float wide = 0.1 + 0.3 * own * back;
	float across = abs(fract(at.x) - 0.35 - 0.3 * pace);
	float seen = (1.0 - smoothstep(wide * 0.3, wide + 0.06, across)) * fade;
	float shown = 1.0 - smoothstep(uWear * 0.85, uWear * 0.85 + 0.15, own);
	return mix(seen, 0.12, smoothstep(0.3, 1.0, fwidth(at.x))) * shown;
}

/** Fades the paint and puts grime, streaks, soot and bare edges on it. Gives how dull that leaves it. */
float weathered(inout vec3 base, vec3 place, vec3 facing, vec4 face, float panels, float seam, vec3 offset) {
	vec3 side = abs(facing);
	vec2 laid = side.y > 0.6 ? place.xz : side.x > 0.6 ? place.zy : place.xy;
	vec2 at = laid * panels + offset.xy;
	float broad = noise((place + offset) * 4.0);
	float fine = noise((place * panels + offset) * 1.7);
	float film = smoothstep(0.72 - 0.5 * uWear, 1.0 - 0.35 * uWear, broad * 0.55 + fine * 0.45);
	film *= 0.3 + 0.5 * uWear;

	vec2 far = laid * vec2(6.0 + panels, 6.0) + offset.yx;
	float streaked = max(trails(far, offset.z), 0.85 * trails(at * 1.6, offset.z + 20.0));
	streaked = max(streaked, 0.6 * trails(at * 4.3 + 5.0, offset.z + 40.0));
	streaked *= 0.5 + 0.45 * uWear;

	float edge = 0.0;
	float bare = 0.0;
	float small = min(face.z, face.w);
	if (small > 0.0) {
		float rim = min(face.z - abs(face.x), face.w - abs(face.y));
		edge = 1.0 - smoothstep(0.0, min(small, 0.5 / panels), rim);
		float chips = noise((place * panels + offset) * 7.0);
		float worn = 1.0 - smoothstep(0.0, min(small * 0.6, 0.22 / panels), rim);
		bare = smoothstep(0.0, 0.08, chips + worn * 0.45 + uWear * 0.35 - 1.15) * smoothstep(0.1, 0.4, uWear);
		bare *= 1.0 - smoothstep(0.1, 0.4, fwidth(rim) * panels);
	}
	float caked = max(seam, edge * fine) * uWear * 0.75;
	float soot = (1.0 - smoothstep(-1.0, -0.25, place.y + (fine - 0.5) * 0.5)) * uWear * 0.85;

	float value = dot(base, vec3(0.3, 0.6, 0.1));
	base = mix(base, vec3(value * 0.85 + 0.02), 0.4 * uWear);
	base = mix(base, mix(vec3(0.085, 0.066, 0.046), vec3(0.19, 0.14, 0.088), broad) * (0.45 + value), film);
	base = mix(base, vec3(0.4, 0.39, 0.37) * (0.7 + 0.5 * fine), bare * 0.8);
	float black = max(max(streaked, caked), soot);
	base = mix(base, vec3(0.022, 0.018, 0.014), black);
	return clamp(film + black - bare * 0.5, 0.0, 1.0);
}`;
