import type { PhenomenonId } from '$lib/types/orbitalVelocity';
import { RAYS } from './rays';

export const PHENOMENON_VERTEX = `#version 300 es
/** Its middle, then half its size, where the view goes from -1 to 1. */
uniform vec4 uPlace;
uniform float uReach;
out vec2 vPoint;
void main() {
	vec2 corner = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.0 - 1.0;
	vPoint = corner * uReach;
	gl_Position = vec4(uPlace.xy + corner * uPlace.zw, 0.0, 1.0);
}`;

const COMMON = `#version 300 es
precision highp float;
/** From its middle, in its radii, y up. */
in vec2 vPoint;
uniform float uReach;
/** Its radius in pixels. */
uniform float uUnit;
uniform float uTime;
uniform float uSeed;
uniform mat3 uBasis;
uniform vec3 uPrimary;
uniform vec3 uSecondary;
uniform vec3 uLight;
out vec4 color;

float hash(vec3 p) {
	p = fract(p * 0.1031);
	p += dot(p, p.zyx + 31.32);
	return fract((p.x + p.y) * p.z);
}

float noise(vec3 p) {
	vec3 i = floor(p);
	vec3 f = fract(p);
	f = f * f * (3.0 - 2.0 * f);
	vec4 near = vec4(hash(i), hash(i + vec3(1, 0, 0)), hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)));
	i.z += 1.0;
	vec4 far = vec4(hash(i), hash(i + vec3(1, 0, 0)), hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)));
	vec4 m = mix(near, far, f.z);
	return mix(mix(m.x, m.y, f.x), mix(m.z, m.w, f.x), f.y);
}

float fbm(vec3 p) {
	return 0.5 * noise(p) + 0.27 * noise(p * 2.1 + 9.2) + 0.15 * noise(p * 4.3 + 3.7) + 0.08 * noise(p * 8.7);
}

vec3 shown(vec3 lit) {
	return pow(clamp(lit, 0.0, 1.0), vec3(1.0 / 2.2));
}

/** Light that adds to what's behind it and hides it only a little. */
vec4 glowing(vec3 lit) {
	vec3 c = shown(lit);
	return vec4(c, max(c.r, max(c.g, c.b)) * 0.35);
}
`;

const BEHIND = `
/** Everything drawn so far, and its size in pixels. */
uniform sampler2D uBehind;
uniform vec2 uView;

/** What's behind \`from\`, if its light came from \`at\` instead. Past the edge of the view it's mirrored. */
vec3 behind(vec2 at, vec2 from) {
	vec2 spot = (gl_FragCoord.xy + (at - from) * uUnit) / uView;
	return texture(uBehind, 1.0 - abs(1.0 - mod(spot, 2.0))).rgb;
}
`;

