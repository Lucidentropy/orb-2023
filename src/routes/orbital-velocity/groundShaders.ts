import type { PlanetSurface } from '$lib/types/orbitalVelocity';
import { NEBULA } from './nebulaShader';

/** What the land is like: one of the types of planet, or the tops of clouds. */
export type GroundKind = Exclude<PlanetSurface['type'], 'gas' | 'star'> | 'clouds';

/** The most buildings around the landing field. */
export const BUILDINGS = 7;
/** The most other planets in the sky that have a picture of their own, and the size of each picture. */
export const GLOBES = 4;
export const GLOBE_SIZE = 512;

const COMMON = `#version 300 es
precision highp float;
precision highp int;
precision highp usampler2D;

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
/** 1 where the land can have a sea, and 1 where the ground is the tops of clouds. */
uniform float uSeas;
uniform float uAloft;
/** How brightly windows and lamps are lit. */
uniform float uNight;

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
/** Where each other planet's picture goes in the sky, and half its size there. The pictures are in a row. */
uniform vec4 uGlobes[${GLOBES}];
uniform sampler2D uGlobePictures;
/** How thick the snow, sand or mist is that hangs low over the ground. */
uniform float uMist;

/** How much of a city there is, how high it is and how bright its windows are. */
uniform vec3 uCity;
uniform vec3 uLamp;
/** Where each building is, its size and its type. */
uniform vec4 uBuildings[${BUILDINGS}];
/** The middle of the landing pad, and its size. */
uniform vec3 uPad;
/** 0 where there's no port, only open ground. */
uniform float uPort;
/** How far the flat ground goes, and where the land is as rough as anywhere, in meters. */
uniform vec2 uField;
/** How high the eye is over the field, in meters. */
uniform float uEye;

/** The nebula behind a thin sky: where its picture starts, then its brightness, zoom and softness. */
uniform vec2 uNebulaAt;
uniform vec3 uNebula;
uniform vec3 uNebulaCloud;
uniform vec3 uNebulaAccent;
uniform vec3 uNebulaCore;
/** The light it throws on the land. */
uniform vec3 uGasLight;

/** What the passes before this one found. */
uniform usampler2D uSeen;
uniform usampler2D uLit;
uniform usampler2D uSky;
uniform usampler2D uShown;

const float FAR = 60000.0;
#define EYE vec3(0.0, uEye, 0.0)
const float SEA_LEVEL = -9.0;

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
	return smoothstep(uField.x, uField.y, length(p - vec2(0.0, 130.0 * uPort)));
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
	// Without a port the coast is right in front, with bays and islands.
	float sink = uLand.x * mix(
		smoothstep(150.0, 1100.0, shore) * 95.0,
		smoothstep(350.0, 2600.0, shore) * 70.0,
		uPort
	);
	float h = away * (rolling + 14.0 - sink);
	// A headland to stand on, off to one side, so it's never only water.
	vec2 head = p - vec2(uOffset.x > 45.0 ? 230.0 : -230.0, 330.0);
	float rise = 1.0 - smoothstep(60.0, 520.0, length(head) + (noise(p * 0.006) - 0.5) * 260.0);
	h = mix(h, max(h, 16.0 + rolling * 0.25), rise * (1.0 - uPort) * step(0.01, uLand.x));
	h += range(p, 1800.0, 9000.0, 5200.0, 700.0 + uLand.y * 2600.0, octaves);
	return h;
}

vec4 paint(vec3 p, vec3 n, float t) {
	float detail = fbm(p.xz * 0.05, 4) - 0.47;
	float patches = fbm(p.xz * 0.0032 + 40.0, 4);
	vec3 shown = mix(uHigh, uLow, smoothstep(0.62, 0.3, patches - (uLand.w - 0.5) * 0.7));
	shown *= 0.85 + detail * 0.9;
	// Clumps of growth, worn bare in places.
	float clumps = fbm(p.xz * 0.35, 4) - 0.47;
	shown *= 1.0 + clumps * 1.5 * exp(-t * 0.0035);
	shown *= 1.0 + (fbm(p.xz * 0.12 + 60.0, 4) - 0.47) * 1.1 * exp(-t * 0.0012);
	float bare = smoothstep(0.53, 0.68, fbm(p.xz * 0.017 + 7.0, 5) + detail * 0.2);
	shown = mix(shown, mix(uRock, uGlow, 0.35) * (0.8 + detail + clumps * 0.5), bare * 0.55);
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
	float mass = fbm(p * 0.00042 + uOffset, 5) + (noise(p * 0.004 + noise(p * 0.0016) * 4.0) - 0.5) * 0.014;
	float edge = mix(0.68, 0.47, uLand.x);
	float up = smoothstep(edge, edge + 0.035, mass) + 0.7 * smoothstep(edge + 0.055, edge + 0.085, mass);
	return up * smoothstep(1500.0, 3200.0, length(p));
}

float land(vec2 p, int octaves) {
	float away = wild(p);
	float table = mesa(p);
	float h = away * (dune(p, 420.0) * 46.0 * uLand.y + (fbm(p * 0.002, octaves) - 0.47) * 40.0);
	h += away * dune(p + 90.0, 95.0) * mix(13.0, 5.0, uPort) * uLand.y;
	if (octaves > 6) h += away * dune(p + 30.0, 23.0) * 1.8 * uLand.y;
	h *= 1.0 - 0.8 * min(table, 1.0);
	h += table * (330.0 + noise(p * 0.0037) * 60.0);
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
	float level = p.y + noise(p.xz * 0.003) * 50.0;
	float layers = noise(vec2(level * 0.035, 3.0)) * 0.6 + noise(vec2(level * 0.13, 9.0)) * 0.4;
	shown = mix(shown, uRock * (0.6 + 0.55 * layers + detail), smoothstep(0.84, 0.66, n.y));
	return vec4(shown, 0.0);
}`,
	cratered: `
/** Bowls with steep walls, a level floor and a crisp raised rim, one at most in each cell. The big ones have a peak in the middle. */
float craters(vec2 p, float cell) {
	p += (vec2(noise(p / cell * 5.0), noise(p / cell * 5.0 + 40.0)) - 0.5) * cell * 0.05;
	vec2 at = floor(p / cell);
	float sum = 0.0;
	for (int i = 0; i < 9 + uLoops; i++) {
		vec2 c = at + vec2(i % 3, i / 3) - 1.0;
		float own = hash(c + uOffset);
		if (own > 0.72) continue;
		vec2 middle = (c + 0.3 + 0.4 * vec2(hash(c + 3.1), hash(c + 7.7))) * cell;
		float size = cell * (0.08 + 0.62 * own * own);
		float r = length(p - middle) / size;
		if (r > 2.0) continue;
		float worn = 0.35 + 0.65 * hash(c + 12.9);
		float bowl = smoothstep(0.45, 1.0, r) - 1.0;
		float rim = r < 1.0 ? smoothstep(0.8, 1.0, r) : pow(2.0 - r, 3.0);
		float peak = 0.45 * exp(-r * r * 60.0) * step(300.0, size);
		sum += (bowl * 0.34 + rim * 0.1 + peak * 0.3) * size * worn;
	}
	return sum;
}

float land(vec2 p, int octaves) {
	float away = wild(p);
	float h = (fbm(p * 0.0011 + uOffset, octaves) - 0.47) * 190.0 * (0.4 + uLand.x);
	h += (craters(p, 1700.0) + craters(p + 400.0, 430.0) + craters(p + 90.0, 170.0)) * uLand.y;
	// Far off, small ones are thinner than a pixel and only make it grainy.
	float off = length(p);
	h = h * away + craters(p + 60.0, 52.0) * mix(smoothstep(6000.0, 2000.0, off), 0.12 * (1.0 - away), uPort);
	if (octaves > 6) h += craters(p, 17.0) * mix(smoothstep(2200.0, 700.0, off), 0.2, uPort);
	h += range(p, 3000.0, 12000.0, 6500.0, 700.0 + uLand.x * 700.0, octaves - 2);
	return h;
}

vec4 paint(vec3 p, vec3 n, float t) {
	float detail = fbm(p.xz * 0.09, 5) - 0.47;
	vec3 shown = mix(uLow, uHigh, smoothstep(0.38, 0.6, fbm(p.xz * 0.0013 + 6.0, 5)));
	shown *= 1.0 + detail * 0.9;
	shown = mix(shown, uTop, smoothstep(0.62, 0.8, noise(p.xz * 0.0021 + 31.0)) * 0.35);
	return vec4(shown, 0.0);
}`,
	ice: `
/** Plates of ice with straight edges: how far it is to the nearest edge, as a share of a plate, and a number of its own for each. */
vec2 floes(vec2 p, float size) {
	vec2 q = p / size + (vec2(noise(p / size * 2.3), noise(p / size * 2.3 + 9.0)) - 0.5) * 0.3;
	q += (vec2(noise(p / size * 11.0), noise(p / size * 11.0 + 9.0)) - 0.5) * 0.055;
	vec2 cell = floor(q);
	vec2 near = vec2(9.0);
	float own = 0.0;
	for (int i = 0; i < 9 + uLoops; i++) {
		vec2 c = cell + vec2(i % 3, i / 3) - 1.0;
		float d = distance(q, c + 0.1 + 0.8 * vec2(hash(c + uOffset), hash(c + uOffset + 5.0)));
		if (d < near.x) own = hash(c + uOffset + 11.0);
		near = d < near.x ? vec2(d, near.x) : vec2(near.x, min(near.y, d));
	}
	return vec2(near.y - near.x, own);
}

float land(vec2 p, int octaves) {
	float away = wild(p);
	vec2 sheet = floes(p, 620.0);
	vec2 floe = floes(p + 70.0, 130.0);
	float broken = smoothstep(0.62 - uLand.x * 0.3, 0.7, fbm(p * 0.0011 + 5.0, 4) + 0.12);
	float h = away * (fbm(p * 0.0013 + uOffset, octaves) - 0.47) * 70.0;
	h += away * broken * floe.y * smoothstep(0.0, 0.07, floe.x) * 30.0 * (0.4 + uLand.x);
	float there = mix(1.0, away, uPort);
	// Snow has drifted into some of the cracks, and the ice beside them has sagged or heaved.
	float clear = smoothstep(0.34, 0.6, noise(p * 0.0021 + 21.0));
	float wide = 0.012 + 0.04 * noise(p * 0.004 + 3.0);
	h -= (1.0 - smoothstep(wide * 0.35, wide, sheet.x)) * mix(2.0, 15.0, clear) * there;
	h += exp(-sheet.x * 26.0) * (sheet.y - 0.35) * 7.0 * there;
	h -= (1.0 - smoothstep(0.0, 0.03, floe.x)) * 2.2 * clear * there;
	if (octaves > 6) {
		vec2 blown = vec2(p.x * 0.8 + p.y * 0.6, p.y * 0.8 - p.x * 0.6);
		float close = smoothstep(1800.0, 300.0, length(p)) * there;
		h += (ridges(blown * vec2(0.011, 0.045) + uOffset, 3) - 0.4) * 1.5 * close;
		h += (noise(blown * vec2(0.07, 0.34)) - 0.5) * 0.28 * close;
	}
	h += range(p, 3200.0, 12000.0, 4800.0, 1500.0 + uLand.y * 900.0, octaves);
	return h;
}

vec4 paint(vec3 p, vec3 n, float t) {
	float detail = fbm(p.xz * 0.04, 5) - 0.47;
	vec3 shown = mix(uLow, uHigh, smoothstep(0.32, 0.6, fbm(p.xz * 0.0016 + 3.0, 4) + detail * 0.3));
	shown = mix(shown, uTop, smoothstep(0.8, 0.97, n.y) * 0.45);
	shown *= 1.0 + detail * 0.3;
	// Wind packs the snow in streaks, and bares old ice between them.
	vec2 blown = vec2(p.x * 0.8 + p.z * 0.6, p.z * 0.8 - p.x * 0.6);
	float streak = fbm(blown * vec2(0.006, 0.03) + uOffset, 4) - 0.47;
	shown = mix(shown, mix(uLow, uRock, 0.25) * 0.85, smoothstep(0.02, 0.24, streak) * 0.45);
	float clear = smoothstep(0.34, 0.6, noise(p.xz * 0.0021 + 21.0));
	float split = 1.0 - smoothstep(0.0, 0.03, floes(p.xz, 620.0).x);
	shown = mix(shown, uRock, split * 0.6 * clear * smoothstep(0.98, 0.8, n.y));
	float face = smoothstep(0.86, 0.5, n.y);
	shown *= 1.0 + (fbm(p.xz * vec2(1.1, 1.7), 4) - 0.47) * 0.35 * exp(-t * 0.006);
	float layers = 0.85 + 0.3 * noise(vec2(p.y * 0.8, (p.x + p.z) * 0.03));
	shown = mix(shown, mix(uRock, uLow, 0.6) * layers, face * 0.65);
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

/** How rough and stony the ground is up close. */
const STONES: Record<GroundKind, number> = {
	terran: 0.6,
	dunes: 0.4,
	cratered: 1,
	ice: 0.12,
	lava: 1.2,
	clouds: 0
};

const BUILT_THINGS = `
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

