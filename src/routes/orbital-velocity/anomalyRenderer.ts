import type { Anomaly, AnomalyId } from '$lib/types/orbitalVelocity';
import { compileInBackground } from './compileProgram';
import { finishGpu, startGpu } from './gpuMeter';
import { isCalm } from './graphics';
import type { Stage } from './stage';

const VERTEX = `#version 300 es
/** Its middle, then half its size, where the output goes from -1 to 1. */
uniform vec4 uPlace;
out vec2 vAt;
void main() {
	vAt = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.0 - 1.0;
	gl_Position = vec4(uPlace.xy + vAt * uPlace.zw, 0.0, 1.0);
}`;

const HEAD = `#version 300 es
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

/** A crease that crosses the picture. What's near it on one side is mirrored from the other. */
const FOLD = `${HEAD}
void main() {
	vec2 across = vec2(cos(uAngle), sin(uAngle));
	float shown = sin(uAge * 3.14159) * (1.0 - smoothstep(0.55, 1.0, length(vAt)));
	float off = dot(vAt, across) - mix(-0.6, 0.6, uAge);
	float band = 1.0 - smoothstep(0.1, 0.3, abs(off));
	if (shown * band <= 0.002) discard;
	vec3 seen = behind(-across * 2.0 * off * band * shown * uStrength);
	float crease = exp(-abs(off) * 140.0);
	float shade = 1.0 - 0.35 * band * shown * smoothstep(0.0, 0.08, off);
	color = vec4(seen * shade + vec3(0.35, 0.6, 0.9) * crease * shown * 0.6, 1.0);
}`;

/** Something heavy that can't be seen. Whatever is right behind it is drawn out into a ring. */
const LENS = `${HEAD}
void main() {
	vec2 way = vec2(cos(uAngle), sin(uAngle));
	vec2 at = vAt - way * mix(-0.6, 0.6, uAge);
	float r = length(at);
	float shown = smoothstep(0.0, 0.18, uAge) * (1.0 - smoothstep(0.82, 1.0, uAge));
	float near = (1.0 - smoothstep(0.22, 0.4, r)) * (1.0 - smoothstep(0.8, 1.0, length(vAt)));
	if (shown * near <= 0.002) discard;
	const float RING = 0.14;
	vec2 pull = at * RING * RING / (r * r + 0.0012);
	vec3 seen = behind(-pull * near * shown * uStrength);
	float ring = (r - RING) / 0.035;
	color = vec4(seen * (1.0 + 0.5 * exp(-ring * ring) * shown), 1.0);
}`;

/** Space wound up around a point, which overshoots as it lets go and sends out one ripple. */
const WHIRLPOOL = `${HEAD}
void main() {
	float r = length(vAt);
	if (r >= 1.0) discard;
	float wound = smoothstep(0.0, 0.6, uAge);
	float loose = max(uAge - 0.7, 0.0) / 0.3;
	wound *= loose > 0.0 ? exp(-loose * 9.0) * cos(loose * 22.0) : 1.0;
	float inner = max(1.0 - r / 0.75, 0.0);
	float turn = 7.0 * wound * inner * inner * uStrength;
	float c = cos(turn), s = sin(turn);
	vec2 from = mat2(c, s, -s, c) * vAt;
	from *= 1.0 + 0.5 * abs(wound) * inner * inner * uStrength;
	float front = (r - loose * 1.05) / 0.07;
	float ripple = loose > 0.0 ? exp(-front * front) * (1.0 - loose) : 0.0;
	vec2 out1 = vAt / max(r, 0.001);
	from -= out1 * ripple * 0.09 * uStrength;
	float arms = 0.5 + 0.5 * sin(atan(vAt.y, vAt.x) * 2.0 + turn * 1.6 + r * 9.0);
	vec3 seen = behind(from - vAt);
	seen *= 1.0 - 0.5 * abs(wound) * inner * inner;
	seen += vec3(0.1, 0.2, 0.36) * abs(wound) * inner * inner * arms * smoothstep(0.0, 0.15, r) * 0.6;
	color = vec4(seen + vec3(0.12, 0.24, 0.34) * ripple * 0.6, 1.0);
}`;

/** Each shard is the ground nearest to one of a scatter of points, and shows space from its own place. */
const SHATTER = `${HEAD}
vec2 chance(vec2 cell) {
	vec3 q = fract(vec3(cell.xyx) * vec3(0.1031, 0.1030, 0.0973) + uAngle);
	q += dot(q, q.yzx + 33.33);
	return fract((q.xx + q.yz) * q.zy);
}
const float CELLS = 5.5;
void main() {
	// Shards are longer the further they are from where it was struck.
	vec2 p = vAt * CELLS;
	vec2 cell = floor(p);
	vec2 mine = vec2(0.0), site = vec2(0.0);
	float best = 9.0;
	for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
		vec2 c = cell + vec2(x, y);
		vec2 to = c + 0.1 + 0.8 * chance(c) - p;
		if (dot(to, to) < best) {
			best = dot(to, to);
			site = to;
			mine = c;
		}
	}
	float edge = 9.0;
	for (int y = -2; y <= 2; y++) for (int x = -2; x <= 2; x++) {
		vec2 c = mine + vec2(x, y);
		vec2 to = c + 0.1 + 0.8 * chance(c) - p;
		if (dot(to - site, to - site) > 0.0001) edge = min(edge, dot((site + to) * 0.5, normalize(to - site)));
	}
	vec2 middle = (p + site) / CELLS;
	float far = length(middle);
	// It cracks from the middle out, and mends from the outside in.
	float cracked = smoothstep(far * 0.1, far * 0.1 + 0.02, uAge);
	float mended = smoothstep(0.88 - far * 0.2, 0.97 - far * 0.12, uAge);
	float broken = cracked * (1.0 - mended) * (1.0 - smoothstep(0.6, 0.92, far));
	if (broken <= 0.002) discard;
	vec2 own = chance(mine + 51.0) - 0.5;
	float drift = broken * (0.45 + 0.55 * smoothstep(0.0, 0.6, uAge)) * uStrength;
	float tilt = own.x * 0.9 * drift;
	vec2 local = vAt - middle;
	float c = cos(tilt), s = sin(tilt);
	vec2 from = middle + mat2(c, s, -s, c) * local * (1.0 + own.y * 0.5 * drift) + own.yx * 0.22 * drift;
	vec3 seen = behind(from - vAt);
	float width = 1.5 * CELLS / uUnit;
	float line = 1.0 - smoothstep(width * 0.5, width * 1.6, edge);
	float bevel = exp(-edge * 16.0) * (0.5 + 0.5 * dot(normalize(local + 0.0001), vec2(0.6, 0.8)));
	seen *= 1.0 + own.x * 0.7 * broken;
	seen += vec3(0.2, 0.32, 0.42) * (0.05 + 0.05 * own.y) * broken;
	color = vec4(seen + vec3(0.5, 0.72, 0.9) * (line * 0.5 + bevel * 0.16) * broken, 1.0);
}`;

/** The V behind something that's swimming along just out of sight, and the bulge it pushes ahead. */
const WAKE = `${HEAD}
float height(vec2 p) {
	vec2 way = vec2(cos(uAngle), sin(uAngle));
	vec2 off = p - way * mix(-0.85, 1.1, uAge);
	float back = -dot(off, way);
	float side = abs(dot(off, vec2(-way.y, way.x)));
	float bulge = exp(-(back * back * 90.0 + side * side * 260.0)) * 1.3;
	if (back <= 0.0) return bulge;
	float wide = 0.025 + back * 0.07;
	float arm = (side - back * 0.34) / wide;
	float calm = exp(-back * 1.3) * smoothstep(0.0, 0.08, back);
	float arms = exp(-arm * arm) * cos((back * 0.55 + side) * 62.0);
	float between = (1.0 - smoothstep(-1.5, 0.5, arm)) * cos(back * 48.0) * 0.3;
	return bulge + (arms + between) * calm;
}
void main() {
	float shown = smoothstep(0.0, 0.08, uAge) * (1.0 - smoothstep(0.88, 1.0, uAge))
		* (1.0 - smoothstep(0.65, 1.0, length(vAt)));
	if (shown <= 0.002) discard;
	// Flattened like anything lying in the plane of the system.
	vec2 p = vAt * vec2(1.0, 1.22);
	const float e = 0.004;
	float here = height(p);
	vec2 slope = vec2(height(p + vec2(e, 0.0)) - here, height(p + vec2(0.0, e)) - here) / e;
	if (dot(slope, slope) < 0.0004) discard;
	vec3 seen = behind(-slope * 0.0011 * shown * uStrength);
	float light = dot(slope, vec2(-0.5, 0.85)) * 0.011 * shown;
	seen *= 1.0 + clamp(light, -0.5, 0.8);
	color = vec4(seen + vec3(0.1, 0.22, 0.32) * (max(light, 0.0) * 1.5 + max(here, 0.0) * 0.3 * shown), 1.0);
}`;

/**
 * A DeLorean that warps in, speeds up along uAngle and warps out, and the burning tracks of its tires.
 * Places are in pixels from the middle, and the car's own are in halves of its length.
 */
const DELOREAN = `${HEAD}
const float REACH = 420.0;
const float RUN = 215.0;
const float SIZE = 18.0;
const float ARRIVES = 0.17;
const float LEAVES = 0.28;
const float SECONDS = 12.0;