const NEUTRON_STAR = `${COMMON}
${RAYS}
/** Sets its rays and the timing of its beam apart from those of other neutron stars. */
uniform float uOwn;
uniform float uJets;
uniform float uWidth;
uniform float uWobble;
uniform float uTurn;
uniform float uSwing;
uniform float uCooling;
uniform float uOrb;
uniform float uStyle;
uniform float uShine;
uniform vec3 uFade;
uniform vec3 uCore;

void main() {
	vec2 p = vPoint;
	float r = length(p);
	if (r > uReach) discard;
	// The poles stay put. Only the bright beam inside each jet swings.
	vec3 axis = uBasis * vec3(sin(uWobble), cos(uWobble), 0.0);
	vec3 lit = vec3(0.0);
	for (float side = -1.0; side < 2.0; side += 2.0) {
		vec3 a = axis * side;
		float lean = max(length(a.xy), 0.2);
		vec2 dir = a.xy / lean;
		float along = dot(p, dir) / lean;
		if (along <= 0.0 || along > uJets) continue;
		float wide = uWidth * (0.35 + along * 0.09);
		float e = (dir.x * p.y - dir.y * p.x) / wide;
		float flow = noise(vec3(e * 1.4, along * 0.35 - uTime * 3.0, side * 7.0 + uSeed));
		flow = 0.65 * flow + 0.35 * noise(vec3(e * 3.5, along * 1.1 - uTime * 5.0, side * 3.0 + uSeed));
		float fade = pow(1.0 - along / uJets, 1.4) * smoothstep(uOrb * 0.2, uOrb * 1.2, along);
		// The plasma loses its most energetic particles first as it streams out, so the far ends glow redder.
		float cooled = uCooling > 0.0 ? smoothstep(1.0 - uCooling, 1.0, along / uJets) : 0.0;
		vec3 hue = mix(uPrimary, uFade, cooled);
		float sheath = exp(-e * e * 1.2);
		lit += hue * sheath * (0.18 + flow * 0.7) * fade;
		// A whip of light: each wave starts at the pole and travels out, swinging wider as it goes.
		float wave = uTime * uTurn * 2.4 - along * 0.045 + uOwn;
		float swing = (0.75 * sin(wave) + 0.25 * sin(wave * 2.3 + 1.0)) * uSwing * min(along * 0.12, 1.0);
		float b = e - swing;
		float beam = exp(-b * b * 16.0);
		lit += (hue + 0.7 * (1.0 - cooled)) * beam * (0.7 + flow * 0.5) * fade * 1.5;
	}
	float past = max(r - uOrb, 0.0);
	lit += uSecondary * (0.8 * exp(-past * 1.1 / uOrb) + 0.1 * exp(-past * 0.2 / uOrb)) * smoothstep(uReach, uReach * 0.5, r);
	// The shine: a hard glare with spikes, as a camera sees something far too bright.
	if (uShine > 0.0) {
		float angle = atan(p.y, p.x) + uOwn;
		float share = past / (uOrb * 5.0 * uShine);
		// Two sets that turn opposite ways, so the pattern keeps changing.
		float spikes = rays(angle + uTime * 0.03, share, 7.0, 0.05, uOwn, uTime);
		spikes += 0.6 * rays(angle - uTime * 0.02, share * 1.6, 11.0, 0.03, uOwn + 31.0, uTime);
		lit += uCore * spikes * uShine * 0.9 * smoothstep(uReach, uReach * 0.5, r);
		lit += uCore * exp(-past / (uOrb * 1.4)) * uShine * 0.9;
	}
	color = glowing(lit);
	float edge = 1.5 / uUnit;
	float inside = 1.0 - smoothstep(uOrb - edge, uOrb + edge, r);
	if (inside > 0.0) {
		float rr = r / uOrb;
		float z = sqrt(max(1.0 - rr * rr, 0.0));
		vec3 ball;
		if (uStyle < 0.5) ball = mix(uCore, vec3(1.0), smoothstep(0.0, 0.75, z));
		else if (uStyle < 1.5) {
			float boil = fbm(uBasis * vec3(p / uOrb, z) * 3.0 + vec3(0.0, uTime * 0.9, uSeed));
			ball = mix(uCore * 1.2 + 0.2, vec3(1.0), smoothstep(0.1, 0.6, z * 0.7 + boil * 0.4));
		} else {
			float beat = 0.5 + 0.5 * sin(uTime * uTurn * 9.0);
			ball = mix(uCore * (0.8 + beat * 0.6), vec3(1.0), smoothstep(0.3 - beat * 0.25, 0.9, z));
		}
		color = mix(color, vec4(shown(ball), 1.0), inside);
	}
}`;

