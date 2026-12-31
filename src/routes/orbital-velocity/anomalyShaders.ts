export const ANOMALY_FRAGMENT_HEAD = `#version 300 es
precision highp float;
in vec2 vAt;
uniform sampler2D uBehind;
uniform vec2 uView;
/** Pixels of the view in half of the picture. */
uniform float uUnit;
/** 0 as it starts, 1 once it's gone. */
uniform float uAge;
uniform float uAngle;
uniform float uStrength;
out vec4 color;

/** What's behind the picture, this far off in halves of it. */
vec3 behind(vec2 off) {
	return texture(uBehind, (gl_FragCoord.xy + off * uUnit) / uView).rgb;
}
`;

const HEAD = `${ANOMALY_FRAGMENT_HEAD}
vec2 turn(vec2 p, float angle) {
	float c = cos(angle), s = sin(angle);
	return mat2(c, s, -s, c) * p;
}

float life(float inEnd, float outStart) {
	return smoothstep(0.0, inEnd, uAge) * (1.0 - smoothstep(outStart, 1.0, uAge));
}

float gaussian(float distance, float width) {
	// Keep fine highlights visible as the camera zooms out.
	width = max(width, 0.8 / uUnit);
	float x = distance / width;
	return exp(-x * x);
}

float chance(vec2 p) {
	vec3 q = fract(vec3(p.xyx) * 0.1031);
	q += dot(q, q.yzx + 33.33);
	return fract((q.x + q.y) * q.z);
}

float grain(vec2 p) {
	vec2 cell = floor(p);
	vec2 f = fract(p);
	f = f * f * (3.0 - 2.0 * f);
	return mix(mix(chance(cell), chance(cell + vec2(1.0, 0.0)), f.x),
		mix(chance(cell + vec2(0.0, 1.0)), chance(cell + 1.0), f.x), f.y);
}

void glow(vec3 light) {
	light *= mix(0.45, 1.0, uStrength);
	if (max(light.r, max(light.g, light.b)) < 0.002) discard;
	color = vec4(behind(vec2(0.0)) + light, 1.0);
}
`;

const PRISM = `${HEAD}
void main() {
	vec2 p = turn(vAt, -uAngle);
	float front = p.x - mix(-0.58, 0.58, uAge) - 0.16 * p.y * p.y;
	float edges = 1.0 - smoothstep(0.48, 0.88, abs(p.y));
	float mask = life(0.15, 0.85) * edges * (1.0 - smoothstep(0.12, 0.29, abs(front)));
	if (mask < 0.002) discard;
	vec2 split = turn(vec2(0.115, 0.024), uAngle) * mask * uStrength;
	vec3 seen = vec3(behind(-split).r, behind(split * 0.14).g, behind(split).b);
	vec3 bands = vec3(gaussian(front + 0.085, 0.025), gaussian(front, 0.022),
		gaussian(front - 0.085, 0.028));
	color = vec4(seen + (bands * 0.24 + bands.gbr * 0.035) * mask * uStrength, 1.0);
}`;

const GLASS_FLOCK = `${HEAD}
void main() {
	vec2 field = turn(vAt, -uAngle);
	if (abs(field.x) > 0.95 || abs(field.y) > 0.72) discard;
	float shown = life(0.17, 0.82);
	vec3 light = vec3(0.0);
	vec2 bend = vec2(0.0);
	for (int i = 0; i < 9; i++) {
		float n = float(i);
		float side = mod(n, 2.0) * 2.0 - 1.0;
		float rank = floor((n + 1.0) * 0.5);
		float seed = chance(vec2(n, uAngle));
		float scale = mix(0.048, 0.110, seed);
		float maneuver = uAge * 8.0 - rank * 0.42;
		vec2 center = vec2(mix(-0.21, 0.68, uAge) - rank * 0.125 + seed * 0.07,
			side * rank * 0.103 + 0.10 * sin(maneuver));
		vec2 off = field - center;
		if (dot(off, off) > 2.8 * scale * scale) continue;
		vec2 p = turn(off, -0.49 * cos(maneuver)) / scale;
		float wing = abs(p.y) / (0.76 + 0.24 * sin(maneuver));
		// The swept leading edge and the two rear facets meet at a central keel.
		float edge = max(p.x - 0.93 + 1.27 * wing,
			max(-p.x - 0.58 - 0.32 * wing, wing - 1.02)) * scale;
		float glass = 1.0 - smoothstep(-0.002, 0.003, edge);
		float facet = smoothstep(-0.12, 0.12, p.x - 0.48 + 1.14 * wing);
		float tilt = 0.5 + 0.5 * sin(maneuver + sign(p.y) * 0.9);
		vec3 tint = mix(vec3(0.16, 0.78, 0.80), vec3(0.75, 0.46, 0.91), tilt);
		float rim = gaussian(edge, 0.0029) * (0.34 + 0.45 * tilt);
		float keel = gaussian(p.y * scale, 0.0028) * glass * 0.25;
		float veins = pow(max(0.0, cos((p.x + wing * 0.56) * 27.0)), 12.0) * glass * 0.07;
		light += tint * (rim + keel + veins + glass * (0.035 + facet * tilt * 0.16));
		bend += vec2(sign(p.y), 0.65 - facet) * glass * scale * 0.18;
	}
	shown *= (1.0 - smoothstep(0.83, 0.95, abs(field.x)));
	if (dot(light, light) * shown < 0.00001) discard;
	color = vec4(behind(turn(bend, uAngle) * shown * uStrength)
		+ light * shown * mix(0.42, 1.0, uStrength), 1.0);
}`;

