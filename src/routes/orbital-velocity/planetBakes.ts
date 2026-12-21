/*
 * Shaders that generate a planet's ground once, into cube maps. Each type has a height bake (ground
 * height in red, extra masks in green and blue) and a color bake that reads it. They are separate
 * passes because Windows takes several seconds to compile a shader that repeats a lot of noise.
 */

const NOISE = `
float hash(vec3 p) {
	p = fract(p * 0.1031);
	p += dot(p, p.zyx + 31.32);
	return fract((p.x + p.y) * p.z);
}

float noise(vec3 p) {
	vec3 i = floor(p);
	vec3 f = fract(p);
	f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
	vec4 near = vec4(hash(i), hash(i + vec3(1, 0, 0)), hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)));
	i.z += 1.0;
	vec4 far = vec4(hash(i), hash(i + vec3(1, 0, 0)), hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)));
	vec4 m = mix(near, far, f.z);
	return mix(mix(m.x, m.y, f.x), mix(m.z, m.w, f.x), f.y);
}

/** Always 0. Loops that count to a constant are copied out in full by the Windows shader compiler, which takes seconds. */
uniform int uLoops;

const mat3 TURN = mat3(0.0, 0.8, 0.6, -0.8, 0.36, -0.48, -0.6, -0.48, 0.64);

float fbm(vec3 p, int octaves) {
	float sum = 0.0;
	float total = 0.0;
	float weight = 1.0;
	for (int i = 0; i < octaves + uLoops; i++) {
		sum += weight * noise(p);
		total += weight;
		p = TURN * p * 2.03 + 11.7;
		weight *= 0.52;
	}
	return sum / total;
}

vec3 warp(vec3 p) {
	return vec3(fbm(p + 3.1, 4), fbm(p + 17.3, 4), fbm(p + 41.9, 4)) - 0.5;
}
`;

const BAKE = `#version 300 es
precision highp float;
precision highp int;
in vec2 vPoint;
uniform int uFace;
uniform vec3 uOffset;
uniform float uScale;
uniform samplerCube uHeightMap;
out vec4 color;

vec3 faceDirection(vec2 p) {
	if (uFace == 0) return normalize(vec3(1.0, -p.y, -p.x));
	if (uFace == 1) return normalize(vec3(-1.0, -p.y, p.x));
	if (uFace == 2) return normalize(vec3(p.x, 1.0, p.y));
	if (uFace == 3) return normalize(vec3(p.x, -1.0, -p.y));
	if (uFace == 4) return normalize(vec3(p.x, -p.y, 1.0));
	return normalize(vec3(-p.x, -p.y, -1.0));
}

/** Colors are stored as square roots, which keeps detail in the dark ones. */
vec4 stored(vec3 shown, float mask) {
	return vec4(sqrt(clamp(shown, 0.0, 1.0)), mask);
}
`;

/** Points scattered over the sphere by \`planetTypes.ts\`: a direction, and a size in w. */
const POINTS = `
uniform highp sampler2D uPoints;
uniform int uCount;

vec4 pointAt(int i) {
	return texelFetch(uPoints, ivec2(i & 63, i >> 6), 0);
}
`;

/** Bakes slopes from any height map. Ground below \`uFloor\` counts as flat, such as sea. */
export const NORMAL_BAKE = `${BAKE}
uniform float uFloor;
uniform float uBump;
uniform float uStep;

float ground(vec3 d) {
	return max(textureLod(uHeightMap, d, 0.0).r, uFloor);
}

void main() {
	vec3 d = faceDirection(vPoint);
	vec3 slope = vec3(
		ground(d + vec3(uStep, 0, 0)) - ground(d - vec3(uStep, 0, 0)),
		ground(d + vec3(0, uStep, 0)) - ground(d - vec3(0, uStep, 0)),
		ground(d + vec3(0, 0, uStep)) - ground(d - vec3(0, 0, uStep))
	) / (2.0 * uStep);
	vec3 normal = normalize(d - (slope - d * dot(slope, d)) * uBump);
	color = vec4(normal * 0.5 + 0.5, 1.0);
}`;