float hash(vec2 p) {
	vec3 q = fract(vec3(p.xyx) * 0.1031);
	q += dot(q, q.yzx + 33.33);
	return fract((q.x + q.y) * q.z);
}

float noise(vec2 p) {
	vec2 i = floor(p), f = fract(p);
	f = f * f * (3.0 - 2.0 * f);
	return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x),
		mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}

/** How far a warp at \`at\` bends space here, \`since\` seconds after it goes off. */
vec2 ripple(vec2 at, float since) {
	if (since < 0.0 || since > 1.1) return vec2(0.0);
	float r = length(at) + 0.01;
	float front = (r - since * 170.0) / 20.0;
	return at / r * sin(front * 2.2) * exp(-front * front) * 14.0 * (1.0 - since / 1.1);
}

/** Light of a warp, \`since\` seconds after it goes off. */
vec3 flash(vec2 at, float since) {
	if (since < 0.0 || since > 1.0) return vec3(0.0);
	float r = length(at);
	float turn = atan(at.y, at.x);
	float rays = pow(noise(vec2(turn * 7.0 + 20.0, since * 5.0)), 4.0) * exp(-r / 45.0) * 2.5;
	float core = exp(-r * r / 420.0) * 2.2 + exp(-r / 26.0) * 0.7;
	return vec3(0.55, 0.8, 1.0) * (core + rays) * exp(-since * 7.0);
}