const STARFALL = `${HEAD}
void main() {
	vec2 p = turn(vAt, -uAngle);
	if (abs(p.y) > 0.77 || abs(p.x) > 0.96) discard;
	float lane = floor(p.y * 13.0);
	vec3 light = vec3(0.0);
	for (int i = -2; i <= 2; i++) {
		float row = lane + float(i);
		float seed = chance(vec2(row, uAngle));
		float time = (uAge - 0.54 * seed) / (0.34 + 0.10 * seed);
		if (time <= 0.0 || time >= 1.0) continue;
		float size = mix(0.52, 1.42, chance(vec2(row, 14.0)));
		float y = (row + mix(0.18, 0.82, chance(vec2(row, 9.0)))) / 13.0;
		float x = mix(-0.76, 0.83, time * (0.68 + 0.32 * time));
		vec2 off = p - vec2(x, y);
		float back = max(-off.x, 0.0);
		if (abs(off.y) > 0.16 || back > 0.86 || off.x > 0.12) continue;
		float burn = smoothstep(0.0, 0.13, time) * (1.0 - smoothstep(0.59, 0.84, time));
		float lingering = smoothstep(0.05, 0.24, time) * (1.0 - smoothstep(0.84, 1.0, time));
		float trail = exp(-back * (4.0 + 3.7 / size)) * (1.0 - smoothstep(0.0, 0.02, off.x))
			* smoothstep(0.0, 0.13, p.x + 0.83);
		vec2 stream = vec2(p.x * 33.0, row + time * 2.5);
		float turbulence = grain(stream);
		float sway = back * 0.082 * (turbulence - 0.5);
		float width = size * (0.008 + back * 0.038);
		float vapor = gaussian(off.y - sway, width * 2.2) * mix(0.32, 1.0, turbulence);
		float spine = gaussian(off.y - sway * 0.23, width * 0.33);
		float filament = gaussian(abs(off.y - sway) - width * (0.4 + turbulence), width * 0.20);
		vec3 dust = mix(vec3(0.40, 0.12, 0.33), vec3(1.0, 0.38, 0.09), exp(-back * 5.0));
		light += dust * trail * lingering * (vapor * 0.24 + filament * 0.28 + spine * 0.62);

		float core = gaussian(length(off * vec2(0.68, 1.5)), 0.009 * size);
		float flare = gaussian(off.x, 0.047 * size) * gaussian(off.y, 0.0030)
			+ gaussian(off.x, 0.0030) * gaussian(off.y, 0.027 * size);
		float corona = gaussian(length(off), 0.037 * size);
		light += burn * (vec3(1.25, 1.03, 0.78) * (core + flare * 0.24)
			+ vec3(1.0, 0.42, 0.095) * corona * 0.47);

		if (off.x < 0.0 && back < 0.58) {
			// Sample the nearest group of embers that fell behind the head and spread sideways.
			float cell = floor(p.x * 30.0 - time * 4.5);
			float grit = chance(vec2(cell, row));
			float flareX = (cell + mix(0.15, 0.85, grit) + time * 4.5) / 30.0;
			float drift = chance(vec2(cell + 19.0, row)) - 0.5;
			float flareY = y + drift * (0.022 + back * 0.24);
			vec2 spark = vec2(p.x - flareX, p.y - flareY);
			float sparkLight = gaussian(length(spark * vec2(0.6, 1.4)), mix(0.003, 0.007, grit));
			light += vec3(1.0, 0.53, 0.19) * sparkLight * trail * lingering * smoothstep(0.25, 0.9, grit);
		}
	}
	glow(light * (1.0 - smoothstep(0.60, 0.77, abs(p.y)))
		* (1.0 - smoothstep(0.80, 0.96, abs(p.x))));
}`;