/** Cloud: broad shapes in red, small detail in green. */
export const CLOUD_BAKE = `${BAKE}
${NOISE}
void main() {
	vec3 d = faceDirection(vPoint);
	vec3 p = d * vec3(1.9, 3.0, 1.9) + uOffset;
	vec3 swirl = warp(p * 0.9);
	float shape = fbm(p + swirl * 3.2, 8);
	float detail = fbm(p * 3.1 + swirl * 4.0 + 50.0, 6);
	color = vec4((vec2(shape, detail) - 0.5) * 2.3 + 0.5, 0.0, 1.0);
}`;

/**
 * Cities: light in red, buildings in green and their shade in blue. The height map is the planet's
 * colors here, whose mask is where nobody can build, such as water.
 */
export const CITY_BAKE = `${BAKE}
${NOISE}
uniform float uCover;
uniform float uLand;

/** How close a place is to the middle of the nearest town, 1 being right there. Only a share of towns exist. */
float towns(vec3 p, float share) {
	vec3 cell = floor(p);
	float best = 0.0;
	for (int i = 0; i < 27 + uLoops; i++) {
		vec3 at = cell + vec3(i % 3, (i / 3) % 3, i / 9) - 1.0;
		vec3 middle = at + 0.15 + 0.7 * vec3(hash(at), hash(at + 19.7), hash(at + 47.1));
		float size = 0.2 + 0.55 * pow(hash(at + 71.3), 2.0);
		if (hash(at + 93.9) < share) best = max(best, 1.0 - length(p - middle) / size);
	}
	return best;
}

void main() {
	vec3 d = faceDirection(vPoint);
	vec3 p = d * uScale + uOffset;
	vec4 here = textureLod(uHeightMap, d, 0.0);
	float open = smoothstep(0.75, 0.95, 1.0 - here.a);
	// Ice and snow are the only ground that's this pale.
	open *= 1.0 - uLand * smoothstep(0.78, 0.86, min(here.r, here.b));
	// As blurry on larger maps, so that cities stay where they are.
	float blur = max(4.0, log2(float(textureSize(uHeightMap, 0).x) / 32.0));
	float shore = smoothstep(0.03, 0.4, textureLod(uHeightMap, d, blur).a);

	float ragged = (fbm(p * 22.0, 4) - 0.5) * 0.9;
	float where = fbm(p * 1.7 + 20.0, 4) + shore * 0.07 - abs(d.y) * 0.1;
	float lived = smoothstep(0.66 - uCover * 0.5, 0.8 - uCover * 0.5, where);
	float share = lived * (0.25 + 0.75 * uCover);
	float city = max(towns(p * 4.5, share) + ragged * 0.8, 0.0);
	city = max(city, 0.75 * max(towns(p * 12.0 + 31.0, share) + ragged, 0.0));
	city = max(city, smoothstep(0.6, 1.0, uCover) * lived * (0.5 + ragged));
	city = min(city * open, 1.0);

	// Streets run along the sides of the map, in blocks of several sizes.
	vec2 plan = vPoint * 58.0 + uOffset.xy;
	vec2 block = floor(plan * 2.0);
	vec2 edge = abs(fract(plan) - 0.5);
	float street = smoothstep(0.36, 0.5, max(edge.x, edge.y));
	float built = hash(vec3(block, uOffset.z));
	float dense = smoothstep(0.05, 0.35, city);
	float spots = step(1.0 - 0.12 - city * 0.8, hash(vec3(floor(plan * 4.5), 7.0)));
	float light = dense * (street * 0.55 + spots * 0.75) * (0.35 + city) + pow(city, 2.5) * 0.5;
	// A lamp here and there along the way between towns.
	light += open * lived * step(0.992, hash(vec3(floor(plan * 4.5), 3.0))) * 0.35;
	color = vec4(light, smoothstep(0.02, 0.3, city) * (1.0 - street * 0.45), built, 1.0);
}`;