float slab(vec2 p, vec2 a, vec2 b) {
	vec2 along = normalize(b - a);
	return dot(p - a, vec2(along.y, -along.x));
}

/** Its low, wedge-shaped body and the cabin on it. x is ahead, y to the side and z up. */
float car(vec3 p) {
	p.y = abs(p.y);
	float body = max(slab(p.xz, vec2(1.0, 0.25), vec2(0.4, 0.36)), slab(p.xz, vec2(0.4, 0.36), vec2(-0.9, 0.4)));
	body = max(body, max(0.09 - p.z, max(p.x - 0.99 + 0.25 * abs(p.z - 0.2), -0.97 - p.x + 0.2 * abs(p.z - 0.25))));
	body = max(body, p.y - 0.455 + 0.07 * smoothstep(0.55, 1.0, abs(p.x)));
	float cabin = max(slab(p.xz, vec2(0.45, 0.33), vec2(0.02, 0.54)), p.z - 0.54);
	cabin = max(cabin, slab(p.xz, vec2(-0.22, 0.54), vec2(-0.88, 0.38)));
	cabin = max(cabin, max(0.3 - p.z, (p.y - 0.44 + (p.z - 0.34) * 0.62) * 0.85));
	vec2 hub = vec2(min(abs(p.x - 0.62), abs(p.x + 0.58)), p.z - 0.145);
	float wheel = max(length(hub) - 0.15, abs(p.y - 0.385) - 0.085);
	vec3 vent = abs(p - vec3(-0.86, 0.2, 0.46)) - vec3(0.1, 0.1, 0.09);
	float vents = max(vent.x, max(vent.y, vent.z));
	return min(min(body, cabin), min(wheel, vents)) * 0.9;
}

