import { SHADE_GLSL, SUN_GLSL } from './view';

export const QUAD_VERTEX = `#version 300 es
out vec2 vPoint;
void main() {
	vPoint = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.0 - 1.0;
	gl_Position = vec4(vPoint, 0.0, 1.0);
}`;

/** Draws the part of a square that's in view, so a planet far larger than the screen costs no more. */
export const PLANET_VERTEX = `#version 300 es
/** The part's left, bottom, right and top, where the whole square goes from -1 to 1. */
uniform vec4 uPart;
out vec2 vPoint;
void main() {
	vec2 corner = vec2(gl_VertexID & 1, gl_VertexID >> 1);
	vPoint = mix(uPart.xy, uPart.zw, corner);
	gl_Position = vec4(corner * 2.0 - 1.0, 0.0, 1.0);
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

/** The ground of a small moon, which is too small to have maps of its own. */
const MOON = `
float moonHash(vec3 p) {
	p = fract(p * vec3(0.1031, 0.1030, 0.0973));
	p += dot(p, p.yxz + 33.33);
	return fract((p.x + p.y) * p.z);
}

float moonNoise(vec3 p) {
	vec3 cell = floor(p);
	vec3 f = fract(p);
	f = f * f * (3.0 - 2.0 * f);
	vec2 o = vec2(0.0, 1.0);
	float near = mix(
		mix(moonHash(cell), moonHash(cell + o.yxx), f.x),
		mix(moonHash(cell + o.xyx), moonHash(cell + o.yyx), f.x),
		f.y
	);
	float far = mix(
		mix(moonHash(cell + o.xxy), moonHash(cell + o.yxy), f.x),
		mix(moonHash(cell + o.xyy), moonHash(cell + o.yyy), f.x),
		f.y
	);
	return mix(near, far, f.z);
}

/** The crater nearest \`q\` on the moon, if it reaches there: which way it leans the ground (xyz) and how much brighter it is (w). */
vec4 moonCrater(vec3 q, float cells, float seed) {
	vec3 cell = floor(q * cells);
	vec3 at = cell + seed;
	vec3 middle = (cell + 0.5 + (vec3(moonHash(at), moonHash(at + 7.1), moonHash(at + 13.7)) - 0.5) * 0.4) / cells;
	float wide = (0.09 + 0.13 * moonHash(at + 21.3)) / cells;
	if (abs(length(middle) - 1.0) > wide * 0.7) return vec4(0.0);
	vec3 off = (q - middle) / wide;
	float d = length(off);
	if (d > 1.3 || d < 0.001) return vec4(0.0);
	float bowl = smoothstep(0.0, 0.8, d) * (1.0 - smoothstep(0.8, 1.0, d));
	float rim = smoothstep(0.8, 1.0, d) * (1.0 - smoothstep(1.0, 1.3, d));
	return vec4(off / d * (0.55 * rim - 1.1 * bowl), 0.22 * rim - 0.14 * (1.0 - smoothstep(0.0, 0.9, d)));
}

/**
 * A moon drawn over \`under\`. \`off\` is where the pixel is across its disc, \`spin\` how far it has turned,
 * \`lit\` how much sunlight reaches it and \`edge\` one pixel in its own radii.
 */
vec4 moonOver(vec4 under, vec2 off, vec3 tint, float lit, float spin, float seed, float edge) {
	float d = dot(off, off);
	if (d >= 1.0) return under;
	vec3 normal = vec3(off, sqrt(1.0 - d));
	vec3 q = turn(normal, spin);
	float rough = moonNoise(q * 2.3 + seed) * 0.5 + moonNoise(q * 5.1 - seed) * 0.3 + moonNoise(q * 11.0 + seed * 2.0) * 0.2;
	float plains = smoothstep(0.4, 0.56, moonNoise(q * 1.4 - seed * 1.7));
	vec4 big = moonCrater(q, 2.5, seed);
	vec4 small = moonCrater(q, 6.0, seed + 3.0);
	float ground = (0.5 + 0.8 * rough) * mix(0.55, 1.0, plains) + big.w + small.w * 0.7;
	// Too small to tell craters apart, a moon is only its lit side.
	float fine = 1.0 - smoothstep(0.08, 0.3, edge);
	vec3 bumped = normalize(normal + turn(big.xyz + small.xyz * 0.7, -spin) * fine);
	float facing = max(dot(bumped, uSun), 0.0) * smoothstep(-0.04, 0.12, dot(normal, uSun));
	vec3 shown = tint * max(ground, 0.2) * (2.1 * lit * facing * uSunColor + 0.012);
	float cover = 1.0 - smoothstep(1.0 - 2.0 * edge, 1.0, sqrt(d));
	return mix(under, vec4(pow(min(shown, 1.0), vec3(1.0 / 2.2)), 1.0), cover);
}
`;

/** Ground too fine for a planet's maps, from \`planetDetail.ts\`. It only shows on planets that are large on screen. */
const DETAIL = `
uniform sampler3D uDetailMap;
/** Always rough ground, for clouds and plasma. */
uniform sampler3D uGrainMap;
/** How often the detail repeats along the planet's radius, how much its slopes and its shades show, and how much the color map's mask hides it. */
uniform vec4 uDetail;
/** Below 1 draws the detail out along the equator. */
uniform float uDetailStretch;

const mat3 DETAIL_TURN = mat3(0.0, 0.8, 0.6, -0.8, 0.36, -0.48, -0.6, -0.48, 0.64);

/** 0 for a planet whose maps are fine enough at the size it's drawn, up to 1. */
float closeUp() {
	return smoothstep(0.0045, 0.002, uPixel);
}

/** Four sizes of rough ground on top of each other, each about a quarter of the one before. */
float grainAt(vec3 q) {
	float sum = texture(uGrainMap, q).a - 0.5;
	q = DETAIL_TURN * q * 3.9;
	sum += (texture(uGrainMap, q).a - 0.5) * 0.6;
	q = DETAIL_TURN * q * 3.9;
	sum += (texture(uGrainMap, q).a - 0.5) * 0.4;
	q = DETAIL_TURN * q * 3.9;
	return sum + (texture(uGrainMap, q).a - 0.5) * 0.3;
}

/** The slope and height of the fine ground at a place on the planet. */
vec4 detailAt(vec3 spot) {
	float close = closeUp();
	if (close <= 0.0) return vec4(0.0);
	vec3 drawn = vec3(uDetailStretch, 1.0, uDetailStretch);
	vec3 q = spot * drawn * uDetail.x;
	vec4 sum = texture(uDetailMap, q) - 0.5;
	q = DETAIL_TURN * q * 3.9;
	vec4 next = texture(uDetailMap, q) - 0.5;
	sum += vec4(next.xyz * DETAIL_TURN, next.w * 0.6);
	q = DETAIL_TURN * q * 3.9;
	next = texture(uDetailMap, q) - 0.5;
	sum += vec4(next.xyz * DETAIL_TURN * DETAIL_TURN, next.w * 0.4);
	q = DETAIL_TURN * q * 3.9;
	next = texture(uDetailMap, q) - 0.5;
	sum += vec4(next.xyz * DETAIL_TURN * DETAIL_TURN * DETAIL_TURN, next.w * 0.3);
	return vec4(sum.xyz * drawn, sum.w) * close;
}
`;

/** The gap where a piece of the planet is missing. Needs the grain from \`DETAIL\`. */
const WOUND = `
/** The gap's middle on the planet and how far it reaches from there, 0 for a whole planet. */
uniform vec4 uWound;
/** The width of the grain's block, as in \`planetDetail.ts\`. */
const float GRAIN_SIZE = 64.0;

