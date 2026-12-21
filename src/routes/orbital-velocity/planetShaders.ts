import { SHADE_GLSL, SUN_GLSL } from './view';

export const QUAD_VERTEX = `#version 300 es
out vec2 vPoint;
void main() {
	vPoint = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.0 - 1.0;
	gl_Position = vec4(vPoint, 0.0, 1.0);
}`;

const VIEW = `
/** Columns are the planet's right, its spin axis and its front, as seen by the viewer. */
uniform mat3 uBasis;
/** From the middle to the edge of the drawn square, in planet radii. */
uniform float uReach;
/** One pixel, in planet radii. */
uniform float uPixel;

${SUN_GLSL}
${SHADE_GLSL}

vec3 turn(vec3 p, float angle) {
	float c = cos(angle);
	float s = sin(angle);
	return vec3(c * p.x - s * p.z, p.y, s * p.x + c * p.z);
}
`;

const CLOUDS = `
uniform samplerCube uCloudMap;
/** Turn of the cloud shapes, then of their detail, so the clouds slowly change. */
uniform vec2 uCloudTurn;
uniform float uCover;

float cloudsAt(vec3 normal) {
	vec3 p = normal * uBasis;
	float shape = texture(uCloudMap, turn(p, uCloudTurn.x)).r;
	float detail = texture(uCloudMap, turn(p, uCloudTurn.y)).g;
	float edge = mix(0.8, 0.1, uCover);
	return smoothstep(edge, edge + 0.42, shape * 0.68 + detail * 0.32);
}
`;

const RINGS = `
/** Inner and outer edge in planet radii, both 0 for no rings. */
uniform vec2 uRing;
/** Where the widest gap is, 0 at the inner edge and 1 at the outer. */
uniform float uRingGap;
uniform float uRingGapWidth;
uniform float uRinglets;
/** Square to the rings. */
uniform vec3 uRingAxis;
uniform float uRingSeed;
uniform float uRingOpacity;
/** In the rings' plane, square to their axis. */
uniform vec3 uRingSide;
uniform float uRingSoftness;
uniform float uRingContrast;
uniform float uRingGaps;
uniform float uRingClumps;
uniform float uRingWaves;
uniform float uRingArms;
/** How far into the hour it is, 0 to 1, or 0 to -1 for rings that turn the other way. */
uniform float uRingHour;

float ringHash(float x) {
	return fract(sin(x * 127.1 + uRingSeed) * 43758.5453);
}

float ringNoise(float x) {
	float i = floor(x);
	float f = fract(x);
	return mix(ringHash(i), ringHash(i + 1.0), f * f * (3.0 - 2.0 * f));
}

/** Fine ringlets fade out as \`blur\`, the size of a pixel across the rings, gets too big for them. */
float ringlets(float at, float count, float blur) {
	return mix(0.5, ringNoise(at * count), 1.0 - smoothstep(0.25, 0.8, blur * count));
}

/** Turns around the rings of a point in their plane, from -0.5 to 0.5. */
float ringAround(vec3 spot) {
	return atan(dot(spot, cross(uRingAxis, uRingSide)), dot(spot, uRingSide)) / 6.2831853;
}

/** Smooth patches, \`count\` of them all the way around, without a seam. */
float ringPatches(float at, float around, float count) {
	float lane = floor(at) * 57.0 + 300.0;
	float place = fract(around) * count;
	vec2 cells = vec2(floor(place), mod(floor(place) + 1.0, count));
	vec2 f = vec2(fract(at), fract(place));
	f = f * f * (3.0 - 2.0 * f);
	vec2 low = vec2(ringHash(lane + cells.x), ringHash(lane + cells.y));
	vec2 high = vec2(ringHash(lane + 57.0 + cells.x), ringHash(lane + 57.0 + cells.y));
	vec2 mixed = mix(low, high, f.x);
	return mix(mixed.x, mixed.y, f.y);
}

/** How much there is at a point in the rings' plane, before their opacity. */
float ringPattern(vec3 spot, float blur) {
	float at = (length(spot) - uRing.x) / (uRing.y - uRing.x);
	if (at <= 0.0 || at >= 1.0) return 0.0;
	float soft = clamp(blur, 0.006, 0.08);

	float bands = 0.3 + 0.9 * ringlets(at, uRinglets, blur);
	bands *= 0.55 + 0.9 * ringlets(at, uRinglets * 3.83, blur);
	bands *= 0.7 + 0.6 * ringlets(at, uRinglets * 15.0, blur);
	bands *= mix(0.3, 1.0, smoothstep(0.02, 0.28, at));
	float edge = 0.05 + blur * uRinglets * 2.0;
	float hoops = smoothstep(0.56 - edge, 0.56 + edge, ringNoise(at * uRinglets * 2.0 + 70.0));
	hoops *= 0.45 + 0.75 * ringlets(at, uRinglets * 2.0, blur);
	float density = uRingContrast < 0.5
		? mix(0.6, bands, uRingContrast * 2.0)
		: mix(bands, hoops, uRingContrast * 2.0 - 1.0);

	float gap = uRingGapWidth * 0.5;
	if (gap > 0.0) density *= mix(0.06, 1.0, smoothstep(gap, gap + soft * 2.0, abs(at - uRingGap)));
	for (float i = 0.0; i < 8.0; i++) {
		if (i >= uRingGaps) break;
		float middle = (i + 0.5 + (ringHash(i + 500.0) - 0.5) * 0.8) / uRingGaps;
		float wide = mix(0.003, 0.014, ringHash(i + 520.0));
		float shown = 0.9 * clamp(wide * 3.0 / max(blur, 0.0001), 0.0, 1.0);
		density *= 1.0 - shown * (1.0 - smoothstep(wide, wide + soft, abs(at - middle)));
	}

	if (uRingClumps + uRingWaves > 0.0) {
		float around = ringAround(spot) - uRingHour * 14.0;
		float patches = ringPatches(at * uRinglets * 0.7, around, 9.0) * 0.7;
		patches += ringPatches(at * uRinglets * 2.0, around, 31.0) * 0.3;
		float least = uRingClumps * 0.62;
		float left = smoothstep(least - 0.16, least + 0.1, patches);
		density *= mix(1.0, left, min(uRingClumps * 2.0, 1.0));
		float arms = 0.5 + 0.5 * cos(6.2831853 * (around * uRingArms + at * 1.3) + patches * 1.2);
		density *= mix(1.0, 0.03 + 1.4 * arms * arms * arms, uRingWaves);
	}

	float fade = soft * 3.0 + uRingSoftness * 0.45;
	density *= smoothstep(0.0, fade, at) * (1.0 - smoothstep(1.0 - fade, 1.0, at));
	return clamp(density, 0.0, 1.0);
}

float ringDensity(vec3 spot, float blur) {
	if (uRing.y <= uRing.x) return 0.0;
	return ringPattern(spot, blur) * uRingOpacity;
}
`;