/** Its color without light at a point, and how much it shines in \`shine\`. */
vec3 paint(vec3 p, vec3 normal, out float shine) {
	float side = abs(p.y);
	shine = 1.0;
	vec3 steel = vec3(0.5, 0.53, 0.56) * (0.94 + 0.12 * noise(p.xy * vec2(3.0, 60.0)));
	if (p.x < -0.75 && p.z > 0.41 && side > 0.09 && side < 0.31) return vec3(0.09);
	if (p.z < 0.3 && length(vec2(min(abs(p.x - 0.62), abs(p.x + 0.58)), p.z - 0.145)) < 0.165) {
		shine = 0.2;
		return vec3(0.03);
	}
	if (p.z > 0.355) {
		bool glass = normal.x > 0.25 && side < 0.36;
		bool window = normal.z < 0.85 && abs(normal.y) > 0.5 && p.x > -0.3 && p.x < 0.32 && p.z < 0.51;
		if (glass || window) {
			shine = 2.2;
			return vec3(0.02, 0.03, 0.04);
		}
		if (p.x < -0.27 && side < 0.3) return vec3(0.05 + 0.13 * step(0.5, fract(p.x * 9.0)));
	}
	if (normal.z > 0.8 && p.x > 0.45) steel *= 1.0 - 0.45 * (1.0 - smoothstep(0.012, 0.03, abs(side - 0.25)));
	if (abs(p.z - 0.225) < 0.022) return steel * 0.25;
	return steel;
}

/** The car in space at \`at\`, with how much of the pixel it covers in w. \`charge\` lights up its coils. */
vec4 model(vec2 at, vec2 way, float charge) {
	const float TS = 0.5736, TC = 0.8192;
	mat3 axes = mat3(vec3(way.x, way.y * TC, -way.y * TS), vec3(way.y, -way.x * TC, way.x * TS), vec3(0.0, TS, TC));
	vec3 from = vec3(at / SIZE, 1.6);
	vec3 seen = from, closest = from;
	float nearest = 1.0;
	for (int i = 0; i < 48; i++) {
		float d = car(seen * axes);
		if (d < nearest) {
			nearest = d;
			closest = seen;
		}
		if (d < 0.002 || seen.z < -1.6) break;
		seen.z -= d;
	}
	float pixel = REACH / (uUnit * SIZE);
	float cover = 1.0 - smoothstep(0.002, 0.002 + pixel, nearest);
	if (cover <= 0.0) return vec4(0.0);
	vec3 p = closest * axes;
	const vec2 e = vec2(0.004, 0.0);
	vec3 normal = normalize(vec3(car(p + e.xyy) - car(p - e.xyy), car(p + e.yxy) - car(p - e.yxy),
		car(p + e.yyx) - car(p - e.yyx)) + 0.00001);
	vec3 facing = axes * normal;
	const vec3 SUN = vec3(-0.45, 0.55, 0.7);
	float shine;
	vec3 skin = paint(p, normal, shine);
	float gloss = pow(max(reflect(-SUN, facing).z, 0.0), 14.0);
	vec3 shown = skin * (0.3 + 0.85 * max(dot(facing, SUN), 0.0)) + vec3(0.8, 0.9, 1.0) * gloss * 0.22 * shine;
	float side = abs(p.y);
	float lamps = step(0.93, p.x) * step(0.2, side) * step(0.13, p.z);
	float brakes = step(p.x, -0.93) * step(0.22, side) * step(0.22, p.z) * step(p.z, 0.33);
	shown += vec3(1.0, 0.95, 0.8) * lamps + vec3(0.9, 0.06, 0.03) * brakes;
	float coil = 1.0 - smoothstep(0.02, 0.05, abs(p.z - 0.16));
	coil = max(coil, (1.0 - smoothstep(0.02, 0.05, abs(p.x + 0.72))) * step(0.3, p.z));
	shown += vec3(0.25, 0.7, 1.0) * coil * (0.35 + charge);
	return vec4(shown, cover);
}

