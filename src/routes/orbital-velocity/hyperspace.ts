import { afterPaint } from '$lib/client/afterPaint';
import { SHIPS } from '$lib/data/orbitalVelocity/ships';
import { shortestTurn } from '$lib/orbitalVelocity/flight';
import type { Jump } from '$lib/orbitalVelocity/jump';
import type { LinearColor, ShipState, StarSystem } from '$lib/types/orbitalVelocity';
import type { ShipCameraView } from './chaseCamera';
import { compileInBackground } from './compileProgram';
import { QUAD_VERTEX } from './planetShaders';
import { finishGpu, startGpu } from './gpuMeter';
import type { Stage } from './stage';
import { VIEW_TILT } from './view';

/** Fine streaks benefit from a sharper pass, with a cap for large and high-DPI displays. */
const MAX_PIXELS = 1_050_000;
const PLAIN_SPACE: LinearColor = [0.01, 0.025, 0.06];

const FRAGMENT = `#version 300 es
precision highp float;
in vec2 vPoint;
uniform vec2 uShape;
uniform vec2 uFocus;
uniform float uTime;
uniform float uTravel;
uniform float uMass;
uniform float uReveal;
uniform float uOuter;
uniform float uInner;
uniform vec3 uFrom;
uniform vec3 uTo;
out vec4 color;

const float TAU = 6.2831853;
const vec3 ION = vec3(0.06, 0.58, 1.0);
const vec3 VIOLET = vec3(0.52, 0.13, 1.0);
const vec3 WHITE = vec3(0.82, 0.94, 1.0);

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
	vec2 p = vPoint * uShape - uFocus;
	float r = length(p) + 0.0001;
	vec2 around = p / r;
	float reach = length(uShape) + length(uFocus);
	float depth = mix(0.65, 0.86, uMass) / (r + 0.145);
	float twist = depth * 0.3 + uTime * 0.28;
	vec2 bend = vec2(cos(twist), sin(twist));
	vec2 aroundWall = mat2(bend.x, bend.y, -bend.y, bend.x) * around;
	float lip = 1.0 + 0.06 * aroundWall.x + 0.04 * (2.0 * aroundWall.y * aroundWall.y - 1.0);
	float edge = r * lip;
	float opening = uOuter * reach * 1.31;
	float closing = uInner * reach * 1.29;
	float shown = uOuter >= 1.0 ? 1.0 : 1.0 - smoothstep(opening * 0.82, opening, edge);
	float ridges = atan(aroundWall.y, aroundWall.x) / TAU + 0.5;
	float radiusFade = smoothstep(0.025, 0.22, r);
	float pixel = max(fwidth(r), 0.0001);
	float mist = 0.0;
	if (uInner > 0.0) {
		// Let the destination show through a broad, uneven band of plasma. The noise stays
		// local to the edge and slowly drifts while the opening sweeps across it.
		float feather = mix(0.09, 0.31, smoothstep(0.02, 0.61, uInner));
		float front = edge - closing;
		if (abs(front) < feather * 1.6) {
			vec3 drift = vec3(vPoint * uShape * 5.2, uTime * 0.72);
			float wisps = 0.68 * noise(drift) + 0.32 * noise(drift * 2.7 + 21.0);
			front += (wisps - 0.5) * feather * 1.15;
		}
		float mask = smoothstep(-feather, feather, front);
		float arriving = smoothstep(0.0, 0.065, uInner);
		float remaining = 1.0 - smoothstep(0.76, 1.0, uInner);
		shown *= mix(1.0, mask, arriving) * remaining;
		mist = 4.0 * mask * (1.0 - mask) * arriving;
	}
	if (shown <= 0.0) discard;

	// A twisting cylindrical wall. Finer filaments slide over the slower clouds beneath them.
	float flow = depth * 1.72 + uTravel * 1.75;
	vec3 wall = vec3(aroundWall * 2.1, flow);
	float fold = noise(wall * 0.53 + 17.0);
	float gas = clouds(wall + vec3(fold * 1.1, -fold * 0.68, 0.0));
	float veins = clouds(vec3(aroundWall * 5.3, flow * 1.18) + 40.0);
	float thread = pow(1.0 - abs(2.0 * veins - 1.0), 16.0);
	float blend = smoothstep(0.02, 0.98, uReveal + (fold - 0.5) * 0.3);
	vec3 tint = mix(uFrom, uTo, blend);
	vec3 plasma = mix(VIOLET, ION, smoothstep(0.25, 0.81, fold));
	plasma = mix(plasma, tint, 0.47);
	vec3 light = 0.014 * tint + plasma * pow(smoothstep(0.22, 0.86, gas), 2.6) * 1.3;
	light += mix(plasma, WHITE, 0.51) * thread * smoothstep(0.37, 0.68, gas) * radiusFade * 0.6;

	// Thin pinpoints farther in, with wider, longer streaks passing closer to the camera.
	float turn = atan(p.y, p.x) / TAU + 0.5;
	float logDepth = log(r);
	for (int i = 0; i < 3; i++) {
		float layer = float(i);
		float lanes = 57.0 + layer * 67.0;
		float laneAt = fract(turn + layer * 0.17) * lanes;
		float lane = floor(laneAt);
		float seed = hash(vec3(lane, layer, 3.0));
		float other = hash(vec3(lane, layer, 9.0));
		float run = fract(logDepth * (0.52 + layer * 0.13) - uTravel * (0.66 + layer * 0.31 + seed * 0.28) + other);
		float tail = pow(run, 8.0 - layer * 2.0) * (1.0 - smoothstep(0.965, 1.0, run));
		float head = smoothstep(0.935, 0.972, run) * (1.0 - smoothstep(0.975, 1.0, run));
		float across = abs(fract(laneAt) - 0.5 - 0.27 * (seed - 0.5));
		float aa = min(0.26, pixel * lanes / (TAU * r));
		float thin = (1.0 - smoothstep(0.04, 0.10 + aa, across)) * step(0.29 + 0.16 * layer, seed);
		light += mix(plasma, WHITE, 0.76) * (0.9 * tail + 0.65 * head) * thin * radiusFade;
	}

	// Broken wavefronts with a bright leading edge and a wider glow for capital ships.
	float wave = abs(fract(depth * 0.82 + uTravel * 0.93 + fold * 0.17) - 0.5);
	float band = 1.0 - smoothstep(0.02, mix(0.082, 0.24, uMass), wave);
	float crest = 1.0 - smoothstep(pixel * 2.0, 0.033 + pixel * 2.0, wave);
	float broken = smoothstep(0.27, 0.64, gas + 0.1 * cos(ridges * 6.0 * TAU));
	light += (plasma * band + WHITE * crest * 0.2) * broken * radiusFade * (0.3 + 0.46 * uMass);

	float core = exp(-r * r * 85.0);
	float corona = exp(-r * 7.8);
	float aperture = abs(edge - opening * 0.91);
	float rim = (1.0 - smoothstep(0.006, 0.025 + pixel, aperture))
		* (1.0 - smoothstep(0.82, 1.0, uOuter));
	light += mix(tint, WHITE, 0.64) * (core * 0.72 + corona * 0.42);
	light *= 1.0 - 0.67 * smoothstep(0.62, 2.45, r);
	light += mix(plasma, WHITE, 0.55) * rim * 0.68;
	light = mix(light, uTo * (0.035 + 0.10 * gas), mist * 0.72);
	color = vec4(pow(light / (1.0 + light), vec3(1.0 / 2.2)), 1.0) * shown;
}`;