/** The ground, or the cloud tops of a gas planet. */
export const SURFACE_FRAGMENT = `#version 300 es
precision highp float;
in vec2 vPoint;
uniform float uTurn;
uniform float uCloudShadow;
uniform samplerCube uColorMap;
uniform samplerCube uNormalMap;
uniform samplerCube uCityMap;
/** How much buildings show, and the color of their lights, both 0 without any. */
uniform float uBuildings;
uniform vec3 uCityLight;
/** How much the color map's mask shines in sunlight, and the color it glows in the dark. */
uniform float uGlint;
uniform vec3 uGlow;
/** How far past the day's edge light still reaches, for planets that are gas all the way. */
uniform float uSoftness;
/** How far the bands slide past each other, how many there are, and two overlapping cycles of it. */
uniform float uFlow;
uniform float uFlowBands;
uniform vec2 uFlowPhase;
out vec4 color;
${VIEW}
${CLOUDS}
${RINGS}
/** Two copies slide apart and fade in turn, so the motion never has to rewind in sight. */
vec4 flowing(vec3 spot) {
	vec4 still = texture(uColorMap, spot);
	float slide = sin(spot.y * uFlowBands * 2.4 + 1.0) * uFlow * (1.0 - still.a);
	vec4 one = texture(uColorMap, turn(spot, slide * (uFlowPhase.x - 0.5)));
	vec4 two = texture(uColorMap, turn(spot, slide * (uFlowPhase.y - 0.5)));
	return vec4(mix(two.rgb, one.rgb, 1.0 - abs(uFlowPhase.x * 2.0 - 1.0)), 0.0);
}

void main() {
	vec2 p = vPoint * uReach;
	float r = length(p);
	float inside = 1.0 - smoothstep(1.0 - uPixel, 1.0 + uPixel, r);
	if (inside <= 0.0) discard;
	vec3 round = vec3(p, sqrt(max(1.0 - r * r, 0.0)));
	vec3 spot = turn(round * uBasis, uTurn);
	vec4 ground = uFlow > 0.0 ? flowing(spot) : texture(uColorMap, spot);
	vec3 city = texture(uCityMap, spot).rgb * step(0.001, uBuildings + uCityLight.r + uCityLight.b);
	ground.rgb = mix(ground.rgb, vec3(0.42, 0.42, 0.44) + city.b * 0.22, city.g * uBuildings);
	vec3 normal = normalize(texture(uNormalMap, spot).xyz * 2.0 - 1.0);
	normal = uBasis * turn(normal, -uTurn);

	float facing = dot(round, uSun);
	float sun = max((dot(normal, uSun) + uSoftness) / (1.0 + uSoftness), 0.0);
	sun *= smoothstep(-0.04 - uSoftness, 0.16, facing);
	float shadow = 1.0 - uCloudShadow * cloudsAt(normalize(round + uSun * 0.03));
	float sunHeight = dot(uSun, uRingAxis);
	float toRing = abs(sunHeight) > 0.001 ? -dot(round, uRingAxis) / sunHeight : 0.0;
	if (toRing > 0.0) shadow *= 1.0 - 0.85 * ringDensity(round + uSun * toRing, uPixel);
	shadow *= outOfShade(round);
	float glint = pow(max(dot(round, normalize(uSun + vec3(0, 0, 1))), 0.0), 110.0);
	glint *= ground.a * uGlint * shadow;

	vec3 light = vec3(2.1, 1.98, 1.82) * uSunColor * sun * shadow + vec3(0.006, 0.009, 0.016);
	vec3 lit = ground.rgb * ground.rgb * light + vec3(0.3, 0.27, 0.21) * uSunColor * glint;
	lit += uGlow * (ground.a * 0.9 + pow(ground.a, 3.0) * vec3(1.2, 2.2, 2.0));
	float day = sun * shadow * max(uSunColor.r, max(uSunColor.g, uSunColor.b));
	float night = 1.0 - smoothstep(0.02, 0.3, day);
	lit += (uCityLight * city.r + vec3(0.5) * uCityLight.g * pow(city.r, 3.0)) * night;
	color = vec4(pow(min(lit, 1.0), vec3(1.0 / 2.2)), 1.0) * inside;
}`;

