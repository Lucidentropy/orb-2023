import { afterPaint } from '$lib/client/afterPaint';
import { SHIPS } from '$lib/data/orbitalVelocity/ships';
import { SYSTEM_RADIUS } from '$lib/data/orbitalVelocity/space';
import type { ShipState } from '$lib/types/orbitalVelocity';
import { compileInBackground } from './compileProgram';
import { finishGpu, startGpu } from './gpuMeter';
import { isCalm } from './graphics';
import type { Stage } from './stage';

/** The most ships it shows for at once, the latest to touch it first. */
const MOST = 12;
/** How close to the edge counts as touching it, in pixels. */
const TOUCHING = 4;
/** Seconds it takes to appear, to calm down while a ship stays against it, and to fade. */
const APPEARS = 0.12;
const SETTLES = 1.2;
const FADES = 1.1;
/** How strongly it shows for a ship that stays there, as a share of how it shows at first. */
const RESTING = 0.5;
/** Pixels per second the ripple runs along the edge at. */
const SPEED = 420;
/** Pixels between lines, doubled until no more than `ACROSS` of them fit across the view. */
const CELL = 24;
const ACROSS = 130;

const VERTEX = `#version 300 es
void main() {
	gl_Position = vec4(vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.0 - 1.0, 0.0, 1.0);
}`;

/** A net along the edge of the system that only shows around the ships that touch it, and bulges out there. */
const FRAGMENT = `#version 300 es
precision highp float;
uniform float uHeight;
/** Pixels for each unit, and where the system's middle is in pixels from the top left. */
uniform vec3 uPlace;
uniform float uCell;
uniform float uEdge;
/** Where ships touch it, how far it shows around them and how strongly. */
uniform vec4 uTouches[${MOST}];
/** How far the ripple from each has gone, and how strong it still is. */
uniform vec2 uRipples[${MOST}];
uniform int uCount;
out vec4 color;

void main() {
	vec2 at = (vec2(gl_FragCoord.x, uHeight - gl_FragCoord.y) - uPlace.yz) / uPlace.x;
	float shows = 0.0;
	float rippled = 0.0;
	float bulge = 0.0;
	float reach = 1.0;
	for (int i = 0; i < ${MOST}; i++) {
		if (i >= uCount) break;
		vec4 touch = uTouches[i];
		float away = length(at - touch.xy);
		float near = exp(-3.0 * away * away / (touch.z * touch.z)) * touch.w;
		float ring = (away - uRipples[i].x) / 26.0;
		shows = max(shows, near);
		rippled = max(rippled, exp(-ring * ring) * uRipples[i].y);
		bulge = max(bulge, near * touch.z * 0.09);
		reach = max(reach, touch.z);
	}
	// Measured from the first ship, so that the seam is on the far side of the system.
	vec2 first = normalize(uTouches[0].xy);
	float turn = atan(first.x * at.y - first.y * at.x, dot(first, at)) + atan(first.y, first.x);
	float past = length(at) - uEdge - bulge;
	vec2 sheet = vec2(turn * uEdge, past) / uCell;
	vec2 pixel = max(fwidth(sheet), 1e-5);
	vec2 off = abs(fract(sheet - 0.5) - 0.5) / pixel;
	vec2 lines = 1.0 - smoothstep(0.3, 1.3, off);
	float line = max(lines.x, lines.y);
	float rim = 1.0 - smoothstep(0.4, 1.8, abs(past) * uPlace.x);
	float beyond = step(0.0, past) * exp(-past / (reach * 0.3));
	float light = (line * 0.3 + 0.04) * beyond + rim * 0.4;
	float alpha = light * min(1.0, shows + rippled * 0.7);
	color = vec4(vec3(0.5, 0.76, 1.0) * alpha, alpha * 0.6);
}`;

const NAMES = ['uHeight', 'uPlace', 'uCell', 'uEdge', 'uTouches', 'uRipples', 'uCount'] as const;