/** How hot the tracks burn here. \`at\` is along the way it went and to the side of it. */
float fire(vec2 at, float height) {
	float along = (at.x + RUN) / (2.0 * RUN);
	if (along < 0.0 || along > 1.0) return 0.0;
	float passed = mix(ARRIVES, LEAVES, pow(along, 0.625));
	float since = (uAge - passed) / (0.97 - LEAVES);
	float off = abs(abs(at.y) - 0.385 * SIZE);
	if (since < 0.0 || off > 7.0) return 0.0;
	float now = uAge * SECONDS;
	float lick = noise(vec2(at.x * 0.13, now * 2.6 - height * 0.35 + step(0.0, at.y) * 40.0));
	lick = lick * 0.65 + 0.35 * noise(vec2(at.x * 0.4 + 9.0, now * 5.0 - height * 0.6));
	float left = 1.0 - smoothstep(0.0, 1.0, since);
	float patchy = smoothstep(since * 0.75 - 0.12, since * 0.75 + 0.2, noise(vec2(at.x * 0.06, step(0.0, at.y) * 7.0 + 3.0)));
	float tall = height / (1.0 + 22.0 * lick * lick * left);
	float wide = (1.1 + 1.5 * lick) * (1.0 - 0.6 * min(tall, 1.0));
	float ends = smoothstep(0.0, 0.05, along) * smoothstep(1.0, 0.97, along);
	return exp(-off * off / (wide * wide)) * max(1.0 - tall, 0.0) * patchy * left * ends * (0.35 + 0.9 * lick);
}

