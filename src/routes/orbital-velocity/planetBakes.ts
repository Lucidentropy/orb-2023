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
uniform int uCyclones;
uniform float uBelts;

void main() {
	vec3 d = faceDirection(vPoint);
	float storm = 0.0;
	// Each spiral storm winds the clouds around its middle, the other way south of the equator.
	for (int i = 0; i < uCyclones; i++) {
		vec3 at = vec3(float(i) * 7.3) + uOffset;
		float around = hash(at) * 6.2832;
		float up = (0.18 + 0.4 * hash(at + 3.1)) * (hash(at + 5.7) < 0.5 ? -1.0 : 1.0);
		vec3 middle = vec3(cos(around) * sqrt(1.0 - up * up), up, sin(around) * sqrt(1.0 - up * up));
		float size = 0.16 + 0.2 * hash(at + 9.2);
		vec3 from = d - middle;
		float t = length(from) / size;
		if (t > 1.0) continue;
		float wind = (1.0 - t) * (1.0 - t) * 4.5 * sign(up);
		vec3 turned = d * cos(wind) + cross(middle, d) * sin(wind) + middle * dot(middle, d) * (1.0 - cos(wind));
		float angle = atan(dot(from, cross(middle, vec3(0.0, 1.0, 0.0))), from.y);
		float arms = 0.5 + 0.5 * sin(angle * 2.0 * sign(up) + log(t + 0.03) * 5.0);
		storm += (1.0 - t) * (0.1 + 0.28 * arms) * smoothstep(0.05, 0.11, t) - 0.6 * (1.0 - smoothstep(0.03, 0.08, t));
		d = normalize(mix(d, turned, smoothstep(1.0, 0.7, t)));
	}
	vec3 p = d * vec3(1.9, 3.0, 1.9) + uOffset;
	vec3 swirl = warp(p * 0.9);
	float shape = fbm(p + swirl * 3.2, 8) + storm;
	// Two sizes of detail, so the edges of a cloud bank are broken up as well as its outline.
	float detail = fbm(p * 3.1 + swirl * 4.0 + 50.0, 6) * 0.55 + fbm(p * 8.5 + swirl * 6.0 + 90.0, 6) * 0.45;
	// Cloud along the equator and the middle latitudes, with clearer sky between and at the poles.
	float latitude = asin(clamp(d.y + (swirl.x - 0.5) * 0.12, -1.0, 1.0));
	shape += uBelts * 0.16 * cos(latitude * 6.0);
	// Thin cloud higher up, drawn out along the wind.
	float high = fbm(vec3(d.x * 2.4, d.y * 9.0, d.z * 2.4) + swirl * 1.5 + uOffset + 300.0, 5);
	color = vec4((vec3(shape, detail, high) - 0.5) * 2.3 + 0.5, 1.0);
}`;

/**
 * Cities: light in red, buildings in green and their shade in blue. The height map is the planet's
 * colors here, whose mask is where nobody can build, such as water.
 */
export const CITY_BAKE = `${BAKE}
${NOISE}
uniform float uCover;
uniform float uLand;

/** The middle of the nearest town, and in w how close a place is to it, 1 being right there. Only a share of towns exist. */
vec4 town(vec3 p, float share) {
	vec3 cell = floor(p);
	vec4 best = vec4(0.0);
	for (int i = 0; i < 27 + uLoops; i++) {
		vec3 at = cell + vec3(i % 3, (i / 3) % 3, i / 9) - 1.0;
		vec3 middle = at + 0.15 + 0.7 * vec3(hash(at), hash(at + 19.7), hash(at + 47.1));
		float size = 0.2 + 0.55 * pow(hash(at + 71.3), 2.0);
		float near = 1.0 - length(p - middle) / size;
		if (hash(at + 93.9) < share && near > best.w) best = vec4(middle, near);
	}
	return best;
}