const BLACK_HOLE = `${COMMON}
${BEHIND}
uniform float uDisk;
uniform float uHeat;
uniform float uTurn;
uniform float uBend;
/** Its shadow is this many times as wide as the hole itself, which is what distances are measured in here. */
const float SHADOW = 2.6;
const float INNER = 2.7;

/** Streaks of gas, which shear as they go around. Two copies fade in turn, so they never wind up. */
float streaks(float angle, float radius) {
	float speed = uTurn * pow(INNER / radius, 1.5) * 20.0;
	float sum = 0.0;
	for (float i = 0.0; i < 2.0; i++) {
		float phase = fract(uTime / 20.0 + i * 0.5);
		float a = angle - speed * (phase - 0.5);
		vec2 c = vec2(cos(a), sin(a));
		float n = 0.6 * noise(vec3(c * 1.7, radius * 1.7 + uSeed + i * 11.0));
		n += 0.4 * noise(vec3(c * 5.0, radius * 4.6 + uSeed + i * 5.0));
		sum += n * (1.0 - abs(phase * 2.0 - 1.0));
	}
	return sum;
}

void main() {
	vec2 p = vPoint;
	float b = length(p);
	if (b > uReach) discard;
	float outer = uDisk * SHADOW;
	vec3 lit = vec3(0.0);
	float left = 1.0;
	bool swallowed = b < 1.0;

	if (b < uDisk * 1.12) {
		// Follows the light back from the eye, as its path bends around the hole.
		vec3 up = uBasis[1];
		vec3 at = vec3(p * SHADOW, outer + 1.0);
		vec3 dir = vec3(0.0, 0.0, -1.0);
		float spin = dot(p, p) * SHADOW * SHADOW;
		float side = dot(at, up);
		for (int i = 0; i < 110; i++) {
			float r = length(at);
			if (r < 1.0) {
				swallowed = true;
				break;
			}
			if (r > outer + 2.5 && dot(at, dir) > 0.0) break;
			float stride = clamp(r * 0.13, 0.05, 1.1);
			dir -= 1.5 * spin * at / pow(r, 5.0) * stride;
			vec3 next = at + dir * stride;
			float after = dot(next, up);
			if (side * after < 0.0) {
				vec3 hit = mix(at, next, side / (side - after));
				float radius = length(hit);
				if (radius > INNER && radius < outer) {
					float far = (radius - INNER) / (outer - INNER);
					float angle = atan(dot(hit, uBasis[2]), dot(hit, uBasis[0]));
					float gas = streaks(angle, radius);
					float cover = smoothstep(0.0, 0.05, far) * (1.0 - smoothstep(0.45, 1.0, far + (gas - 0.5) * 0.35));
					cover *= 0.4 + gas * 0.85;
					// The side that comes toward the viewer is brighter.
					float toward = dot(normalize(cross(hit, up)), normalize(dir));
					float beam = pow(1.0 / (1.0 + 0.5 * toward * sqrt(INNER / radius)), 3.0);
					float hot = pow(INNER / radius, 1.3) * (0.5 + gas);
					vec3 gasColor = mix(uSecondary, uPrimary, smoothstep(0.15, 0.6, hot));
					gasColor = mix(gasColor, vec3(1.0, 0.95, 0.88), smoothstep(0.6, 1.25, hot * sqrt(beam)));
					lit += left * cover * gasColor * (0.25 + 1.5 * hot) * beam * uHeat;
					left *= 1.0 - min(cover, 0.95);
				}
			}
			at = next;
			side = after;
			if (left < 0.03) break;
		}
	}

	float fade = 1.0 - smoothstep(uReach * 0.55, uReach, b);
	vec3 space = swallowed ? vec3(0.0) : behind(p * (1.0 - uBend * uBend / (b * b) * fade), p);
	float edge = smoothstep(1.0, 1.0 + 3.0 / uUnit, b);
	color = vec4(min(space * edge * left + shown(lit), 1.0), 1.0);
}`;

