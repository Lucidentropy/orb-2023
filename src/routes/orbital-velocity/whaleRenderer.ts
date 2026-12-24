import { WHALE } from '$lib/data/orbitalVelocity/whale';
import type { WhalePose } from '$lib/types/orbitalVelocity';
import { compileInBackground } from './compileProgram';
import { cropToView, drawCrop, startCrop } from './crop';
import { finishGpu, startGpu } from './gpuMeter';
import { isCalm } from './graphics';
import type { Sunlight } from './lighting';
import type { Stage } from './stage';
import { VIEW_TILT } from './view';

/** How far the pictures reach from its middle, in halves of its length. */
const REACH = 1.25;
const RIPPLE_REACH = 1.9;
/** The resolution of the whale, as a share of the view's. */
const SCALE = 0.7;

const VERTEX = `#version 300 es
/** Its middle, then half its size, where the output goes from -1 to 1. */
uniform vec4 uPlace;
uniform float uReach;
out vec2 vAt;
void main() {
	vec2 corner = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.0 - 1.0;
	vAt = corner * uReach;
	gl_Position = vec4(uPlace.xy + corner * uPlace.zw, 0.0, 1.0);
}`;

/**
 * A whale with four dimensions, of which only the slice through ours is drawn. Its body is as round
 * along the fourth axis (w) as across, and it has a pair of flippers and flukes on that axis too.
 * uLean turns its nose out of our space and uDepth moves it through, so it comes up nose first and
 * goes down flukes last. A roll between y and w puts one pair of flippers away and brings out the other.
 */
