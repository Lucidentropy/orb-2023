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

const JETS = `
uniform float uJets;
uniform float uJetWidth;
uniform float uCorkscrew;
uniform float uDonor;
uniform float uDonorFar;
uniform vec3 uCore;
uniform vec3 uFade;

/** Clouds of gas thrown out along the poles, one after another, and the haze where they run into the gas outside. The poles wander in a circle, so the clouds follow a spiral. */
vec3 jetsAt(vec2 p) {
	vec3 lit = vec3(0.0);
	float lean = max(length(uBasis[1].xy), 0.15);
	vec2 dir = length(uBasis[1].xy) > 0.001 ? normalize(uBasis[1].xy) : vec2(0.0, 1.0);
	for (float way = -1.0; way < 2.0; way += 2.0) {
		float along = dot(p, dir * way);
		float across = dir.x * p.y - dir.y * p.x;
		float share = along / (uJets * lean);
		if (share <= 0.0) continue;
		vec2 end = vec2((share - 0.93) * (share > 0.93 ? 6.5 : 3.0), across / (uJets * 0.2));
		float bow = dot(end, end);
		if (bow < 2.4) {
			float torn = fbm(vec3(p * 9.0 / uJets, uSeed + way * 5.0 + uTime * 0.02));
			lit += mix(uCore, uCore * uCore, 0.55) * exp(-bow * (5.0 - 5.6 * torn)) * smoothstep(2.4, 0.3, bow) * smoothstep(0.2, 0.8, torn) * 0.34;
		}
		if (share >= 1.0) continue;
		float run = along / lean;
		float turning = run * 0.42 - uTime * uTurn * 0.4;
		float off = across - sin(turning) * tan(uCorkscrew) * run;
		float wide = uJetWidth * (0.22 + run * 0.045);
		if (abs(off) > wide * 3.2) continue;
		float fade = pow(1.0 - share, 0.8) * smoothstep(0.7, 2.4, run) * (1.0 + 0.3 * cos(turning));
		vec3 hue = mix(uCore, uCore * uCore, smoothstep(0.25, 1.0, share));
		float gas = noise(vec3(p * 1.6 / wide, uSeed + way * 7.0));
		lit += hue * exp(-off * off / (wide * wide * 1.6)) * (0.03 + 0.14 * gas * gas) * fade;
		float spot = sqrt(run) * 1.5 - uTime * uTurn * 0.35;
		for (float i = -1.0; i < 2.0; i++) {
			float cell = floor(spot) + i;
			float own = hash(vec3(cell, way, uSeed));
			float ahead = (spot - cell - 0.5 - 0.5 * (own - 0.5)) * sqrt(run) / 0.75 / (wide * (0.9 + own));
			float aside = off / (wide * (0.55 + 0.5 * fract(own * 7.0)));
			float puff = exp(-(ahead * ahead * (ahead > 0.0 ? 2.6 : 0.7) + aside * aside) * (0.7 + 1.1 * gas));
			lit += (hue * 1.3 + uCore * uCore * 0.8 * (1.0 - share)) * puff * (0.15 + 0.95 * own) * (0.4 + gas) * fade;
		}
	}
	return lit;
}

/** Gas that peels off the companion, falls toward the hole and wraps around the disk, in the disk's plane. */
vec3 streamAt(vec2 p, vec2 orbit) {
	const float WINDS = 4.2;
	vec3 up = uBasis[1];
	float tilt = abs(up.z) < 0.12 ? (up.z < 0.0 ? -0.12 : 0.12) : up.z;
	vec3 at = vec3(p, -dot(up.xy, p) / tilt);
	vec2 place = vec2(dot(at, uBasis[0]), dot(at, uBasis[2]));
	float away = length(place);
	float start = uDonorFar - uDonor * 0.35;
	float fall = max(start - uDisk * 0.62, 0.1);
	float gone = (start - away) / fall;
	if (gone <= 0.0 || gone >= 1.0) return vec3(0.0);
	float angle = atan(orbit.x * place.y - orbit.y * place.x, dot(orbit, place));
	float tip = uDonor * 0.85 / fall;
	float past = max(gone - tip, 0.0) / (1.0 - tip);
	float aim = WINDS * pow(past, 1.6);
	float slope = away * WINDS * 1.6 * pow(past, 0.6) / (fall * (1.0 - tip));
	float off = mod(angle - aim + 3.14159, 6.28318) - 3.14159;
	float same = smoothstep(1.2, 0.5, abs(off));
	off *= away / sqrt(1.0 + slope * slope);
	float wide = mix(uDonor * 0.6, 0.55, smoothstep(tip * 0.4, tip * 1.7, gone)) + 0.15 * smoothstep(0.5, 1.0, gone);
	if (same <= 0.0 || abs(off) > wide * 3.0) return vec3(0.0);
	float e = off / wide;
	float run = gone * 9.0 - uTime * 0.9;
	float bent = noise(vec3(run * 0.6, e * 1.2, uSeed)) - 0.5;
	float threads = noise(vec3(run * 0.5, (e + bent) * 4.5, uSeed + 5.0)) * 0.6 + noise(vec3(run * 1.1, (e + bent) * 10.0, uSeed + 9.0)) * 0.4;
	float clumps = 0.55 + 0.9 * noise(vec3(run * 1.4, e * 0.7, uSeed + 13.0));
	float body = exp(-e * e * 1.6) * (0.2 + 1.5 * threads * threads) + 0.4 * exp(-(e + bent) * (e + bent) * 7.0);
	float haze = 0.1 * exp(-e * e * 0.5);
	vec3 hue = mix(uFade, uPrimary, smoothstep(0.3, 0.85, gone));
	float hit = (away - uDisk * 0.95) / 0.7;
	float shine = 0.72 + 0.3 * exp(-hit * hit);
	return hue * (body * clumps + haze) * shine * same * smoothstep(tip * 0.5, tip * 1.4, gone) * smoothstep(1.0, 0.72, gone);
}

/** The star that feeds the hole, pulled into a teardrop. The last part is how much of it covers what's behind. */
vec4 donorAt(vec2 p, vec3 middle) {
	vec2 q = p - middle.xy;
	float flat_ = length(middle.xy);
	vec2 way = -middle.xy / max(flat_, 0.001);
	float along = dot(q, way);
	float across = way.x * q.y - way.y * q.x;
	float tip = max(along, 0.0) / uDonor * flat_ / uDonorFar;
	along /= 1.0 + 0.55 * flat_ / uDonorFar * step(0.0, along);
	across *= 1.0 + 0.5 * tip * tip;
	vec2 ball = vec2(along, across) / uDonor;
	float d = length(ball);
	if (d > 4.0) return vec4(0.0);
	float body = 1.0 - smoothstep(1.0 - 1.5 / (uUnit * uDonor), 1.0, d);
	vec3 round = vec3(ball.x * way + ball.y * vec2(-way.y, way.x), sqrt(max(1.0 - d * d, 0.0)));
	vec3 spot = uBasis * round * 4.0 + uSeed;
	float cells = 0.5;
	if (body > 0.0) {
		vec3 bent = vec3(noise(spot + uTime * 0.05), noise(spot + 17.0), noise(spot + 41.0 - uTime * 0.04)) - 0.5;
		vec3 at = spot * 0.8 + bent * 2.4;
		cells = 0.45 * noise(at) + 0.27 * noise(at * 2.3 + bent) + 0.16 * noise(at * 5.1 + 3.0) + 0.12 * noise(spot * 11.0);
	}
	float facing = max(dot(round, -normalize(middle)), 0.0);
	float heat = cells * 1.1 + 0.25 * round.z + facing * facing * 0.3;
	vec3 face = mix(uFade * uFade * 0.35, uFade, smoothstep(0.35, 0.95, heat));
	face = mix(face, mix(uFade, vec3(1.0, 0.9, 0.7), 0.55), smoothstep(0.7, 1.25, heat));
	face *= 0.6 + 0.4 * sqrt(round.z);
	face += uFade * 0.5 * pow(1.0 - round.z, 3.0);
	float past = max(d - 1.0, 0.0);
	float flames = past < 1.0 ? noise(vec3(normalize(ball) * 5.0, uSeed + past * 3.0 - uTime * 0.12)) : 0.5;
	vec3 halo = uFade * (0.75 * exp(-past * (6.0 + 10.0 * flames)) + 0.1 * exp(-past * 2.2)) * smoothstep(3.0, 1.0, past);
	return vec4(mix(halo, face, body), body);
}
`;

