import { afterPaint } from '$lib/client/afterPaint';
import type { Jump } from '$lib/orbitalVelocity/jump';
import type { LinearColor, ShipState, StarSystem } from '$lib/types/orbitalVelocity';
import { compileInBackground } from './compileProgram';
import { QUAD_VERTEX } from './planetShaders';
import { finishGpu, startGpu } from './gpuMeter';
import type { Stage } from './stage';

/** The effect is soft, so it's drawn small and stretched. */
const MAX_WIDTH = 1100;
const PLAIN_SPACE: LinearColor = [0.01, 0.025, 0.06];

const FRAGMENT = `#version 300 es
precision highp float;
in vec2 vPoint;
uniform vec2 uShape;
/** Which way the ship is heading, y up. */
uniform vec2 uAhead;
uniform float uTime;
uniform float uOuter;
uniform float uInner;
uniform vec3 uFrom;
uniform vec3 uTo;
out vec4 color;

const float TAU = 6.2831853;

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

float clouds(vec3 p) {
	float sum = 0.0;
	float weight = 0.5;
	for (int i = 0; i < 4; i++) {
		sum += weight * noise(p);
		p = p * 2.07 + 9.1;
		weight *= 0.5;
	}
	return sum / 0.9375;
}

void main() {
	// Everything streams out of one point ahead of the ship.
	vec2 p = vPoint * uShape - uAhead * 0.62;
	float r = length(p) + 0.0001;
	vec2 around = p / r;
	float reach = length(uShape) + 0.62;
	float shown = uOuter >= 1.0 ? 1.0 : (1.0 - smoothstep(uOuter * reach * 0.6, uOuter * reach + 0.02, r));
	if (uInner > 0.0) shown *= smoothstep(uInner * reach * 0.75, uInner * reach + 0.05, r);
	if (shown <= 0.0) discard;

	float depth = 0.55 / (r + 0.12);
	float twist = depth * 0.45 + uTime * 0.12;
	vec2 bent = mat2(cos(twist), sin(twist), -sin(twist), cos(twist)) * around;
	vec3 wall = vec3(bent * 1.7, depth * 1.5 + uTime * 2.6);
	float gas = clouds(wall + clouds(wall * 1.3 + 20.0) * 1.1);
	float veins = 1.0 - abs(clouds(vec3(bent * 3.4, depth * 2.2 + uTime * 3.6) + 40.0) * 2.0 - 1.0);
	float blend = smoothstep(0.3, 0.7, clouds(wall * 0.7 + 70.0) + (uTime - 1.5) * 0.14);
	vec3 tint = mix(uFrom, uTo, blend);

	vec3 light = tint * (0.02 + 0.75 * pow(smoothstep(0.34, 0.85, gas), 2.1));
	light += mix(tint, vec3(0.75, 0.88, 1.0), 0.45) * pow(veins, 11.0) * 0.28;

	float turn = atan(p.y, p.x) / TAU + 0.5;
	for (int i = 0; i < 3; i++) {
		float lanes = float(70 + i * 74);
		float lane = floor(turn * lanes);
		float seed = hash(vec3(lane, float(i) * 7.0, 3.0));
		float other = hash(vec3(lane, float(i) * 7.0, 9.0));
		float run = fract(log(r) * 0.42 - uTime * (0.75 + seed * 0.8) + other * 9.0);
		float trail = pow(run, 7.0) * (1.0 - smoothstep(0.97, 1.0, run));
		float middle = abs(fract(turn * lanes) - 0.5) * 2.0;
		float thin = (1.0 - smoothstep(0.0, 0.55, middle)) * step(0.45, seed);
		light += mix(tint, vec3(0.85, 0.94, 1.0), 0.75) * trail * thin * (0.5 + other) * smoothstep(0.03, 0.4, r);
	}

	light += mix(tint, vec3(0.8, 0.92, 1.0), 0.7) * (0.55 * exp(-r * r * 22.0) + 0.2 * exp(-r * 4.0));
	light *= 1.0 - 0.6 * smoothstep(0.7, 2.4, r);
	// The rim glows while hyperspace opens and closes.
	float rim = shown * (1.0 - shown) * 4.0;
	light += vec3(0.3, 0.5, 0.85) * rim * 0.5;
	color = vec4(pow(light / (1.0 + light * 0.35), vec3(1.0 / 2.2)), 1.0) * shown;
}`;

const UNIFORMS = ['uShape', 'uAhead', 'uTime', 'uOuter', 'uInner', 'uFrom', 'uTo'] as const;

/** A system's nebula color, brightened to the same strength whatever its sky is like. */
export function skyTint({ sky }: StarSystem): LinearColor {
	const [r, g, b] = sky.nebula?.cloud ?? PLAIN_SPACE;
	const brightest = Math.max(r, g, b);
	return [r / brightest, g / brightest, b / brightest];
}

/** Draws hyperspace over the whole view, streaming past the ship and fading from one system's colors to the next's. */
export class HyperspaceRenderer {
	private program: WebGLProgram | null = null;
	private at = {} as Record<(typeof UNIFORMS)[number], WebGLUniformLocation | null>;
	private disposed = false;
	private time = 0;

