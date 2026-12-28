import type { PlanetSurface } from '$lib/types/orbitalVelocity';

/** What the land is like: one of the types of planet, or the tops of clouds. */
export type GroundKind = Exclude<PlanetSurface['type'], 'gas' | 'star'> | 'clouds';

/** The most buildings around the landing field. */
export const BUILDINGS = 7;

const COMMON = `#version 300 es
precision highp float;
precision highp int;
out vec4 color;

uniform vec2 uSize;
/** Sideways and up at the edges of the view for each unit ahead, and how far down the horizon is from the middle. */
uniform vec3 uLens;
uniform vec2 uOffset;
uniform vec3 uSun;
uniform vec3 uSunColor;
/** Always 0, which keeps the Windows shader compiler from writing every loop out in full. */
uniform int uLoops;

/** The sky overhead and along the horizon, and how fast distance fades into it. */
uniform vec3 uZenith;
uniform vec3 uHorizon;
uniform float uFog;
/** How much air there is to see: 0 is black sky and hard shadows. */
uniform float uAir;
uniform vec4 uCloud;
uniform vec3 uAurora;

/** Colors of the land, and its own settings: what each means depends on the type. */
uniform vec3 uLow;
uniform vec3 uHigh;
uniform vec3 uRock;
uniform vec3 uTop;
uniform vec3 uDeep;
uniform vec3 uGlow;
uniform vec4 uLand;

/** The axis rings go around, their inner and outer edge in planet radii, and how solid they are. */
uniform vec3 uRingAxis;
uniform vec3 uRing;
uniform vec3 uRingColor;
uniform vec3 uRingAccent;

/** Another world in the sky: where it is and how large, and its color. */
uniform vec4 uBody;
uniform vec3 uBodyColor;
/** 1 for a gas giant, which has bands. */
uniform float uBanded;

/** How much of a city there is, how high it is and how bright its windows are. */
uniform vec3 uCity;
uniform vec3 uLamp;
/** Where each building is, its size and its type. */
uniform vec4 uBuildings[${BUILDINGS}];
/** The middle of the landing pad, and its size. */
uniform vec3 uPad;

const float FAR = 60000.0;

float hash(vec2 p) {
	vec3 q = fract(vec3(p.xyx) * 0.1031);
	q += dot(q, q.yzx + 33.33);
	return fract((q.x + q.y) * q.z);
}

float noise(vec2 p) {
	vec2 i = floor(p);
	vec2 f = fract(p);
	f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
	return mix(
		mix(hash(i), hash(i + vec2(1, 0)), f.x),
		mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x),
		f.y
	);
}

const mat2 TURN = mat2(0.8, 0.6, -0.6, 0.8);

float fbm(vec2 p, int octaves) {
	float sum = 0.0;
	float weight = 0.5;
	for (int i = 0; i < octaves + uLoops; i++) {
		sum += weight * noise(p);
		p = TURN * p * 2.03 + 17.3;
		weight *= 0.5;
	}
	return sum;
}

/** Sharp crests with worn sides. */
float ridges(vec2 p, int octaves) {
	float sum = 0.0;
	float weight = 0.5;
	float before = 1.0;
	for (int i = 0; i < octaves + uLoops; i++) {
		float n = 1.0 - abs(noise(p) * 2.0 - 1.0);
		n *= n;
		sum += n * weight * before;
		before = n;
		p = TURN * p * 2.07 + 9.1;
		weight *= 0.5;
	}
	return sum;
}

/** How far from the landing field a place is, 0 on it. */
float wild(vec2 p) {
	return smoothstep(170.0, 1100.0, length(p - vec2(0.0, 130.0)));
}
`;

const MOUNTAINS = `
/** Mountains that start some way off, so the field looks out at them. */
float range(vec2 p, float from, float full, float size, float high, int octaves) {
	float far = smoothstep(from, full, length(p));
	if (far <= 0.0) return 0.0;
	float mass = smoothstep(0.3, 0.62, noise(p / size * 0.55 + uOffset.yx));
	return far * mass * ridges(p / size + uOffset, octaves) * high;
}
`;

/**
 * Each type gives the height of the land in meters, and its color with how much it glows in w.
 * uLand: for land and sea it's the share of sea, how high the mountains are, how far down snow comes
 * and how green it is.
 */