const COMPASS_DRIFT = `${HEAD}
void main() {
	vec2 p = turn(vAt, -uAngle);
	if (length(p * vec2(1.0, 1.2)) > 0.92) discard;
	const float density = 18.0;
	vec2 drift = vec2(uAge * 0.16, sin(uAge * 4.0) * 0.09);
	vec2 grid = (p - drift) * density;
	vec2 cell = floor(grid);
	vec2 pole = turn(vec2(0.26, 0.0), uAge * 8.0);
	vec3 light = vec3(0.0);
	for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
		vec2 tile = cell + vec2(x, y);
		float seed = chance(tile + 17.0);
		vec2 site = tile + 0.19 + 0.62 * vec2(seed, chance(tile - 13.0));
		vec2 off = (grid - site) / density;
		if (dot(off, off) > 0.0021) continue;
		vec2 point = site / density + drift;
		vec2 north = point - pole, south = point + pole;
		vec2 field = north / pow(dot(north, north) + 0.036, 1.5)
			- south / pow(dot(south, south) + 0.036, 1.5);
		vec2 axis = normalize(field + vec2(0.00001, 0.0));
		float along = dot(off, axis);
		float across = off.x * axis.y - off.y * axis.x;
		float extent = mix(0.010, 0.025, seed);
		float pointR = length(point * vec2(1.0, 1.2));
		float wave = life(0.18 + pointR * 0.22, 0.76 - pointR * 0.21);
		float pin = gaussian(across, 0.0023) * (1.0 - smoothstep(0.55 * extent, extent, abs(along)));
		vec3 metal = mix(vec3(0.34, 0.63, 0.84), vec3(0.85, 0.72, 0.42),
			0.28 + 0.62 * smoothstep(-0.003, 0.012, along));
		float shimmer = 0.53 + 0.47 * cos(pointR * 22.0 - 18.0 * uAge + seed);
		light += metal * pin * wave * (0.33 + 0.39 * shimmer) * (1.0 - smoothstep(0.49, 0.86, pointR));
	}
	glow(light);
}`;

const THREADLIGHT = `${HEAD}
void main() {
	vec2 p = turn(vAt, -uAngle);
	if (abs(p.y) > 0.42 || abs(p.x) > 0.84) discard;
	float spread = 0.84 * life(0.34, 0.76);
	float ends = 1.0 - smoothstep(max(spread - 0.19, 0.0), spread + 0.001, abs(p.x));
	vec3 light = vec3(0.0);
	const vec3 ink[3] = vec3[3](vec3(0.14, 0.85, 0.95), vec3(0.83, 0.32, 0.71), vec3(0.96, 0.68, 0.28));
	for (int i = 0; i < 3; i++) {
		float phase = p.x * 9.2 - uAge * 11.0 + float(i) * 2.0944;
		float depth = 0.62 + 0.38 * cos(phase);
		float y = p.y - 0.19 * sin(phase) - 0.08 * sin(p.x * 3.8 + uAge * 4.0);
		float glint = pow(max(0.0, cos(p.x * 19.0 - 18.0 * uAge + float(i))), 12.0);
		light += ink[i] * depth * (gaussian(y, 0.005) * (0.66 + glint * 0.5)
			+ gaussian(y, 0.025) * 0.14);
	}
	glow(light * ends * life(0.13, 0.9));
}`;

const PALE_BLOOM = `${HEAD}
void main() {
	vec2 p = turn(vAt, -uAngle);
	p.x *= 1.13;
	float r = length(p);
	if (r > 0.83) discard;
	float angle = atan(p.y, p.x + 0.00001);
	// Each filament curves out from the seed and forks farther from the center.
	float sector = (angle + 0.78 * r + 0.17 * sin(r * 9.0 - uAge * 3.0)) * 2.228169;
	float cell = floor(sector + 0.5);
	float arc = sector - cell;
	float limit = mix(0.47, 0.81, chance(vec2(mod(cell, 14.0), uAngle)));
	float open = smoothstep(0.05, 0.56, uAge);
	float shed = smoothstep(0.70, 0.98, uAge);
	float reach = limit * open * (1.0 - 0.74 * shed);
	float tendril = 1.0 - smoothstep(max(0.0, reach - 0.14), reach + 0.001, r);
	float line = gaussian(arc * r, 0.009 + 0.006 * (1.0 - r));
	float fork = arc - 0.24 * smoothstep(0.28, 0.53, r);
	line += 0.55 * gaussian(fork * r, 0.009) * smoothstep(0.19, 0.41, r);
	float tips = gaussian(r - reach + 0.025, 0.025) * gaussian(arc * r, 0.018);
	vec3 light = vec3(0.30, 0.72, 0.61) * line * tendril * 0.55 * smoothstep(0.04, 0.14, r);
	light += vec3(0.71, 0.94, 0.75) * tips * open * (1.0 - shed) * 0.62;
	light += vec3(0.58, 0.87, 0.75) * (gaussian(r, 0.021) * 0.68 + gaussian(r, 0.11) * 0.15);
	glow(light * life(0.13, 0.84));
}`;