`;

const RELIEF = `
/** Boulders, one at most in each cell. */
float boulders(vec2 p, float cell) {
	vec2 c = floor(p / cell);
	float own = hash(c + uOffset + 3.0) - mix(0.99, 0.66, smoothstep(0.42, 0.72, noise(c * cell * 0.021 + uOffset)));
	if (own < 0.0) return 0.0;
	vec2 middle = (c + 0.3 + 0.4 * vec2(hash(c + 1.7), hash(c + 5.3))) * cell;
	float size = cell * (0.06 + 0.6 * own);
	float r = length(p - middle) / size * (0.7 + 0.75 * noise(p / size * 1.5));
	return r < 1.0 ? min(sqrt(1.0 - r * r), 0.72 + 0.3 * noise(p / size * 2.1 + 5.0)) * size * 1.15 : 0.0;
}

/** The land with what's too small to stand out against the sky. How close it is goes from 1 at the eye to 0 far off. */
float ground(vec2 p, float close) {
	float h = land(p, 8);
	if (close < 0.02) return h;
	float small = (fbm(p * 0.7, 4) - 0.47) * 0.4 + boulders(p, 9.0) + boulders(p + 4.0, 3.1);
	return h + small * close * STONES * (1.0 - 0.8 * uPort);
}

/** How much of the sky a place sees: less in hollows and at the foot of slopes. */
float skySeen(vec2 p, float t) {
	float h = 0.0;
	float hidden = 0.0;
	float start = 6.28 * hash(gl_FragCoord.xy);
	// The first is the place itself. One call for them all compiles much faster than two.
	for (int i = 0; i < 9 + uLoops; i++) {
		float turn = float(i) * 2.4 + start;
		float away = i == 0 ? 0.0 : (2.0 + t * 0.006) * pow(1.62, float(i - 1));
		float there = land(p + vec2(cos(turn), sin(turn)) * away, 7);
		if (i == 0) h = there;
		else hidden += clamp((there - h) / away, 0.0, 1.4);
	}
	return exp(-hidden * 0.42);
}