/** Continents and seas, above 0 being land. */
export const TERRAN_HEIGHT = `${BAKE}
${NOISE}
uniform float uWater;

void main() {
	vec3 p = faceDirection(vPoint) * uScale + uOffset;
	float h = fbm(p + warp(p) * 1.5, 8) - (0.5 + (uWater - 0.5) * 0.45);
	float ridges = max(1.0 - abs(fbm(p * 2.6 + 60.0, 6) * 2.0 - 1.0) * 2.4, 0.0);
	h += ridges * ridges * smoothstep(0.0, 0.12, h) * 0.16;
	color = vec4(h, 0.0, 0.0, 1.0);
}`;

/** The mask is water. */
export const TERRAN_COLOR = `${BAKE}
${NOISE}
uniform float uIceCaps;
uniform vec3 uDeep;
uniform vec3 uShallow;
uniform vec3 uSand;
uniform vec3 uLush;
uniform vec3 uDry;
uniform vec3 uRock;
uniform vec3 uIce;

void main() {
	vec3 d = faceDirection(vPoint);
	float h = textureLod(uHeightMap, d, 0.0).r;
	vec3 p = d * uScale + uOffset;
	float detail = fbm(p * 5.0 + 80.0, 5) - 0.5;
	float latitude = abs(d.y);
	float cold = latitude + detail * 0.22 + max(h, 0.0) * 0.7;
	// Deserts sit in a band between the wet equator and the wet middle latitudes.
	float desert = smoothstep(0.12, 0.32, latitude) * (1.0 - smoothstep(0.4, 0.6, latitude));
	float wet = fbm(p * 1.3 + 130.0, 6) + detail * 0.3 - desert * 0.1;

	vec3 ground = mix(uDry, uLush, smoothstep(0.36, 0.52, wet));
	ground = mix(uSand, ground, smoothstep(0.0, 0.012, h));
	ground = mix(ground, uRock, smoothstep(0.13, 0.24, h + detail * 0.08));
	ground = mix(ground, mix(uRock, uDry, 0.4), smoothstep(0.66, 0.84, cold) * 0.6);
	ground *= 0.9 + detail * 1.2;
	vec3 sea = mix(uShallow, uDeep, smoothstep(0.0, 0.045, -h + detail * 0.03));

	float land = smoothstep(-0.001, 0.003, h);
	vec3 shown = mix(sea, ground, land);
	float iceLine = mix(1.25, 0.65, uIceCaps);
	float snow = smoothstep(iceLine, iceLine + 0.06, cold + land * 0.05);
	snow = max(snow, land * smoothstep(0.27, 0.34, h + detail * 0.06 + latitude * 0.06));
	shown = mix(shown, uIce * (0.92 + detail * 0.3), snow);
	color = stored(shown, (1.0 - land) * (1.0 - snow));
}`;

/** For gas this isn't height but what the gas flows around: eddies, with a vortex for each storm. */
export const GAS_HEIGHT = `${BAKE}
${NOISE}
${POINTS}
void main() {
	vec3 d = faceDirection(vPoint);
	// Squashed, so the gas mostly runs along the bands rather than across them.
	vec3 p = d * vec3(1.0, 3.2, 1.0) * uScale + uOffset;
	float eddies = fbm(p * 3.0, 3) + 0.5 * fbm(p * 8.0 + 30.0, 3);
	for (int i = 0; i < uCount; i++) {
		vec4 storm = pointAt(i);
		vec3 away = (d - storm.xyz) * vec3(1.0, 1.7, 1.0) / storm.w;
		eddies += 9.0 * storm.w * exp(-dot(away, away) * 0.8) * (storm.y > 0.0 ? 1.0 : -1.0);
	}
	color = vec4(eddies, 0.0, 0.0, 1.0);
}`;