void main() {
	if (length(vAt) >= 1.0) discard;
	vec2 p = vAt * REACH;
	vec2 way = vec2(cos(uAngle), sin(uAngle));
	mat2 turned = mat2(way.x, -way.y, way.y, way.x);
	vec2 at = turned * p;
	vec2 enter = p + way * RUN, leave = p - way * RUN;
	float now = uAge * SECONDS;
	float in1 = now - ARRIVES * SECONDS, out1 = now - LEAVES * SECONDS;

	float building = smoothstep(0.0, ARRIVES * 0.9, uAge) * (1.0 - smoothstep(0.0, 0.25, in1));
	float r = length(enter);
	float uneven = r + 16.0 * noise(enter * 0.045 + now * 0.8) + 5.0 * noise(enter * 0.11 - now);
	float shiver = sin(uneven * 0.24 - now * 9.0) * exp(-r * r / 2600.0) * building;
	vec2 bend = enter / (r + 0.01) * shiver * 7.0 - enter * exp(-r * r / 700.0) * building * 0.55;
	bend += ripple(enter, in1) + ripple(leave, out1);
	vec3 light = vec3(0.12, 0.3, 0.5) * max(shiver, 0.0) * 0.12;
	float turn = atan(enter.y, enter.x);
	float arc = abs(r - 9.0 - 26.0 * noise(vec2(turn * 2.5 + 9.0, floor(now * 14.0))));
	light += vec3(0.5, 0.8, 1.0) * exp(-arc * 1.3) * building * building * step(0.45, hash(vec2(floor(now * 14.0), floor(turn * 2.0))));
	light += (flash(enter, in1) + flash(leave, out1)) * mix(0.35, 1.0, uStrength);

	float heat = 0.0, glow = 0.0;
	if (abs(at.x) < RUN + 24.0 && abs(at.y) < 40.0) {
		for (int i = 0; i < 5; i++) {
			float height = float(i) * 3.2;
			float sway = (noise(vec2(p.x * 0.12 + 5.0, p.y * 0.12 - now * 3.0)) - 0.5) * height * 0.7;
			heat = max(heat, fire(turned * (p - vec2(sway, height * 0.57)), height));
		}
		vec2 low = vec2(at.x, sign(at.y) * 0.385 * SIZE);
		float away = abs(at.y) - 0.385 * SIZE;
		glow = fire(low, 0.0) * exp(-away * away / 90.0);
	}
	vec3 flames = vec3(1.0, 0.3, 0.05) * glow * 0.28;
	flames += vec3(1.5, 0.52, 0.08) * smoothstep(0.04, 0.5, heat) + vec3(0.3, 0.6, 0.55) * smoothstep(0.45, 0.95, heat);

	vec4 body = vec4(0.0);
	float ride = (uAge - ARRIVES) / (LEAVES - ARRIVES);
	if (ride >= 0.0 && ride <= 1.0) {
		vec2 off = p - way * mix(-RUN, RUN, pow(ride, 1.6));
		float charge = smoothstep(0.35, 1.0, ride) + exp(-ride * 7.0);
		float far = length(off);
		if (far < SIZE * 1.4) body = model(off, way, charge);
		light += vec3(0.2, 0.5, 0.9) * exp(-far / 16.0) * charge * 0.4;
		float around = atan(off.y, off.x);
		float beat = floor(now * 18.0);
		float spark = abs(far - 20.0 - 20.0 * noise(vec2(around * 3.0 + 9.0, beat)));
		light += vec3(0.6, 0.85, 1.0) * exp(-spark * 1.4) * charge * 0.8 * step(0.6, hash(vec2(beat, floor(around * 2.5))));
	}
	if (dot(bend, bend) < 0.002 && body.a <= 0.0 && max(light.b, flames.r) < 0.003) discard;
	vec3 seen = mix(behind(bend * uStrength / REACH), body.rgb, body.a);
	color = vec4(seen + light * (1.0 - body.a * 0.6) + flames * (1.0 - body.a), 1.0);
}`;

type Drawn = Exclude<AnomalyId, 'whale' | 'echo'>;

/** How each is drawn. `reach` is how far its picture goes from its middle, in pixels. */
const LOOKS: Record<Drawn, { fragment: string; reach: number }> = {
	fold: { fragment: FOLD, reach: 1000 },
	lens: { fragment: LENS, reach: 1000 },
	whirlpool: { fragment: WHIRLPOOL, reach: 650 },
	shatter: { fragment: SHATTER, reach: 800 },
	wake: { fragment: WAKE, reach: 1300 },
	delorean: { fragment: DELOREAN, reach: 420 }
};
const NAMES = ['uPlace', 'uBehind', 'uView', 'uUnit', 'uAge', 'uAngle', 'uStrength'];

interface Painter {
	program: WebGLProgram;
	at: Record<string, WebGLUniformLocation | null>;
}

/** Draws the anomalies that bend whatever is behind them. Each shader is made when it first happens. */
export class AnomalyRenderer {
	private painters = new Map<Drawn, Painter | null>();

	constructor(private stage: Stage) {}

	private async make(id: Drawn): Promise<void> {
		this.painters.set(id, null);
		const { gl } = this.stage;
		const program = await compileInBackground(gl, VERTEX, LOOKS[id].fragment);
		const at = Object.fromEntries(
			NAMES.map((name) => [name, gl.getUniformLocation(program, name)])
		);
		this.painters.set(id, { program, at });
	}

	/** Draws one as it is at `age`, 0 to 1, in a view `w` by `h` whose system origin is at (`cx`, `cy`). */
	draw(
		id: Drawn,
		{ x, y, angle }: Anomaly,
		age: number,
		cx: number,
		cy: number,
		w: number,
		h: number
	): void {
		const { stage } = this;
		if (!this.painters.has(id))
			this.make(id).catch((err) => {
				if (!stage.lost) console.error(`[orbital-velocity] ${id} failed:`, err);
			});
		const painter = this.painters.get(id);
		const { reach } = LOOKS[id];
		const [px, py] = [cx + x, cy + y];
		if (!painter || px + reach < 0 || py + reach < 0 || px - reach > w || py - reach > h) return;
		const { gl } = stage;
		const { program, at } = painter;
		startGpu(gl, 'anomalies');
		const behind = stage.copy();
		stage.startFull();
		const { scale, origin, width, height } = stage;
		gl.useProgram(program);
		gl.bindTexture(gl.TEXTURE_2D, behind);
		gl.uniform1i(at.uBehind, 0);
		gl.uniform2f(at.uView, width, height);
		gl.uniform4f(
			at.uPlace,
			((px * scale + origin[0]) / width) * 2 - 1,
			1 - ((py * scale + origin[1]) / height) * 2,
			((reach * scale) / width) * 2,
			((reach * scale) / height) * 2
		);
		gl.uniform1f(at.uUnit, reach * scale);
		gl.uniform1f(at.uAge, age);
		gl.uniform1f(at.uAngle, angle);
		gl.uniform1f(at.uStrength, isCalm() ? 0.25 : 1);
		gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
		finishGpu(gl);
	}
}