const blackHole = (jets: boolean) => `${COMMON}
${BEHIND}
uniform float uDisk;
uniform float uHeat;
uniform float uTurn;
uniform float uBend;
${jets ? JETS : ''}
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
	float far = ${jets ? 'max(uDisk * 1.15, uBend * 3.2)' : 'uReach'};
	${
		jets
			? `vec3 jets = jetsAt(p);
	float orbiting = uTime * uTurn * 0.06 + uSeed * 1.3;
	vec2 orbit = vec2(cos(orbiting), sin(orbiting));
	vec3 middle = (uBasis[0] * orbit.x + uBasis[2] * orbit.y) * uDonorFar;
	vec4 donor = vec4(0.0);
	vec3 stream = vec3(0.0);
	if (uDonor > 0.0) {
		donor = donorAt(p, middle);
		stream = streamAt(p, orbit) * (middle.z > 0.0 ? 1.0 - donor.a : 1.0);
	}
	if (b > far) {
		vec4 thrown = glowing(jets * (middle.z > 0.0 ? 1.0 - donor.a : 1.0) + donor.rgb + stream);
		color = vec4(thrown.rgb, max(thrown.a, donor.a));
		if (thrown.r + thrown.g + thrown.b < 0.02) discard;
		return;
	}`
			: ''
	}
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
					float beam = pow(1.0 / (1.0 + ${jets ? '0.28' : '0.5'} * toward * sqrt(INNER / radius)), 3.0);
					float hot = pow(INNER / radius, 1.3) * (0.5 + gas);
					vec3 gasColor = mix(uSecondary, uPrimary, smoothstep(0.15, 0.6, hot));
					gasColor = mix(gasColor, ${jets ? 'mix(uPrimary, vec3(1.0), 0.3)' : 'vec3(1.0, 0.95, 0.88)'}, smoothstep(0.6, 1.25, hot * sqrt(beam)));
					lit += left * cover * gasColor * (0.25 + 1.5 * hot) * beam * uHeat;
					left *= 1.0 - min(cover, 0.95);
				}
			}
			at = next;
			side = after;
			if (left < 0.03) break;
		}
	}

	float fade = 1.0 - smoothstep(far * 0.55, far, b);
	vec3 space = swallowed ? vec3(0.0) : behind(p * (1.0 - uBend * uBend / (b * b) * fade), p);
	float edge = smoothstep(1.0, 1.0 + 3.0 / uUnit, b);
	color = vec4(min(space * edge * left + shown(lit), 1.0), 1.0);
	${
		jets
			? `float shows = middle.z > 0.0 ? 1.0 : left * smoothstep(1.0, 1.4, b);
	float hides = middle.z > 0.0 ? 1.0 - donor.a : 1.0;
	vec4 thrown = glowing(jets * left * smoothstep(0.9, 1.5, b) * hides + donor.rgb * shows + stream * smoothstep(1.0, 1.5, b));
	color.rgb = min(color.rgb * (1.0 - max(thrown.a, donor.a * shows)) + thrown.rgb, 1.0);`
			: ''
	}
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

const WISPS = `
/** Gas with fine threads in it, 0 to 1. It's bent by itself, so that it never looks like lumps. */
float wisps(vec3 p) {
	vec3 bent = vec3(noise(p), noise(p + 17.0), noise(p + 41.0)) - 0.5;
	p += bent * 0.7;
	float thread = 1.0 - abs(noise(p * 1.9 + bent + 5.0) * 2.0 - 1.0);
	float fine = 1.0 - abs(noise(p * 4.7 + bent) * 2.0 - 1.0);
	return 0.4 * noise(p * 0.9) + 0.18 * thread * thread + 0.16 * fine * fine + 0.16 * noise(p * 9.0) + 0.1 * noise(p * 19.0);
}