const LANDS: Record<GroundKind, string> = {
	terran: `
float land(vec2 p, int octaves) {
	float away = wild(p);
	float shore = dot(p, normalize(vec2(uOffset.x - 45.0, 60.0)));
	float rolling = (fbm(p * 0.0016 + uOffset, octaves) - 0.47) * 150.0;
	float sink = uLand.x * smoothstep(350.0, 2600.0, shore) * 70.0;
	float h = away * (rolling + 14.0 - sink);
	h += range(p, 1800.0, 9000.0, 5200.0, 700.0 + uLand.y * 2600.0, octaves);
	return h;
}

vec4 paint(vec3 p, vec3 n, float t) {
	float detail = fbm(p.xz * 0.05, 4) - 0.47;
	float patches = fbm(p.xz * 0.0032 + 40.0, 4);
	vec3 shown = mix(uHigh, uLow, smoothstep(0.62, 0.3, patches - (uLand.w - 0.5) * 0.7));
	shown *= 0.85 + detail * 0.9;
	shown = mix(shown, uRock * (0.8 + detail), smoothstep(0.86, 0.7, n.y + detail * 0.12));
	shown = mix(uGlow, shown, smoothstep(-8.0, 1.5, p.y + detail * 6.0) );
	float line = mix(2600.0, 150.0, uLand.z) + detail * 260.0;
	shown = mix(shown, uTop, smoothstep(line, line + 220.0, p.y) * smoothstep(0.5, 0.72, n.y));
	return vec4(shown, 0.0);
}`,
	dunes: `
float dune(vec2 p, float size) {
	float bend = noise(p / size * 0.35 + uOffset) * 3.0;
	float s = fract(p.y / size + bend + noise(p / size * 1.3) * 0.35);
	float side = s < 0.72 ? s / 0.72 : (1.0 - s) / 0.28;
	return side * side * (3.0 - 2.0 * side) * (0.35 + 0.65 * noise(p / size * 0.7 + 8.0));
}

float mesa(vec2 p) {
	float mass = fbm(p * 0.00042 + uOffset, 5);
	float edge = mix(0.68, 0.47, uLand.x);
	float up = smoothstep(edge, edge + 0.018, mass) + 0.7 * smoothstep(edge + 0.05, edge + 0.065, mass);
	return up * smoothstep(1500.0, 3200.0, length(p));
}

float land(vec2 p, int octaves) {
	float away = wild(p);
	float h = away * (dune(p, 420.0) * 46.0 * uLand.y + (fbm(p * 0.002, octaves) - 0.47) * 40.0);
	h += away * dune(p + 90.0, 95.0) * 5.0 * uLand.y;
	h += mesa(p) * 330.0 + mesa(p) * noise(p * 0.012) * 40.0;
	h += range(p, 7000.0, 18000.0, 7000.0, 500.0 + uLand.z * 2400.0, octaves);
	return h;
}

vec4 paint(vec3 p, vec3 n, float t) {
	float detail = fbm(p.xz * 0.06, 4) - 0.47;
	vec3 shown = mix(uLow, uHigh, smoothstep(0.35, 0.6, fbm(p.xz * 0.0012 + 12.0, 4)));
	shown *= 0.95 + detail * 0.5;
	float ripples = sin(p.z * 1.7 + noise(p.xz * 0.12) * 9.0) * exp(-t * 0.006);
	shown *= 1.0 + 0.07 * ripples;
	shown = mix(shown, uTop, smoothstep(0.985, 0.999, n.y) * 0.25);
	float layers = 0.5 + 0.5 * sin(p.y * 0.16 + detail * 5.0);
	shown = mix(shown, uRock * (0.6 + 0.55 * layers + detail), smoothstep(0.84, 0.66, n.y));
	return vec4(shown, 0.0);
}`,
	cratered: `
/** Bowls with raised rims, one at most in each cell. */
float craters(vec2 p, float cell) {
	vec2 at = floor(p / cell);
	float sum = 0.0;
	for (int i = 0; i < 9 + uLoops; i++) {
		vec2 c = at + vec2(i % 3, i / 3) - 1.0;
		float own = hash(c + uOffset);
		if (own > 0.55) continue;
		vec2 middle = (c + 0.3 + 0.4 * vec2(hash(c + 3.1), hash(c + 7.7))) * cell;
		float size = cell * (0.12 + 0.55 * own);
		float r = length(p - middle) / size;
		if (r > 2.2) continue;
		float bowl = r < 1.0 ? r * r - 1.0 : 0.0;
		float rim = 0.32 * exp(-abs(r - 1.0) * (r < 1.0 ? 7.0 : 3.2));
		sum += (bowl * 0.8 + rim) * size * 0.24;
	}
	return sum;
}

float land(vec2 p, int octaves) {
	float away = wild(p);
	float h = (fbm(p * 0.0011 + uOffset, octaves) - 0.47) * 190.0 * (0.4 + uLand.x);
	h += craters(p, 1700.0) * uLand.y + craters(p + 400.0, 430.0) * uLand.y;
	if (octaves > 5) h += craters(p, 90.0) * uLand.y;
	h = h * away + (1.0 - away) * craters(p + 60.0, 38.0) * 0.12;
	h += range(p, 3000.0, 12000.0, 6500.0, 700.0 + uLand.x * 700.0, octaves - 2);
	return h;
}

vec4 paint(vec3 p, vec3 n, float t) {
	float detail = fbm(p.xz * 0.09, 5) - 0.47;
	vec3 shown = mix(uLow, uHigh, smoothstep(0.38, 0.6, fbm(p.xz * 0.0013 + 6.0, 5)));
	shown *= 1.0 + detail * 0.9;
	shown = mix(shown, uTop, smoothstep(0.62, 0.8, noise(p.xz * 0.0021 + 31.0)) * 0.35);
	float stones = smoothstep(0.76, 0.84, noise(p.xz * 0.55)) * exp(-t * 0.004);
	shown *= 1.0 - 0.45 * stones;
	return vec4(shown, 0.0);
}`,
	ice: `
float cracks(vec2 p, float size) {
	vec2 q = p / size + (noise(p / size * 1.7) - 0.5) * 0.9;
	float way = abs(noise(q + uOffset) - 0.5);
	return 1.0 - smoothstep(0.0, 0.022, way);
}

float land(vec2 p, int octaves) {
	float away = wild(p);
	float blocks = floor(noise(p * 0.012 + uOffset) * 5.0) / 5.0;
	float broken = smoothstep(0.62 - uLand.x * 0.3, 0.7, fbm(p * 0.0011 + 5.0, 4) + 0.12);
	float h = away * (fbm(p * 0.0013 + uOffset, octaves) - 0.47) * 70.0;
	h += away * broken * blocks * 34.0 * (0.4 + uLand.x);
	h -= away * cracks(p, 900.0) * 14.0;
	h += range(p, 3200.0, 12000.0, 4800.0, 1500.0 + uLand.y * 900.0, octaves);
	return h;
}

vec4 paint(vec3 p, vec3 n, float t) {
	float detail = fbm(p.xz * 0.04, 5) - 0.47;
	vec3 shown = mix(uLow, uHigh, smoothstep(0.32, 0.6, fbm(p.xz * 0.0016 + 3.0, 4) + detail * 0.3));
	shown = mix(shown, uTop, smoothstep(0.8, 0.97, n.y) * 0.45);
	shown *= 1.0 + detail * 0.3;
	float split = max(cracks(p.xz, 900.0), cracks(p.xz + 70.0, 210.0) * 0.6 * exp(-t * 0.0012));
	shown = mix(shown, uRock, split * 0.8);
	shown = mix(shown, mix(uRock, uLow, 0.6) * 0.8, smoothstep(0.8, 0.5, n.y) * 0.7);
	return vec4(shown, 0.0);
}`,
	lava: `
vec2 plates(vec2 p, float size) {
	vec2 q = p / size + (vec2(noise(p / size * 2.1), noise(p / size * 2.1 + 9.0)) - 0.5) * 0.7;
	vec2 cell = floor(q);
	vec2 near = vec2(9.0);
	for (int i = 0; i < 9 + uLoops; i++) {
		vec2 c = cell + vec2(i % 3, i / 3) - 1.0;
		float d = distance(q, c + 0.15 + 0.7 * vec2(hash(c + uOffset), hash(c + uOffset + 5.0)));
		near = d < near.x ? vec2(d, near.x) : vec2(near.x, min(near.y, d));
	}
	return near;
}

float land(vec2 p, int octaves) {
	float away = wild(p);
	vec2 plate = plates(p, 340.0);
	float edge = smoothstep(0.0, 0.16, plate.y - plate.x);
	float h = away * (edge * 16.0 - 12.0 + (fbm(p * 0.004 + uOffset, octaves) - 0.47) * 60.0 * edge);
	vec2 cone = p - vec2(uOffset.x * 90.0 - 4200.0, 9500.0);
	float r = length(cone) / 5200.0;
	float slope = pow(max(1.0 - r, 0.0), 1.7);
	h += (slope - 0.55 * exp(-r * r * 160.0)) * 2700.0 * (0.92 + 0.16 * noise(p * 0.0016));
	h += range(p, 2600.0, 9000.0, 4200.0, 1500.0, octaves);
	return h;
}

vec4 paint(vec3 p, vec3 n, float t) {
	float detail = fbm(p.xz * 0.05, 5) - 0.47;
	vec3 shown = mix(uLow, uHigh, smoothstep(0.35, 0.62, fbm(p.xz * 0.003, 4) + detail * 0.4));
	shown *= 1.0 + detail;
	vec2 plate = plates(p.xz, 340.0);
	float gap = 1.0 - smoothstep(0.0, 0.035 + 0.06 * uLand.x, plate.y - plate.x);
	vec2 chip = plates(p.xz + 31.0, 58.0);
	float fine = (1.0 - smoothstep(0.0, 0.05, chip.y - chip.x)) * smoothstep(0.45, 0.65, noise(p.xz * 0.004));
	float hot = max(gap, fine * 0.5) * wild(p.xz) * step(p.y, 260.0);
	float river = smoothstep(0.93, 1.0, 1.0 - abs(noise(p.xz * 0.0011 + 4.0) - 0.5) * 2.0);
	hot = max(hot, river * smoothstep(300.0, 700.0, p.y) * 0.9);
	return vec4(shown, hot * (0.75 + detail));
}`,
	clouds: `
float land(vec2 p, int octaves) {
	float away = smoothstep(60.0, 500.0, length(p - vec2(0.0, 110.0)));
	float billow = 1.0 - abs(fbm(p * 0.0011 + uOffset, octaves) * 2.0 - 0.94);
	float h = -260.0 + away * billow * billow * 210.0;
	h += smoothstep(3000.0, 14000.0, length(p)) * pow(fbm(p * 0.00028 + uOffset, octaves), 3.0) * 3600.0;
	return h;
}

vec4 paint(vec3 p, vec3 n, float t) {
	float bands = fbm(vec2(p.x * 0.0001, p.z * 0.0012) + uOffset, 5);
	vec3 shown = mix(uLow, uHigh, smoothstep(0.35, 0.58, bands));
	shown = mix(shown, uTop, smoothstep(0.55, 0.7, bands) * 0.7);
	return vec4(shown * 1.15, 0.0);
}`
};