	constructor(private stage: Stage) {}

	async start(): Promise<void> {
		await afterPaint();
		if (this.disposed) return;
		const { gl } = this.stage;
		const program = await compileInBackground(gl, QUAD_VERTEX, FRAGMENT);
		if (this.disposed) return;
		for (const name of UNIFORMS) this.at[name] = gl.getUniformLocation(program, name);
		this.program = program;
	}

	draw(jump: Jump, dt: number, w: number, h: number): void {
		const { outer, inner } = jump.opening;
		if (!outer || inner === 1) {
			this.time = 0;
			return;
		}
		this.time += dt;
		const { stage, at, program } = this;
		const { gl } = stage;
		if (jump.calm || !program) {
			stage.fill([0.016, 0.039, 0.086], outer * (1 - inner));
			return;
		}
		const scale = Math.min(1, MAX_WIDTH / w);
		const [columns, rows] = [Math.round(w * scale), Math.round(h * scale)];
		startGpu(gl, 'hyperspace');
		stage.startPicture(columns, rows, false);
		gl.useProgram(program);
		const half = Math.min(w, h);
		gl.uniform2f(at.uShape, w / half, h / half);
		gl.uniform2f(at.uAhead, Math.sin(jump.bearing), Math.cos(jump.bearing));
		gl.uniform1f(at.uTime, this.time);
		gl.uniform1f(at.uOuter, outer);
		gl.uniform1f(at.uInner, inner);
		gl.uniform3fv(at.uFrom, skyTint(jump.from));
		gl.uniform3fv(at.uTo, skyTint(jump.to));
		gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
		stage.paint(columns, rows, 0, 0, w, h);
		finishGpu(gl);
	}

	dispose(): void {
		this.disposed = true;
	}
}

const STREAKS = 34;
const PALE: LinearColor = [0.89, 0.94, 1];

/** How far from a charging ship its ring is, in pixels. */
export const chargeRing = (length: number) => Math.max(34, length * 0.8);

/** Light gathering on a ship that's charging, in the next system's color. */
export function addCharge(
	{ lights }: Stage,
	x: number,
	y: number,
	{ charge, to, phase, calm }: Jump,
	length: number
): void {
	if (phase !== 'charge') return;
	const ring = chargeRing(length);
	const tint = skyTint(to).map((part) => part ** (1 / 2.2)) as LinearColor;
	const strength = 0.1 + charge * 0.6;
	const reach = ring * (0.7 + charge * 0.9);
	lights.glow(x, y, reach, tint, strength);
	lights.glow(x, y, reach * 0.4, PALE, strength * 0.8);

	const seconds = performance.now() / 1000;
	for (let i = 0; i < (calm ? 0 : STREAKS); i++) {
		const own = (i * 0.618034) % 1;
		const fall = (seconds * (0.5 + own * 0.6) * (1 + charge) + own * 7) % 1;
		const far = ring * (0.35 + 3.4 * (1 - fall) ** 1.6);
		const trail = 6 + 34 * fall * (0.4 + charge);
		const angle = i * 2.399963 + seconds * 0.15;
		const [dx, dy] = [Math.cos(angle), Math.sin(angle)];
		lights.add(
			'line',
			x + dx * far,
			y + dy * far,
			x + dx * (far + trail),
			y + dy * (far + trail),
			(1 + own) / 2,
			i % 3 ? tint : PALE,
			Math.sin(fall * Math.PI) * (0.25 + charge * 0.65)
		);
	}
}

/** The ring around a charging ship that fills up. */
export function drawChargeRing(
	ctx: CanvasRenderingContext2D,
	x: number,
	y: number,
	{ charge, phase }: Jump,
	radius: number
): void {
	if (phase !== 'charge') return;
	ctx.save();
	ctx.lineWidth = 3;
	ctx.strokeStyle = '#9cc8ff';
	ctx.globalAlpha = 0.2;
	ctx.beginPath();
	ctx.arc(x, y, radius, 0, Math.PI * 2);
	ctx.stroke();
	ctx.globalAlpha = 0.95;
	ctx.beginPath();
	ctx.arc(x, y, radius, -Math.PI / 2, (charge * 2 - 0.5) * Math.PI);
	ctx.stroke();
	ctx.restore();
}

/** The light a ship leaves behind it while going faster than its engines could take it. */
export function addWake(
	{ lights }: Stage,
	x: number,
	y: number,
	ship: ShipState,
	maxSpeed: number,
	width: number
): void {
	const speed = Math.hypot(ship.vx, ship.vy);
	const length = Math.min(900, (speed - maxSpeed) * 0.07);
	if (!ship.jumping || length < 4) return;
	const [x1, y1] = [x - (ship.vx / speed) * length, y - (ship.vy / speed) * length];
	lights.add('tongue', x, y, x1, y1, width / 2, [0.3, 0.55, 0.95], 0.6);
	lights.glow(x, y, width * 0.8, [0.6, 0.8, 1], 0.5);
}