/** Hides the steps between shades that a faint, wide glow would show. */
float dither() {
	return (hash(vec3(gl_FragCoord.xy, 3.0)) - 0.5) / 160.0;
}
`;

/** A small star in a cloud. It's drawn at a low resolution, so it's never less than a few pixels wide. */
const STARLET = `
vec3 starlet(float away, float size, vec3 tint) {
	float ball = max(size, 1.5 / uUnit);
	float past = max(away - ball * 0.5, 0.0) / ball;
	return mix(tint, vec3(1.0), 0.6) * exp(-past * past * 3.0) * 1.4 + tint * 0.22 / (1.0 + past * past * 0.6);
}
`;

const PLANETARY_NEBULA = `${COMMON}
${WISPS}
${STARLET}
uniform float uStretch;
uniform float uOpen;
uniform float uKnots;
uniform float uHalo;
uniform float uGlow;
uniform float uStar;
uniform vec3 uCore;

/** How bright a hollow shell of gas looks this far from its middle: most at the edge, and fading off softly outside. */
float shell(float b, float size, float wide) {
	float off = (b - size) / wide;
	return off > 0.0 ? exp(-off * off * 0.8) : 0.12 + 0.88 * exp(-off * off * 0.4);
}

void main() {
	vec2 p = vPoint;
	float r = length(p);
	if (r > uReach) discard;
	vec3 up = uBasis[1];
	float squeeze = 1.0 / uStretch - 1.0;
	vec3 from = vec3(p, 0.0) + up * dot(p, up.xy) * squeeze;
	vec3 way = vec3(0.0, 0.0, 1.0) + up * up.z * squeeze;
	float pace = dot(way, way);
	vec3 closest = from - way * dot(from, way) / pace;
	float b = length(closest);
	vec2 around = p / max(r, 0.001);
	vec3 lit = vec3(0.0);
	if (b < 1.7) {
		float ragged = fbm(vec3(p * 1.7, uSeed)) - 0.5;
		float at = sqrt(max(0.42 - b * b, 0.03) / pace);
		vec3 near = closest + way * at;
		vec3 far = closest - way * at;
		vec2 polar = vec2(dot(near, up), dot(far, up));
		polar *= polar / max(vec2(dot(near, near), dot(far, far)), 0.001);
		vec2 gas = exp(-polar * uOpen * 3.5);
		float front = wisps(uBasis * near * 2.6 + uSeed * 2.7);
		float back = wisps(uBasis * far * 2.6 + uSeed * 2.7 + 31.0);
		float seen = dot(gas, 0.25 + 1.9 * vec2(front * front, back * back) * 1.8) * 0.5;
		float edge = b + ragged * 0.34 + (front - 0.4) * 0.22;
		float inner = shell(edge, 0.47, 0.15);
		float outer = shell(edge, 0.7, 0.19);
		float fringe = exp(-pow((edge - 0.95) / 0.33, 2.0));
		lit += uSecondary * inner * seen * 1.0;
		lit += uPrimary * outer * (0.12 + seen) * smoothstep(0.25, 0.65, edge) * 0.8;
		lit += uPrimary * fringe * (0.3 + back) * 0.16;
		lit += mix(uSecondary, uLight, 0.35) * exp(-b * b * 5.0) * (0.05 + 0.2 * back);
		if (uKnots > 0.0) {
			float strand = noise(vec3(around * 23.0, uSeed + r * 5.0)) * noise(vec3(around * 53.0, uSeed + 8.0 + r * 9.0));
			strand *= 0.3 + 1.4 * smoothstep(0.3, 0.7, noise(vec3(around * 3.0, uSeed + 2.0 + r * 2.0)));
			strand *= smoothstep(0.4, 0.75, edge) * smoothstep(1.35, 0.75, edge);
			lit *= 1.0 + uKnots * (strand * 2.6 - 0.35 * smoothstep(0.4, 0.75, edge));
		}
	}
	if (uHalo > 0.0) {
		float haze = fbm(vec3(p * 1.3, uSeed + 20.0)) + 0.4 * noise(vec3(around * 7.0, uSeed + r));
		float old = b + (haze - 0.7) * 0.25;
		float arcs = exp(-pow((old - 1.35) / 0.1, 2.0)) + 0.6 * exp(-pow((old - 1.75) / 0.13, 2.0));
		lit += uPrimary * uHalo * haze * (0.2 / (1.0 + pow(r * 0.95, 3.0)) + 0.05 * exp(-r * 0.7) + 0.02 * arcs);
		lit += uSecondary * uHalo * 0.17 * exp(-r * 1.5);
	}
	lit += uLight * (0.34 * exp(-r * 8.0) + 0.12 * exp(-r * 2.6));
	lit *= uGlow * smoothstep(uReach, uReach * 0.55, r);
	if (uStar > 0.0) lit += starlet(r, uStar, uCore) * smoothstep(uReach * 0.6, 0.0, r);
	color = glowing(lit);
	color.rgb = max(color.rgb + dither(), 0.0);
}`;

const LOBED_NEBULA = `${COMMON}
${WISPS}
${STARLET}
uniform float uHalo;
uniform float uWide;
uniform float uBillows;
uniform float uSkirt;
uniform float uGlow;
uniform float uStar;
uniform vec3 uCore;