const GHOST_RINGS = `${HEAD}
void main() {
	if (length(vAt) > 0.92) discard;
	vec3 light = vec3(0.0);
	for (int i = 0; i < 4; i++) {
		float layer = float(i);
		vec2 p = turn(vAt, -uAngle - layer * 0.65 - uAge * (0.38 + layer * 0.14));
		float tilt = 0.39 + 0.20 * cos(uAge * 3.3 + layer * 0.9);
		float radius = 0.39 + 0.115 * layer;
		vec2 plane = vec2(p.x, p.y / tilt);
		float arc = atan(plane.y, plane.x + 0.00001);
		float gap = smoothstep(-0.44, 0.24, cos(arc + layer * 1.6 - 3.0 * uAge));
		float edge = (length(plane) - radius) * tilt;
		float dash = smoothstep(-0.75, 0.30, cos(arc * 29.0 + layer));
		float visible = smoothstep(0.05 * layer, 0.24 + 0.05 * layer, uAge)
			* (1.0 - smoothstep(0.73 + 0.035 * layer, 0.87 + 0.035 * layer, uAge));
		vec3 ink = mix(vec3(0.40, 0.62, 1.0), vec3(0.71, 0.47, 1.0), layer / 3.0);
		light += ink * visible * gap * (0.09 * gaussian(edge, 0.025)
			+ (0.29 + 0.31 * dash) * gaussian(edge, 0.005));
	}
	glow(light);
}`;

const STAR_STITCH = `${HEAD}
vec2 knot(float i) {
	return vec2(i / 4.0 - 0.75, 0.6 * chance(vec2(i, uAngle)) - 0.3);
}

void main() {
	vec2 p = turn(vAt, -uAngle);
	if (abs(p.x) > 0.86 || abs(p.y) > 0.42) discard;
	vec3 light = vec3(0.0);
	for (int i = 0; i < 7; i++) {
		float index = float(i);
		vec2 a = knot(index);
		float since = uAge - index * 0.062;
		float until = 1.0 - uAge - index * 0.041;
		float shown = smoothstep(0.02, 0.1, since) * smoothstep(0.0, 0.18, until);
		float dist = length(p - a);
		float rays = gaussian(p.x - a.x, 0.003) + gaussian(p.y - a.y, 0.003);
		float star = gaussian(dist, 0.008) + gaussian(dist, 0.036) * (0.18 + 0.26 * rays);
		light += vec3(0.87, 0.94, 1.0) * star * shown;
		if (i == 6) continue;
		vec2 segment = knot(index + 1.0) - a;
		float along = clamp(dot(p - a, segment) / dot(segment, segment), 0.0, 1.0);
		float edge = length(p - a - along * segment);
		float trace = smoothstep(along * 0.062, along * 0.062 + 0.045, since)
			* smoothstep(along * 0.041, along * 0.041 + 0.13, until);
		light += vec3(0.36, 0.62, 0.86) * gaussian(edge, 0.005) * trace * 0.47;
	}
	glow(light);
}`;

