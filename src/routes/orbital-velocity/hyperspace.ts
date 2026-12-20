import { afterPaint } from '$lib/client/afterPaint';
import type { Jump } from '$lib/orbitalVelocity/jump';
import type { LinearColor, ShipState, StarSystem } from '$lib/types/orbitalVelocity';
import { toHex } from './colors';
import { compileInBackground } from './compileProgram';
import { QUAD_VERTEX } from './planetShaders';
import { finishGpu, watchGpu } from './gpuMeter';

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
	private canvas = document.createElement('canvas');
	private gl: WebGL2RenderingContext | null = null;
	private at = {} as Record<(typeof UNIFORMS)[number], WebGLUniformLocation | null>;
	private ready = false;
	private disposed = false;
	private time = 0;

	async start(): Promise<void> {
		await afterPaint();
		if (this.disposed) return;
		const gl = this.canvas.getContext('webgl2', { antialias: false, depth: false });
		if (!gl) return;
		this.gl = gl;
		watchGpu(gl, 'hyperspace');
		const program = await compileInBackground(gl, QUAD_VERTEX, FRAGMENT);
		if (this.disposed) return;
		gl.useProgram(program);
		for (const name of UNIFORMS) this.at[name] = gl.getUniformLocation(program, name);
		this.ready = true;
	}

	draw(ctx: CanvasRenderingContext2D, jump: Jump, dt: number, w: number, h: number): void {
		const { outer, inner } = jump.opening;
		if (!outer || inner === 1) {
			this.time = 0;
			return;
		}
		this.time += dt;
		const { gl, canvas, at } = this;
		if (jump.calm || !this.ready || !gl || gl.isContextLost()) {
			ctx.globalAlpha = outer * (1 - inner);
			ctx.fillStyle = '#040a16';
			ctx.fillRect(0, 0, w, h);
			ctx.globalAlpha = 1;
			return;
		}
		const scale = Math.min(1, MAX_WIDTH / w);
		const [columns, rows] = [Math.round(w * scale), Math.round(h * scale)];
		if (canvas.width !== columns || canvas.height !== rows) {
			canvas.width = columns;
			canvas.height = rows;
		}
		gl.viewport(0, 0, columns, rows);
		const half = Math.min(w, h);
		gl.uniform2f(at.uShape, w / half, h / half);
		gl.uniform2f(at.uAhead, Math.sin(jump.bearing), Math.cos(jump.bearing));
		gl.uniform1f(at.uTime, this.time);
		gl.uniform1f(at.uOuter, outer);
		gl.uniform1f(at.uInner, inner);
		gl.uniform3fv(at.uFrom, skyTint(jump.from));
		gl.uniform3fv(at.uTo, skyTint(jump.to));
		gl.clear(gl.COLOR_BUFFER_BIT);
		gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
		finishGpu(gl);
		ctx.drawImage(canvas, 0, 0, w, h);
	}

	dispose(): void {
		this.disposed = true;
		void afterPaint().then(() => this.gl?.getExtension('WEBGL_lose_context')?.loseContext());
	}
}

const STREAKS = 34;

/** Light gathering on a ship that's charging, in the next system's color, inside a ring that fills up. */
export function drawCharge(
	ctx: CanvasRenderingContext2D,
	x: number,
	y: number,
	{ charge, to, phase, calm }: Jump,
	length: number
): void {
	if (phase !== 'charge') return;
	const ring = Math.max(34, length * 0.8);
	const tint = toHex(skyTint(to));
	ctx.save();
	ctx.translate(x, y);
	ctx.globalCompositeOperation = 'lighter';

	const reach = ring * (0.7 + charge * 0.9);
	const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, reach);
	glow.addColorStop(0, '#dcebff');
	glow.addColorStop(0.25, tint);
	glow.addColorStop(1, `${tint}00`);
	ctx.globalAlpha = 0.1 + charge * 0.6;
	ctx.fillStyle = glow;
	ctx.fillRect(-reach, -reach, reach * 2, reach * 2);

	ctx.lineCap = 'round';
	const seconds = performance.now() / 1000;
	for (let i = 0; i < (calm ? 0 : STREAKS); i++) {
		const own = (i * 0.618034) % 1;
		const fall = (seconds * (0.5 + own * 0.6) * (1 + charge) + own * 7) % 1;
		const far = ring * (0.35 + 3.4 * (1 - fall) ** 1.6);
		const trail = 6 + 34 * fall * (0.4 + charge);
		const angle = i * 2.399963 + seconds * 0.15;
		const [dx, dy] = [Math.cos(angle), Math.sin(angle)];
		ctx.globalAlpha = Math.sin(fall * Math.PI) * (0.25 + charge * 0.65);
		ctx.strokeStyle = i % 3 ? tint : '#e4f0ff';
		ctx.lineWidth = 1 + own;
		ctx.beginPath();
		ctx.moveTo(dx * far, dy * far);
		ctx.lineTo(dx * (far + trail), dy * (far + trail));
		ctx.stroke();
	}

	ctx.globalCompositeOperation = 'source-over';
	ctx.lineWidth = 3;
	ctx.strokeStyle = '#9cc8ff';
	ctx.globalAlpha = 0.2;
	ctx.beginPath();
	ctx.arc(0, 0, ring, 0, Math.PI * 2);
	ctx.stroke();
	ctx.globalAlpha = 0.95;
	ctx.beginPath();
	ctx.arc(0, 0, ring, -Math.PI / 2, (charge * 2 - 0.5) * Math.PI);
	ctx.stroke();
	ctx.restore();
}

/** The light a ship leaves behind it while going faster than its engines could take it. */
export function drawWake(
	ctx: CanvasRenderingContext2D,
	x: number,
	y: number,
	ship: ShipState,
	maxSpeed: number,
	width: number
): void {
	const speed = Math.hypot(ship.vx, ship.vy);
	const length = Math.min(900, (speed - maxSpeed) * 0.07);
	if (!ship.jumping || length < 4) return;
	ctx.save();
	ctx.translate(x, y);
	ctx.rotate(Math.atan2(ship.vx, -ship.vy));
	const glow = ctx.createLinearGradient(0, 0, 0, length);
	glow.addColorStop(0, 'rgba(190, 225, 255, 0.75)');
	glow.addColorStop(0.3, 'rgba(90, 160, 255, 0.3)');
	glow.addColorStop(1, 'rgba(60, 120, 255, 0)');
	ctx.fillStyle = glow;
	ctx.beginPath();
	ctx.moveTo(-width / 2, 0);
	ctx.quadraticCurveTo(0, -width * 0.6, width / 2, 0);
	ctx.lineTo(0, length);
	ctx.closePath();
	ctx.fill();
	ctx.restore();
}