/** Roughly how far a place on or in the planet is from the gap, below 0 inside it. */
float woundAt(vec3 q) {
	vec3 off = q - uWound.xyz;
	float far = length(off) - uWound.w;
	if (abs(far) > uWound.w * 0.75) return far * 0.6;
	vec3 at = q + uWound.zxy * 3.7;
	float torn = (textureLod(uGrainMap, at * 0.31, 0.0).a - 0.5) * 0.6;
	torn += (textureLod(uGrainMap, at.yzx * 1.1, 0.0).a - 0.5) * 0.3;
	return far + torn * uWound.w;
}

/** The grain at a place, this many times as fine. The size to read is given, as only some pixels get here. */
vec4 grainOf(vec3 at, float finer) {
	return textureLod(uGrainMap, at * finer, max(log2(uPixel * finer * GRAIN_SIZE), 0.0));
}
`;

const CLOUDS = `
uniform samplerCube uCloudMap;
/** Turn of the cloud shapes, then of their detail when no wind carries them. */
uniform vec2 uCloudTurn;
/**
 * Winds that carry the clouds: how far the fastest belt gets in one cycle, how far gusts push them,
 * and where in the cycle it is. At 0 the clouds only turn.
 */
uniform vec3 uWind;
uniform float uCover;
/** How much high cloud there is, and how far it has turned. */
uniform vec2 uHigh;
/** How far the clouds churn on their own, and where in its cycle the churning is. */
uniform vec2 uChurn;
/** Storms that travel on their own: where each is among the clouds, and how wide. */
uniform vec4 uStorms[3];
/** How far the storms have turned around their middles. */
uniform float uStormSpin;

/** Winds the clouds at \`d\` around a storm, the other way south of the equator, and gives the cloud its arms add. */
float stormAt(inout vec3 d, vec4 storm) {
	if (storm.w <= 0.0) return 0.0;
	vec3 from = d - storm.xyz;
	float t = length(from) / storm.w;
	if (t > 1.0) return 0.0;
	float way = sign(storm.y);
	float wind = (1.0 - t) * (1.0 - t) * 4.5 * way;
	vec3 wound = d * cos(wind) + cross(storm.xyz, d) * sin(wind) + storm.xyz * dot(storm.xyz, d) * (1.0 - cos(wind));
	float angle = atan(dot(from, cross(storm.xyz, vec3(0.0, 1.0, 0.0))), from.y);
	float arms = 0.5 + 0.5 * sin(angle * 2.0 * way + log(t + 0.03) * 5.0 - uStormSpin * way);
	d = normalize(mix(d, wound, smoothstep(1.0, 0.7, t)));
	return (1.0 - t) * (0.25 + 0.65 * arms) * smoothstep(0.05, 0.11, t) - 1.4 * (1.0 - smoothstep(0.03, 0.08, t));
}

/** Where the cloud now at \`s\` was part of a wind cycle ago. Every latitude moves, at its own speed, and all of it is calmer toward the poles. */
vec3 upwind(vec3 s, vec3 gust, float part) {
	float calm = 1.0 - 0.65 * s.y * s.y;
	float belt = (0.75 + 0.25 * cos(5.5 * s.y)) * calm;
	return normalize(turn(s, uWind.x * belt * part) + gust * (uWind.y * calm * part));
}

/** The cloud map at \`s\` carried by the wind, in two overlapping cycles that each fade out before the cloud is drawn out too far. */
vec3 blownCloud(vec3 s, vec3 gust) {
	float other = fract(uWind.z + 0.5);
	vec3 one = texture(uCloudMap, upwind(s, gust, uWind.z - 0.5)).rgb;
	vec3 two = texture(uCloudMap, upwind(s, gust, other - 0.5)).rgb;
	float share = 1.0 - abs(uWind.z * 2.0 - 1.0);
	// Two blended look flatter than one, so the blend is stretched back out.
	return (mix(two, one, share) - 0.5) / sqrt(share * share + (1.0 - share) * (1.0 - share)) + 0.5;
}

float cloudsAt(vec3 normal) {
	vec3 p = normal * uBasis;
	vec3 shaped = turn(p, uCloudTurn.x);
	vec3 gust = vec3(0.0);
	float swell = 0.0;
	if (uChurn.x > 0.0) {
		// Pushed about a little by something that slowly changes, so the shapes never quite repeat.
		vec3 flow = shaped * 0.9 + vec3(0.0, uChurn.y, 0.0);
		vec2 push = vec2(texture(uGrainMap, flow).a, texture(uGrainMap, flow.zxy + 0.37).a) - 0.5;
		gust = cross(shaped, vec3(0.0, 1.0, 0.0)) * push.x + vec3(0.0, push.y, 0.0);
		shaped = normalize(shaped + gust * uChurn.x);
		swell = push.x + push.y;
	}
	float storm = stormAt(shaped, uStorms[0]) + stormAt(shaped, uStorms[1]) + stormAt(shaped, uStorms[2]);
	vec2 cloud;
	if (uWind.x != 0.0) cloud = blownCloud(shaped, gust).rg;
	else cloud = vec2(texture(uCloudMap, shaped).r, texture(uCloudMap, turn(p, uCloudTurn.y)).g);
	float shape = cloud.x + storm;
	float detail = cloud.y;
	float close = closeUp();
	// Wisps too fine for the cloud map, the finest of them only faintly: more makes cloud look like plaster.
	vec3 q = shaped * vec3(9.0, 15.0, 9.0);
	float wisps = 0.0;
	if (close > 0.0) {
		vec3 finer = DETAIL_TURN * q * 3.9;
		wisps = texture(uGrainMap, q).a + texture(uGrainMap, finer).a * 0.6 - 0.8;
		wisps = (wisps + (texture(uGrainMap, DETAIL_TURN * finer * 3.7).a - 0.5) * 0.3) * close;
	}
	// Cover thickens in one place and thins in another as the churning goes on.
	float edge = mix(0.8, 0.1, uCover) - swell * 0.22 * step(0.001, abs(uWind.x));
	return smoothstep(edge, edge + 0.46, shape * 0.62 + detail * 0.38 + wisps * 0.32);
}