/** One lobe on the side pole points to: its color, and how much of what's behind it that hides. */
vec4 lobe(vec2 p, vec3 pole) {
	const float LONG = 0.5;
	vec3 at = vec3(p, 0.0) - pole * LONG;
	float along = dot(at, pole);
	float narrow = 1.0 / uWide;
	vec3 from = at * narrow + pole * along * (1.0 - narrow);
	vec3 way = vec3(0.0, 0.0, narrow) + pole * pole.z * (1.0 - narrow);
	float pace = dot(way, way);
	float middle = -dot(from, way) / pace;
	float b = length(from + way * middle) / LONG;
	if (b > 1.5) return vec4(0.0);
	float deep = sqrt(max(1.0 - b * b, 0.0));
	vec3 hit = vec3(p, middle + deep * LONG / sqrt(pace));
	vec3 grain = uBasis * vec3(p, middle + deep * 0.6 * LONG) * 5.0 + pole * uSeed * 1.9;
	vec3 bent = vec3(noise(grain), noise(grain + 11.0), noise(grain + 23.0)) - 0.5;
	grain += bent * 1.3;
	float large = noise(grain);
	float puffs = 0.42 * large + 0.28 * noise(grain * 2.2 + 7.0) + 0.17 * noise(grain * 4.9) + 0.13 * noise(grain * 10.5 + 3.0);
	float edge = b + (0.5 - puffs) * 0.55 * uBillows;
	float cover = smoothstep(1.12, 0.72, edge);
	if (cover <= 0.0) return vec4(0.0);
	float crease = mix(0.75, smoothstep(0.15, 0.85, puffs) * 1.3, uBillows);
	float away = length(hit);
	float shine = 0.22 + 1.25 * exp(-away * 2.6);
	float wall = 0.75 + 0.35 * b * b;
	vec3 hue = mix(uPrimary, uSecondary, smoothstep(0.15, 1.0, away + (large - 0.5) * 0.6));
	vec3 lit = hue * (0.12 + crease * crease) * shine * wall * 1.7;
	lit += uLight * exp(-away * 4.5) * (0.3 + crease) * 0.35;
	return vec4(lit, cover * (0.5 + 0.4 * min(crease, 1.0)));
}