/** Follows the flow back to where each bit of gas came from, then colors it by that place's band. The mask is storms. */
export const GAS_COLOR = `${BAKE}
${NOISE}
${POINTS}
uniform float uBands;
uniform float uTurbulence;
uniform vec3 uPrimary;
uniform vec3 uSecondary;
uniform vec3 uAccent;
uniform vec3 uStorm;

float eddy(vec3 d) {
	return textureLod(uHeightMap, d, 0.0).r;
}

vec3 flow(vec3 d) {
	const float e = 0.012;
	vec3 slope = vec3(
		eddy(d + vec3(e, 0, 0)) - eddy(d - vec3(e, 0, 0)),
		eddy(d + vec3(0, e, 0)) - eddy(d - vec3(0, e, 0)),
		eddy(d + vec3(0, 0, e)) - eddy(d - vec3(0, 0, e))
	) / (2.0 * e);
	return cross(d, slope);
}

void main() {
	vec3 start = faceDirection(vPoint);
	vec3 d = start;
	for (int i = 0; i < 28 + uLoops; i++) d = normalize(d - flow(d) * uTurbulence * 0.0016);

	float y = d.y + (noise(d * 5.0 + uOffset) - 0.5) * 0.02;
	float band = noise(vec3(y * uBands, 3.1, 7.7) + uOffset) * 0.7
		+ noise(vec3(y * uBands * 2.7, 9.4, 1.3) + uOffset) * 0.3;
	float streaks = fbm(vec3(d.x * 2.2, y * uBands * 5.0, d.z * 2.2) + uOffset, 5) - 0.5;
	float wisps = fbm(vec3(d.x * 6.0, y * uBands * 9.0, d.z * 6.0) + uOffset + 40.0, 4) - 0.5;

	vec3 shown = mix(uSecondary, uPrimary, smoothstep(0.36, 0.56, band + streaks * 0.22));
	shown = mix(shown, uAccent, smoothstep(0.56, 0.72, band + streaks * 0.3 + wisps * 0.12) * 0.85);
	shown *= 1.0 + streaks * 0.7 + wisps * 0.55;
	shown = mix(shown, uSecondary * (0.75 + streaks), smoothstep(0.72, 0.98, abs(y)) * 0.65);

	float calm = 0.0;
	for (int i = 0; i < uCount; i++) {
		vec4 storm = pointAt(i);
		vec3 away = (start - storm.xyz) * vec3(1.0, 1.7, 1.0) / storm.w;
		float t = length(away) * (1.0 + streaks * 0.25);
		float collar = (1.0 - smoothstep(1.05, 1.35, t)) * smoothstep(0.7, 1.0, t);
		shown = mix(shown, uAccent * (1.0 + wisps), collar * 0.6);
		float rolls = 0.5 + 0.5 * sin(t * 13.0 + atan(away.y, dot(away, vec3(storm.z, 0.0, -storm.x))) * 2.0);
		vec3 eye = uStorm * (0.8 + 0.35 * rolls + wisps * 0.6);
		shown = mix(shown, eye, (1.0 - smoothstep(0.78, 1.02, t)));
		calm = max(calm, (1.0 - smoothstep(1.2, 2.4, t)));
	}
	color = stored(shown, calm);
}`;