float highCloudAt(vec3 normal) {
	if (uHigh.x <= 0.0) return 0.0;
	vec3 s = turn(normal * uBasis, uHigh.y);
	float streaks;
	if (uWind.x != 0.0) {
		float push = texture(uGrainMap, s.yzx * 0.8 + vec3(uChurn.y, 0.0, 0.0)).a - 0.5;
		streaks = blownCloud(s, cross(s, vec3(0.0, 1.0, 0.0)) * push).b;
	} else streaks = texture(uCloudMap, s).b;
	return smoothstep(1.0 - uHigh.x * 0.6, 1.25 - uHigh.x * 0.6, streaks) * 0.6;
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
uniform float uRingSpokes;
/** The size of the moon in the widest gap, 0 to 1, which goes around this many times an hour. */
uniform float uRingShepherd;
const float SHEPHERD_LAPS = 9.0;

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
	// Too fine to show until the rings are large on screen.
	bands *= 0.75 + 0.5 * ringlets(at, uRinglets * 61.0, blur);
	bands *= mix(0.3, 1.0, smoothstep(0.02, 0.28, at));
	float edge = 0.05 + blur * uRinglets * 2.0;
	float hoops = smoothstep(0.56 - edge, 0.56 + edge, ringNoise(at * uRinglets * 2.0 + 70.0));
	hoops *= 0.45 + 0.75 * ringlets(at, uRinglets * 2.0, blur);
	float density = uRingContrast < 0.5
		? mix(0.6, bands, uRingContrast * 2.0)
		: mix(bands, hoops, uRingContrast * 2.0 - 1.0);

	float gap = uRingGapWidth * 0.5;
	if (gap > 0.0) {
		// The moon's pull leaves ripples in the gap's edges, which die away behind it.
		float behind = fract(fract(uRingHour * SHEPHERD_LAPS) - ringAround(spot));
		float ripple = sin(behind * 250.0) * exp(-behind * 7.0) * gap * 0.45 * step(0.001, uRingShepherd);
		density *= mix(0.06, 1.0, smoothstep(gap, gap + soft * 2.0, abs(at - uRingGap + ripple)));
	}
	float gaps = min(uRingGaps, 8.0);
	for (float i = 0.0; i < gaps; i++) {
		float middle = (i + 0.5 + (ringHash(i + 500.0) - 0.5) * 0.8) / uRingGaps;
		float wide = mix(0.003, 0.014, ringHash(i + 520.0));
		float shown = 0.9 * clamp(wide * 3.0 / max(blur, 0.0001), 0.0, 1.0);
		density *= 1.0 - shown * (1.0 - smoothstep(wide, wide + soft, abs(at - middle)));
	}

	if (uRingSpokes > 0.0) {
		float smudge = ringPatches(at * 2.0, ringAround(spot) - uRingHour * 14.0, 41.0);
		smudge = smoothstep(0.58, 0.8, smudge) * smoothstep(0.15, 0.3, at) * (1.0 - smoothstep(0.6, 0.8, at));
		density *= 1.0 - 0.75 * uRingSpokes * smudge;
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
precision highp sampler3D;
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
/** How much seas mirror the sun and the sky. Only worlds with seas have any. */
uniform float uSea;
/** 1 where the color map's mask is bare metal, which shines in its own color. */
uniform float uSheen;
/** The color of air thick enough to hide the ground, how much it hides, and how clear its layers are. */
uniform vec4 uVeil;
uniform float uVeilLayers;
uniform float uDust;
uniform float uSunset;
/** Light the dark side gives off, and a glow along its edge, each a color and how bright. */
uniform vec4 uNightGlow;
uniform vec4 uAirglow;
uniform vec4 uMoons[3];
/** Old impact craters: where each is on the planet, and how wide, in planet radii. */
uniform vec4 uImpacts[3];
uniform vec3 uGlow;
/** How far past the day's edge light still reaches, for planets that are gas all the way. */
uniform float uSoftness;
/** How far the bands slide past each other, how many there are, and two overlapping cycles of it. */
uniform float uFlow;
uniform float uFlowBands;
uniform vec2 uFlowPhase;
/**
 * Special features, each 0 without it: how far the polar caps and the patch on the sun-facing side
 * reach, how ragged their edges are, and how much the patch glows.
 */
uniform vec4 uPatches;
uniform vec3 uCapColor;
uniform vec3 uPatchColor;
/** The color that stains the poles and patches of the ground, and the color of the dark half, each with how much. */
uniform vec4 uStain;
uniform vec4 uDarkFace;
/** The lights around the poles and the planet's own heat, as colors, and how often lightning strikes. */
uniform vec3 uAurora;
uniform vec3 uHeat;
uniform float uLightning;
uniform float uTime;
/** The rock inside the gap, and the glow deep in it, as colors. */
uniform vec3 uInside;
uniform vec3 uEmbers;
out vec4 color;
${VIEW}
${DETAIL}
${WOUND}
${CLOUDS}
${RINGS}
/** Two copies slide apart and fade in turn, so the motion never has to rewind in sight. */
vec4 flowing(vec3 spot) {
	vec4 still = texture(uColorMap, spot);
	float slide = sin(spot.y * uFlowBands * 2.4 + 1.0) * uFlow * (1.0 - still.a);
	vec3 first = turn(spot, slide * (uFlowPhase.x - 0.5));
	vec3 second = turn(spot, slide * (uFlowPhase.y - 0.5));
	// The fine streaks slide along with the gas they're in.
	vec3 one = texture(uColorMap, first).rgb * (1.0 + detailAt(first).w * uDetail.z);
	vec3 two = texture(uColorMap, second).rgb * (1.0 + detailAt(second).w * uDetail.z);
	return vec4(mix(two, one, 1.0 - abs(uFlowPhase.x * 2.0 - 1.0)), 0.0);
}

/** How an old crater leans the ground at a place on the planet (xyz) and shades it (w). \`rag\` roughens its outline. */
vec4 impactAt(vec3 spot, vec4 crater, float rag) {
	if (crater.w <= 0.0) return vec4(0.0);
	vec3 off = spot - crater.xyz;
	float d = length(off) / crater.w * (1.0 + rag * 0.25);
	if (d > 1.7) return vec4(0.0);
	vec3 away = off - spot * dot(off, spot);
	away /= max(length(away), 0.0001);
	float bowl = smoothstep(0.0, 0.8, d) * (1.0 - smoothstep(0.8, 1.0, d));
	float rim = smoothstep(0.8, 1.0, d) * (1.0 - smoothstep(1.0, 1.7, d));
	float peak = smoothstep(0.0, 0.07, d) * (1.0 - smoothstep(0.07, 0.16, d));
	float floor_ = 1.0 - smoothstep(0.4, 0.95, d);
	return vec4(away * (0.45 * rim - 0.8 * bowl + 0.5 * peak), 0.16 * rim - 0.22 * floor_);
}

/** How much light gets past a moon, at xyz with radius w, to a point on the ground. */
float pastMoon(vec3 at, vec4 moon) {
	vec3 to = moon.xyz - at;
	float along = dot(to, uSun);
	if (moon.w <= 0.0 || along < 0.0) return 1.0;
	return mix(0.1, 1.0, smoothstep(moon.w * 0.7, moon.w * 1.6, length(to - uSun * along)));
}

/** How much sunlight gets into the gap, to a place in it. */
float sunInGap(vec3 at, vec3 sun) {
	float open = 1.0;
	float along = 0.03;
	for (int i = 0; i < 14; i++) {
		vec3 q = at + sun * along;
		if (dot(q, q) > 1.0) break;
		float gap = -woundAt(q);
		open = min(open, gap * 7.0 / along + 0.4);
		if (open <= 0.0) return 0.0;
		along += clamp(gap, 0.03, 0.2);
	}
	return smoothstep(0.0, 1.0, open);
}

/** What shows through the gap from \`from\`, where the viewer's line of sight enters the planet. */
vec4 throughGap(vec3 from, float deepest) {
	vec3 ray = turn(vec3(0.0, 0.0, -1.0) * uBasis, uTurn);
	float along = 0.0;
	float nearest = 1.0;
	float closest = 0.0;
	for (int i = 0; i < 36; i++) {
		float gap = -woundAt(from + ray * along);
		if (gap < nearest) {
			nearest = gap;
			closest = along;
		}
		if (gap < 0.002 || along > deepest) break;
		along += max(gap * 0.6, 0.008);
	}
	float cover = 1.0 - smoothstep(0.002, 0.002 + uPixel * 1.5, nearest);
	if (cover <= 0.0) return vec4(0.0);
	vec3 at = from + ray * min(closest, deepest);

	const vec2 E = vec2(0.012, 0.0);
	float here = woundAt(at);
	vec3 slope = here - vec3(woundAt(at + E.xyy), woundAt(at + E.yxy), woundAt(at + E.yyx));
	vec3 rough = grainOf(at, 2.3).xyz + grainOf(at.zxy, 7.0).xyz - 1.0;
	rough += (grainOf(at.yzx, 23.0).xyz - 0.5) * 1.4;
	vec3 normal = normalize(normalize(slope) + rough * 1.3);
	vec3 sun = turn(uSun * uBasis, uTurn);
	float depth = length(at);

	float grain = grainOf(at, 3.1).a * 0.6 + grainOf(at.yzx, 17.0).a * 0.4;
	float layer = depth + (grainOf(at, 0.7).a - 0.5) * 0.1;
	float bands = 0.5 + 0.5 * sin(layer * 58.0 + 2.0 * sin(layer * 23.0));
	vec3 rock = uInside * (0.2 + 1.5 * grain) * mix(0.6, 1.15, bands);
	rock *= mix(vec3(1.1, 0.8, 0.68), vec3(1.0), smoothstep(0.45, 0.85, layer));
	rock = mix(rock, uInside * 0.5, smoothstep(0.93, 0.97, layer));

	float lit = max(dot(normal, sun), 0.0);
	if (lit > 0.0) lit *= sunInGap(at + normalize(slope) * 0.02, sun);
	lit *= outOfShade(uBasis * turn(at, -uTurn));
	vec3 shown = rock * (vec3(2.1, 1.98, 1.82) * uSunColor * lit + vec3(0.02, 0.022, 0.028));

	float hot = smoothstep(0.85, 0.3, depth);
	float pocket = grainOf(at + 0.23, 0.9).a * 0.75 + grainOf(at, 4.3).a * 0.25;
	float ember = smoothstep(0.78 - 0.45 * hot, 1.0 - 0.3 * hot, pocket) * hot;
	shown += uEmbers * (ember * (0.08 + 0.45 * ember) * (0.1 + 1.6 * grain * grain) + hot * 0.015);
	return vec4(pow(min(shown, 1.0), vec3(1.0 / 2.2)), 1.0) * cover;
}

void main() {
	vec2 p = vPoint * uReach;
	float r = length(p);
	float inside = 1.0 - smoothstep(1.0 - uPixel, 1.0 + uPixel, r);
	if (inside <= 0.0) discard;
	vec3 round = vec3(p, sqrt(max(1.0 - r * r, 0.0)));
	vec3 spot = turn(round * uBasis, uTurn);
	float gap = uWound.w > 0.0 ? smoothstep(uPixel * 0.7, -uPixel * 0.7, woundAt(spot)) : 0.0;
	vec4 ground = uFlow > 0.0 ? flowing(spot) : texture(uColorMap, spot);
	vec4 fine = uFlow > 0.0 ? vec4(0.0) : detailAt(spot) * (1.0 - ground.a * uDetail.w);
	ground.rgb *= 1.0 + fine.w * uDetail.z;
	float locked = 0.0;
	if (uPatches.x + uPatches.y + uStain.a + uDarkFace.a > 0.0) {
		float rag = texture(uGrainMap, spot * 1.3).a + texture(uGrainMap, spot * 5.1).a * 0.5 - 0.75;
		// The half that leads in its orbit has swept up dark dust. The ground still shows through.
		float half_ = smoothstep(-0.1, 0.1, spot.x + rag * 0.5 * uPatches.z) * uDarkFace.a;
		ground.rgb *= mix(vec3(1.0), sqrt(uDarkFace.rgb) * 1.1, half_);
		float stained = smoothstep(0.5, 0.85, abs(spot.y) + rag * 0.5);
		stained = max(stained, smoothstep(0.05, 0.4, rag - spot.x * 0.3) * 0.7) * uStain.a;
		ground.rgb = mix(ground.rgb, sqrt(uStain.rgb) * (0.55 + 0.7 * ground.rgb), stained);
		rag *= uPatches.z;
		float cap = abs(spot.y) - 1.0 + uPatches.x * 0.9 + rag * 0.4;
		ground = mix(ground, vec4(sqrt(uCapColor), 0.0), smoothstep(-0.02, 0.02, cap) * step(0.001, uPatches.x));
		locked = smoothstep(-0.03, 0.03, dot(round, uSun) - 1.0 + uPatches.y * 1.6 + rag * 0.5);
		locked *= step(0.001, uPatches.y);
		ground = mix(ground, vec4(sqrt(uPatchColor), 0.0), locked);
	}
	vec3 city = texture(uCityMap, spot).rgb * step(0.001, uBuildings + uCityLight.r + uCityLight.b);
	ground.rgb = mix(ground.rgb, vec3(0.42, 0.42, 0.44) + city.b * 0.22, city.g * uBuildings);
	vec3 normal = normalize(texture(uNormalMap, spot).xyz * 2.0 - 1.0);
	normal = normalize(normal - (fine.xyz - normal * dot(fine.xyz, normal)) * uDetail.y);
	if (uImpacts[0].w > 0.0) {
		float rough = texture(uGrainMap, spot * 2.7).a - 0.5;
		vec4 dent = impactAt(spot, uImpacts[0], rough) + impactAt(spot, uImpacts[1], rough);
		dent += impactAt(spot, uImpacts[2], rough);
		// Not in open water.
		dent *= 1.0 - ground.a * uGlint;
		normal = normalize(normal + dent.xyz);
		ground.rgb *= 1.0 + dent.w;
	}
	float ember = 0.0;
	vec3 off = spot - uWound.xyz;
	if (uWound.w > 0.0 && length(off) < uWound.w * 2.0) {
		// The ground around the gap is scorched and cracked, less so further away.
		float close = min(2.0 - length(off) / uWound.w, 1.0);
		vec3 side = normalize(cross(uWound.xyz, vec3(0.0, 1.0, 0.0)));
		float wander = (grainOf(spot, 0.45).a - 0.5) * 0.8 + (grainOf(spot, 2.6).a - 0.5) * 0.12;
		float around = (atan(dot(off, cross(normalize(uWound.xyz), side)), dot(off, side)) / 6.2831853 + 0.5) * 11.0;
		float which = floor(around + wander);
		float long_ = fract(sin(mod(which, 11.0) * 12.99 + uWound.x * 78.2) * 43758.5);
		float beside = abs(fract(around + wander) - 0.5) * length(off) * 0.57;
		float wide = 0.02 * (close - 0.85 + 0.75 * long_);
		float crack = wide > 0.0 ? 1.0 - smoothstep(wide * 0.4, wide + uPixel, beside) : 0.0;
		ground.rgb *= (1.0 - 0.35 * close * close) * (1.0 - 0.7 * crack);
		ground.a *= 1.0 - crack;
		ember = crack * smoothstep(0.85, 1.0, close) * 0.12;
	}
	normal = uBasis * turn(normal, -uTurn);
	// A patch that doesn't glow is open water: flat, and it shines.
	float wet = locked * step(uPatches.w, 0.0);
	normal = normalize(mix(normal, round, wet));

	float facing = dot(round, uSun);
	float sun = max((dot(normal, uSun) + uSoftness) / (1.0 + uSoftness), 0.0);
	sun *= smoothstep(-0.04 - uSoftness, 0.16, facing);
	// A cloud's shadow falls further from it the lower the sun is, and thin high cloud throws a faint one.
	vec3 above = normalize(round + uSun * (0.022 / max(facing, 0.14)));
	float shade = 1.0 - (1.0 - cloudsAt(above)) * (1.0 - 0.4 * highCloudAt(above));
	float shadow = 1.0 - uCloudShadow * shade;
	float sunHeight = dot(uSun, uRingAxis);
	float toRing = abs(sunHeight) > 0.001 ? -dot(round, uRingAxis) / sunHeight : 0.0;
	if (toRing > 0.0) shadow *= 1.0 - 0.85 * ringDensity(round + uSun * toRing, uPixel);
	shadow *= outOfShade(round);
	float toSun = max(dot(round, normalize(uSun + vec3(0, 0, 1))), 0.0);
	float glint = pow(toSun, 110.0) * max(ground.a * uGlint, wet * 0.8) * shadow;
	vec3 mirrored = vec3(0.0);
	float sea = max(ground.a, wet) * uSea;
	if (sea > 0.0) {
		// Waves spread the sun's reflection into a wide path of glitter, brighter where the sea is seen edge on.
		float chop = texture(uGrainMap, spot * 23.0 + uTime / 400.0).a * 0.6;
		chop += texture(uGrainMap, spot * 71.0 - uTime / 250.0).a * 0.4;
		float glitter = mix(1.0, smoothstep(0.42, 0.7, chop) * 2.2, closeUp());
		float edge = pow(1.0 - round.z, 4.0);
		float path = (pow(toSun, 14.0) * 0.16 + pow(toSun, 45.0) * 0.5 * glitter) * (1.0 + 2.0 * edge);
		// Toward the edge of the planet the sea shows the sky more than its own color.
		vec3 sky = uVeil.rgb * edge * 0.45 * smoothstep(-0.05, 0.3, facing);
		mirrored = (vec3(1.0, 0.93, 0.8) * path * shadow + sky) * uSunColor * sea;
	}

	vec3 light = vec3(2.1, 1.98, 1.82) * uSunColor * sun * shadow + vec3(0.006, 0.009, 0.016);
	light *= mix(vec3(1.0), vec3(1.0, 0.5, 0.26), uSunset * (1.0 - smoothstep(0.0, 0.45, facing)));
	light *= pastMoon(round, uMoons[0]) * pastMoon(round, uMoons[1]) * pastMoon(round, uMoons[2]);
	vec3 lit = ground.rgb * ground.rgb * light + vec3(0.3, 0.27, 0.21) * uSunColor * glint + mirrored;
	float sheen = pow(max(dot(normal, normalize(uSun + vec3(0, 0, 1))), 0.0), 18.0) * ground.a * uSheen;
	lit += (ground.rgb * ground.rgb * 5.0 + 0.25) * uSunColor * sheen * shadow * step(0.0, facing);
	if (uGlow.r + uGlow.g + uGlow.b > 0.0) {
		// Molten rock is never one flat color: currents in it run hotter and cooler, cooling magma is
		// darker and deeper in color, the hottest is pale, and it lights the land beside it.
		float currents = texture(uGrainMap, spot * 2.6 + vec3(0.0, uTime / 240.0, 0.0)).a * 0.5;
		currents += texture(uGrainMap, spot * 7.0 - vec3(uTime / 180.0, 0.0, 0.0)).a * 0.3;
		float heat = ground.a * (0.6 + currents);
		float power = max(uGlow.r, max(uGlow.g, uGlow.b));
		vec3 cooling = uGlow * uGlow * vec3(1.0, 0.55, 0.5) * 0.35;
		vec3 palest = mix(uGlow, mix(vec3(1.0), vec3(1.0, 0.8, 0.35), 0.6) * power, 0.55) * 1.25;
		vec3 magma = mix(cooling, uGlow * 0.85, smoothstep(0.15, 0.6, heat));
		magma = mix(magma, palest, smoothstep(0.65, 1.0, heat));
		lit += magma * smoothstep(0.0, 0.15, heat);
		lit += uGlow * texture(uColorMap, spot, 5.0).a * 0.3 * (1.0 - ground.a);
	}
	lit += uPatchColor * locked * uPatches.w * 1.5;
	lit += uEmbers * ember;
	lit += uHeat * (0.04 + 5.0 * pow(dot(ground.rgb * ground.rgb, vec3(0.33)), 1.5)) * (0.45 + 0.55 * round.z);
	float day = sun * shadow * max(uSunColor.r, max(uSunColor.g, uSunColor.b));
	float night = 1.0 - smoothstep(0.02, 0.3, day);
	lit += (uCityLight * city.r + vec3(0.5) * uCityLight.g * pow(city.r, 3.0)) * night;
	float patchy = texture(uGrainMap, spot * 2.1).a * 0.5 + texture(uGrainMap, spot * 4.7).a * 0.3;
	patchy += texture(uGrainMap, spot * 9.3).a * 0.2;
	if (uNightGlow.a > 0.0) {
		// In the seas where there are any, in drifts that come and go.
		float drifts = 0.5 + 0.5 * sin(dot(spot, vec3(3.1, 4.3, -2.2)) + 2.0 * sin(dot(spot, vec3(-2.3, 1.1, 3.7))));
		drifts *= drifts * (0.5 + patchy);
		float dark = 1.0 - smoothstep(-0.3, -0.05, facing);
		lit += uNightGlow.rgb * uNightGlow.a * mix(1.0, ground.a, uGlint) * drifts * 0.25 * dark;
	}
	float hidden = uVeil.a;
	if (uDust > 0.0) {
		float front = sin(dot(spot, vec3(2.1, 3.3, 1.7)) + uTime / 900.0) * cos(dot(spot, vec3(-3.1, 1.2, 2.6)));
		float storm = 0.5 + 0.3 * front + (patchy - 0.5) * 0.5;
		hidden = max(hidden, smoothstep(0.9 - uDust * 0.9, 1.15 - uDust * 0.9, storm) * 0.93);
	}
	if (hidden > 0.0) {
		// Thick air: what shows is its own top, lit softly well past the edge of day.
		float latitude = (round * uBasis).y;
		float drift = texture(uGrainMap, spot * 0.35 + vec3(0.0, uTime / 1800.0, 0.0)).a - 0.5;
		float layers = sin(latitude * 17.0 + drift * 7.0) * 0.6 + sin(latitude * 41.0 - drift * 11.0) * 0.4;
		vec3 top = uVeil.rgb * uSunColor * (0.015 + 1.25 * smoothstep(-0.3, 0.75, facing)) * shadow;
		top *= 1.0 + uVeilLayers * 0.22 * layers;
		lit = mix(lit, top, 1.0 - pow(1.0 - hidden, 1.0 / max(round.z, 0.2)));
	}
	lit += uAirglow.rgb * uAirglow.a * pow(1.0 - round.z, 5.0) * night;
	if (uAurora.r + uAurora.g + uAurora.b > 0.0) {
		// Around the axis rather than on the ground, so it stays put while the planet turns under it.
		vec3 axial = round * uBasis;
		float around = atan(axial.z, axial.x);
		float ring = abs(axial.y) - 0.86 - 0.025 * sin(around * 3.0 + uTime * 0.11);
		float curtain = 0.55 + 0.45 * sin(around * 11.0 + uTime * 0.5 + 2.5 * sin(around * 4.0 - uTime * 0.17));
		lit += uAurora * exp(-ring * ring * 520.0) * curtain * (1.0 - 0.85 * smoothstep(0.0, 0.35, day));
	}
	if (uLightning > 0.0) {
		vec3 q = spot * 6.0;
		vec3 cell = floor(q) + floor(uTime * 7.0) * 0.618;
		float strike = fract(sin(dot(cell, vec3(12.9898, 78.233, 37.719))) * 43758.5453);
		vec3 off = fract(q) - 0.5;
		// A flash is seen through the clouds it lights, so it takes most of its color from them.
		vec3 tint = ground.rgb * ground.rgb;
		tint = mix(vec3(0.7, 0.78, 1.0), tint / max(max(tint.r, max(tint.g, tint.b)), 0.02), 0.75);
		lit += tint * step(1.0 - 0.004 * uLightning, strike) * exp(-dot(off, off) * 16.0) * night;
	}
	color = vec4(pow(min(lit, 1.0), vec3(1.0 / 2.2)), 1.0);
	if (gap > 0.0) color = mix(color, throughGap(spot, round.z * 2.0), gap);
	color *= inside;
}`;

/** Plumes thrown up from vents on the ground, which show best where they rise past the planet's edge. */
export const PLUME_FRAGMENT = `#version 300 es
precision highp float;
in vec2 vPoint;
/** Where each vent is on the planet, and how high its plume goes, in planet radii. */
uniform vec4 uVents[12];
uniform int uVentCount;
uniform vec3 uPlumeColor;
/** Gas blown off by the star: its color, and how far it trails in planet radii. */
uniform vec4 uTail;
uniform vec4 uMoons[3];
uniform vec3 uMoonColor;
uniform float uMoonSeed;
uniform float uTurn;
uniform float uTime;
out vec4 color;
${VIEW}
${MOON}
/** Whether a moon at xyz with radius w covers \`p\`, which it can't from behind the planet. */
bool onMoon(vec2 p, vec4 moon) {
	if (moon.w <= 0.0 || (moon.z < 0.0 && length(p) < 1.0)) return false;
	return length(p - moon.xy) < max(moon.w, uPixel * 1.5);
}

void main() {
	vec2 p = vPoint * uReach;
	float r = length(p);
	float cover = 0.0;
	float bright = 0.0;
	for (int i = 0; i < uVentCount; i++) {
		vec3 up = uBasis * turn(uVents[i].xyz, -uTurn);
		float lean = length(up.xy);
		// One on the far side only shows where it rises past the edge.
		if (lean < 0.05 || (up.z < 0.0 && r < 1.0)) continue;
		vec2 way = up.xy / lean;
		vec2 from = p - up.xy;
		float along = dot(from, way) / (uVents[i].w * lean);
		if (along < 0.0 || along > 1.0) continue;
		float across = dot(from, vec2(-way.y, way.x)) / (uVents[i].w * (0.07 + 0.5 * along));
		float pulse = 0.8 + 0.2 * sin(uTime * 1.7 + float(i) * 2.4 - along * 6.0);
		float shape = exp(-across * across * 2.2) * smoothstep(0.0, 0.06, along) * (1.0 - along) * pulse * 1.6;
		cover += shape;
		bright += shape * smoothstep(-0.3, 0.2, dot(up, uSun) + along * uVents[i].w);
	}
	vec4 shown = vec4(0.0);
	if (cover > 0.0) {
		vec3 lit = uPlumeColor * uSunColor * (0.03 + 1.6 * bright / cover);
		shown = vec4(pow(min(lit, 1.0), vec3(1.0 / 2.2)), 1.0) * min(cover, 1.0) * 0.85;
	}
	vec2 away = -uSun.xy;
	float lean = length(away);
	// The tail points away from the star, so with the star behind the viewer the planet hides it.
	if (uTail.a > 0.0 && lean > 0.05 && (uSun.z < 0.0 || r > 1.0)) {
		away /= lean;
		float along = dot(p, away);
		float across = dot(p, vec2(-away.y, away.x)) / (0.95 + 0.3 * max(along, 0.0));
		float gas = exp(-across * across * 1.6) * smoothstep(-0.3, 0.6, along);
		gas *= 1.0 - smoothstep(1.0, 1.0 + uTail.a * lean, along);
		gas *= 0.85 + 0.15 * sin(across * 13.0 + sin(along * 4.0 - uTime * 0.6) * 1.5);
		shown += vec4(pow(uTail.rgb, vec3(1.0 / 2.2)), 1.0) * gas * 0.5 * (1.0 - shown.a);
	}
	vec4 moon = vec4(0.0);
	float which = 0.0;
	if (onMoon(p, uMoons[2])) {
		moon = uMoons[2];
		which = 2.0;
	}
	if (onMoon(p, uMoons[1])) {
		moon = uMoons[1];
		which = 1.0;
	}
	if (onMoon(p, uMoons[0])) {
		moon = uMoons[0];
		which = 0.0;
	}
	if (moon.w > 0.0) {
		float wide = max(moon.w, uPixel * 1.5);
		float behind = dot(moon.xyz, uSun);
		float lit = behind < 0.0 ? smoothstep(0.96, 1.03, length(moon.xyz - uSun * behind)) : 1.0;
		float seed = uMoonSeed + which * 5.3;
		shown = moonOver(shown, (p - moon.xy) / wide, uMoonColor, lit, atan(moon.x, moon.z), seed, uPixel / wide);
	}
	if (shown.a <= 0.0) discard;
	color = shown;
}`;

export const ATMOSPHERE_FRAGMENT = `#version 300 es
precision highp float;
precision highp sampler3D;
in vec2 vPoint;
uniform float uThickness;
uniform float uHaze;
uniform vec3 uAir;
uniform vec3 uCloudColor;
/** How far the clouds range from their one color. */
uniform float uCloudTones;
uniform float uHasClouds;
/** Height 0 is no shell. */
uniform float uShellHeight;
uniform vec3 uShellColor;
/** How much it covers over the face and along the edge. */
uniform vec2 uShellCover;
uniform float uShellSoft;
uniform float uShellGlow;
uniform float uSunset;
/** Aurora, which is above the clouds. */
uniform vec3 uAurora;
uniform float uTime;
out vec4 color;
uniform float uTurn;
${VIEW}
${DETAIL}
${WOUND}
${CLOUDS}
const float CLOUD_HEIGHT = 1.012;

void main() {
	vec2 p = vPoint * uReach;
	float r = length(p);
	color = vec4(0.0);

	float cr = r / CLOUD_HEIGHT;
	if (uHasClouds > 0.0 && cr < 1.0) {
		vec3 top = vec3(p / CLOUD_HEIGHT, sqrt(1.0 - cr * cr));
		float low = cloudsAt(top);
		float high = highCloudAt(top);
		float density = 1.0 - (1.0 - low) * (1.0 - high);
		if (uWound.w > 0.0) density *= smoothstep(-0.02, 0.12, woundAt(turn(top * uBasis, uTurn)));
		// Thicker cloud on the sunward side throws shade, which gives the tops some depth.
		float ahead = cloudsAt(normalize(top + uSun * 0.035));
		float facing = dot(top, uSun);
		float sun = smoothstep(-0.08, 0.75, facing) * (1.0 - 0.5 * clamp(ahead - density * 0.55, 0.0, 1.0));
		vec3 warm = mix(vec3(1.0, 0.72, 0.55), vec3(1.0), smoothstep(0.0, 0.35, facing));
		vec3 sunny = warm * uSunColor * pow(sun, 1.4) * 1.15 * outOfShade(top);
		// Not one white: thin cloud is greyer and a little blue, the thickest has grey in it, high cloud
		// is icy, and whole regions lean warm or cool.
		vec3 q = turn(top * uBasis, uCloudTurn.x);
		float region = texture(uGrainMap, q * 1.1).a;
		float mottle = texture(uGrainMap, q * 4.3 + 0.31).a;
		vec3 shade = mix(vec3(0.74, 0.79, 0.88), vec3(1.0), smoothstep(0.15, 0.75, low));
		shade *= 1.0 - 0.2 * smoothstep(0.8, 1.0, low) * smoothstep(0.45, 0.7, mottle);
		shade *= mix(vec3(0.9, 0.93, 1.0), vec3(1.0, 0.96, 0.9), smoothstep(0.35, 0.65, region));
		shade = mix(shade, vec3(0.9, 0.95, 1.0), high * (1.0 - low));
		vec3 lit = uCloudColor * mix(vec3(1.0), shade, uCloudTones) * (sunny + vec3(0.003, 0.004, 0.007));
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
	if (uWound.w > 0.0) alpha *= smoothstep(-0.25, 0.1, woundAt(turn(normal * uBasis, uTurn)));
	vec3 air = mix(vec3(0.75, 0.3, 0.14), uAir, smoothstep(-0.25, 0.3 + 0.5 * uSunset, facing)) * tint;
	color = vec4(pow(air, vec3(1.0 / 2.2)), 1.0) * alpha + color * (1.0 - alpha);
	if (r < 1.0 && uAurora.r + uAurora.g + uAurora.b > 0.0) {
		// Around the axis rather than on the ground, so it stays put while the planet turns under it.
		vec3 axial = normal * uBasis;
		float around = atan(axial.z, axial.x);
		float ring = abs(axial.y) - 0.86 - 0.025 * sin(around * 3.0 + uTime * 0.11);
		float curtain = 0.55 + 0.45 * sin(around * 11.0 + uTime * 0.5 + 2.5 * sin(around * 4.0 - uTime * 0.17));
		vec3 glow = uAurora * exp(-ring * ring * 520.0) * curtain * (1.0 - 0.85 * smoothstep(0.0, 0.5, day));
		color.rgb += pow(min(glow, 1.0), vec3(1.0 / 2.2));
	}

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
${MOON}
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
	// Seen nearly from the side, a pixel covers much of the rings, so it takes the average.
	float slant = smoothstep(0.03, 0.12, blur);
	int samples = slant > 0.0 ? 9 : 1;
	float pattern = 0.0;
	float sum = 0.0;
	for (int i = 0; i < samples; i++) {
		float off = ((float(i) - 0.5) / 8.0 - 0.5) * blur * (uRing.y - uRing.x);
		vec3 at = i == 0 ? spot : spot * (1.0 + off / radius);
		float found = ringPattern(at, i == 0 ? blur : blur / 8.0);
		if (i == 0) pattern = found;
		else sum += found;
	}
	pattern = mix(pattern, sum / 8.0, slant);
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
		int layers = uRingRocks > 0.0 ? 2 : 0;
		for (int i = 0; i < layers; i++) {
			float size = uRingRockSize * (i == 0 ? 0.45 : 1.0);
			color = ringRocks(color, p, radius, around, size, i == 0 ? 11.0 : 0.0, blur);
		}
	}
	if (uRingShepherd > 0.0 && uRingGapWidth > 0.0) {
		float turn = 6.2831853 * fract(uRingHour * SHEPHERD_LAPS);
		float far = mix(uRing.x, uRing.y, uRingGap);
		vec3 moon = (uRingSide * cos(turn) + cross(uRingAxis, uRingSide) * sin(turn)) * far;
		float wide = max(0.012 + 0.03 * uRingShepherd, uPixel * 1.5);
		if (moon.z > 0.0 || length(p) > 1.0)
			color = moonOver(color, (p - moon.xy) / wide, uRingPrimary, ringShade(moon), turn, mod(uRingSeed, 97.0), uPixel / wide);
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
precision highp sampler3D;
in vec2 vPoint;
uniform samplerCube uColorMap;
/** Turns of three layers, which slide over each other so the surface boils. */
uniform vec3 uTurns;
uniform vec2 uFlowPhase;
uniform float uCorona;
uniform vec3 uHot;
uniform vec3 uPrimary;
uniform vec3 uSecondary;
/** How much of it is dark spots, 0 to 1. */
uniform float uSpots;
uniform float uOblate;
/** How thick the disc around it is, and how far out it reaches. */
uniform vec2 uDisc;
/** Where its companion star is, and the companion's radius. */
uniform vec4 uCompanion;
uniform float uStream;
/** The companion's color. The last part is 0 for one that's too small to need any. */
uniform vec4 uCompanionColor;
/** The wide disc of dust: how thick it is, how far out it reaches, how many gaps it has and its seed. */
uniform vec4 uDust;
uniform vec3 uStarlight;
/** How bright a nova is, how far out its shell has got, and how much of the shell is left. */
uniform vec3 uNova;
/** Where dust is as it crosses the star, how much light it keeps off, and its shape. */
uniform vec3 uDip;
out vec4 color;
${VIEW}
${DETAIL}
/** The dust at a point of the disc: how much there is, and how lit up it is. */
vec2 dustAt(vec3 at, float far) {
	const float NEAREST = 1.7;
	float along = (far - NEAREST) / (uDust.y - NEAREST);
	if (along <= 0.0 || along >= 1.0) return vec2(0.0);
	vec3 way = at / far * uBasis;
	float blur = clamp(uPixel * 30.0, 0.0, 1.0);
	float bands = 0.5 + 0.5 * sin(far * 9.0 + sin(far * 3.7 + uDust.w) * 2.5);
	bands = mix(bands, 0.5 + 0.5 * sin(far * 31.0 + sin(far * 7.0) * 2.0), 0.35 * (1.0 - blur));
	float cover = (0.55 + 0.45 * bands) * smoothstep(0.0, 0.12, along) * pow(1.0 - along, 0.8);
	for (float i = 0.0; i < uDust.z; i++) {
		float own = fract(sin(uDust.w * 3.1 + i * 17.7) * 437.58);
		float place = (i + 0.75 + 0.35 * own) / (uDust.z + 0.9);
		float wide = 0.025 + 0.055 * fract(own * 7.3);
		float off = abs(along - place) / wide;
		cover *= mix(0.06, 1.0, smoothstep(0.35, 1.3, off)) * (1.0 + 0.35 * exp(-pow((off - 1.5) * 2.5, 2.0)));
	}
	float mottle = texture(uColorMap, turn(way, uTurns.x * 0.3 + far * 0.02)).g;
	cover *= 0.55 + 0.9 * mottle;
	float onward = 0.75 + 0.55 * at.z / far;
	return vec2(cover * uDust.x, onward / (0.55 + far * far * 0.05));
}

float flames(vec2 around, float height, float phase) {
	vec3 d = normalize(vec3(around, height * 1.1 - phase * 0.55));
	vec4 plasma = texture(uColorMap, turn(d, uTurns.z));
	return plasma.g * 0.75 + plasma.r * 0.45;
}

void main() {
	vec2 raw = vPoint * uReach;
	vec3 up = uBasis[1];
	// Squashed along its axis as seen from here, so everything below draws a flattened star.
	vec2 p = raw + up.xy * dot(raw, up.xy) * (1.0 / (1.0 - uOblate) - 1.0);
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
		float close = closeUp();
		if (close > 0.0) heat += grainAt(turn(bent, uTurns.y) * 11.0) * close * 0.3;
		if (uSpots > 0.0) {
			// Cool areas away from the poles, each dark in the middle with a paler edge.
			float cool = under.b + (under.r - 0.5) * 0.12 + abs(spot.y) * 0.25;
			float edge = 0.34 * uSpots;
			heat -= 0.5 * (1.0 - smoothstep(edge - 0.05, edge, cool));
			heat = max(heat - 0.18 * (1.0 - smoothstep(edge, edge + 0.07, cool)), 0.02);
		}
		heat += uOblate * (abs(spot.y) - 0.45) * 0.9;
		float rim = pow(1.0 - round.z, 2.2);
		heat += rim * 0.28;
		lit = mix(uSecondary, uPrimary, smoothstep(0.12, 0.5, heat));
		lit = mix(lit, uHot, smoothstep(0.46, 0.95, heat));
		lit *= 0.55 + 0.9 * heat;
		lit += uPrimary * rim * 0.5;
	}

	float height = max(r - 1.0, 0.0);
	if (uOblate > 0.0) {
		// Over the poles the flames reach as far out as they do at the middle.
		float polar = clamp((r - length(raw)) / max(r * uOblate, 0.0001), 0.0, 1.0);
		height *= mix(1.0, uCorona / ((1.0 + uCorona) / (1.0 - uOblate) - 1.0), polar);
	}
	vec2 around = p / max(r, 0.001);
	float flame = 0.0;
	if (height < uCorona)
		flame = mix(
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
	float solid = inside;
	if (uDust.x > 0.0) {
		float lean = abs(up.z) < 0.05 ? 0.05 : up.z;
		vec3 at = vec3(raw, -dot(up.xy, raw) / lean);
		float far = length(at);
		if (at.z > 0.0 || inside < 0.5) {
			vec2 dust = dustAt(at, far);
			vec3 tan_ = uStarlight * mix(vec3(1.0, 0.7, 0.42), vec3(0.62, 0.36, 0.25), clamp(far / uDust.y, 0.0, 1.0));
			float cover = min(dust.x, 0.95);
			lit = lit * (1.0 - cover * 0.75) + tan_ * dust.y * cover;
			solid = max(solid, cover * 0.6);
		}
	}
	if (uDisc.x > 0.0) {
		float tilt = abs(up.z) < 0.06 ? 0.06 : up.z;
		vec3 at = vec3(raw, -dot(up.xy, raw) / tilt);
		float far = length(at);
		float along = (far - 1.12) / (uDisc.y - 1.12);
		if (along > 0.0 && along < 1.0 && (at.z > 0.0 || inside < 0.5)) {
			float lanes = 0.65 + 0.35 * sin(far * 38.0 + sin(far * 11.0) * 3.0);
			float mottle = texture(uColorMap, turn(normalize(at) * uBasis, uTurns.x * 2.0)).g;
			float cover = uDisc.x * lanes * (0.6 + 0.8 * mottle) * smoothstep(0.0, 0.08, along);
			cover = clamp(cover * pow(1.0 - along, 1.5), 0.0, 1.0);
			vec3 cooler = mix(uPrimary, uSecondary * 1.5, smoothstep(0.2, 1.0, along));
			lit = mix(lit, mix(uHot, cooler, smoothstep(0.0, 0.35, along)) * 1.2, cover);
			solid = max(solid, cover * 0.9);
		}
	}
	if (uCompanion.w > 0.0 && (uCompanion.z > 0.0 || inside < 0.5)) {
		vec2 middle = uCompanion.xy;
		float span = max(length(middle), 0.001);
		vec2 way = middle / span;
		float out_ = dot(raw, way);
		if (uStream > 0.0 && out_ > 0.9 && out_ < span) {
			// Gas pulled off the star in a bridge that bends and thins on its way across.
			float t = (out_ - 0.9) / max(span - 0.9, 0.01);
			float off = dot(raw, vec2(-way.y, way.x)) - sin(t * 3.14159) * 0.1 * span;
			float wide = mix(0.2, 0.04, t);
			float gas = exp(-off * off / (wide * wide)) * (0.75 + 0.25 * sin(t * 30.0 - uTurns.x * 60.0));
			lit += mix(uPrimary, uHot, t) * gas * uStream * (1.0 - inside);
		}
		float d = length(raw - middle) / uCompanion.w;
		float edge = uPixel / uCompanion.w;
		float body = 1.0 - smoothstep(1.0 - edge, 1.0 + edge, d);
		if (uCompanionColor.a > 0.0) {
			vec3 tint = uCompanionColor.rgb;
			vec2 q = (raw - middle) / uCompanion.w;
			vec3 round = vec3(q, sqrt(max(1.0 - d * d, 0.0)));
			vec3 spot = normalize(round + vec3(0.0, 0.0, 0.001)) * uBasis;
			vec4 under = texture(uColorMap, turn(spot, uTurns.x + 2.0));
			vec4 over = texture(uColorMap, turn(normalize(spot + (under.rgb - 0.5) * 0.16), uTurns.y + 1.0));
			float rim = pow(1.0 - round.z, 2.2);
			float heat = 0.3 * under.r + 0.3 * over.r + 0.5 * max(under.g, over.g) + rim * 0.28;
			vec3 ball = mix(tint * tint * 0.35, tint, smoothstep(0.1, 0.5, heat));
			ball = mix(ball, mix(tint, vec3(1.0), 0.6), smoothstep(0.46, 1.0, heat));
			ball *= 0.5 + 0.75 * heat;
			float past = max(d - 1.0, 0.0);
			lit += tint * (0.4 * exp(-past * 9.0) + 0.14 * exp(-past * 3.0) * smoothstep(1.0, 0.5, past)) * (1.0 - body);
			lit = mix(lit, ball, body);
		} else {
			vec3 small = mix(uHot, vec3(1.0), 0.6);
			lit += small * 0.6 * exp(-max(d - 1.0, 0.0) * 2.5) * (1.0 - body);
			lit = mix(lit, small * (1.25 - 0.3 * d * d), body);
		}
		solid = max(solid, body);
	}
	if (uNova.z > 0.0) {
		vec2 off = raw - uCompanion.xy;
		float away = length(off);
		vec2 way = off / max(away, 0.001);
		float torn = texture(uColorMap, normalize(vec3(way, 0.35))).r;
		float turned = atan(way.y, way.x);
		float uneven = sin(turned * 2.0 + 1.0) + 0.5 * sin(turned * 5.0 + 4.0);
		float shell = uNova.y * (1.0 + 0.035 * uneven);
		float past = (away - shell) / (0.06 + shell * 0.13);
		float front = exp(-past * past) + 0.35 * smoothstep(shell, 0.0, away) * smoothstep(0.0, 0.3, away / max(shell, 0.01));
		vec3 cooled = mix(vec3(1.0, 0.8, 0.55), vec3(0.7, 0.16, 0.09), smoothstep(0.0, 0.5, 1.0 - uNova.z));
		lit += cooled * front * (0.6 + 0.5 * torn) * uNova.z * uNova.z * smoothstep(0.0, 0.5, shell) * 0.55;
		lit += vec3(1.0, 0.92, 0.8) * uNova.x * (exp(-away * 2.2) + 2.0 * exp(-away * 9.0));
	}
	if (uDip.y > 0.0) {
		vec2 pole = length(up.xy) > 0.001 ? normalize(up.xy) : vec2(0.0, 1.0);
		vec2 at = vec2(dot(raw, vec2(pole.y, -pole.x)) - uDip.x, dot(raw, pole));
		vec2 shaped = at * vec2(at.x > 0.0 ? 2.2 : 0.75, 1.25);
		vec3 way = normalize(vec3(at * 0.9, 1.0));
		float rough = texture(uColorMap, turn(way, uDip.z)).r * 0.6;
		rough += texture(uColorMap, turn(normalize(vec3(at * 2.4, 1.0)), uDip.z + 2.0)).g * 0.4;
		float dust = smoothstep(1.05, 0.25, length(shaped) + (0.5 - rough) * 1.3) * uDip.y;
		lit *= exp(-dust * vec3(2.2, 3.3, 4.4));
		solid = max(solid, dust * 0.5 * smoothstep(1.6, 1.0, r));
	}
	vec3 shown = pow(clamp(lit, 0.0, 1.0), vec3(1.0 / 2.2));
	color = vec4(shown, mix(max(shown.r, max(shown.g, shown.b)), 1.0, solid));
}`;