const WORMHOLE = `${COMMON}
${BEHIND}
uniform float uSwirl;
uniform float uGlow;
uniform float uTurn;
uniform float uBend;

/** The stars of the far side. \`d\` is where in its sky, and \`fine\` is how close together they are. */
float stars(vec3 d, float fine) {
	vec3 at = d * fine;
	vec3 cell = floor(at);
	float own = hash(cell + 5.0);
	float away = length(at - cell - 0.5 - (vec3(own, hash(cell + 9.0), hash(cell + 13.0)) - 0.5) * 0.5);
	return step(0.9, hash(cell)) * smoothstep(0.24, 0.0, away) * (0.15 + own * own * own);
}

void main() {
	vec2 p = vPoint;
	float r = length(p);
	if (r > uReach) discard;
	float fade = 1.0 - smoothstep(uReach * 0.5, uReach, r);
	vec3 space = behind(p * (1.0 - uBend * uBend / max(r * r, 1.0) * fade), p);
	vec3 lit = pow(space, vec3(2.2));

	float pixel = 1.0 / uUnit;
	float inside = 1.0 - smoothstep(1.0 - pixel, 1.0 + pixel, r);
	if (inside > 0.0) {
		// Light that goes in near the edge is turned the most, so the rest of the far sky is squeezed in there.
		float rr = min(r, 0.995);
		float turned = rr * 0.9 - 0.3 * log(1.0 - rr * rr);
		float twist = uSwirl * 0.35 * rr * rr;
		vec2 way = mat2(cos(twist), sin(twist), -sin(twist), cos(twist)) * p / max(r, 0.001);
		vec3 d = vec3(way * sin(turned), cos(turned));
		float drift = uTime * uTurn * 0.03;
		d.xz = mat2(cos(drift), sin(drift), -sin(drift), cos(drift)) * d.xz;

		vec3 at = d * 1.7 + uSeed * 3.7;
		float warp = noise(at * 1.4 + 4.0) - 0.5;
		float gas = fbm(at * 1.5 + warp * 1.6);
		float wisps = fbm(at * 3.4 + gas * 2.4 + 17.0);
		// A river of gas across a mostly empty sky, with dust in front of it.
		float across = dot(d, vec3(0.42, 0.86, -0.29)) + warp * 0.7;
		float river = exp(-across * across * 9.0);
		float cloud = smoothstep(0.3, 0.75, gas) * (0.05 + 0.95 * river);
		float dust = smoothstep(0.48, 0.68, wisps) * river;
		vec3 there = uSecondary * (0.04 + 0.6 * cloud);
		there += uPrimary * cloud * smoothstep(0.38, 0.72, wisps * 0.5 + gas * 0.6) * 0.8;
		there += mix(uPrimary, vec3(1.0, 0.8, 0.6), 0.85) * pow(cloud, 3.0) * 0.8;
		there *= 1.0 - 0.8 * dust;
		float sharp = 1.0 - smoothstep(0.88, 1.0, r);
		there = mix(uSecondary * 0.05, there, sharp);
		there += vec3(0.92, 0.95, 1.0) * (stars(d, 15.0) * 2.0 + stars(d + 3.0, 34.0) * (0.6 + 1.2 * river)) * sharp;
		lit = mix(lit, there, inside);
	}

	// Starlight from both sides that has gone around the hole, more of it in some places than others.
	float angle = atan(p.y, p.x);
	float uneven = noise(vec3(cos(angle) * 1.6, sin(angle) * 1.6, uTime * uTurn * 0.15 + uSeed));
	uneven = 0.12 + 1.6 * uneven * uneven;
	float off = r - 1.0;
	float ring = exp(-off * off / (0.00006 + pixel * pixel));
	float halo = off > 0.0 ? 0.1 * exp(-off * 9.0) : 0.1 * exp(off * 14.0);
	lit += (mix(uLight, vec3(1.0), 0.35) * ring * 0.75 + uLight * halo) * uneven * uGlow;
	color = vec4(shown(lit), 1.0);
}`;

const REMNANT = `${COMMON}
uniform float uThreads;
uniform float uGlow;
uniform float uRagged;

/**
 * Fronts of glowing gas, seen edge on. Each is sharp on the side it's moving to and trails off on the
 * other, and has finer ones along it.
 */
float fronts(vec3 p) {
	vec3 bent = p + (vec3(noise(p * 1.7), noise(p * 1.7 + 7.0), noise(p * 1.7 + 13.0)) - 0.5) * 1.4;
	vec3 side = vec3(noise(bent), noise(bent * 2.7 + 19.0), noise(bent * 7.3 + 38.0));
	vec3 ahead = side * 2.0 - 1.0;
	vec3 front = exp(mix(ahead * 6.0, ahead * -16.0, step(0.0, ahead)));
	// Each one is bright in some places and nearly gone in others.
	vec2 bright = 0.12 + 1.1 * smoothstep(0.3, 0.7, side.yz);
	float finer = 0.9 * sqrt(front.x) * front.y;
	return front.x * bright.x + finer * bright.y + 0.8 * finer * front.z;
}

void main() {
	vec2 p = vPoint;
	float r = length(p);
	vec2 around = p / max(r, 0.001);
	float edge = 1.0 + uRagged * 0.4 * (fbm(vec3(around * 2.2, uSeed)) - 0.5);
	float q = r / edge;
	float past = smoothstep(1.04, 0.93, q);
	if (past <= 0.0) discard;
	float z = sqrt(max(1.0 - q * q, 0.0));
	float slow = uTime * 0.004;
	vec3 near = uBasis * vec3(p / edge, z) * uThreads + uSeed * 4.3 + slow;
	vec3 far = uBasis * vec3(p / edge, -z) * uThreads + uSeed * 4.3 - slow;
	// Looking along the shell near its edge, there's more gas in the way.
	float thick = min(1.0 / max(z, 0.3), 2.6);
	float patchy = smoothstep(0.3, 0.75, noise(near * 0.8 + 40.0));
	float sparse = smoothstep(0.35, 0.8, noise(far * 0.6 + 40.0));
	float front = fronts(near);
	float back = fronts(far);
	// Most of the gas glows in both colors at once, which leaves it close to gray.
	float hue = smoothstep(0.3, 0.7, noise(near * 0.9 + 80.0));
	vec3 gas = mix(uSecondary, uPrimary, hue);
	vec3 pale = mix(gas, vec3(dot(gas, vec3(0.33))), 0.35);
	vec3 lit = pale * front * front * (0.03 + patchy) * 0.26;
	lit += mix(uPrimary, uSecondary, hue) * back * back * (0.05 + sparse) * 0.08;
	lit += uLight * fbm(near * 1.4) * (0.3 + patchy) * 0.11;
	color = glowing(lit * thick * uGlow * past);
}`;