export const ATMOSPHERE_FRAGMENT = `#version 300 es
precision highp float;
in vec2 vPoint;
uniform float uThickness;
uniform float uHaze;
uniform vec3 uAir;
uniform vec3 uCloudColor;
uniform float uHasClouds;
/** Height 0 is no shell. */
uniform float uShellHeight;
uniform vec3 uShellColor;
/** How much it covers over the face and along the edge. */
uniform vec2 uShellCover;
uniform float uShellSoft;
uniform float uShellGlow;
out vec4 color;
${VIEW}
${CLOUDS}
const float CLOUD_HEIGHT = 1.012;

void main() {
	vec2 p = vPoint * uReach;
	float r = length(p);
	color = vec4(0.0);

	float cr = r / CLOUD_HEIGHT;
	if (uHasClouds > 0.0 && cr < 1.0) {
		vec3 top = vec3(p / CLOUD_HEIGHT, sqrt(1.0 - cr * cr));
		float density = cloudsAt(top);
		// Thicker cloud on the sunward side throws shade, which gives the tops some depth.
		float ahead = cloudsAt(normalize(top + uSun * 0.035));
		float facing = dot(top, uSun);
		float sun = smoothstep(-0.08, 0.75, facing) * (1.0 - 0.5 * clamp(ahead - density * 0.55, 0.0, 1.0));
		vec3 warm = mix(vec3(1.0, 0.72, 0.55), vec3(1.0), smoothstep(0.0, 0.35, facing));
		vec3 sunny = warm * uSunColor * pow(sun, 1.4) * 1.15 * outOfShade(top);
		vec3 lit = uCloudColor * (sunny + vec3(0.003, 0.004, 0.007));
		float alpha = density * 0.94 * (1.0 - smoothstep(1.0 - uPixel * 2.0, 1.0, cr));
		color = vec4(pow(min(lit, 1.0), vec3(1.0 / 2.2)), 1.0) * alpha;
	}

	float z = sqrt(max(1.0 - r * r, 0.0));
	vec3 normal = r < 1.0 ? vec3(p, z) : vec3(p / r, 0.0);
	// Air is only there to see where it's lit.
	float brightest = max(uSunColor.r, max(uSunColor.g, uSunColor.b));
	float light = min(brightest, 1.0) * outOfShade(normal);
	vec3 tint = uSunColor / max(brightest, 0.001);
	float facing = dot(normal, uSun);
	float above = max(r - 1.0, 0.0) / uThickness;
	float depth = r < 1.0 ? 0.07 + 0.93 * pow(1.0 - z, 2.4) : pow(max(1.0 - above, 0.0), 2.6);
	float day = smoothstep(-0.3, 0.55, facing) * light;
	float alpha = clamp(uHaze * depth * day, 0.0, 1.0);
	vec3 air = mix(vec3(0.75, 0.3, 0.14), uAir, smoothstep(-0.25, 0.3, facing)) * tint;
	color = vec4(pow(air, vec3(1.0 / 2.2)), 1.0) * alpha + color * (1.0 - alpha);

	float outer = 1.0 + uShellHeight;
	float sr = r / outer;
	if (uShellHeight > 0.0 && sr < 1.0) {
		float front = sqrt(1.0 - sr * sr);
		float rim = pow(1.0 - front, mix(7.0, 1.4, uShellSoft));
		// Fades to nothing on its way out, over more of its height the softer it is.
		float fade = max(uShellHeight * uShellSoft, uPixel * 1.5);
		float cover = mix(uShellCover.x, uShellCover.y, rim) * (1.0 - smoothstep(outer - fade, outer, r));
		float facing = dot(vec3(p / outer, front), uSun);
		float lightness = mix(uShellGlow, 1.0, smoothstep(-0.3, 0.6, facing) * light);
		cover *= lightness;
		color = vec4(pow(uShellColor, vec3(1.0 / 2.2)), 1.0) * cover + color * (1.0 - cover);
	}
}`;