/** Where a place is on the street plan of the town that's straight below \`up\`. Each town's is turned its own way. */
vec2 planOf(vec3 d, vec3 up) {
	vec3 across = normalize(cross(up, vec3(hash(up * 7.0), hash(up * 7.0 + 5.3), hash(up * 7.0 + 9.1)) - 0.5));
	return vec2(dot(d, across), dot(d, cross(up, across))) * 58.0;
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
	vec4 big = town(p * 4.5, share);
	vec4 little = town(p * 12.0 + 31.0, share);
	float city = max(big.w + ragged * 0.8, 0.0);
	city = max(city, 0.75 * max(little.w + ragged, 0.0));
	city = max(city, smoothstep(0.6, 1.0, uCover) * lived * (0.5 + ragged));
	city = min(city * open, 1.0);

	// Out in the country the plan turns with the land instead.
	vec3 up = normalize(floor(d * 3.0) + 0.5);
	if (big.w > 0.0 && big.w >= little.w * 0.75) up = normalize(big.xyz / 4.5 - uOffset);
	else if (little.w > 0.0) up = normalize((little.xyz - 31.0) / 12.0 - uOffset);
	vec2 plan = planOf(d, up) + uOffset.xy;
	vec2 edge = abs(fract(plan) - 0.5);
	vec2 inner = abs(fract(plan * 3.0) - 0.5);
	float avenue = smoothstep(0.38, 0.5, max(edge.x, edge.y));
	float lane = smoothstep(0.3, 0.5, max(inner.x, inner.y));
	float built = hash(vec3(floor(plan * 3.0), uOffset.z));
	float dense = smoothstep(0.05, 0.35, city);
	float middle = smoothstep(0.45, 0.9, city);
	float lots = step(1.0 - 0.12 - city * 0.8, hash(vec3(floor(plan * 6.0), 7.0)));
	float light = dense * (avenue * 0.6 + lane * middle * 0.35 + lots * 0.7) * (0.35 + city);
	light += pow(city, 2.5) * 0.5;

	// Roads wind through the lived-in country, with lamps and a village here and there along them.
	float way = abs(fbm(p * 5.0 + 70.0, 3) - 0.5);
	float road = (1.0 - smoothstep(0.0015, 0.006, way)) * open * smoothstep(0.0, 0.5, lived);
	vec3 plot = floor(d * 260.0);
	light += road * (0.1 + 0.3 * step(0.6, hash(plot + 3.0))) * (1.0 - dense);
	light += road * step(0.93, hash(floor(d * 90.0) + 11.0)) * 0.5;
	light += open * lived * step(0.992, hash(plot + 23.0)) * 0.35;

	// The edge of town is scattered blocks, and only the middle is built all over.
	float blocks = mix(step(0.5, built + city * 1.5), 1.0, middle);
	float buildings = smoothstep(0.02, 0.3, city) * (1.0 - avenue * 0.45) * mix(blocks, 1.0, 0.35);
	color = vec4(light, max(buildings, road * 0.2), built, 1.0);
}`;

/** Continents and seas, above 0 being land. */
export const TERRAN_HEIGHT = `${BAKE}
${NOISE}
uniform float uWater;
uniform float uRanges;