interface Touch {
	x: number;
	y: number;
	/** How far along the edge it shows. */
	reach: number;
	/** Seconds since the ship got there, and since it left. */
	age: number;
	gone: number;
}

/** What it's drawn over: the system's middle at (`cx`, `cy`) in a view `w` by `h`. */
interface EdgeView {
	cx: number;
	cy: number;
	w: number;
	h: number;
}

/** Shows where ships run into the edge of the system. */
export class EdgeGrid {
	/** How far the edge is from the middle. */
	systemRadius = SYSTEM_RADIUS;
	private program: WebGLProgram | null = null;
	private at: Record<string, WebGLUniformLocation | null> = {};
	private readonly touches = new Map<string, Touch>();

	constructor(private stage: Stage) {}

	async start(): Promise<void> {
		await afterPaint();
		const { gl } = this.stage;
		const program = await compileInBackground(gl, VERTEX, FRAGMENT);
		for (const name of NAMES) this.at[name] = gl.getUniformLocation(program, name);
		this.program = program;
	}

	step(dt: number): void {
		for (const [id, touch] of this.touches) {
			touch.age += dt;
			touch.gone += dt;
			if (touch.gone > FADES) this.touches.delete(id);
		}
	}

	/** Takes in where a ship is. One that's jumping goes through the edge. */
	follow(id: string, { x, y, shipClass, jumping }: ShipState): void {
		if (jumping || Math.hypot(x, y) < this.systemRadius - TOUCHING) return;
		const known = this.touches.get(id);
		if (known) Object.assign(known, { x, y, gone: 0 });
		else {
			const reach = 170 + SHIPS[shipClass].stats.length * 0.9;
			this.touches.set(id, { x, y, reach, age: 0, gone: 0 });
		}
	}

	/** How strongly it shows for each ship that touches it or just did, by ID. */
	get shown(): Map<string, number> {
		return new Map([...this.touches].map(([id, touch]) => [id, this.strength(touch)]));
	}

	private strength({ age, gone }: Touch): number {
		const settled = 1 - (1 - RESTING) * Math.min(1, age / SETTLES);
		return Math.min(1, age / APPEARS) * settled * Math.max(0, 1 - gone / FADES);
	}

	draw({ cx, cy, w, h }: EdgeView): void {
		const { stage, at, program } = this;
		if (!program || !this.touches.size) return;
		const near = [...this.touches.values()]
			.filter(({ x, y, reach }) => {
				const [left, top] = [cx + x, cy + y];
				const far = reach * 2;
				return left > -far && left < w + far && top > -far && top < h + far;
			})
			.toSorted((one, other) => one.age - other.age)
			.slice(0, MOST);
		if (!near.length) return;
		const { gl, scale, origin, height } = stage;
		// A whole number of lines fits around the system, so they meet up.
		const around = Math.PI * 2 * this.systemRadius;
		let lines = Math.round(around / CELL / 64) * 64;
		while ((around / lines) * ACROSS < w && lines > 64) lines /= 2;
		const calm = isCalm();
		startGpu(gl, 'edge grid');
		stage.startFull();
		gl.useProgram(program);
		gl.uniform1f(at.uHeight, height);
		gl.uniform3f(at.uPlace, scale, cx * scale + origin[0], cy * scale + origin[1]);
		gl.uniform1f(at.uCell, around / lines);
		gl.uniform1f(at.uEdge, this.systemRadius);
		gl.uniform4fv(
			at.uTouches,
			near.flatMap((touch) => [touch.x, touch.y, touch.reach, this.strength(touch)])
		);
		gl.uniform2fv(
			at.uRipples,
			near.flatMap(({ age, reach }) => {
				const out = age * SPEED;
				return [out, calm ? 0 : Math.max(0, 1 - out / (reach * 1.8))];
			})
		);
		gl.uniform1i(at.uCount, near.length);
		gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
		finishGpu(gl);
	}
}
