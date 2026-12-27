import { afterPaint } from '$lib/client/afterPaint';
import type { JumpBlocker } from '$lib/orbitalVelocity/jump';
import { compileInBackground } from './compileProgram';
import { finishGpu, startGpu } from './gpuMeter';
import { isCalm } from './graphics';
import type { Stage } from './stage';

/** The most stars, planets and big ships that dent it, those that reach furthest first. */
const MOST = 24;
/** How far a star's own well reaches inside its wide one, in its radii, and at least. */
const REACH = 3.2;
const LEAST_REACH = 700;
/** Pixels between lines, doubled until no more than `ACROSS` of them fit across the view. */
const CELL = 12;
const ACROSS = 260;
/** Pixels per second the sweep goes out at, and seconds the grid takes to appear without one. */
const SPEED = 1500;
const CALM_SECONDS = 0.5;
/** Seconds the grid takes to fade once the ship has left. */
const FADES = 0.9;
/** Seconds it shows when the ship is too close to jump, before that counts as failed. */
const LOOK = 1.5;
/** Seconds a jump that failed or was called off takes to pulse red, and then to be gone. */
const PULSE = 0.35;
const FAILS = 0.9;
/**
 * How much closer together lines get down a well, how far it sags for its size, and how steep it is.
 * At a steepness of 1 the far side would fold over itself.
 */
const RANGE_WELL = [1.2, 0.35, 0.78];
const OBJECT_WELL = [1, 0.5, 0.7];

const VERTEX = `#version 300 es
void main() {
	gl_Position = vec4(vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.0 - 1.0, 0.0, 1.0);
}`;

/**
 * A sheet of lines with a well around everything that blocks a jump, which ends where the ship can
 * jump. A star has a second, wide one all the way out there. The lines are amber inside any of them.
 */
const FRAGMENT = `#version 300 es
precision highp float;
uniform float uHeight;
/** Pixels for each unit, and where the system's middle is in pixels from the top left. */
uniform vec3 uPlace;
uniform vec2 uShip;
/** The way the sheet sags, which is down the screen. */
uniform vec2 uSag;
/** The space between lines, how far the sweep is and how far the view goes. */
uniform vec3 uGrid;
uniform float uShows;
/** How red it is, 0 to 1. */
uniform float uFailed;
/** Where objects are, their radius and how far their wells reach. */
uniform vec4 uObjects[${MOST}];
/** How far the wide wells of stars reach, or 0 for planets and ships. */
uniform float uRanges[${MOST}];
uniform int uCount;
out vec4 color;

const vec3 RANGE_WELL = vec3(${RANGE_WELL});
const vec3 OBJECT_WELL = vec3(${OBJECT_WELL});

/** How much a well narrows the sheet at a share of the way down. */
float narrowing(float down, vec3 well) {
	float top = well.x + well.y;
	return pow(top / (top - down * well.x), well.z);
}

/** Where a point is on the sheet, from the middle of a well that reaches this far. */
vec2 sink(vec2 from, float narrows, float reach, vec3 well) {
	return from * narrows - uSag * (narrows - 1.0) / well.x * well.y * reach;
}

void main() {
	vec2 at = (vec2(gl_FragCoord.x, uHeight - gl_FragCoord.y) - uPlace.yz) / uPlace.x;
	float away = length(at - uShip);
	float behind = uGrid.y - away;
	float inside = 0.0;
	float clear = 1.0;
	float dented = 0.0;
	vec2 sheet = at;
	for (int i = 0; i < ${MOST}; i++) {
		if (i >= uCount) break;
		vec4 object = uObjects[i];
		clear *= smoothstep(object.z * 0.98, object.z * 1.06, length(at - object.xy));
		inside = max(inside, 1.0 - length(at - object.xy) / max(object.w, uRanges[i]));
		vec2 from = sheet - object.xy;
		float down = 1.0 - length(from) / object.w;
		if (down <= 0.0) continue;
		down = 1.15 * down * down / (down + 0.15);
		dented = max(dented, down);
		sheet = object.xy + sink(from, narrowing(down, OBJECT_WELL), object.w, OBJECT_WELL);
	}
	for (int i = 0; i < ${MOST}; i++) {
		if (i >= uCount) break;
		float range = uRanges[i];
		vec2 from = sheet - uObjects[i].xy;
		float far = length(from) / max(range, 1.0);
		if (far >= 1.0) continue;
		// Rounds off the bottom, as there may be nothing there to cover it.
		float down = 1.0 - sqrt(far * far * 0.96 + 0.04);
		sheet = uObjects[i].xy + sink(from, narrowing(down, RANGE_WELL), range, RANGE_WELL);
	}
	sheet /= uGrid.x;
	vec2 pixel = max(fwidth(sheet), 1e-5);
	vec2 off = abs(fract(sheet - 0.5) - 0.5) / pixel;
	vec2 lines = (1.0 - smoothstep(0.3, 1.3, off)) * (1.0 - smoothstep(0.25, 0.5, pixel));
	float line = max(lines.x, lines.y);

	float swept = smoothstep(0.0, 90.0, behind);
	float front = exp(-behind * behind / 17000.0) * smoothstep(-40.0, 0.0, behind);
	float light = line * (0.13 + max(0.2 * smoothstep(0.0, 0.2, inside), 0.3 * dented)) * swept;
	light += (line * 0.3 + 0.025) * front;
	light *= 1.0 - 0.75 * smoothstep(0.2, 1.0, away / uGrid.z);
	vec3 tint = mix(vec3(0.5, 0.76, 1.0), vec3(1.0, 0.68, 0.34), smoothstep(0.0, 0.05, inside));
	tint = mix(tint, vec3(1.0, 0.2, 0.16), uFailed);
	float alpha = light * clear * uShows;
	color = vec4(tint * alpha, alpha * 0.6);
}`;