const SCENE = `
/** 0 where there's nothing, or the thing nearest to a place: its distance, and what it's made of. */
vec2 nearer(vec2 a, vec2 b) {
	return a.x < b.x ? a : b;
}

float box(vec3 p, vec3 half_) {
	vec3 q = abs(p) - half_;
	return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0);
}

float cylinder(vec3 p, float r, float h) {
	vec2 q = vec2(length(p.xz) - r, abs(p.y) - h);
	return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0);
}

/** 1 is painted metal, 2 has windows, 3 is glass, 4 is a lamp, 5 is trim, 6 is concrete. */
vec2 building(vec3 p, float s, float type) {
	if (type < 0.5) {
		// A control tower: a stalk, a glass room and a mast.
		vec2 d = vec2(cylinder(p - vec3(0, s * 0.95, 0), s * (0.1 + 0.05 * smoothstep(s, 0.0, p.y)), s * 0.95), 1.0);
		d = nearer(d, vec2(cylinder(p - vec3(0, s * 1.86, 0), s * 0.34, s * 0.05), 5.0));
		d = nearer(d, vec2(cylinder(p - vec3(0, s * 2.03, 0), s * (0.27 + 0.05 * (p.y / s - 1.95)), s * 0.13), 3.0));
		d = nearer(d, vec2(cylinder(p - vec3(0, s * 2.19, 0), s * 0.35, s * 0.035), 1.0));
		d = nearer(d, vec2(cylinder(p - vec3(0, s * 2.5, 0), s * 0.015, s * 0.3), 5.0));
		d = nearer(d, vec2(length(p - vec3(0, s * 2.82, 0)) - s * 0.035, 4.0));
		return nearer(d, vec2(box(p - vec3(s * 0.3, s * 0.14, 0), vec3(s * 0.7, s * 0.14, s * 0.4)), 2.0));
	}
	if (type < 1.5) {
		// A hangar: half a barrel with its door open.
		vec3 q = p / vec3(1.0, 0.8, 1.0);
		float shell = max(length(q.xy) - s, abs(p.z) - s * 1.3) * 0.8;
		float ribs = max(abs(length(q.xy) - s) - s * 0.025, abs(fract(p.z / s * 2.0 + 0.5) - 0.5) * s * 0.5 - s * 0.03) * 0.7;
		float hall = max(length(q.xy) - s * 0.86, abs(p.z + s * 0.4) - s * 1.4) * 0.8;
		vec2 d = vec2(max(shell, -hall), 1.0);
		d = nearer(d, vec2(max(ribs, abs(p.z) - s * 1.32), 5.0));
		return nearer(d, vec2(box(p - vec3(0, s * 0.66, -s * 0.2), vec3(s * 0.3, s * 0.02, s * 0.5)), 4.0));
	}
	if (type < 2.5) {
		// Living domes joined by a passage.
		vec2 d = vec2(length(p) - s * 0.8, 2.0);
		d = nearer(d, vec2(length(p - vec3(s * 1.3, 0, s * 0.3)) - s * 0.5, 1.0));
		d = nearer(d, vec2(cylinder(p, s * 0.86, s * 0.1), 5.0));
		vec3 q = p - vec3(s * 0.7, s * 0.12, s * 0.15);
		return nearer(d, vec2(max(length(q.yz) - s * 0.16, abs(q.x) - s * 0.5), 1.0));
	}
	if (type < 3.5) {
		// Fuel tanks on legs, with a pipe along them.
		vec3 q = p;
		q.x = abs(q.x) - s * 0.62;
		vec2 d = vec2(length(q - vec3(0, s * 0.72, 0)) - s * 0.5, 1.0);
		d = nearer(d, vec2(cylinder(q - vec3(0, s * 0.72, 0), s * 0.52, s * 0.03), 5.0));
		vec3 leg = vec3(abs(q.x) - s * 0.3, q.y - s * 0.3, abs(q.z) - s * 0.3);
		d = nearer(d, vec2(cylinder(leg, s * 0.035, s * 0.3), 5.0));
		return nearer(d, vec2(box(p - vec3(0, s * 0.12, -s * 0.6), vec3(s * 1.2, s * 0.05, s * 0.05)), 5.0));
	}
	if (type < 4.5) {
		// A terminal: stacked slabs with rows of windows.
		vec2 d = vec2(box(p - vec3(0, s * 0.2, 0), vec3(s * 1.5, s * 0.2, s * 0.5)), 2.0);
		d = nearer(d, vec2(box(p - vec3(s * 0.4, s * 0.52, 0), vec3(s * 0.8, s * 0.14, s * 0.36)), 2.0));
		d = nearer(d, vec2(box(p - vec3(0, s * 0.415, 0), vec3(s * 1.6, s * 0.018, s * 0.6)), 5.0));
		return nearer(d, vec2(box(p - vec3(s * 0.4, s * 0.675, 0), vec3(s * 0.86, s * 0.016, s * 0.42)), 5.0));
	}
	// A mast with floodlights.
	vec2 d = vec2(cylinder(p - vec3(0, s * 0.5, 0), s * 0.016, s * 0.5), 5.0);
	d = nearer(d, vec2(box(p - vec3(0, s, 0), vec3(s * 0.12, s * 0.035, s * 0.02)), 5.0));
	return nearer(d, vec2(box(p - vec3(0, s, -s * 0.03), vec3(s * 0.1, s * 0.022, s * 0.012)), 4.0));
}

vec2 port(vec3 p) {
	vec2 d = vec2(1e5, 0.0);
	for (int i = 0; i < ${BUILDINGS} + uLoops; i++) {
		vec4 b = uBuildings[i];
		if (b.z <= 0.0) continue;
		vec3 q = p - vec3(b.x, 0.0, b.y);
		float around = length(q.xz) - b.z * 2.2;
		if (around > 40.0) {
			d = nearer(d, vec2(around, 0.0));
			continue;
		}
		d = nearer(d, building(q, b.z, b.w));
	}
	return d;
}

vec3 portNormal(vec3 p, float e) {
	vec2 k = vec2(1, -1);
	vec3 sum = vec3(0.0);
	for (int i = 0; i < 4 + uLoops; i++) {
		vec3 way = i == 0 ? k.xyy : i == 1 ? k.yyx : i == 2 ? k.yxy : k.xxx;
		sum += way * port(p + way * e).x;
	}
	return normalize(sum);
}

float ground(vec2 p) {
	return land(p, 8);
}

vec3 groundNormal(vec2 p, float t) {
	float e = max(0.25, t * 0.0016);
	vec2 slope = vec2(0.0);
	for (int i = 0; i < 4 + uLoops; i++) {
		vec2 way = i == 0 ? vec2(1, 0) : i == 1 ? vec2(-1, 0) : i == 2 ? vec2(0, 1) : vec2(0, -1);
		slope -= way * ground(p + way * e);
	}
	return normalize(vec3(slope.x, 2.0 * e, slope.y));
}

/** How much sun gets to a place past the hills and the buildings. */
float sunlit(vec3 p, bool near) {
	float open = 1.0;
	float t = 4.0;
	for (int i = 0; i < 34 + uLoops; i++) {
		vec3 q = p + uSun * t;
		float over = q.y - land(q.xz, 4);
		open = min(open, 0.5 + 9.0 * over / t);
		if (open <= 0.0 || q.y > 3500.0) break;
		t += clamp(over * 0.8, 6.0 + t * 0.08, 900.0);
	}
	if (near) {
		t = 0.6;
		for (int i = 0; i < 40 + uLoops; i++) {
			float d = port(p + uSun * t).x;
			open = min(open, 0.5 + 14.0 * d / t);
			if (open <= 0.0 || t > 500.0) break;
			t += max(d, 0.4);
		}
	}
	open = clamp(open, 0.0, 1.0);
	return open * open * (3.0 - 2.0 * open);
}

vec3 stars(vec3 d) {
	vec3 a = abs(d);
	vec2 at = a.y > max(a.x, a.z) ? d.xz / a.y : a.x > a.z ? d.zy / a.x + 7.0 : d.xy / a.z + 15.0;
	vec3 sum = vec3(0.0);
	for (int i = 0; i < 2 + uLoops; i++) {
		vec2 cell = floor(at * (90.0 + 110.0 * float(i)));
		vec2 off = fract(at * (90.0 + 110.0 * float(i))) - 0.5;
		float own = hash(cell + float(i) * 31.0);
		vec2 middle = (vec2(hash(cell + 2.0), hash(cell + 4.0)) - 0.5) * 0.6;
		float shine = smoothstep(0.93, 1.0, own) * exp(-dot(off - middle, off - middle) * 90.0);
		sum += shine * mix(vec3(0.7, 0.8, 1.0), vec3(1.0, 0.85, 0.7), hash(cell + 9.0)) * 1.4;
	}
	return sum;
}

vec4 ringsAt(vec3 d) {
	if (uRing.z <= 0.0) return vec4(0.0);
	float along = dot(d, uRingAxis);
	if (abs(along) < 1e-4) return vec4(0.0);
	float t = -uRingAxis.y / along;
	if (t <= 0.0) return vec4(0.0);
	vec3 at = vec3(0.0, 1.0, 0.0) + d * t;
	float r = length(at);
	float share = (r - uRing.x) / (uRing.y - uRing.x);
	if (share < 0.0 || share > 1.0) return vec4(0.0);
	float bands = noise(vec2(share * 26.0, 3.0)) * 0.6 + noise(vec2(share * 90.0, 8.0)) * 0.4;
	float solid = smoothstep(0.0, 0.05, share) * smoothstep(1.0, 0.93, share);
	solid *= smoothstep(0.12, 0.5, bands) * uRing.z;
	float shade = length(at - uSun * dot(at, uSun));
	float lit = dot(at, uSun) < 0.0 ? smoothstep(0.96, 1.04, shade) : 1.0;
	vec3 shown = mix(uRingColor, uRingAccent, smoothstep(0.4, 0.7, noise(vec2(share * 12.0, 21.0))));
	return vec4(shown * (0.35 + bands) * mix(0.03, 1.0, lit) * 1.5, solid);
}

/** The air alone, without what's behind it. */
vec3 airAt(vec3 d) {
	float up = max(d.y, 0.0);
	vec3 sky = mix(uHorizon, uZenith, 1.0 - exp(-up * 4.2));
	float toward = max(dot(d, uSun), 0.0);
	sky += uSunColor * (0.14 * pow(toward, 6.0) + 0.22 * pow(toward, 48.0)) * uAir;
	return sky;
}

vec3 skyAt(vec3 d) {
	vec3 sky = airAt(d);
	float thin = 1.0 - uAir * 0.97;
	vec3 beyond = stars(d) * thin * thin;
	vec4 ring = ringsAt(d);
	beyond = mix(beyond, ring.rgb * mix(1.0, 1.6, uAir) + airAt(d) * 0.3, ring.a);
	float seen = ring.a * (1.0 - 0.45 * uAir);

	if (uBody.w > 0.0) {
		vec3 across = d - uBody.xyz * dot(d, uBody.xyz);
		float r = length(across) / uBody.w;
		if (r < 1.0 && dot(d, uBody.xyz) > 0.0) {
			vec3 n = normalize(across / uBody.w - uBody.xyz * sqrt(1.0 - r * r));
			vec2 at = vec2(n.y * 3.0, n.x + n.z) + uOffset;
			float marks = fbm(at * mix(vec2(1.6), vec2(2.4, 0.5), uBanded), 6);
			vec3 shown = uBodyColor * (0.45 + 1.2 * marks) * max(dot(n, uSun) + 0.04, 0.0) * 1.7;
			float edge = smoothstep(1.0, 0.985, r);
			beyond = mix(beyond, shown, edge);
			seen = max(seen, edge * smoothstep(0.0, 0.25, dot(n, uSun)) * (1.0 - 0.5 * uAir));
		}
	}
	float disc = smoothstep(0.99975, 0.99985, dot(d, uSun));
	beyond += uSunColor * disc * 30.0;
	float haze = exp(-max(d.y, 0.0) * 9.0) * uAir;
	sky = mix(sky + beyond * (1.0 - uAir * 0.6), sky * 0.45 + beyond, seen * (1.0 - haze));

	if (uAurora.r + uAurora.g + uAurora.b > 0.0 && d.y > 0.02) {
		float way = d.x / (d.y + 0.35) * 1.4;
		float fold = noise(vec2(way * 1.6 + uOffset.x, d.y * 1.5)) * 2.0;
		float curtain = exp(-pow((d.y - 0.22 - 0.1 * sin(way * 2.0 + fold * 3.0)) * 8.0, 2.0));
		sky += uAurora * curtain * (0.35 + 0.65 * noise(vec2(way * 26.0, 2.0))) * 0.5 * (1.0 - uAir * 0.85);
	}
	if (uCloud.w > 0.0 && d.y > 0.004) {
		vec2 at = d.xz / (d.y + 0.06) * 1.5 + uOffset;
		float shape = fbm(at + fbm(at * 1.4 + 6.0, 4), 6);
		float edge = mix(0.78, 0.36, uCloud.w);
		float cover = smoothstep(edge, edge + 0.22, shape) * smoothstep(0.004, 0.06, d.y);
		float thick = smoothstep(edge, edge + 0.4, fbm(at + uSun.xz * 0.16 + fbm(at * 1.4 + 6.0, 4), 5));
		vec3 lit = uCloud.rgb * (uSunColor * mix(0.95, 0.3, thick) + mix(uHorizon, uZenith, 0.5) * 0.75);
		lit += uSunColor * pow(max(dot(d, uSun), 0.0), 10.0) * 0.35 * (1.0 - thick);
		sky = mix(sky, mix(airAt(d), lit, smoothstep(0.0, 0.2, d.y) * 0.6 + 0.4), cover * 0.92);
	}
	return sky;
}

vec3 faded(vec3 shown, vec3 d, float t) {
	return mix(airAt(vec3(d.x, max(d.y, 0.0) * 0.5, d.z)), shown, exp(-t * uFog));
}

/** Rows of towers past the field, each row a flat wall of them, near ones first. */
vec4 cityAt(vec3 from, vec3 d, float limit, out float away) {
	away = 0.0;
	if (uCity.x <= 0.0 || d.z <= 0.0) return vec4(0.0);
	for (int row = 0; row < 6 + uLoops; row++) {
		float z = 720.0 + 330.0 * float(row);
		float t = (z - from.z) / d.z;
		if (t > limit) break;
		vec3 p = from + d * t;
		float wide = 34.0 + 9.0 * float(row);
		float column = floor(p.x / wide + float(row) * 0.37);
		float inside = fract(p.x / wide + float(row) * 0.37);
		vec2 id = vec2(column, float(row) * 7.0) + uOffset;
		float middle = exp(-pow((p.x - uCity.z * z) / (z * 0.75), 2.0));
		if (hash(id + 40.0) > uCity.x * (0.35 + middle)) continue;
		float high = (18.0 + 60.0 * hash(id) + 330.0 * uCity.x * middle * pow(hash(id + 3.0), 2.5)) * uCity.y;
		float narrow = 0.08 + 0.2 * hash(id + 6.0);
		float step_ = p.y > high * 0.72 ? narrow + 0.12 * hash(id + 8.0) : narrow;
		if (inside < step_ || inside > 1.0 - narrow) continue;
		if (p.y > high || p.y < -40.0) {
			bool mast = hash(id + 9.0) > 0.6 && abs(inside - 0.5) < 0.012 && p.y < high * 1.22 && p.y > 0.0;
			if (!mast) continue;
			away = t;
			return vec4(uRock * 0.1, 1.0);
		}
		float turn = 0.35 + 0.3 * hash(id + 5.0);
		vec3 n = inside < turn ? normalize(vec3(-1.0, 0.0, -0.8)) : normalize(vec3(0.8, 0.0, -1.0));
		float light = max(dot(n, uSun), 0.0);
		vec3 wall = mix(vec3(0.2, 0.22, 0.25), uHigh * 0.8 + 0.08, hash(id + 12.0));
		vec2 pane = vec2(inside * wide / 3.2, p.y / 4.0);
		float glass = step(0.25, fract(pane.x)) * step(0.35, fract(pane.y));
		vec3 shown = wall * (uSunColor * light + uZenith * 0.7 + uHorizon * 0.35);
		shown = mix(shown, shown * 0.55 + airAt(reflect(d, n)) * 0.25, glass);
		float on = step(0.62, hash(floor(pane) + id));
		shown += uLamp * glass * on * uNight;
		away = t;
		return vec4(shown, 1.0);
	}
	return vec4(0.0);
}
`;