vec4 over(vec4 front, vec4 back) {
	return vec4(front.rgb * front.a + back.rgb * back.a * (1.0 - front.a), front.a + back.a * (1.0 - front.a));
}

void main() {
	vec2 p = vPoint;
	float r = length(p);
	if (r > uReach) discard;
	vec3 up = uBasis[1];
	float side = up.z < 0.0 ? -1.0 : 1.0;
	vec4 near = lobe(p, up * side);
	vec4 far = lobe(p, up * -side);
	vec4 disc = vec4(0.0);
	if (uSkirt > 0.0) {
		float tilt = up.z * side < 0.08 ? 0.08 * side : up.z;
		vec3 at = vec3(p, -dot(up.xy, p) / tilt);
		float out_ = length(at);
		if (out_ < 0.8) {
			vec3 spoke = uBasis * (at / max(out_, 0.001));
			float torn = noise(spoke * 7.0 + uSeed) * 0.6 + noise(spoke * 17.0 + vec3(0.0, 0.0, out_ * 3.0)) * 0.4;
			float sheet = smoothstep(0.32, 0.7, torn + (0.4 - out_) * 0.6) * smoothstep(0.8, 0.35, out_);
			disc = vec4(mix(uSecondary, uLight, 0.25) * (0.3 + torn) * exp(-out_ * 1.5), sheet * uSkirt * 0.5);
		}
	}
	vec4 all = over(near, over(disc, far));
	float torn = wisps(vec3(p * 1.9, uSeed + 4.0));
	float dust = fbm(vec3(p * 1.4, uSeed + 13.0));
	vec2 beside = vec2(length(p - up.xy * 0.5), length(p + up.xy * 0.5));
	float hugging = exp(-pow(min(beside.x, beside.y) * 1.5, 2.0));
	float old = r * (1.0 + 0.35 * abs(dot(p, up.xy)) / max(r, 0.001)) + (dust - 0.5) * 0.9;
	float shell = exp(-pow((old - 1.15) / 0.42, 2.0));
	vec3 around = uSecondary * uHalo * (shell * smoothstep(0.25, 0.75, torn) * 0.07 + dust * 0.16 * exp(-r * 1.1));
	around += mix(uSecondary, uPrimary, 0.4) * uHalo * hugging * (0.08 + 0.2 * torn);
	around += uLight * uHalo * (0.1 * exp(-r * 2.4) + 0.4 * exp(-r * 7.0));
	vec3 lit = (all.rgb + around * (1.0 - all.a * 0.6)) * uGlow;
	if (uStar > 0.0) lit += starlet(r, uStar, uCore) * smoothstep(uReach * 0.6, 0.0, r);
	vec3 c = shown(lit * smoothstep(uReach, uReach * 0.55, r));
	color = vec4(max(c + dither(), 0.0), max(all.a * 0.85, max(c.r, max(c.g, c.b)) * 0.35));
}`;

const PINWHEEL = `${COMMON}
${STARLET}
uniform float uTurns;
uniform float uArms;
uniform float uWidth;
uniform float uTurn;
uniform float uRagged;
uniform float uGlow;
uniform float uStar;
uniform vec3 uCore;