/** Impacts in order, so later ones cut into earlier ones. */
export const CRATER_HEIGHT = `${BAKE}
${NOISE}
${POINTS}
uniform float uRoughness;

void main() {
	vec3 d = faceDirection(vPoint);
	vec3 p = d * uScale + uOffset;
	float plains = (1.0 - smoothstep(0.46, 0.53, fbm(p * 0.9 + 20.0, 5)));
	float hills = (fbm(p * 2.0, 7) - 0.5) * uRoughness * mix(0.09, 0.02, plains);
	float wobble = (fbm(d * 9.0 + uOffset, 3) - 0.5) * 0.35;
	float h = hills;
	for (int i = 0; i < uCount; i++) {
		vec4 crater = pointAt(i);
		float t = distance(d, crater.xyz) / crater.w;
		if (t > 2.6) continue;
		t *= 1.0 + wobble;
		float depth = 0.34 * crater.w / (1.0 + crater.w * 5.0);
		float inside = 1.0 - smoothstep(0.75, 1.0, t);
		h = mix(h, hills * 0.4, inside * 0.8);
		if (t < 1.0) {
			h += depth * (max(t * t - 1.0, -0.72) + 0.4 * pow(t, 7.0));
			// Big impacts rebound into a peak in the middle.
			h += depth * 0.55 * exp(-t * t * 45.0) * smoothstep(0.12, 0.2, crater.w);
		} else h += depth * 0.4 * exp(-(t - 1.0) * 4.2);
	}
	color = vec4(h, plains, 0.0, 1.0);
}`;

/** The last few impacts are fresh and throw out bright rays. */
export const CRATER_COLOR = `${BAKE}
${NOISE}
${POINTS}
uniform int uFresh;
uniform vec3 uHighland;
uniform vec3 uPlain;
uniform vec3 uDust;

void main() {
	vec3 d = faceDirection(vPoint);
	vec4 ground = textureLod(uHeightMap, d, 0.0);
	vec3 p = d * uScale + uOffset;
	float detail = fbm(p * 7.0, 5) - 0.5;
	float broad = fbm(p * 1.7 + 70.0, 4) - 0.5;
	vec3 shown = mix(uHighland, uPlain, clamp(ground.g + detail * 0.5 * ground.g, 0.0, 1.0));
	shown *= 1.0 + detail * 0.5 + broad * 0.55 + clamp(ground.r * 4.0, -0.25, 0.3);

	float bright = 0.0;
	for (int i = uCount - uFresh; i < uCount; i++) {
		vec4 crater = pointAt(i);
		vec3 away = d - crater.xyz;
		float t = length(away) / crater.w;
		vec3 side = normalize(cross(crater.xyz, vec3(0.31, 0.8, 0.5)));
		vec2 spoke = normalize(vec2(dot(away, side), dot(away, cross(crater.xyz, side))) + 1e-5);
		float rays = smoothstep(0.5, 0.78, noise(vec3(spoke * 5.5, float(i) * 7.0)));
		rays *= (1.0 - smoothstep(1.0, 9.0, t)) * (0.6 + detail * 1.6);
		bright = max(bright, max(rays * 0.75, (1.0 - smoothstep(0.8, 1.7, t)) * 0.85));
	}
	shown = mix(shown, uDust * (1.0 + detail * 0.4), clamp(bright, 0.0, 1.0));
	color = stored(shown, 0.0);
}`;

/** Dunes with a long windward side and a short steep one. Green is how much of a crest it is, blue is bare rock. */
export const DUNE_HEIGHT = `${BAKE}
${NOISE}
uniform float uDunes;
uniform float uRockShare;

float dune(float u) {
	float s = fract(u);
	return s < 0.74 ? s / 0.74 : (1.0 - s) / 0.26;
}

void main() {
	vec3 d = faceDirection(vPoint);
	vec3 p = d * uScale + uOffset;
	vec3 bend = warp(p * 0.9);
	float broad = fbm(p * 0.9 + bend + 25.0, 5);
	float rock = smoothstep(0.0, 0.035, broad - mix(0.75, 0.42, uRockShare));
	vec3 q = d + bend * 0.28;
	float big = dune(dot(q, vec3(0.34, 0.9, 0.27)) * uDunes + broad * 1.2 + noise(p * 7.0) * 0.9);
	float small = dune(dot(q, vec3(-0.2, 0.85, 0.48)) * uDunes * 2.6 + noise(p * 5.0) * 1.6);
	float sand = mix(0.06, 1.0, smoothstep(0.43, 0.62, fbm(p * 1.7 + 90.0, 5)));
	float crest = big * 0.78 + small * 0.22;
	float h = broad * 0.22 + crest * sand * (1.0 - rock) * 0.042;
	h += rock * (0.03 + 0.14 * abs(fbm(p * 3.5, 6) * 2.0 - 1.0));
	color = vec4(h, mix(0.5, crest, sand), rock, 1.0);
}`;

