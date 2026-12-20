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

float ringDensity(float radius, float blur) {
	if (uRing.y <= uRing.x) return 0.0;
	float at = (radius - uRing.x) / (uRing.y - uRing.x);
	float soft = clamp(blur, 0.006, 0.08);
	float density = 0.3 + 0.9 * ringlets(at, uRinglets, blur);
	density *= 0.55 + 0.9 * ringlets(at, uRinglets * 3.83, blur);
	density *= 0.7 + 0.6 * ringlets(at, uRinglets * 15.0, blur);
	density *= mix(0.3, 1.0, smoothstep(0.02, 0.28, at));
	float gap = uRingGapWidth * 0.5;
	if (gap > 0.0) density *= mix(0.06, 1.0, smoothstep(gap, gap + soft * 2.0, abs(at - uRingGap)));
	density *= smoothstep(0.0, soft * 3.0, at) * (1.0 - smoothstep(1.0 - soft * 3.0, 1.0, at));
	return clamp(density, 0.0, 1.0) * uRingOpacity;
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
	if (toRing > 0.0) shadow *= 1.0 - 0.85 * ringDensity(length(round + uSun * toRing), uPixel);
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
out vec4 color;
${VIEW}
${RINGS}
void main() {
	vec2 p = vPoint * uReach;
	vec3 axis = uRingAxis;
	// The view is flat on, so each pixel looks straight back at one point of the rings.
	float tilt = abs(axis.z) < 0.02 ? 0.02 : axis.z;
	vec3 spot = vec3(p, -dot(axis.xy, p) / tilt);
	float radius = length(spot);
	float density = ringDensity(radius, fwidth(radius) / (uRing.y - uRing.x));
	float r = length(p);
	if (spot.z < 0.0) density *= smoothstep(1.0 - uPixel, 1.0 + uPixel, r);
	if (density <= 0.0) discard;

	float along = dot(spot, uSun);
	float offLine = length(spot - uSun * along);
	float shade = along < 0.0 ? smoothstep(0.96, 1.03, offLine) : 1.0;
	shade *= outOfShade(spot);
	float litSide = dot(axis, uSun) * axis.z > 0.0 ? 1.0 : 0.4;
	float at = (radius - uRing.x) / (uRing.y - uRing.x);
	vec3 dust = mix(uRingSecondary, uRingPrimary, smoothstep(0.25, 0.75, ringNoise(at * 9.0 + 40.0)));
	vec3 lit = dust * (1.5 * litSide * shade * uSunColor + 0.012);
	color = vec4(pow(min(lit, 1.0), vec3(1.0 / 2.2)), 1.0) * density;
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