void main() {
	vec2 p = vPoint;
	float r = length(p);
	if (r > uReach) discard;
	vec3 up = uBasis[1];
	float tilt = abs(up.z) < 0.12 ? (up.z < 0.0 ? -0.12 : 0.12) : up.z;
	vec3 at = vec3(p, -dot(up.xy, p) / tilt);
	vec2 flat_ = vec2(dot(at, uBasis[0]), dot(at, uBasis[2]));
	float far = length(flat_);
	vec3 lit = vec3(0.0);
	float cover = 0.0;
	float spin = uTime * uTurn * 0.6;
	if (far < 1.05) {
		float puffs = fbm(vec3(flat_ * 4.5, uSeed + uTime * uTurn * 0.02));
		float drift = (puffs - 0.5) * uRagged * 0.5;
		float angle = atan(flat_.y, flat_.x);
		float coil = fract(far * uTurns + (angle + spin) * uArms / 6.28318 + drift);
		float wide = uWidth * (0.55 + 0.6 * far);
		float behind = 1.0 - coil;
		float edge = smoothstep(0.0, 0.05 + 0.04 * uRagged, behind);
		float arm = edge * exp(-behind / wide * 1.6);
		float crest = edge * exp(-behind / wide * 7.0);
		float clumpy = mix(1.0, smoothstep(0.2, 0.75, puffs) * 1.5, 0.35 + 0.65 * uRagged);
		float fade = smoothstep(0.02, 0.1, far) * smoothstep(1.05, 0.55, far) / (1.0 + far * 1.4);
		float hot = exp(-far * 3.2);
		vec3 hue = mix(uSecondary, uPrimary, clamp(hot * 1.3 + crest * 0.35, 0.0, 1.0));
		lit += hue * (arm * 0.75 + crest * 0.6) * clumpy * fade * 1.7;
		lit += uSecondary * 0.05 * smoothstep(1.05, 0.2, far) * (0.4 + puffs);
		cover = arm * clumpy * fade * 0.5;
	}
	lit *= uGlow;
	lit += uLight * 0.16 * exp(-r * 9.0) * uGlow;
	if (uStar > 0.0) {
		vec3 way = uBasis[0] * cos(spin) - uBasis[2] * sin(spin);
		vec2 one = way.xy * uStar * 1.5;
		lit += starlet(length(p - one), uStar, uCore) + starlet(length(p + one * 1.4), uStar * 0.7, uLight);
	}
	vec3 c = shown(lit * smoothstep(uReach, uReach * 0.9, r));
	color = vec4(c, max(cover, max(c.r, max(c.g, c.b)) * 0.35));
}`;

export const PHENOMENON_FRAGMENTS: Record<PhenomenonId, string> = {
	'neutron-star': NEUTRON_STAR,
	'black-hole': blackHole(false),
	microquasar: blackHole(true),
	wormhole: WORMHOLE,
	remnant: REMNANT,
	comet: COMET,
	'planetary-nebula': PLANETARY_NEBULA,
	'lobed-nebula': LOBED_NEBULA,
	pinwheel: PINWHEEL
};