void main() {
	vec3 p = faceDirection(vPoint) * uScale + uOffset;
	float h = fbm(p + warp(p) * 1.5, 8) - (0.5 + (uWater - 0.5) * 0.45);
	// All the way up, the sea covers the last peaks too.
	h -= smoothstep(0.9, 1.0, uWater) * 0.35;
	float ridges = max(1.0 - abs(fbm(p * 2.6 + 60.0, 6) * 2.0 - 1.0) * 2.4, 0.0);
	h += ridges * ridges * smoothstep(0.0, 0.12, h) * 0.16;
	if (uRanges > 0.0) {
		// Long chains follow winding lines, on land and as island arcs just off it.
		float line = 1.0 - abs(fbm(p * 0.7 + warp(p * 0.5 + 21.0) * 1.2 + 200.0, 4) * 2.0 - 1.0);
		float chain = smoothstep(0.84, 0.99, line) * smoothstep(0.38, 0.58, fbm(p * 0.6 + 300.0, 3));
		h += chain * (0.5 + ridges) * uRanges * 0.2 * smoothstep(-0.035, 0.04, h);
	}
	color = vec4(h, 0.0, 0.0, 1.0);
}`;

/** The mask is water. */
export const TERRAN_COLOR = `${BAKE}
${NOISE}
uniform float uIceCaps;
uniform float uSnow;
uniform float uRivers;
uniform float uTundra;
uniform float uCoasts;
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
	float bare = mix(0.66, 0.4, uTundra);
	ground = mix(ground, mix(uRock, uDry, 0.4), smoothstep(bare, bare + 0.18, cold) * mix(0.6, 0.95, uTundra));
	ground *= 0.9 + detail * 1.2;
	vec3 sea = mix(uShallow, uDeep, smoothstep(0.0, 0.045, -h + detail * 0.03));
	if (uCoasts > 0.0) {
		// Where the sea runs up against land: pale water over the shelf in bands that follow the shore,
		// silt where it's shallowest, and a broken line of surf.
		float depth = -h;
		float lay = fbm(p * 9.0 + 210.0, 4);
		float shelf = 1.0 - smoothstep(0.0, 0.035, depth + (lay - 0.5) * 0.02);
		float bands = 0.5 + 0.5 * sin(depth * 700.0 + lay * 9.0);
		sea = mix(sea, mix(uShallow, uSand, 0.3) * 1.2, shelf * (0.3 + 0.3 * bands) * uCoasts);
		float silt = (1.0 - smoothstep(0.0, 0.012, depth)) * smoothstep(0.45, 0.6, lay);
		sea = mix(sea, mix(uSand, uShallow, 0.45), silt * 0.6 * uCoasts);
		float off = (depth - 0.002) / 0.0018;
		float surf = exp(-off * off) * smoothstep(0.35, 0.55, fbm(p * 22.0 + 33.0, 3));
		sea = mix(sea, vec3(0.9, 0.95, 0.95), surf * 0.55 * uCoasts);
	}

	float land = smoothstep(-0.001, 0.003, h);
	vec3 shown = mix(sea, ground, land);
	float fresh = 0.0;
	if (uRivers > 0.0) {
		// Rivers wind across the low ground and thin out uphill, and lakes fill some of the hollows.
		float way = abs(fbm(p * 2.2 + warp(p * 1.3 + 9.0) * 0.9 + 500.0, 4) - 0.5);
		float width = (0.004 + 0.009 * uRivers) * (1.0 - smoothstep(0.02, 0.2, h));
		float river = (1.0 - smoothstep(width * 0.5, width, way)) * smoothstep(0.4, 0.5, wet);
		float lake = smoothstep(0.0, 0.008, fbm(p * 3.0 + 700.0, 4) - mix(0.8, 0.66, uRivers));
		fresh = max(river, lake * (1.0 - smoothstep(0.05, 0.11, h))) * land;
		shown = mix(shown, mix(uShallow, uDeep, 0.3), fresh);
	}
	float iceLine = mix(1.25, 0.65, uIceCaps);
	float snow = smoothstep(iceLine, iceLine + 0.06, cold + land * 0.05);
	float height = h + detail * 0.06 + latitude * (0.06 + 0.16 * uSnow);
	float snowLine = mix(0.27, 0.19, uSnow);
	snow = max(snow, land * smoothstep(snowLine, snowLine + 0.07, height));
	shown = mix(shown, uIce * (0.92 + detail * 0.3), snow);
	color = stored(shown, max(1.0 - land, fresh) * (1.0 - snow));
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
uniform float uPolar;
uniform float uGasHaze;
uniform float uStreaks;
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
	if (uGasHaze > 0.0) {
		// Under a high haze only a soft shading from equator to pole and the faintest bands are left.
		vec3 hazy = mix(uPrimary, uSecondary, smoothstep(0.1, 0.95, abs(y)) * 0.7 + (band - 0.5) * 0.25);
		shown = mix(shown, hazy * (1.0 + streaks * 0.12), uGasHaze);
	}
	if (uStreaks > 0.0) {
		float high = fbm(vec3(d.x * 3.0, y * 46.0, d.z * 3.0) + uOffset + 90.0, 4);
		float belt = smoothstep(0.5, 0.75, noise(vec3(y * 7.0, 4.4, 2.2) + uOffset));
		float cirrus = smoothstep(0.62, 0.78, high + (uStreaks - 0.5) * 0.12) * belt * step(0.001, uStreaks);
		shown = mix(shown, mix(uAccent, vec3(1.0), 0.7), cirrus * 0.85);
	}

	float calm = 0.0;
	if (uPolar > 0.0) {
		float off = length(start.xz);
		float around = atan(start.z, start.x) + (start.y > 0.0 ? 0.0 : 0.5);
		// The edge of a hexagon is this far from its middle all the way around.
		float six = off * cos(mod(around, 1.0472) - 0.5236) + streaks * 0.012;
		float within = 1.0 - smoothstep(0.4, 0.43, six);
		vec3 pole = mix(uSecondary * 0.55, uStorm, 0.35);
		pole *= 1.0 + streaks * 0.8 + 0.12 * sin(six * 70.0 + around * 2.0);
		pole = mix(pole, uStorm * 0.5, 1.0 - smoothstep(0.03, 0.09, off));
		shown = mix(shown, pole, within * uPolar * 0.85);
		shown = mix(shown, uAccent * 1.1, exp(-pow((six - 0.42) / 0.022, 2.0)) * uPolar * 0.7);
		// Calm, so the bands sliding past each other don't smear it.
		calm = (1.0 - smoothstep(0.46, 0.52, six)) * step(0.001, uPolar);
	}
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
uniform float uSmooth;
uniform float uBasin;