const MAIN = `
vec3 view(vec2 pixel) {
	vec2 at = pixel / uSize * 2.0 - 1.0;
	vec3 d = normalize(vec3(at.x * uLens.x, (at.y - uLens.z) * uLens.y, 1.0));
	vec3 from = vec3(0.0, 11.0, 0.0);

	float limit = FAR;
	float t = 0.5;
	float before = 0.0;
	bool hit = false;
	if (d.y < 0.25) {
		for (int i = 0; i < 420 + uLoops; i++) {
			vec3 p = from + d * t;
			float over = p.y - land(p.xz, t < 4000.0 ? 6 : 7);
			if (over < 0.0015 * t) {
				hit = true;
				break;
			}
			before = t;
			t += max(over * 0.45, t * mix(0.008, 0.013, smoothstep(200.0, 3000.0, t)) + 0.02);
			if (t > FAR || p.y > 5200.0) break;
		}
		if (hit) {
			float after = t;
			for (int i = 0; i < 7 + uLoops; i++) {
				t = (before + after) * 0.5;
				vec3 p = from + d * t;
				if (p.y < land(p.xz, 7)) after = t;
				else before = t;
			}
		}
	}
	// Looking along flat land, it can run out of steps before it gets there.
	if (!hit && d.y < 0.0 && t < FAR) hit = true;
	if (hit) limit = t;

	float far = 0.0;
	vec2 thing = vec2(0.0);
	float s = 1.0;
	for (int i = 0; i < 110 + uLoops; i++) {
		thing = port(from + d * s);
		if (thing.x < 0.0008 * s || s > 700.0) break;
		s += thing.x * 0.9;
	}
	bool built = s < min(limit, 700.0) && thing.x < 0.01 * s && thing.y > 0.5;
	if (built) limit = s;

	float cityFar;
	vec4 city = cityAt(from, d, limit, cityFar);
	vec3 ambient = uZenith * 0.75 + uHorizon * 0.3 + uSunColor * 0.025;

	bool sea = false;
	float level = -9.0;
	if (uLand.x > 0.0 && SEA && d.y < 0.0) {
		float w = (level - from.y) / d.y;
		if (w < limit) {
			sea = true;
			limit = w;
		}
	}
	if (city.a > 0.0 && cityFar < limit) return faded(city.rgb, d, cityFar);

	// Both kinds of surface share this one call, as every other one makes the shader slower to compile.
	vec3 n = vec3(0.0, 1.0, 0.0);
	float open = 1.0;
	if (built || (hit && !sea)) {
		vec3 at = from + d * (built ? s : t);
		if (built) n = portNormal(at, 0.0012 * s);
		else n = groundNormal(at.xz, t);
		at += built ? n * 0.3 : vec3(0.0, 0.3 + 0.002 * t, 0.0);
		open = sunlit(at, built || t < 900.0);
	}

	if (built) {
		vec3 p = from + d * s;
		vec3 base = vec3(0.42, 0.44, 0.46) * (0.8 + 0.3 * fbm(p.xz * 0.4 + p.y * 0.7, 3));
		vec3 glow = vec3(0.0);
		if (thing.y > 4.5) base = vec3(0.09, 0.1, 0.12);
		else if (thing.y > 3.5) glow = uLamp * 3.0;
		else if (thing.y > 2.5) {
			base = vec3(0.03, 0.05, 0.07);
			glow = airAt(reflect(d, n)) * 0.4 + uLamp * uNight * 0.3;
		} else if (thing.y > 1.5) {
			vec2 pane = vec2((abs(n.x) > abs(n.z) ? p.z : p.x) / 3.0, p.y / 3.6);
			float glass = step(0.2, fract(pane.x)) * step(0.4, fract(pane.y)) * step(fract(pane.y), 0.85) * step(abs(n.y), 0.7);
			base = mix(base, vec3(0.04, 0.05, 0.06), glass);
			glow = uLamp * glass * step(0.45, hash(floor(pane) + floor(p.x / 60.0))) * (0.25 + uNight);
		}
		float light = max(dot(n, uSun), 0.0) * open;
		float low = 0.55 + 0.45 * smoothstep(0.0, 14.0, p.y);
		vec3 shown = base * (uSunColor * light + ambient * (0.65 + 0.35 * n.y) * low) + glow;
		return faded(shown, d, s);
	}

	if (sea) {
		vec3 p = from + d * limit;
		float calm = exp(-limit * 0.0006);
		vec2 wave = vec2(noise(p.xz * vec2(0.05, 0.16)) - 0.5, noise(p.xz * vec2(0.05, 0.16) + 50.0) - 0.5);
		wave += (vec2(noise(p.xz * 0.45), noise(p.xz * 0.45 + 50.0)) - 0.5) * 0.6;
		vec3 n = normalize(vec3(wave.x * 0.1, 1.0, wave.y * 0.16) * vec3(0.35 + calm, 1.0, 0.35 + calm));
		vec3 r = reflect(d, n);
		r.y = abs(r.y);
		float facing = 0.03 + 0.97 * pow(1.0 - max(dot(-d, n), 0.0), 5.0);
		float deep = level - land(p.xz, 5);
		vec3 water = mix(uGlow * 0.45, uDeep, smoothstep(0.0, 14.0, deep)) * (uSunColor * max(uSun.y, 0.0) + ambient);
		vec3 shown = mix(water, skyAt(r), min(facing, 0.85));
		shown += uSunColor * pow(max(dot(r, uSun), 0.0), 220.0) * 2.0;
		shown = mix(shown, vec3(0.75) * (uSunColor * 0.6 + ambient), smoothstep(1.6, 0.2, deep + noise(p.xz * 0.12) * 1.2) * 0.6);
		return faded(shown, d, limit);
	}
	if (!hit) {
		if (!OVER_CLOUDS || d.y > 0.0) return skyAt(d);
		return airAt(d);
	}

	vec3 p = from + d * t;
	vec4 painted = paint(p, n, t);
	vec3 base = painted.rgb;
	vec3 glow = uGlow * painted.w * HOT;

	// The field: worn concrete around the pad, with the pad's markings.
	vec2 off = p.xz - uPad.xy;
	float r = length(off) / uPad.z;
	float worn = fbm(p.xz * 0.12, 5);
	float field = 1.0 - smoothstep(1.9, 2.15, length(off * vec2(0.62, 1.0)) / uPad.z + (worn - 0.47) * 0.5);
	float road = (1.0 - smoothstep(9.0, 10.5, abs(p.x - uPad.x - 0.25 * (p.z - uPad.y)))) * step(uPad.y, p.z) * (1.0 - smoothstep(380.0, 520.0, p.z));
	field = max(field, road * smoothstep(0.35, 0.5, worn + 0.12));
	if (field > 0.0 && !OVER_CLOUDS) {
		vec3 slab = mix(vec3(0.105, 0.11, 0.118), base, 0.2) * (0.35 + 1.25 * worn);
		vec2 joint = abs(fract(p.xz / 9.0) - 0.5);
		float gap = 0.008 + 0.0009 * t;
		slab *= 1.0 - 0.4 * smoothstep(0.5 - gap, 0.5, max(joint.x, joint.y));
		if (r < 1.0) {
			slab = vec3(0.055, 0.058, 0.064) * (0.55 + 0.95 * worn);
			slab *= 1.0 - 0.45 * exp(-r * r * 9.0);
			float turn = atan(off.y, off.x);
			float line = smoothstep(0.02, 0.012, abs(r - 0.72)) + smoothstep(0.012, 0.006, abs(r - 0.36));
			line += step(abs(r - 0.8), 0.05) * step(0.94, cos(turn * 4.0));
			slab = mix(slab, vec3(0.5, 0.5, 0.47), clamp(line, 0.0, 1.0) * (0.4 + 0.6 * worn));
			float stripes = step(0.5, fract(turn * 9.55));
			slab = mix(slab, mix(vec3(0.03), vec3(0.5, 0.3, 0.02), stripes), step(0.94, r) * (0.3 + 1.1 * worn));
		}
		base = mix(base, slab, field);
		n = normalize(mix(n, vec3(0, 1, 0), field * 0.85));
		glow *= 1.0 - field;
	}
	float turn = atan(off.y, off.x) / 6.28318 * 28.0;
	float lamp = length(vec2((fract(turn) - 0.5) * 6.28318 / 28.0 * r, r - 1.05)) * uPad.z;
	if (!OVER_CLOUDS) glow += uLamp * (3.0 * smoothstep(0.55, 0.25, lamp) + 0.22 * exp(-lamp * 0.42));

	float light = max(dot(n, uSun), 0.0) * open;
	float hollow = clamp(0.75 + 0.25 * n.y, 0.0, 1.0);
	if (t < 700.0) hollow *= 0.45 + 0.55 * clamp(port(p + vec3(0.0, 2.0, 0.0)).x / 9.0, 0.0, 1.0);
	vec3 shown = base * (uSunColor * light + ambient * hollow) + glow;
	return faded(shown, d, t);
}

void main() {
	vec3 shown = view(gl_FragCoord.xy);
	vec2 at = gl_FragCoord.xy / uSize * 2.0 - 1.0;
	vec3 d = normalize(vec3(at.x * uLens.x, (at.y - uLens.z) * uLens.y, 1.0));
	shown += uSunColor * 0.1 * pow(max(dot(d, uSun), 0.0), 90.0);
	shown *= 0.72;
	shown = shown * (2.51 * shown + 0.03) / (shown * (2.43 * shown + 0.59) + 0.14);
	shown = pow(clamp(shown, 0.0, 1.0), vec3(1.0 / 2.2));
	color = vec4(shown + (hash(gl_FragCoord.xy) - 0.5) / 160.0, 1.0);
}`;

export function groundShader(kind: GroundKind): string {
	const settings = `
const bool SEA = ${kind === 'terran'};
const bool OVER_CLOUDS = ${kind === 'clouds'};
const float HOT = ${kind === 'lava' ? '1.0' : '0.0'};
uniform float uNight;
`;
	return COMMON + settings + MOUNTAINS + LANDS[kind] + SCENE + MAIN;
}