const WHALE_FRAGMENT = `#version 300 es
precision highp float;
in vec2 vAt;
/** The whale's nose, side and back as seen on screen: x right, y up, z toward the viewer. */
uniform mat3 uBody;
uniform float uDepth;
uniform float uLean;
uniform float uRoll;
uniform float uStroke;
uniform float uPixel;
uniform vec3 uSun;
uniform vec3 uSunColor;
out vec4 color;

vec4 bodyPlace(vec3 seen, float depth) {
	vec3 p = seen * uBody;
	float c = cos(uLean), s = sin(uLean);
	vec4 b = vec4(p.x * c + depth * s, p.y, p.z, depth * c - p.x * s);
	float back = clamp(0.35 - b.x, 0.0, 1.5);
	b.z -= 0.085 * back * back * sin(uStroke + b.x * 2.2);
	float rc = cos(uRoll), rs = sin(uRoll);
	b.yw = vec2(b.y * rc - b.w * rs, b.y * rs + b.w * rc);
	return b;
}

float ellipsoid(vec4 p, vec4 r) {
	float a = length(p / r);
	float b = length(p / (r * r));
	return b < 0.0001 ? -min(r.y, r.z) : a * (a - 1.0) / b;
}

/** A rod that tapers from ra to rb. */
float taper(vec4 p, vec4 a, vec4 b, float ra, float rb) {
	vec4 along = b - a;
	float h = clamp(dot(p - a, along) / dot(along, along), 0.0, 1.0);
	return length(p - a - along * h) - mix(ra, rb, h);
}

float blend(float a, float b, float k) {
	float h = max(k - abs(a - b), 0.0) / k;
	return min(a, b) - h * h * k * 0.25;
}

float whale(vec4 p) {
	// The w axis is a second pair of sides, so all four fold onto one.
	vec4 q = vec4(p.x, abs(p.y), p.z, abs(p.w));
	if (q.w > q.y) q.yw = q.wy;
	float body = ellipsoid(p - vec4(0.34, 0.0, 0.0, 0.0), vec4(0.66, 0.215, 0.19, 0.215));
	body = blend(body, ellipsoid(p - vec4(0.5, 0.0, -0.05, 0.0), vec4(0.45, 0.19, 0.16, 0.19)), 0.08);
	body = blend(body, taper(p, vec4(0.05, 0, 0, 0), vec4(-0.9, 0, 0, 0), 0.17, 0.03), 0.16);
	float fin = taper(p, vec4(-0.3, 0, 0.12, 0), vec4(-0.42, 0, 0.185, 0), 0.04, 0.01);
	body = blend(body, fin, 0.08);
	// Flat ones are measured with their height stretched, then scaled back to stay a safe distance.
	vec4 f = q * vec4(1, 1, 2.6, 1);
	f.x += smoothstep(0.15, 0.6, q.y) * 0.1;
	float flipper = taper(f, vec4(0.42, 0.15, -0.2, 0), vec4(0.16, 0.66, -0.3, 0), 0.075, 0.022);
	body = blend(body, flipper * 0.38, 0.045);
	vec4 t = q * vec4(1, 1, 3.0, 1);
	float fluke = taper(t, vec4(-0.86, 0.0, 0, 0), vec4(-1.06, 0.32, 0, 0), 0.075, 0.012);
	return blend(body, fluke * 0.33, 0.04);
}

float at(vec3 seen, float depth) {
	return whale(bodyPlace(seen, depth)) * 0.85;
}

float hash(vec2 p) {
	vec3 q = fract(vec3(p.xyx) * 0.1031);
	q += dot(q, q.yzx + 33.33);
	return fract((q.x + q.y) * q.z);
}

/** Soft spots in about half of the cells. */
float spots(vec2 p, float most) {
	vec2 cell = floor(p);
	vec2 off = fract(p) - 0.3 - 0.4 * vec2(hash(cell), hash(cell + 17.0));
	float size = most * hash(cell + 41.0) + 0.001;
	return (1.0 - smoothstep(size * 0.4, size, length(off))) * step(0.45, hash(cell + 73.0));
}

void main() {
	vec3 seen = vec3(vAt, 1.2);
	float gone = 0.0;
	float nearest = 1.0;
	vec3 closest = seen;
	for (int i = 0; i < 72; i++) {
		float d = at(seen, uDepth);
		if (d < nearest) {
			nearest = d;
			closest = seen;
		}
		if (d < 0.0012) break;
		seen.z -= d;
		gone += d;
		if (gone > 2.4) break;
	}
	seen = closest;
	float cover = 1.0 - smoothstep(0.0012, 0.0012 + uPixel * 1.2, nearest);
	if (cover <= 0.0) discard;

	const float e = 0.004;
	const vec2 k = vec2(1.0, -1.0);
	vec3 slope = k.xyy * at(seen + k.xyy * e, uDepth) + k.yyx * at(seen + k.yyx * e, uDepth)
		+ k.yxy * at(seen + k.yxy * e, uDepth) + k.xxx * at(seen + k.xxx * e, uDepth);
	slope /= 4.0 * e;
	float along = (at(seen, uDepth + e) - at(seen, uDepth - e)) / (2.0 * e);
	vec3 normal = normalize(slope + 0.00001);
	// Where its skin turns away along w, it's only just in our space.
	float leaving = abs(along) / (length(vec2(along, length(slope))) + 0.0001);

	vec4 b = bodyPlace(seen, uDepth);
	float side = max(abs(b.y), abs(b.w));
	float limb = smoothstep(0.24, 0.5, side);
	float belly = (1.0 - smoothstep(-0.1, 0.0, b.z + 0.03 * sin(b.x * 9.0)))
		* smoothstep(-0.75, -0.2, b.x) * (1.0 - limb);
	vec3 skin = mix(vec3(0.045, 0.085, 0.13), vec3(0.42, 0.47, 0.5), belly);
	float grooves = 0.5 + 0.5 * sin(atan(side, -b.z) * 42.0);
	skin *= 1.0 - 0.5 * belly * smoothstep(0.05, 0.3, b.x) * grooves;
	skin = mix(skin, vec3(0.34, 0.39, 0.43), limb * 0.45);
	vec2 around = vec2(b.x, atan(length(b.yw), b.z));
	float barnacles = spots(around * vec2(30.0, 7.0), 0.34);
	skin = mix(skin, vec3(0.5, 0.52, 0.48), barnacles * (smoothstep(0.55, 0.85, b.x) + limb * 0.6) * 0.8);
	vec3 eye = vec3((b.x - 0.68) * 0.8, side - 0.165, b.z + 0.02);
	skin *= smoothstep(0.012, 0.022, length(eye));

	float lit = max(dot(normal, uSun), 0.0);
	float rim = pow(1.0 - clamp(normal.z, 0.0, 1.0), 3.0);
	float gloss = pow(max(reflect(-uSun, normal).z, 0.0), 24.0);
	vec3 shown = skin * (uSunColor * lit * 1.5 + vec3(0.1, 0.14, 0.2)) + uSunColor * gloss * 0.09;
	shown += vec3(0.05, 0.12, 0.2) * rim;
	// Spots along its sides that give their own light.
	float glow = spots(around * vec2(15.0, 3.5) + 9.0, 0.2) * (1.0 - limb) * (1.0 - belly);
	shown += vec3(0.1, 0.6, 0.75) * glow * (0.45 + 0.35 * sin(uStroke * 1.3 + b.x * 6.0));
	vec3 edge = 0.5 + 0.5 * cos(vec3(0.0, 2.1, 4.2) + leaving * 5.0 + b.x * 4.0);
	shown += mix(vec3(0.15, 0.5, 0.8), edge, 0.45) * pow(leaving, 3.0) * 0.8;
	color = vec4(pow(clamp(shown, 0.0, 1.0), vec3(1.0 / 2.2)) * cover, cover);
}`;