void main() {
	vec3 d = faceDirection(vPoint);
	vec3 p = d * uScale + uOffset;
	float plains = (1.0 - smoothstep(0.46, 0.53, fbm(p * 0.9 + 20.0, 5)));
	float hills = (fbm(p * 2.0, 7) - 0.5) * uRoughness * mix(0.09, 0.02, plains);
	float wobble = (fbm(d * 9.0 + uOffset, 3) - 0.5) * 0.35;
	float h = hills;
	if (uBasin > 0.0) {
		// One giant impact: a level bed with rings of mountains around it, which later craters mark.
		vec3 middle = vec3(hash(uOffset) - 0.5, (hash(uOffset + 1.7) - 0.5) * 0.6, hash(uOffset + 4.1) - 0.5);
		float t = distance(d, normalize(middle + 0.001)) / (0.25 + 0.75 * uBasin) * (1.0 + wobble * 0.3);
		float bed = 1.0 - smoothstep(0.42, 0.5, t);
		h = mix(h, hills * 0.2 - 0.03, bed) - 0.012 * (1.0 - smoothstep(0.5, 1.0, t));
		plains = max(plains, bed);
		float rings = exp(-pow((t - 0.5) / 0.035, 2.0)) + 0.8 * exp(-pow((t - 0.75) / 0.04, 2.0));
		h += (rings + 0.6 * exp(-pow((t - 1.0) / 0.05, 2.0))) * 0.035 * (0.8 + wobble);
	}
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
	if (uSmooth > 0.0) {
		// Young ground that has flowed over its craters and set level.
		float level = mix(0.72, 0.36, uSmooth);
		float fresh = smoothstep(level, level + 0.03, fbm(p * 0.6 + 310.0, 5));
		h = mix(h, (fbm(p * 4.0 + 7.0, 3) - 0.5) * 0.006 - 0.012, fresh);
		plains = max(plains, fresh);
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
uniform float uMetal;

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
	// Dust dulls it, so it shines in patches.
	color = stored(shown, uMetal * clamp(0.7 + detail * 1.4 + broad * 0.8, 0.0, 1.0));
}`;

/** Dunes with a long windward side and a short steep one. Green is how much of a crest it is, blue is bare rock. */
export const DUNE_HEIGHT = `${BAKE}
${NOISE}
${POINTS}
uniform float uDunes;
uniform float uRockShare;
uniform float uCanyons;
uniform float uFlats;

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
	float rift = 0.0;
	if (uCanyons > 0.0) {
		float way = abs(fbm(p * 0.8 + bend * 0.6 + 140.0, 4) - 0.5);
		rift = (1.0 - smoothstep(0.0, 0.02, way)) * smoothstep(0.48, 0.58, fbm(p * 0.5 + 210.0, 3));
		h -= rift * uCanyons * 0.07;
	}
	float salt = 0.0;
	if (uFlats > 0.0) {
		// A dried sea: level salt, cracked into plates, with the old shorelines left around it.
		float basin = fbm(p * 0.6 + bend * 0.5 + 400.0, 4);
		float level = mix(0.78, 0.42, uFlats);
		float flat_ = smoothstep(level, level + 0.012, basin) * (1.0 - rock);
		vec3 c = p * 24.0;
		vec2 nearest = vec2(9.0);
		for (int i = 0; i < 27 + uLoops; i++) {
			vec3 at = floor(c) + vec3(i % 3, (i / 3) % 3, i / 9) - 1.0;
			float away = distance(c, at + vec3(hash(at), hash(at + 19.7), hash(at + 47.1)));
			nearest = away < nearest.x ? vec2(away, nearest.x) : vec2(nearest.x, min(nearest.y, away));
		}
		float plate = smoothstep(0.0, 0.07, nearest.y - nearest.x);
		h = mix(h, broad * 0.22 - 0.012 + plate * 0.003, flat_);
		float shores = smoothstep(level - 0.06, level, basin) * (0.5 + 0.5 * sin(basin * 260.0));
		salt = max(flat_ * mix(0.55, 1.0, plate), shores * 0.3 * (1.0 - rock));
		rock *= 1.0 - flat_;
	}
	// Craters, and after them volcanoes, which have a size below 0.
	for (int i = 0; i < uCount; i++) {
		vec4 mark = pointAt(i);
		float size = abs(mark.w);
		float t = distance(d, mark.xyz) / size;
		if (t > 2.6) continue;
		if (mark.w < 0.0) {
			float cone = pow(max(1.0 - t, 0.0), 1.6);
			h += size * (0.3 * cone - 0.14 * exp(-t * t * 90.0));
			rock = max(rock, smoothstep(0.1, 0.5, cone) * 0.8);
			continue;
		}
		float depth = size / (1.0 + size * 5.0);
		if (t < 1.0) h += depth * (max(t * t - 1.0, -0.72) + 0.4 * pow(t, 7.0));
		else h += depth * 0.4 * exp(-(t - 1.0) * 4.2);
	}
	color = vec4(h, mix(0.5, crest, sand), max(rock, rift * 0.8), salt);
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
	vec3 salt = mix(uCrest, vec3(1.0), 0.55) * (0.92 + detail * 0.3);
	color = stored(mix(mix(sand, rock, ground.b), salt, ground.a), 0.0);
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
	float rough = fbm(p * 5.0 + 8.0, 6);
	float big = plate.y - plate.x;
	float little = chip.y - chip.x;
	float gaps = 1.0 - smoothstep(0.0, 0.012 + 0.03 * heat, big);
	gaps = max(gaps, (1.0 - smoothstep(0.0, 0.016, little)) * smoothstep(0.42, 0.62, heat) * 0.8);
	// Magma fills the low ground, and the land climbs away from its shores.
	float low = heat + (rough - 0.5) * 0.14 - mix(0.8, 0.55, uMolten);
	float shore = smoothstep(0.0, 0.008, low);
	float rise = smoothstep(0.0, 0.35, -low);
	float peaks = 1.0 - abs(fbm(p * 2.6 + 91.0, 5) * 2.0 - 1.0);
	float h = 0.05 + rise * (0.1 + 0.22 * peaks * peaks) + rough * 0.09;
	h += min(big, 0.14) * 0.3 + min(little, 0.06) * 0.3;
	// Blue is how deep the magma is, 0 at the shore.
	color = vec4(mix(h, 0.03, max(shore, gaps * 0.8)), gaps, smoothstep(0.0, 0.1, low), 1.0);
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
	// Higher ground is paler with ash.
	float ashen = smoothstep(0.42, 0.62, broad + detail * 0.3 + ground.r * 0.5 - 0.1);
	vec3 shown = mix(uCrust, uAsh, ashen) * (1.0 + detail * 1.3);
	// A dark skin floats on the magma, broken by bright cracks and gone where it's deepest.
	float cracks = 1.0 - smoothstep(0.0, 0.07, abs(skin - 0.5));
	float bare = smoothstep(0.35, 0.9, ground.b + (skin - 0.5) * 0.6);
	float lake = smoothstep(0.0, 0.06, ground.b) * mix(0.12, 1.0, max(cracks, bare));
	// Channels are hottest down the middle.
	float glow = max(pow(ground.g, 1.5) * (0.8 + detail), lake);
	color = stored(shown * (1.0 - glow * 0.8), clamp(glow, 0.0, 1.0));
}`;

/** Smooth ice with long cracks, each along part of a great circle. Green is the cracks, blue is broken ground. */
export const ICE_HEIGHT = `${BAKE}
${NOISE}
${POINTS}
uniform float uStripes;
uniform float uChaos;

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
	if (uStripes > 0.0) {
		// A handful of long fractures side by side near the south pole, each its own length and width, and some missing.
		float wander = (fbm(p * 2.0 + 61.0, 3) - 0.5) * 2.8 + (fbm(p * 7.0 + 23.0, 3) - 0.5) * 0.5;
		float across = bent.x * 9.0 + wander;
		vec3 own = fract(sin((floor(across) + uOffset.x) * vec3(12.9898, 78.233, 37.719)) * 43758.5453);
		float reach = 0.16 + 0.28 * own.z;
		float taper = 1.0 - smoothstep(reach * 0.3, reach, abs(bent.z - (own.y - 0.5) * 0.25));
		float off = abs(fract(across) - 0.5 - (own.x - 0.5) * 0.5);
		float stripe = (1.0 - smoothstep(0.0, (0.03 + 0.07 * own.y) * taper + 0.001, off)) * taper;
		stripe *= (1.0 - smoothstep(0.2, 0.32, abs(bent.x))) * step(0.3, own.x);
		cracks = max(cracks, stripe * step(d.y, 0.0) * uStripes);
	}
	float jumble = mix(0.54, 0.36, uChaos);
	float broken = smoothstep(jumble, jumble + 0.1, fbm(p * 1.5 + 44.0, 5));
	float lumps = fbm(p * 9.0, 4);
	float h = fbm(p * 1.2, 5) * 0.1 + ridges * 0.6 - cracks * 0.006;
	h += broken * lumps * (0.05 + 0.09 * uChaos);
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