const NAMES = [
	'uHeight',
	'uPlace',
	'uShip',
	'uSag',
	'uGrid',
	'uShows',
	'uFailed',
	'uObjects',
	'uRanges',
	'uCount'
] as const;

/** What the grid is drawn over: the system's middle at (`cx`, `cy`) in a view `w` by `h`. */
interface GridView {
	ship: { x: number; y: number };
	/** What the ship has to get clear of to jump. */
	blockers: JumpBlocker[];
	cx: number;
	cy: number;
	w: number;
	h: number;
	/** Which way is down the screen. */
	down: [number, number];
}

/** How far something's own well reaches, which is never past where ships can jump. */
const ownReach = ({ star, radius, reach }: JumpBlocker): number =>
	star ? Math.min(reach, Math.max(LEAST_REACH, radius * REACH)) : reach;

/** A faint grid that a sweep uncovers around the ship as it tries to jump. */
export class GravityGrid {
	private program: WebGLProgram | null = null;
	private at: Record<string, WebGLUniformLocation | null> = {};
	/** Seconds since the sweep began, or null when there's no grid. */
	private age: number | null = null;
	/** Whether a jump got under way, rather than being refused. */
	private began = false;
	/** Seconds since the ship left, and since the jump failed. */
	private left = 0;
	private failed = 0;
	private cell = 0;

	constructor(private stage: Stage) {}

	async start(): Promise<void> {
		await afterPaint();
		const { gl } = this.stage;
		const program = await compileInBackground(gl, VERTEX, FRAGMENT);
		for (const name of NAMES) this.at[name] = gl.getUniformLocation(program, name);
		this.program = program;
	}

	sweep(): void {
		this.age = this.left = this.failed = this.cell = 0;
		this.began = false;
	}

	clear(): void {
		this.age = null;
	}

	/** Without a jump, the one it was for has failed or been called off. */
	step(dt: number, jump: 'preparing' | 'left' | null): void {
		if (this.age === null) return;
		this.age += dt;
		if (jump) this.began = true;
		if (jump === 'left') this.left += dt;
		else if (!jump && (this.began || this.age > LOOK)) this.failed += dt;
		if (this.left > FADES || this.failed > FAILS) this.age = null;
	}

	draw({ ship, blockers, cx, cy, w, h, down }: GridView): void {
		const { stage, at, program, age } = this;
		if (!program || age === null) return;
		const { gl, scale, origin, height } = stage;
		if (!this.cell) {
			this.cell = CELL;
			while (this.cell * ACROSS < w) this.cell *= 2;
		}
		const calm = isCalm();
		const { left, failed } = this;
		const pulse = Math.sin(Math.min(1, failed / PULSE) * Math.PI);
		const fade = 1 - left / FADES - Math.max(0, failed - PULSE / 2) / (FAILS - PULSE / 2);
		const largest = blockers
			.filter(({ x, y, reach }) => {
				const [left, top] = [cx + x, cy + y];
				return left > -reach && left < w + reach && top > -reach && top < h + reach;
			})
			.toSorted((one, other) => other.reach - one.reach)
			.slice(0, MOST);
		startGpu(gl, 'gravity grid');
		stage.startFull();
		gl.useProgram(program);
		gl.uniform1f(at.uHeight, height);
		gl.uniform3f(at.uPlace, scale, cx * scale + origin[0], cy * scale + origin[1]);
		gl.uniform2f(at.uShip, ship.x, ship.y);
		gl.uniform2f(at.uSag, ...down);
		gl.uniform3f(at.uGrid, this.cell, calm ? 1e5 : age * SPEED, Math.hypot(w, h) / 2);
		const appears = calm ? Math.min(1, age / CALM_SECONDS) : 1;
		gl.uniform1f(at.uShows, Math.max(0, fade) * appears * (calm ? 1 : 1 + pulse * 0.1));
		gl.uniform1f(at.uFailed, Math.min(1, failed / (PULSE / 2)));
		if (largest.length) {
			gl.uniform4fv(
				at.uObjects,
				largest.flatMap((one) => [one.x, one.y, Math.max(1, one.radius), ownReach(one)])
			);
			gl.uniform1fv(
				at.uRanges,
				largest.map(({ star, reach }) => (star ? reach : 0))
			);
		}
		gl.uniform1i(at.uCount, largest.length);
		gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
		finishGpu(gl);
	}
}