vec3 groundNormal(vec2 p, float t) {
	float e = max(0.25, t * 0.0016);
	vec2 slope = vec2(0.0);
	for (int i = 0; i < 4 + uLoops; i++) {
		vec2 way = i == 0 ? vec2(1, 0) : i == 1 ? vec2(-1, 0) : i == 2 ? vec2(0, 1) : vec2(0, -1);
		slope -= way * ground(p + way * e, exp(-t * 0.004));
	}
	return normalize(vec3(slope.x, 2.0 * e, slope.y));
}

/** How much sun gets to a place past the hills and the buildings. */
float sunlit(vec3 p, bool near) {
	float open = 1.0;
	float t = 4.0;
	for (int i = 0; i < 34 + uLoops; i++) {
		vec3 q = p + uSun * t;
		float over = q.y - land(q.xz, 5);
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

`;

const HEAVENS = `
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
	vec3 beyond = stars(d);
	if (uNebula.x > 0.0) {
		vec2 at = d.xy / max(d.z, 0.2) - vec2(0.0, 0.17);
		beyond += nebula(at, uNebulaAt, uNebula, uNebulaCloud, uNebulaAccent, uNebulaCore) * 1.35;
	}
	beyond *= thin * thin;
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
	vec4 others = vec4(0.0);
	for (int i = 0; i < ${GLOBES} + uLoops; i++) {
		vec4 globe = uGlobes[i];
		if (globe.w <= 0.0 || dot(d, globe.xyz) <= 0.0) continue;
		vec3 right = normalize(cross(vec3(0.0, 1.0, 0.0), globe.xyz));
		vec2 at = vec2(dot(d, right), dot(d, cross(globe.xyz, right))) / globe.w;
		if (max(abs(at.x), abs(at.y)) > 0.98) continue;
		vec2 place = vec2((float(i) + 0.5 + 0.5 * at.x) / ${GLOBES}.0, 0.5 - 0.5 * at.y);
		float finer = ${GLOBE_SIZE}.0 * uLens.x / (globe.w * uSize.x);
		vec4 shown = textureLod(uGlobePictures, place, max(log2(finer), 0.0));
		vec3 lit = pow(shown.rgb, vec3(2.2)) * 2.0;
		others = vec4(mix(others.rgb, lit, shown.a), max(others.a, shown.a));
	}
	float disc = smoothstep(0.99975, 0.99985, dot(d, uSun));
	beyond += uSunColor * disc * 30.0;
	float haze = exp(-max(d.y, 0.0) * 9.0) * uAir;
	sky = mix(sky + beyond * (1.0 - uAir * 0.6), sky * 0.45 + beyond, seen * (1.0 - haze));
	// Air in front of them lights up their dark side as much as the sky around them.
	sky = mix(sky, airAt(d) * uAir * 0.92 + others.rgb * (1.0 - 0.35 * uAir), others.a * (1.0 - 0.8 * haze));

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

/** Fades something into the air in front of it, and into what hangs low over the ground. */
vec3 faded(vec3 shown, vec3 d, float t) {
	vec3 air = airAt(vec3(d.x, max(d.y, 0.0) * 0.5, d.z));
	shown = mix(air, shown, exp(-t * uFog));
	float drop = d.y / 90.0;
	float through = exp(-uEye / 90.0) * (abs(drop) < 1e-5 ? t : (1.0 - exp(-max(drop * t, -4.0))) / drop);
	return mix(air + uSunColor * 0.05, shown, exp(-min(through, 9000.0) * uMist));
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

const PIXELS = `
const uint GROUND = 1u;
const uint SEA = 2u;
/** With the material added. */
const uint BUILT = 10u;

vec3 ray() {
	vec2 at = gl_FragCoord.xy / uSize * 2.0 - 1.0;
	return normalize(vec3(at.x * uLens.x, (at.y - uLens.z) * uLens.y, 1.0));
}

/** How far away it is, what it is (0 for the sky), and which way it faces. The sea has its depth there instead. */
uvec4 packed(float t, uint what, vec3 n) {
	return uvec4(floatBitsToUint(t), what, packSnorm2x16(n.xy), packSnorm2x16(vec2(n.z, 0.0)));
}

vec3 facingOf(uvec4 seen) {
	return normalize(vec3(unpackSnorm2x16(seen.z), unpackSnorm2x16(seen.w).x));
}

/** Swell with smaller and smaller waves on it. Those thinner than a pixel are left out. */
vec3 waves(vec3 p, float t) {
	vec2 slope = vec2(0.0);
	vec2 q = p.xz + 300.0;
	float size = 0.022;
	float high = 1.0;
	for (int i = 0; i < 6 + uLoops; i++) {
		float seen = exp(-t * size * 0.006);
		vec2 at = q * size * vec2(0.75, 1.25) + (noise(q * size * 0.4) - 0.5) * 1.5;
		slope += (vec2(noise(at), noise(at + 50.0)) - 0.5) * high * seen;
		q = TURN * q + 31.0;
		size *= 2.05;
		high *= 0.8;
	}
	return normalize(vec3(slope.x * 0.09, 1.0, slope.y * 0.12));
}
`;

/** Where the land is. */
const LAND = `
out uvec4 found;
void main() {
	vec3 d = ray();
	float t = 0.5;
	float before = 0.0;
	float after = 0.0;
	bool hit = false;
	int halved = 0;
	// Walks until it's under the land, then halves the last step. One loop for both compiles much faster.
	for (int i = 0; i < 427 + uLoops && d.y < 0.25; i++) {
		vec3 p = EYE + d * t;
		float over = p.y - land(p.xz, hit || t >= 4000.0 ? 7 : 6);
		if (hit) {
			if (over < 0.0) after = t;
			else before = t;
			if (++halved > 7) break;
		} else if (over < 0.0015 * t) {
			hit = true;
			after = t;
		} else {
			before = t;
			t += max(over * 0.45, t * mix(0.008, 0.013, smoothstep(200.0, 3000.0, t)) + 0.02);
			if (t > FAR || p.y > 5200.0) break;
		}
		if (hit) t = (before + after) * 0.5;
	}
	// Looking along flat land, it can run out of steps before it gets there.
	if (!hit && d.y < 0.0 && t < FAR) hit = true;
	found = uvec4(floatBitsToUint(hit ? t : FAR), hit ? GROUND : 0u, 0u, 0u);
}`;

/** The buildings and the sea in front of it. */
const PORT = `
out uvec4 found;
void main() {
	vec3 d = ray();
	found = texelFetch(uSeen, ivec2(gl_FragCoord.xy), 0);
	float limit = uintBitsToFloat(found.x);
	if (uPort > 0.0) {
		vec2 thing = vec2(0.0);
		float s = 1.0;
		for (int i = 0; i < 110 + uLoops; i++) {
			thing = port(EYE + d * s);
			if (thing.x < 0.0008 * s || s > 700.0) break;
			s += thing.x * 0.9;
		}
		if (s < min(limit, 700.0) && thing.x < 0.01 * s && thing.y > 0.5) {
			limit = s;
			found = packed(s, BUILT + uint(thing.y + 0.5), portNormal(EYE + d * s, 0.0012 * s));
		}
	}
	if (uSeas > 0.0 && uLand.x > 0.0 && d.y < 0.0) {
		float w = (SEA_LEVEL - EYE.y) / d.y;
		if (w < limit) found = uvec4(floatBitsToUint(w), SEA, 0u, 0u);
	}
}`;

/** Which way the land faces, and how deep the sea is. */
const SLOPE = `
out uvec4 found;
void main() {
	found = texelFetch(uSeen, ivec2(gl_FragCoord.xy), 0);
	float t = uintBitsToFloat(found.x);
	vec2 p = (EYE + ray() * t).xz;
	if (found.y == GROUND) found = packed(t, GROUND, groundNormal(p, t));
	else if (SEAS && found.y == SEA) found.z = floatBitsToUint(SEA_LEVEL - land(p, 7));
}`;

/** How much sun gets there, and how far it is from the buildings. */
const LIGHT = `
out uvec4 found;
void main() {
	uvec4 seen = texelFetch(uSeen, ivec2(gl_FragCoord.xy), 0);
	vec2 light = vec2(1.0);
	if (seen.y == GROUND || seen.y >= BUILT) {
		bool built = seen.y >= BUILT;
		float t = uintBitsToFloat(seen.x);
		vec3 p = EYE + ray() * t;
		if (!built && t < 700.0 && uPort > 0.0) light.y = clamp(port(p + vec3(0.0, 2.0, 0.0)).x / 9.0, 0.0, 1.0);
		p += built ? facingOf(seen) * 0.3 : vec3(0.0, 0.3 + 0.002 * t, 0.0);
		if (!built && uAloft < 0.5) light.y *= skySeen(p.xz, t);
		light.x = sunlit(p, uPort > 0.0 && (built || t < 900.0));
	}
	found = uvec4(floatBitsToUint(light), 0u, 0u);
}`;

/** The sky, and what the sea mirrors of it. */
const SKY = `
out uvec4 found;
void main() {
	vec3 d = ray();
	uvec4 seen = texelFetch(uSeen, ivec2(gl_FragCoord.xy), 0);
	vec3 sky = vec3(0.0);
	if (seen.y == 0u && uAloft > 0.0 && d.y <= 0.0) sky = airAt(d);
	else if (seen.y == 0u || seen.y == SEA) {
		if (seen.y == SEA) {
			float t = uintBitsToFloat(seen.x);
			d = reflect(d, waves(EYE + d * t, t));
			d.y = abs(d.y);
		}
		sky = skyAt(d);
		// Ripples too small to see blur what the water mirrors.
		if (seen.y == SEA) sky = mix(sky, airAt(d), 0.85);
	}
	found = uvec4(packHalf2x16(sky.xy), packHalf2x16(vec2(sky.z, 0.0)), 0u, 0u);
}`;

/** The finished picture. */
const PAINT = `
out uvec4 found;

/** Sun on the land. Far off, where a crest is thinner than a pixel, it's shared with the pixels around it. */
float sunOn(vec3 n, float open, float t) {
	float own = max((dot(n, uSun) + SOFT) / (1.0 + SOFT), 0.0) * open;
	float far = smoothstep(150.0, 900.0, t);
	if (far <= 0.0) return own;
	float sum = own * 2.0;
	float count = 2.0;
	for (int i = 0; i < 9 + uLoops; i++) {
		ivec2 at = ivec2(gl_FragCoord.xy) + ivec2(i % 3 - 1, i / 3 - 1);
		if (i == 4 || any(lessThan(at, ivec2(0))) || any(greaterThanEqual(at, textureSize(uSeen, 0)))) continue;
		uvec4 seen = texelFetch(uSeen, at, 0);
		if (seen.y != GROUND) continue;
		sum += max(dot(facingOf(seen), uSun), 0.0) * uintBitsToFloat(texelFetch(uLit, at, 0).x);
		count += 1.0;
	}
	return mix(own, sum / count, far);
}

vec3 view(vec3 d) {
	ivec2 pixel = ivec2(gl_FragCoord.xy);
	uvec4 seen = texelFetch(uSeen, pixel, 0);
	vec2 light_ = uintBitsToFloat(texelFetch(uLit, pixel, 0).xy);
	uvec2 above = texelFetch(uSky, pixel, 0).xy;
	vec3 sky = vec3(unpackHalf2x16(above.x), unpackHalf2x16(above.y).x);
	float t = uintBitsToFloat(seen.x);
	uint what = seen.y;
	float open = light_.x;
	vec3 ambient = uZenith * 0.75 + uHorizon * 0.3 + uSunColor * 0.025 + uGasLight;

	float cityFar;
	vec4 city = cityAt(EYE, d, t, cityFar);
	if (city.a > 0.0 && cityFar < t) return faded(city.rgb, d, cityFar);
	if (what == 0u) return sky;

	if (what == SEA) {
		vec3 p = EYE + d * t;
		vec3 n = waves(p, t);
		vec3 r = reflect(d, n);
		r.y = abs(r.y);
		float facing = 0.03 + 0.97 * pow(1.0 - max(dot(-d, n), 0.0), 5.0);
		float deep = uintBitsToFloat(seen.z);
		vec3 water = mix(mix(uDeep * 2.2 + 0.015, uGlow, 0.3) * 0.8, uDeep, smoothstep(0.0, 16.0, deep)) * (uSunColor * max(uSun.y, 0.0) + ambient);
		vec3 shown = mix(water, sky, min(facing, 0.85));
		shown += uSunColor * pow(max(dot(r, uSun), 0.0), 220.0) * 2.0;
		shown = mix(shown, vec3(0.75) * (uSunColor * 0.6 + ambient), smoothstep(1.6, 0.2, deep + noise(p.xz * 0.12) * 1.2) * 0.6);
		return faded(shown, d, t);
	}

	vec3 n = facingOf(seen);
	if (what >= BUILT) {
		vec3 p = EYE + d * t;
		vec3 base = vec3(0.42, 0.44, 0.46) * (0.8 + 0.3 * fbm(p.xz * 0.4 + p.y * 0.7, 3));
		vec3 glow = vec3(0.0);
		if (what == BUILT + 5u) base = vec3(0.09, 0.1, 0.12);
		else if (what == BUILT + 4u) glow = uLamp * 3.0;
		else if (what == BUILT + 3u) {
			base = vec3(0.03, 0.05, 0.07);
			glow = airAt(reflect(d, n)) * 0.4 + uLamp * uNight * 0.3;
		} else if (what == BUILT + 2u) {
			vec2 pane = vec2((abs(n.x) > abs(n.z) ? p.z : p.x) / 3.0, p.y / 3.6);
			float glass = step(0.2, fract(pane.x)) * step(0.4, fract(pane.y)) * step(fract(pane.y), 0.85) * step(abs(n.y), 0.7);
			base = mix(base, vec3(0.04, 0.05, 0.06), glass);
			glow = uLamp * glass * step(0.45, hash(floor(pane) + floor(p.x / 60.0))) * (0.25 + uNight);
		}
		float light = max(dot(n, uSun), 0.0) * open;
		float low = 0.55 + 0.45 * smoothstep(0.0, 14.0, p.y);
		vec3 shown = base * (uSunColor * light + ambient * (0.65 + 0.35 * n.y) * low) + glow;
		return faded(shown, d, t);
	}

	vec3 p = EYE + d * t;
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
	if (field > 0.0 && uPort > 0.0 && uAloft < 0.5) {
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
	if (uPort > 0.0 && uAloft < 0.5) glow += uLamp * (3.0 * smoothstep(0.55, 0.25, lamp) + 0.22 * exp(-lamp * 0.42));

	float light = sunOn(n, open, t);
	float hollow = clamp(0.75 + 0.25 * n.y, 0.0, 1.0);
	hollow *= 0.25 + 0.75 * light_.y;
	// Light the ground around throws back, which has its color.
	vec3 thrown = uSunColor * base * max(uSun.y, 0.0) * 0.22 * (0.4 + 0.6 * light_.y);
	vec3 shown = base * (uSunColor * light * mix(0.8, 1.0, light_.y) + ambient * hollow * SHADE + thrown) + glow;
	return faded(shown, d, t);
}

void main() {
	vec3 d = ray();
	vec3 shown = min(view(d), vec3(60.0));
	found = uvec4(packHalf2x16(shown.rg), packHalf2x16(vec2(shown.b, 0.0)), 0u, 0u);
}`;

/** What a camera adds: soft edges, light that spills over, darker corners and grain. */
const FINISH = `
out vec4 color;

vec3 raw(ivec2 at) {
	uvec2 kept = texelFetch(uShown, clamp(at, ivec2(0), ivec2(uSize) - 1), 0).xy;
	return vec3(unpackHalf2x16(kept.x), unpackHalf2x16(kept.y).x);
}

vec3 toned(vec3 shown) {
	shown *= 0.72;
	shown = shown * (2.51 * shown + 0.03) / (shown * (2.43 * shown + 0.59) + 0.14);
	return pow(clamp(shown, 0.0, 1.0), vec3(1.0 / 2.2));
}

vec3 tonedAt(vec2 at) {
	ivec2 i = ivec2(floor(at - 0.5));
	vec2 f = fract(at - 0.5);
	return mix(
		mix(toned(raw(i)), toned(raw(i + ivec2(1, 0))), f.x),
		mix(toned(raw(i + ivec2(0, 1))), toned(raw(i + ivec2(1, 1))), f.x),
		f.y
	);
}

const vec3 LUMA = vec3(0.3, 0.59, 0.11);

void main() {
	vec2 at = gl_FragCoord.xy;
	vec3 shown = tonedAt(at);
	vec4 corners = vec4(
		dot(tonedAt(at + vec2(-1, 1)), LUMA),
		dot(tonedAt(at + vec2(1, 1)), LUMA),
		dot(tonedAt(at + vec2(-1, -1)), LUMA),
		dot(tonedAt(at + vec2(1, -1)), LUMA)
	);
	float own = dot(shown, LUMA);
	float least = min(own, min(min(corners.x, corners.y), min(corners.z, corners.w)));
	float most = max(own, max(max(corners.x, corners.y), max(corners.z, corners.w)));
	if (most - least > max(0.03, most * 0.09)) {
		// Along the edge, so it's smoothed without blurring what's beside it.
		vec2 way = vec2(corners.z + corners.w - corners.x - corners.y, corners.y + corners.w - corners.x - corners.z);
		way = clamp(way / (min(abs(way.x), abs(way.y)) + 0.02), -5.0, 5.0);
		vec3 near = 0.5 * (tonedAt(at - way / 6.0) + tonedAt(at + way / 6.0));
		vec3 wide = near * 0.5 + 0.25 * (tonedAt(at - way * 0.5) + tonedAt(at + way * 0.5));
		float light = dot(wide, LUMA);
		shown = light < least || light > most ? near : wide;
	}

	vec3 spill = vec3(0.0);
	float total = 0.0;
	for (int i = 0; i < 56 + uLoops; i++) {
		float away = (float(i) + 0.5) / 56.0;
		float turn = float(i) * 2.39996;
		float weight = exp(-away * 2.6);
		vec3 there = raw(ivec2(at + vec2(cos(turn), sin(turn)) * away * uSize.y * 0.055));
		spill += min(max(there - 0.85, 0.0), 3.0) * weight;
		total += weight;
	}
	spill = toned(spill / total * 0.35);
	shown = 1.0 - (1.0 - shown) * (1.0 - spill * 0.55);

	vec2 off = at / uSize - 0.5;
	shown *= 1.0 - dot(off, off) * 0.42;
	float light = dot(shown, LUMA);
	shown = mix(vec3(light), shown, 0.93);
	float grain = hash(at) + hash(at + 71.3) - 1.0;
	shown += grain * mix(0.022, 0.01, light);
	color = vec4(shown, 1.0);
}`;

/** One of the steps that draw a picture. */
export interface GroundPass {
	fragment: string;
	/** What the passes after it read its result as. The last one makes the picture itself. */
	makes: 'uSeen' | 'uLit' | 'uSky' | 'uShown' | null;
}

/**
 * The passes for a type of land, in order. One shader with all of it takes 15 seconds to compile on
 * Windows, and these take about 3 together. The port and the sky are the same for every type, so
 * they're only compiled once.
 */
export function groundPasses(kind: GroundKind): GroundPass[] {
	const settings = `
const float HOT = ${kind === 'lava' ? '1.0' : '0.0'};
const float STONES = ${STONES[kind].toFixed(2)};
const bool SEAS = ${kind === 'terran'};
/** How far sun gets past the edge of the light in something it shines into, and the color shadows take. */
const float SOFT = ${kind === 'ice' ? '0.14' : kind === 'clouds' ? '0.3' : '0.0'};
const vec3 SHADE = ${kind === 'ice' ? 'vec3(0.88, 1.0, 1.16)' : 'vec3(1.0)'};
`;
	const land = COMMON + settings + MOUNTAINS + LANDS[kind];
	const relief = land + BUILT_THINGS + RELIEF;
	return [
		{ fragment: land + PIXELS + LAND, makes: 'uSeen' },
		{ fragment: COMMON + BUILT_THINGS + PIXELS + PORT, makes: 'uSeen' },
		{ fragment: relief + PIXELS + SLOPE, makes: 'uSeen' },
		{ fragment: relief + PIXELS + LIGHT, makes: 'uLit' },
		{ fragment: COMMON + NEBULA + HEAVENS + PIXELS + SKY, makes: 'uSky' },
		{ fragment: land + NEBULA + HEAVENS + PIXELS + PAINT, makes: 'uShown' },
		{ fragment: COMMON + FINISH, makes: null }
	];
}