const FAR_THUNDER = `${HEAD}
float channel(float x, float seed) {
	float at = x * 13.0;
	float segment = floor(at);
	float large = mix(chance(vec2(segment, seed)), chance(vec2(segment + 1.0, seed)), fract(at));
	float fine = grain(vec2(x * 61.0, seed + 15.0));
	return 0.20 * (large - 0.5) + 0.044 * (fine - 0.5);
}

float discharge(vec2 p, float seed, float age, float span) {
	float tip = span * smoothstep(0.0, 0.32, age);
	float along = (p.x + 0.43) / span;
	float trace = smoothstep(0.0, 0.035, p.x + 0.43)
		* (1.0 - smoothstep(tip - 0.06, tip, p.x + 0.43));
	float edge = p.y - channel(p.x, seed);
	float core = gaussian(edge, 0.0037) * (0.77 + 0.22 * sin(along * 35.0));
	float halo = gaussian(edge, 0.024) * 0.23 + gaussian(edge, 0.061) * 0.07;
	float flash = smoothstep(0.0, 0.14, age) * (1.0 - smoothstep(0.35, 1.0, age));
	return (core + halo) * trace * flash;
}

void main() {
	vec2 p = turn(vAt, -uAngle);
	float edge = 1.0 - smoothstep(0.51, 0.91, length(p * vec2(1.0, 1.14)));
	if (edge < 0.002) discard;
	float cloud = grain(p * 6.0 + vec2(uAngle, uAge * 0.45)) * 0.72
		+ grain(p * 15.0 - uAge * 0.5) * 0.28;
	vec3 light = vec3(0.0);
	for (int i = 0; i < 3; i++) {
		float strand = float(i);
		float seed = strand * 17.0 + uAngle;
		float age = (uAge - 0.18 * strand) / 0.62;
		if (age <= 0.0 || age >= 1.0) continue;
		vec2 at = turn(p - vec2(0.045 * strand, 0.27 * (strand - 1.0)), (strand - 1.0) * 0.28);
		float span = 0.93 - strand * 0.065;
		float bolt = discharge(at, seed, age, span);
		for (int j = 0; j < 2; j++) {
			float branch = float(j);
			float x = -0.15 + 0.29 * branch;
			float root = channel(x, seed);
			float forkSeed = seed + 5.0 + branch * 7.0;
			float slope = (1.0 - branch * 2.0) * (0.48 + 0.35 * chance(vec2(seed, branch)));
			vec2 off = at - vec2(x, root - channel(-0.43, forkSeed));
			off.y -= off.x * slope;
			float forkAge = clamp(age - 0.16 - branch * 0.10, 0.0, 1.0);
			bolt += discharge(off - vec2(0.43, 0.0), forkSeed, forkAge, 0.30) * 0.55;
		}
		float afterglow = smoothstep(0.0, 0.26, age) * (1.0 - smoothstep(0.64, 1.0, age));
		light += vec3(0.50, 0.66, 1.0) * bolt * 0.88
			+ vec3(0.27, 0.29, 0.49) * gaussian(at.y, 0.21) * cloud * afterglow * 0.32;
	}
	glow(light * edge);
}`;

const MOIRE_TIDE = `${HEAD}
void main() {
	vec2 p = turn(vAt, -uAngle);
	float mask = life(0.20, 0.76) * (1.0 - smoothstep(0.48, 0.89, length(p)));
	if (mask < 0.002) discard;
	vec2 a = p - vec2(-0.64, -0.19);
	vec2 b = p - vec2(0.57, 0.24);
	float phaseA = length(a) * 33.0 - uAge * 22.0;
	float phaseB = length(b) * 30.0 - uAge * 26.0 + 2.4;
	float crestA = pow(max(cos(phaseA), 0.0), 10.0);
	float crestB = pow(max(cos(phaseB), 0.0), 10.0);
	vec2 waves = normalize(a + vec2(0.00001, 0.0)) * sin(phaseA)
		+ normalize(b + vec2(0.00001, 0.0)) * sin(phaseB);
	vec2 bend = turn(waves, uAngle) * 0.021 * mask * uStrength;
	vec3 light = vec3(0.08, 0.52, 0.49) * crestA * 0.27 + vec3(0.34, 0.15, 0.75) * crestB * 0.34;
	light += vec3(0.62, 0.82, 0.98) * crestA * crestB * 0.79;
	color = vec4(behind(bend) + light * mask * mix(0.45, 1.0, uStrength), 1.0);
}`;

export const DEEP_SPACE_LOOKS = {
	prism: { fragment: PRISM, reach: 730 },
	'glass-flock': { fragment: GLASS_FLOCK, reach: 590 },
	starfall: { fragment: STARFALL, reach: 720 },
	'compass-drift': { fragment: COMPASS_DRIFT, reach: 560 },
	threadlight: { fragment: THREADLIGHT, reach: 580 },
	'pale-bloom': { fragment: PALE_BLOOM, reach: 510 },
	'ghost-rings': { fragment: GHOST_RINGS, reach: 540 },
	'star-stitch': { fragment: STAR_STITCH, reach: 560 },
	'far-thunder': { fragment: FAR_THUNDER, reach: 680 },
	'moire-tide': { fragment: MOIRE_TIDE, reach: 690 }
};