export const RING_FRAGMENT = `#version 300 es
precision highp float;
in vec2 vPoint;
uniform vec3 uRingPrimary;
uniform vec3 uRingSecondary;
uniform vec3 uRingAccent;
uniform float uRingAccents;
uniform float uRingRocks;
uniform float uRingRockSize;
uniform float uRingSparkle;
uniform float uRingGlow;
out vec4 color;
${VIEW}
${RINGS}
/** How much light reaches a point of the rings past the planet itself, and past any other. */
float ringShade(vec3 spot) {
	float along = dot(spot, uSun);
	float offLine = length(spot - uSun * along);
	return (along < 0.0 ? smoothstep(0.96, 1.03, offLine) : 1.0) * outOfShade(spot);
}

vec4 ringHashes(vec2 cell, float salt) {
	vec4 p = vec4(127.1, 269.5, 419.2, 371.9) * (cell.x + 1.7);
	p += vec4(311.7, 183.3, 71.9, 247.3) * cell.y;
	return fract(sin(p + salt + uRingSeed) * 43758.5453);
}

/** The rings are cut into lanes of cells. A lane's cell count, and how far around it has turned. */
vec2 ringLane(float lane, float wide) {
	// Lanes further out go slower, and all of them a whole number of times an hour.
	float laps = floor(26.0 * pow(max(lane + 0.5, 0.5) * wide, -1.5) + 0.5);
	return vec2(floor(6.2831853 * max(lane + 0.5, 0.5)), fract(laps * uRingHour));
}

/** The lane and place of the cell that a point is in, or of one \`off\` from it. */
vec2 ringCell(float radius, float around, float wide, vec2 off) {
	float lane = floor(radius / wide) + off.x;
	vec2 made = ringLane(lane, wide);
	return vec2(lane, mod(floor((around - made.y) * made.x) + off.y, made.x));
}

/** Where the thing that circles in a cell is. */
vec3 ringThing(vec2 cell, float wide, vec4 random) {
	vec2 made = ringLane(cell.x, wide);
	float radius = (cell.x + 0.5 + (random.x - 0.5) * 0.5) * wide;
	float turn = 6.2831853 * ((cell.y + 0.5 + (random.y - 0.5) * 0.5) / made.x + made.y);
	return (uRingSide * cos(turn) + cross(uRingAxis, uRingSide) * sin(turn)) * radius;
}

/** Rocks up to \`size\` from middle to edge, drawn over \`under\`. */
vec4 ringRocks(vec4 under, vec2 p, float radius, float around, float size, float salt, float blur) {
	float wide = size * 2.6;
	// Only the cells next to a pixel's own are looked at, and at a slant those are closer together.
	float most = min(size, wide * max(abs(uRingAxis.z), 0.05) * 0.75);
	float cover = 0.0;
	vec3 middle = vec3(0.0);
	vec3 normal = vec3(0.0, 0.0, 1.0);
	vec4 kind = vec4(0.0);
	for (int i = 0; i < 9; i++) {
		vec2 cell = ringCell(radius, around, wide, vec2(i % 3, i / 3) - 1.0);
		vec4 random = ringHashes(cell, salt);
		if (random.z > uRingRocks) continue;
		vec3 at = ringThing(cell, wide, random);
		float rock = most * mix(0.3, 1.0, random.w * random.w);
		vec2 off = p - at.xy;
		float far = length(off);
		if (far > rock + uPixel || (at.z < 0.0 && length(p) < 1.0)) continue;
		float turn = atan(off.y, off.x + 0.00001) + random.y * 40.0;
		float shape = rock * (0.8 + 0.13 * sin(turn * 2.0) + 0.07 * sin(turn * 5.0 + random.x * 9.0));
		// Rocks smaller than a pixel would flicker, so they fade instead.
		float over = 1.0 - smoothstep(shape - uPixel, shape + uPixel, far);
		over *= clamp(rock / uPixel, 0.0, 1.0);
		if (over <= cover) continue;
		cover = over;
		middle = at;
		kind = random;
		vec2 tip = off / shape;
		normal = vec3(tip, sqrt(max(1.0 - dot(tip, tip), 0.0)));
		normal.xy += 0.3 * vec2(sin(tip.x * 5.0 + random.x * 20.0), cos(tip.y * 5.0 + random.w * 20.0));
	}
	if (cover <= 0.0) return under;
	cover *= smoothstep(0.02, 0.2, ringPattern(middle, blur));
	vec3 stone = mix(uRingSecondary, uRingPrimary, kind.y);
	stone = mix(stone, uRingAccent, step(1.0 - uRingAccents * 0.5, kind.x));
	float sun = max(dot(normalize(normal), uSun), 0.0) * ringShade(middle);
	vec3 lit = stone * (2.1 * sun * uSunColor + 0.02 + uRingGlow * 0.5);
	return vec4(pow(min(lit, 1.0), vec3(1.0 / 2.2)), 1.0) * cover + under * (1.0 - cover);
}

/** Small glints that each flash for a moment now and then. */
float ringGlitter(vec2 p, float radius, float around) {
	float wide = max(0.03, uPixel * 5.0);
	vec2 cell = ringCell(radius, around, wide, vec2(0.0));
	vec4 random = ringHashes(cell, 31.0);
	float beat = fract(abs(uRingHour) * floor(300.0 + random.w * 500.0)) + random.z;
	float size = max(0.006, uPixel * 1.4);
	float far = length(p - ringThing(cell, wide, random).xy);
	return smoothstep(0.55, 1.0, sin(6.2831853 * beat)) * (1.0 - smoothstep(0.0, size, far));
}

void main() {
	vec2 p = vPoint * uReach;
	vec3 axis = uRingAxis;
	// The view is flat on, so each pixel looks straight back at one point of the rings.
	float tilt = abs(axis.z) < 0.02 ? 0.02 : axis.z;
	vec3 spot = vec3(p, -dot(axis.xy, p) / tilt);
	float radius = length(spot);
	float blur = fwidth(radius) / (uRing.y - uRing.x);
	float pattern = ringPattern(spot, blur);
	// Seen nearly from the side, a pixel covers much of the rings, so it takes the average.
	float slant = smoothstep(0.03, 0.12, blur);
	if (slant > 0.0) {
		float sum = 0.0;
		for (float i = 0.0; i < 8.0; i++) {
			float off = ((i + 0.5) / 8.0 - 0.5) * blur * (uRing.y - uRing.x);
			sum += ringPattern(spot * (1.0 + off / radius), blur / 8.0);
		}
		pattern = mix(pattern, sum / 8.0, slant);
	}
	if (spot.z < 0.0) pattern *= smoothstep(1.0 - uPixel, 1.0 + uPixel, length(p));

	float shade = ringShade(spot);
	float litSide = dot(axis, uSun) * axis.z > 0.0 ? 1.0 : 0.4;
	float at = (radius - uRing.x) / (uRing.y - uRing.x);
	vec3 dust = mix(uRingSecondary, uRingPrimary, smoothstep(0.25, 0.75, ringNoise(at * 9.0 + 40.0)));
	if (uRingAccents > 0.0)
		dust = mix(dust, uRingAccent, smoothstep(-0.08, 0.08, uRingAccents - ringNoise(at * 7.0 + 140.0)));
	vec3 lit = dust * (1.5 * litSide * shade * uSunColor + 0.012 + uRingGlow * 1.3);
	// Dimmed rather than cut off, which would turn bright orange into yellow.
	lit /= max(1.0, max(lit.r, max(lit.g, lit.b)));
	color = vec4(pow(lit, vec3(1.0 / 2.2)), 1.0) * pattern * uRingOpacity;

	float around = ringAround(spot);
	if (uRingRocks > 0.0) {
		color = ringRocks(color, p, radius, around, uRingRockSize * 0.45, 11.0, blur);
		color = ringRocks(color, p, radius, around, uRingRockSize, 0.0, blur);
	}
	if (uRingSparkle > 0.0) {
		float glint = ringGlitter(p, radius, around) * uRingSparkle * min(pattern * 2.5, 1.0);
		glint *= max(shade, uRingGlow);
		color = vec4(color.rgb + mix(uRingAccent, vec3(1.0), 0.7) * glint, max(color.a, glint));
	}
}`;