/**
 * Space rippling like water around where the whale goes through. It only bends what's behind it, and
 * the waves are uneven and cross each other, as clean or lit ones look like a radar ping.
 */
const RIPPLE_FRAGMENT = `#version 300 es
precision highp float;
in vec2 vAt;
uniform sampler2D uBehind;
uniform vec2 uView;
/** Pixels of the view for each half of the whale's length. */
uniform float uUnit;
uniform float uReach;
uniform float uStrength;
uniform float uTime;
out vec4 color;

/** How high the water stands. */
float height(vec2 p) {
	vec2 q = p + 0.16 * vec2(sin(p.y * 4.3 + uTime * 0.7), sin(p.x * 3.7 - uTime * 0.6));
	float outward = sin(length(q) * 17.0 - uTime * 3.6);
	float beside = sin(length(q - vec2(0.42, 0.25)) * 13.0 - uTime * 2.9);
	float across = sin(dot(q, vec2(7.0, -5.0)) + uTime * 1.7);
	return outward * 0.5 + beside * 0.35 + across * 0.25;
}

void main() {
	// Flattened like anything lying in the plane of the system.
	vec2 lying = vAt * vec2(1.0, 1.22);
	float fade = (1.0 - smoothstep(uReach * 0.2, uReach, length(lying))) * uStrength;
	if (fade <= 0.001) discard;
	const float e = 0.01;
	float here = height(lying);
	vec2 slope = vec2(height(lying + vec2(e, 0.0)) - here, height(lying + vec2(0.0, e)) - here) / e;
	vec2 bend = slope * fade * 0.0045 * uUnit;
	color = vec4(texture(uBehind, (gl_FragCoord.xy + bend) / uView).rgb, 1.0);
}`;

const NAMES = [
	'uPlace',
	'uReach',
	'uBody',
	'uDepth',
	'uLean',
	'uRoll',
	'uStroke',
	'uPixel',
	'uSun',
	'uSunColor',
	'uBehind',
	'uView',
	'uUnit',
	'uStrength',
	'uTime'
];

interface Painter {
	program: WebGLProgram;
	at: Record<string, WebGLUniformLocation | null>;
}

/** Draws the whale from the fourth dimension. Its shaders aren't made until there is one. */
export class WhaleRenderer {
	private painters: { whale: Painter; ripple: Painter } | null = null;
	private started = false;

	constructor(private stage: Stage) {}

	private async start(): Promise<void> {
		const { gl } = this.stage;
		const make = async (fragment: string): Promise<Painter> => {
			const program = await compileInBackground(gl, VERTEX, fragment);
			return {
				program,
				at: Object.fromEntries(NAMES.map((name) => [name, gl.getUniformLocation(program, name)]))
			};
		};
		const [whale, ripple] = await Promise.all([make(WHALE_FRAGMENT), make(RIPPLE_FRAGMENT)]);
		this.painters = { whale, ripple };
	}