export const DUNE_COLOR = `${BAKE}
${NOISE}
uniform vec3 uPrimary;
uniform vec3 uSecondary;
uniform vec3 uCrest;
uniform vec3 uRock;

void main() {
	vec3 d = faceDirection(vPoint);
	vec4 ground = textureLod(uHeightMap, d, 0.0);
	vec3 p = d * uScale + uOffset;
	float broad = fbm(p * 1.1 + 12.0, 5);
	float detail = fbm(p * 8.0, 4) - 0.5;
	vec3 sand = mix(uSecondary, uPrimary, smoothstep(0.38, 0.6, broad + detail * 0.15));
	sand *= mix(0.74, 1.12, ground.g) * (1.0 + detail * 0.35);
	sand = mix(sand, uCrest, smoothstep(0.7, 1.0, ground.g) * 0.5);
	// Layers show in the rock where it has worn away.
	float layers = 0.5 + 0.5 * sin(ground.r * 260.0 + detail * 5.0);
	vec3 rock = uRock * (0.75 + 0.45 * layers + detail * 0.8);
	color = stored(mix(sand, rock, ground.b), 0.0);
}`;

/** Plates of crust around scattered points, with gaps between. Green is the gaps, blue is molten lakes. */
export const LAVA_HEIGHT = `${BAKE}
${NOISE}
${POINTS}
uniform float uMolten;

void main() {
	vec3 d = faceDirection(vPoint);
	vec3 p = d * uScale + uOffset;
	vec3 bent = normalize(d + warp(p * 2.2) * 0.42);
	vec2 plate = vec2(9.0);
	vec2 chip = vec2(9.0);
	for (int i = 0; i < uCount; i++) {
		float away = distance(bent, pointAt(i).xyz);
		// The first few points make the big plates and all of them the small chips.
		if (i < uCount / 7) plate = away < plate.x ? vec2(away, plate.x) : vec2(plate.x, min(plate.y, away));
		chip = away < chip.x ? vec2(away, chip.x) : vec2(chip.x, min(chip.y, away));
	}
	float heat = fbm(p * 1.1 + 33.0, 4);
	float big = plate.y - plate.x;
	float little = chip.y - chip.x;
	float gaps = (1.0 - smoothstep(0.0, 0.02 + 0.05 * heat, big));
	gaps = max(gaps, (1.0 - smoothstep(0.0, 0.035, little)) * smoothstep(0.42, 0.62, heat) * 0.8);
	float lake = smoothstep(0.0, 0.04, heat - mix(0.8, 0.5, uMolten));
	float rough = fbm(p * 5.0 + 8.0, 6);
	float h = min(big, 0.14) * 0.35 + min(little, 0.06) * 0.35 + rough * 0.09;
	color = vec4(mix(h, 0.03, max(lake, gaps * 0.8)), gaps, lake, 1.0);
}`;

/** The mask is how hot it glows. */
export const LAVA_COLOR = `${BAKE}
${NOISE}
uniform vec3 uCrust;
uniform vec3 uAsh;

void main() {
	vec3 d = faceDirection(vPoint);
	vec4 ground = textureLod(uHeightMap, d, 0.0);
	vec3 p = d * uScale + uOffset;
	float broad = fbm(p * 1.5 + 55.0, 5);
	float detail = fbm(p * 7.0 + 5.0, 5) - 0.5;
	float skin = fbm(p * 6.0 + fbm(p * 4.0, 3) * 2.0 + 70.0, 4);
	vec3 shown = mix(uCrust, uAsh, smoothstep(0.42, 0.62, broad + detail * 0.3)) * (1.0 + detail * 1.3);
	float lake = ground.b * mix(0.3, 1.0, smoothstep(0.36, 0.6, skin));
	float glow = max(ground.g * (0.75 + detail), lake * 0.9);
	color = stored(shown * (1.0 - glow * 0.8), clamp(glow, 0.0, 1.0));
}`;