const COMET = `${COMMON}
uniform vec3 uSun;
uniform float uTail;
uniform float uWidth;
uniform float uGlow;

void main() {
	vec2 p = vPoint;
	float r = length(p);
	if (r > uReach) discard;
	vec2 away = -normalize(uSun.xy + 0.0001);
	vec2 side = vec2(-away.y, away.x);
	float along = dot(p, away);
	float off = dot(p, side);
	vec3 lit = vec3(0.0);
	float share = along / uTail;
	if (along > -1.5 && share < 1.0) {
		float run = max(along, 0.0);
		float fade = pow(max(1.0 - share, 0.0), 1.8) * smoothstep(-1.5, 1.5, along);
		// Dust falls behind and bends, gas is blown straight.
		float curve = off - 3.4 * share * share * uWidth;
		float dust = exp(-pow(curve / (uWidth * (0.55 + run * 0.11)), 2.0));
		float grain = fbm(vec3(run * 0.35 - uTime * 0.5, curve * 0.9, uSeed));
		lit += uPrimary * dust * fade * (0.25 + grain * 0.9) * 0.75;
		float gas = exp(-pow(off / (uWidth * (0.35 + run * 0.035)), 2.0));
		float rays = noise(vec3(off * 3.5 / (1.0 + run * 0.08), run * 0.12 - uTime * 0.9, uSeed + 8.0));
		lit += uSecondary * gas * fade * (0.2 + rays) * 0.9;
	}
	lit += uLight * (0.9 * exp(-max(r - 0.8, 0.0) * 1.1) + 0.25 * exp(-r * 0.35));
	color = glowing(lit * uGlow * smoothstep(uReach, uReach * 0.85, r));

	float angle = atan(p.y, p.x);
	float shape = 0.72 + 0.3 * noise(vec3(cos(angle) * 1.4, sin(angle) * 1.4, uSeed));
	float inside = 1.0 - smoothstep(shape - 1.5 / uUnit, shape + 1.5 / uUnit, r);
	if (inside > 0.0) {
		vec3 n = vec3(p / shape, sqrt(max(1.0 - dot(p, p) / (shape * shape), 0.0)));
		float bumps = fbm(n * 3.0 + uSeed);
		float sun = max(dot(normalize(n + (bumps - 0.5) * 0.7), uSun), 0.0);
		vec3 rock = vec3(0.3, 0.3, 0.31) * (0.35 + bumps) * (sun * 1.5 + 0.05);
		color = mix(color, vec4(shown(rock + uLight * 0.06), 1.0), inside);
	}
}`;

export const PHENOMENON_FRAGMENTS: Record<PhenomenonId, string> = {
	'neutron-star': NEUTRON_STAR,
	'black-hole': BLACK_HOLE,
	wormhole: WORMHOLE,
	remnant: REMNANT,
	comet: COMET
};