	/** Draws it in a view `w` by `h` whose system origin is at (`cx`, `cy`). */
	draw(pose: WhalePose, sun: Sunlight, cx: number, cy: number, w: number, h: number): void {
		if (!this.started) {
			this.started = true;
			this.start().catch((err) => {
				if (!this.stage.lost) console.error('[orbital-velocity] whale failed:', err);
			});
		}
		if (!this.painters) return;
		const { stage } = this;
		const { gl } = stage;
		const unit = WHALE.length / 2;
		const [x, y] = [cx + pose.x, cy + pose.y];
		startGpu(gl, 'whale');
		if (pose.breaking > 0.01) this.ripple(this.painters.ripple, pose, x, y, w, h);
		const size = unit * REACH;
		const scale = stage.scale * SCALE;
		const crop = cropToView(x, y, size, w, h, scale);
		if (crop) {
			startCrop(stage, crop, false);
			const { program, at } = this.painters.whale;
			gl.useProgram(program);
			gl.uniform4f(at.uPlace, 0, 0, 1, 1);
			gl.uniform1f(at.uReach, REACH);
			gl.uniformMatrix3fv(at.uBody, false, bodyBasis(pose.heading));
			gl.uniform1f(at.uDepth, pose.depth);
			gl.uniform1f(at.uLean, pose.lean);
			gl.uniform1f(at.uRoll, pose.roll);
			gl.uniform1f(at.uStroke, pose.stroke);
			gl.uniform1f(at.uPixel, 1 / (unit * scale));
			gl.uniform3fv(at.uSun, sun.from);
			gl.uniform3fv(
				at.uSunColor,
				sun.color.map((part) => part * sun.lit)
			);
			gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
			drawCrop(stage, crop, x, y, size);
		}
		finishGpu(gl);
	}

	private ripple(
		{ program, at }: Painter,
		pose: WhalePose,
		x: number,
		y: number,
		w: number,
		h: number
	): void {
		const { stage } = this;
		const { gl } = stage;
		const unit = WHALE.length / 2;
		// Where the line down its middle crosses into our space.
		const crossing = pose.depth / Math.tan(Math.max(pose.lean, 0.05));
		const along = Math.max(-0.9, Math.min(0.9, crossing)) * unit;
		const ax = x + Math.sin(pose.heading) * along;
		const ay = y - Math.cos(pose.heading) * along * Math.cos(VIEW_TILT);
		const size = unit * RIPPLE_REACH;
		if (ax + size < 0 || ay + size < 0 || ax - size > w || ay - size > h) return;
		const behind = stage.copy();
		stage.startFull();
		const { scale, origin, width, height } = stage;
		gl.useProgram(program);
		gl.bindTexture(gl.TEXTURE_2D, behind);
		gl.uniform1i(at.uBehind, 0);
		gl.uniform2f(at.uView, width, height);
		gl.uniform4f(
			at.uPlace,
			((ax * scale + origin[0]) / width) * 2 - 1,
			1 - ((ay * scale + origin[1]) / height) * 2,
			((size * scale) / width) * 2,
			((size * scale) / height) * 2
		);
		gl.uniform1f(at.uReach, RIPPLE_REACH);
		gl.uniform1f(at.uUnit, unit * scale);
		gl.uniform1f(at.uStrength, pose.breaking * (isCalm() ? 0.35 : 1));
		gl.uniform1f(at.uTime, isCalm() ? 0 : pose.stroke);
		gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
	}
}

/** Its nose, side and back on screen, as columns, with the camera leaning the way it does for ships. */
function bodyBasis(heading: number): number[] {
	const [s, c] = [Math.sin(heading), Math.cos(heading)];
	const [ts, tc] = [Math.sin(VIEW_TILT), Math.cos(VIEW_TILT)];
	return [s, c * tc, -c * ts, c, -s * tc, s * ts, 0, ts, tc];
}