/** Smooth ice with long cracks, each along part of a great circle. Green is the cracks, blue is broken ground. */
export const ICE_HEIGHT = `${BAKE}
${NOISE}
${POINTS}
void main() {
	vec3 d = faceDirection(vPoint);
	vec3 p = d * uScale + uOffset;
	vec3 bent = normalize(d + warp(p * 1.4) * 0.3);
	float cracks = 0.0;
	float ridges = 0.0;
	for (int i = 0; i < uCount; i++) {
		vec4 circle = pointAt(i);
		float off = abs(dot(bent, circle.xyz)) / circle.w;
		if (off > 3.0) continue;
		vec3 middle = normalize(cross(circle.xyz, pointAt((i * 7 + 3) % uCount).xyz));
		float extent = smoothstep(-0.25, 0.35, dot(d, middle));
		cracks = max(cracks, (1.0 - smoothstep(0.15, 1.0, off)) * extent);
		ridges = max(ridges, exp(-(off - 1.4) * (off - 1.4) * 4.0) * extent * circle.w);
	}
	float broken = smoothstep(0.54, 0.64, fbm(p * 1.5 + 44.0, 5));
	float lumps = fbm(p * 9.0, 4);
	float h = fbm(p * 1.2, 5) * 0.1 + ridges * 0.6 - cracks * 0.006 + broken * lumps * 0.05;
	color = vec4(h, cracks, broken, 1.0);
}`;

/** The mask is how shiny it is. */
export const ICE_COLOR = `${BAKE}
${NOISE}
uniform vec3 uPrimary;
uniform vec3 uSecondary;
uniform vec3 uCrack;

void main() {
	vec3 d = faceDirection(vPoint);
	vec4 ground = textureLod(uHeightMap, d, 0.0);
	vec3 p = d * uScale + uOffset;
	float broad = fbm(p * 1.3 + 15.0, 6);
	float detail = fbm(p * 8.0 + 3.0, 5) - 0.5;
	vec3 shown = mix(uSecondary, uPrimary, smoothstep(0.36, 0.6, broad + detail * 0.2));
	shown = mix(shown, mix(uCrack, uPrimary, 0.55), ground.b * 0.6);
	shown *= 1.0 + detail * 0.35;
	float crack = ground.g * (0.65 + detail * 0.9);
	shown = mix(shown, uCrack, clamp(crack, 0.0, 0.9));
	shown = mix(shown, uPrimary * 1.1, smoothstep(0.78, 0.95, abs(d.y) + detail * 0.2) * 0.7);
	color = stored(shown, (1.0 - crack) * (1.0 - ground.b) * 0.35);
}`;

/** Plasma: grains in red, bright threads in green, wide hot and cool areas in blue. */
export const STAR_BAKE = `${BAKE}
${NOISE}
void main() {
	vec3 p = faceDirection(vPoint) * uScale + uOffset;
	vec3 bend = warp(p * 1.6);
	float grains = fbm(p * 5.0 + bend * 2.5, 5);
	float threads = 1.0 - abs(fbm(p * 2.4 + bend * 3.0 + 20.0, 5) * 2.0 - 1.0);
	float areas = fbm(p * 1.1 + bend * 1.2 + 60.0, 4);
	color = vec4((grains - 0.5) * 2.4 + 0.5, pow(threads, 5.0), (areas - 0.5) * 2.6 + 0.5, 1.0);
}`;