/** A ball of plasma that makes its own light, with flames streaming off the edge. */
export const STAR_FRAGMENT = `#version 300 es
precision highp float;
in vec2 vPoint;
uniform samplerCube uColorMap;
/** Turns of three layers, which slide over each other so the surface boils. */
uniform vec3 uTurns;
uniform vec2 uFlowPhase;
uniform float uCorona;
uniform vec3 uHot;
uniform vec3 uPrimary;
uniform vec3 uSecondary;
out vec4 color;
${VIEW}
float flames(vec2 around, float height, float phase) {
	vec3 d = normalize(vec3(around, height * 1.1 - phase * 0.55));
	vec4 plasma = texture(uColorMap, turn(d, uTurns.z));
	return plasma.g * 0.75 + plasma.r * 0.45;
}

void main() {
	vec2 p = vPoint * uReach;
	float r = length(p);
	float inside = 1.0 - smoothstep(1.0 - uPixel, 1.0 + uPixel, r);

	vec3 lit = vec3(0.0);
	if (inside > 0.0) {
		vec3 round = vec3(p, sqrt(max(1.0 - r * r, 0.0)));
		vec3 spot = round * uBasis;
		vec4 under = texture(uColorMap, turn(spot, uTurns.x));
		vec3 bent = normalize(spot + (under.rgb - 0.5) * 0.16);
		vec4 over = texture(uColorMap, turn(bent, uTurns.y));
		float heat = 0.3 * under.r + 0.3 * over.r + 0.5 * max(under.g, over.g) + 0.3 * (under.b - 0.5);
		float rim = pow(1.0 - round.z, 2.2);
		heat += rim * 0.28;
		lit = mix(uSecondary, uPrimary, smoothstep(0.12, 0.5, heat));
		lit = mix(lit, uHot, smoothstep(0.46, 0.95, heat));
		lit *= 0.55 + 0.9 * heat;
		lit += uPrimary * rim * 0.5;
	}

	float height = max(r - 1.0, 0.0);
	vec2 around = p / max(r, 0.001);
	float flame = mix(
		flames(around, height, uFlowPhase.y),
		flames(around, height, uFlowPhase.x),
		1.0 - abs(uFlowPhase.x * 2.0 - 1.0)
	);
	float outward = clamp(height / uCorona, 0.0, 1.0);
	float fade = (1.0 - outward) * (1.0 - outward);
	float tongues = smoothstep(0.1 + outward * 1.1, 0.75 + outward * 1.1, flame);
	float glow = fade * (0.3 * exp(-height * 5.0) + 0.16 * fade + tongues * 0.55);
	vec3 halo = mix(uSecondary * 1.6, uPrimary * 1.3, exp(-height * 7.0)) * glow;
	lit = mix(halo, lit, inside);
	vec3 shown = pow(clamp(lit, 0.0, 1.0), vec3(1.0 / 2.2));
	color = vec4(shown, mix(max(shown.r, max(shown.g, shown.b)), 1.0, inside));
}`;