const UNIFORMS = [
	'uShape',
	'uFocus',
	'uTime',
	'uTravel',
	'uMass',
	'uReveal',
	'uOuter',
	'uInner',
	'uFrom',
	'uTo'
] as const;

const mix = (from: number, to: number, t: number) => from + (to - from) * t;
const ease = (t: number) => t * t * t * (10 + t * (-15 + 6 * t));
const hullSize = (meters: number) => Math.max(0, Math.min(1, Math.log2(meters / 20) / 7));

/** The close-up starts with the same framing the tunnel uses. */
export const jumpShipPixels = (shortSide: number, meters: number) =>
	shortSide * mix(0.19, 0.39, hullSize(meters));

export interface TunnelShot {
	x: number;
	y: number;
	scale: number;
	blend: number;
	view: ShipCameraView;
}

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
	private travel = 0;
	private current: Jump | null = null;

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

	/** Shares the tunnel's camera motion with the ship drawn over it. Never moves the simulated ship. */
	draw(
		jump: Jump,
		dt: number,
		w: number,
		h: number,
		ship: ShipState,
		[x, y]: [number, number],
		scale: number
	): TunnelShot | null {
		const { outer, inner } = jump.opening;
		if (this.current !== jump) {
			this.current = jump;
			this.time = this.travel = 0;
		}
		if (!outer || inner === 1 || w <= 0 || h <= 0) return null;
		const { stage, at, program } = this;
		const { gl } = stage;
		if (jump.calm || !program) {
			stage.fill([0.016, 0.039, 0.086], outer * (1 - inner));
			return null;
		}
		const {
			meters,
			stats: { length }
		} = SHIPS[ship.shipClass];
		const mass = hullSize(meters);
		// The opening is eased separately. Use its underlying progress so the camera starts
		// moving early enough to make a half-turn without a late whip.
		const framing = outer ** (2 / 3) * (1 - inner);
		const blend = ease(framing);
		this.time += dt;
		this.travel += dt * mix(1.32, 0.7, mass) * (0.45 + 0.55 * blend);
		const sway = Math.sin(this.time * mix(3.2, 1.4, mass));
		const half = Math.min(w, h);
		// Measure the orbit from the locked jump bearing. A moving target angle can switch
		// the chosen side of the turn for ships facing almost exactly down.
		const orbit = jump.gated ? 0 : shortestTurn(jump.bearing, 0) * blend;
		const low = jump.gated ? blend : ease(Math.max(0, (framing - 0.34) / 0.66));
		const heading = ship.angle + orbit + sway * 0.045 * low;
		const forwardX = Math.sin(heading);
		const forwardY = Math.cos(heading);
		const setback = low * (0.16 - sway * mix(0.021, 0.008, mass));
		const shipX = x - half * forwardX * setback;
		const shipY = y + half * forwardY * setback;
		// Place the aperture on the same projected line as the ship's nose, even while orbiting.
		const reach = mix(0.62, 0.8, low);
		const aheadX = (2 * (shipX - w / 2)) / half + forwardX * reach;
		const aheadY = (-2 * (shipY - h / 2)) / half + forwardY * reach;
		const resolution = Math.min(this.stage.scale, Math.sqrt(MAX_PIXELS / (w * h)));
		const columns = Math.max(1, Math.round(w * resolution));
		const rows = Math.max(1, Math.round(h * resolution));
		startGpu(gl, 'hyperspace');
		stage.startPicture(columns, rows, false);
		gl.useProgram(program);
		gl.uniform2f(at.uShape, w / half, h / half);
		gl.uniform2f(at.uFocus, aheadX, aheadY);
		gl.uniform1f(at.uTime, this.time);
		gl.uniform1f(at.uTravel, this.travel);
		gl.uniform1f(at.uMass, mass);
		gl.uniform1f(at.uReveal, Math.max(inner, Math.min(1, this.time / 2.2)));
		gl.uniform1f(at.uOuter, outer);
		gl.uniform1f(at.uInner, inner);
		gl.uniform3fv(at.uFrom, skyTint(jump.from));
		gl.uniform3fv(at.uTo, skyTint(jump.to));
		gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
		stage.paint(columns, rows, 0, 0, w, h);
		finishGpu(gl);

		const angle = Math.atan2(Math.sin(ship.angle) * Math.cos(VIEW_TILT), Math.cos(ship.angle));
		const tilt = mix(VIEW_TILT, 1.17 + sway * 0.065, low);
		const turn = Math.atan2(forwardX * Math.cos(tilt), forwardY);
		const yaw = turn - angle;
		const pitch = tilt - VIEW_TILT;
		const [c, s] = [Math.cos(yaw), Math.sin(yaw)];
		const [ct, st] = [Math.cos(pitch), Math.sin(pitch)];
		const pixels = jumpShipPixels(half, meters) - half * sway * mix(0.023, 0.009, mass);
		return {
			x: shipX,
			y: shipY,
			scale: mix(scale, pixels / length, blend),
			blend,
			view: {
				heading: turn,
				tilt,
				inverseDepth: (blend * 0.36) / length,
				rotate: (x, y, z) => {
					const forward = -s * x + c * y;
					return [c * x + s * y, ct * forward + st * z, -st * forward + ct * z];
				}
			}
		};
	}

	dispose(): void {
		this.disposed = true;
		this.program = null;
		this.current = null;
	}
}
