import { SURVEY } from '$lib/data/orbitalVelocity/survey';
import { compileProgram } from './compileProgram';
import { finishGpu, startGpu } from './gpuMeter';
import type { Stage } from './stage';

const MOST = SURVEY.mostHits;

const VERTEX = `#version 300 es
uniform vec2 uView;
uniform vec2 uCenter;
uniform float uRadius;
out vec2 vAt;
void main() {
	vAt = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.0 - 1.0;
	vec2 at = uCenter + vAt * uRadius;
	gl_Position = vec4((at / uView * 2.0 - 1.0) * vec2(1.0, -1.0), 0.0, 1.0);
}`;

/**
 * The planet as a ball seen from above, with its far side laid out as a band around it: the further
 * out in the band, the further around the back, the same way probes aimed there land. Each scan is
 * a place on the ball, how far it has spread and how fresh it is: lines run out from the place to a
 * bright front, and what the front has passed keeps a faint grid. A finished survey gets one bar of
 * light down the whole planet.
 */
const FRAGMENT = `#version 300 es
precision highp float;
in vec2 vAt;
uniform vec4 uScans[${MOST}];
uniform float uFresh[${MOST}];
uniform int uCount;
uniform float uTime;
uniform float uDone;
uniform float uAlpha;
uniform float uWrap;
out vec4 color;
void main() {
	vec2 at = vAt * uWrap;
	float out1 = length(at);
	if (out1 > uWrap) discard;
	float out2 = out1 * out1;
	bool hidden = out1 > 1.0;
	float around = 1.5708 * (1.0 + (out1 - 1.0) / (uWrap - 1.0));
	vec3 ground = hidden
		? vec3(at / out1 * sin(around), cos(around))
		: vec3(at, sqrt(1.0 - out2));
	float covered = 0.0;
	float front = 0.0;
	float lines = 0.0;
	for (int i = 0; i < ${MOST}; i++) {
		if (i >= uCount) break;
		float away = acos(clamp(dot(ground, uScans[i].xyz), -1.0, 1.0));
		float spread = uScans[i].w;
		float inside = smoothstep(spread, spread - 0.03, away);
		float behind = exp(-max(spread - away, 0.0) * 2.2);
		float ring = pow(0.5 + 0.5 * cos(away * 44.0 - uTime * 5.0), 10.0);
		covered = max(covered, inside);
		lines = max(lines, inside * ring * uFresh[i] * behind);
		float off = (away - spread) / 0.05;
		front = max(front, exp(-off * off) * uFresh[i]);
	}
	float height = asin(clamp(ground.y, -1.0, 1.0));
	float grid = pow(0.5 + 0.5 * cos(height * 40.0), 14.0);
	float rim = hidden ? 0.0 : pow(out2, 5.0);
	float light = covered * (0.1 + grid * 0.3 + rim * 0.3) + lines * 0.6 + front;
	float white = front * 0.35;
	if (hidden) {
		// Dimmer than the near side, inside a thin line that marks how far out a probe can be aimed.
		float edge = (out1 - uWrap + 0.012) / 0.006;
		light = light * 0.6 + exp(-edge * edge) * 0.22;
		white *= 0.5;
	}
	if (uDone >= 0.0) {
		float bar = (vAt.y - mix(-1.25, 1.25, uDone)) / 0.07;
		float sweep = exp(-bar * bar);
		light += sweep * 1.4 + grid * 0.15 * (1.0 - uDone);
		white += sweep * 0.6;
	}
	vec3 blue = vec3(0.2, 0.58, 1.0);
	color = vec4((blue * light + vec3(white)) * uAlpha, 0.0);
}`;

/** One planet's scans, ready for the shader. */
export interface ShellLook {
	/** The planet's middle and radius, in the stage's units. */
	x: number;
	y: number;
	radius: number;
	/** For each scan: where it landed, then how far it has spread, in radians. */
	scans: number[];
	/** For each scan, 1 while it spreads, then fading to 0. */
	fresh: number[];
	/** How far along the last sweep of a finished survey is, 0 to 1, or -1. */
	done: number;
	alpha: number;
}

/** The scan lines over planets being surveyed, drawn straight on the stage as light. */
export class ScanShells {
	private program: WebGLProgram | null = null;
	private at: Record<string, WebGLUniformLocation | null> = {};

	constructor(private stage: Stage) {}

	draw(shells: ShellLook[], time: number): void {
		if (!shells.length) return;
		const { stage } = this;
		const { gl, scale, origin } = stage;
		if (!this.program) {
			this.program = compileProgram(gl, VERTEX, FRAGMENT);
			for (const name of [
				'uView',
				'uCenter',
				'uRadius',
				'uScans',
				'uFresh',
				'uCount',
				'uTime',
				'uDone',
				'uAlpha',
				'uWrap'
			])
				this.at[name] = gl.getUniformLocation(this.program, name);
		}
		const { at } = this;
		startGpu(gl, 'probes');
		stage.startFull();
		gl.useProgram(this.program);
		gl.uniform2f(at.uView, stage.width, stage.height);
		gl.uniform1f(at.uTime, time);
		gl.uniform1f(at.uWrap, SURVEY.wrap);
		for (const shell of shells) {
			const count = Math.min(MOST, shell.fresh.length);
			if (!count || shell.alpha <= 0) continue;
			gl.uniform2f(at.uCenter, shell.x * scale + origin[0], shell.y * scale + origin[1]);
			gl.uniform1f(at.uRadius, shell.radius * SURVEY.wrap * scale);
			gl.uniform4fv(at.uScans, shell.scans.slice(-count * 4));
			gl.uniform1fv(at.uFresh, shell.fresh.slice(-count));
			gl.uniform1i(at.uCount, count);
			gl.uniform1f(at.uDone, shell.done);
			gl.uniform1f(at.uAlpha, shell.alpha);
			gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
		}
		finishGpu(gl);
	}
}
