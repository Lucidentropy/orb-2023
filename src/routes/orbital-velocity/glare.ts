import type { LinearColor } from '$lib/types/orbitalVelocity';
import { compileProgram } from './compileProgram';
import { isCalm } from './graphics';
import { RAYS } from './rays';
import type { Stage } from './stage';

const VERTEX = `#version 300 es
uniform vec4 uPlace;
out vec2 vPoint;
void main() {
	vec2 corner = vec2(gl_VertexID & 1, gl_VertexID >> 1);
	vPoint = corner * 2.0 - 1.0;
	gl_Position = vec4(mix(uPlace.xy, uPlace.zw, corner), 0.0, 1.0);
}`;

const FRAGMENT = `#version 300 es
precision highp float;
in vec2 vPoint;
uniform vec3 uColor;
uniform float uStrength;
/** The object's own radius, as a share of the glare's. */
uniform float uInner;
/** For a flattened star: the way its axis points on screen, and how much to stretch along it. */
uniform vec3 uSquash;
uniform float uTime;
/** Sets its rays apart from those of other stars. */
uniform float uOwn;
out vec4 color;
${RAYS}
float hash(float n) {
	n = fract(n * 0.1031);
	n *= n + 33.33;
	return fract(n * (n + n));
}

/** Smooth random values around the circle, count of them to a full turn. */
float around(float angle, float count, float seed) {
	float at = angle / 6.28318 * count;
	float i = floor(at);
	float f = fract(at);
	float a = hash(mod(i, count) + seed);
	float b = hash(mod(i + 1.0, count) + seed);
	return mix(a, b, f * f * (3.0 - 2.0 * f));
}

void main() {
	float r = length(vPoint);
	if (r > 1.0) discard;
	// Close in, the glare takes the star's own outline, and further out it is round.
	float edge = length(vPoint + uSquash.xy * dot(vPoint, uSquash.xy) * uSquash.z);
	if (edge < uInner * 0.97) discard;
	float shaped = mix(edge, r, smoothstep(uInner, uInner * 3.0, r));
	float past = max(shaped - uInner, 0.0) / (1.0 - uInner);
	// Many fine rays and a few long ones, in sets that turn at their own speeds, so the pattern keeps changing.
	float angle = atan(vPoint.y, vPoint.x) + 3.14159 + uOwn;
	float fine = pow(around(angle + uTime * 0.02, 90.0, 3.0 + uOwn), 6.0);
	float broad = around(angle - uTime * 0.03, 9.0, 11.0 + uOwn);
	float length = 1.5 + 6.0 * (1.0 - broad);
	float shine = fine * (0.2 + 0.8 * broad) * exp(-past * length);
	shine += 0.7 * rays(angle + uTime * 0.035, past * 2.5, 9.0, 0.035, uOwn, uTime);
	float halo = exp(-past * 7.0) * 0.6 + exp(-past * 2.2) * 0.2;
	// Only around it: the star itself is already as bright as it gets.
	float outside = smoothstep(uInner * 0.97, uInner * 1.12, edge);
	float lit = (halo + shine * 0.9) * uStrength * (1.0 - past) * outside;
	vec3 shown = 1.0 - exp(-uColor * lit * 1.6);
	color = vec4(shown, 0.0);
}`;

/**
 * The shine of something too bright to look at: a halo with spikes, added over everything else, as a
 * camera sees it. Shared by every bright object so they all shine alike.
 */
export class Glare {
	private program: WebGLProgram;
	private at: Record<string, WebGLUniformLocation | null> = {};

	constructor(private stage: Stage) {
		const { gl } = stage;
		this.program = compileProgram(gl, VERTEX, FRAGMENT);
		for (const name of ['uPlace', 'uColor', 'uStrength', 'uInner', 'uSquash', 'uTime', 'uOwn'])
			this.at[name] = gl.getUniformLocation(this.program, name);
	}

	/**
	 * Shines around (`x`, `y`) in the stage's units, from something `radius` across. `strength` is
	 * about 1 for a bright star, and the glare reaches further the stronger it is. `squash` is for
	 * something flattened: the way its axis points on screen, and how much shorter it is that way, 0 to 1.
	 * `own` sets its rays apart from those of other objects.
	 */
	draw(
		x: number,
		y: number,
		radius: number,
		color: LinearColor,
		strength: number,
		own: number,
		squash: [number, number, number] = [0, 0, 0]
	): void {
		if (strength <= 0) return;
		const { stage } = this;
		const { gl } = stage;
		const reach = radius * (2 + 4 * Math.min(strength, 3));
		const [left, top] = stage.origin;
		const [cx, cy] = [left + x * stage.scale, top + y * stage.scale];
		const size = reach * stage.scale;
		const [w, h] = [stage.width, stage.height];
		if (cx + size < 0 || cy + size < 0 || cx - size > w || cy - size > h) return;
		const clip = (px: number, py: number): [number, number] => [(px / w) * 2 - 1, 1 - (py / h) * 2];
		stage.startFull();
		gl.useProgram(this.program);
		gl.uniform4f(this.at.uPlace, ...clip(cx - size, cy + size), ...clip(cx + size, cy - size));
		gl.uniform3fv(this.at.uColor, color);
		gl.uniform1f(this.at.uStrength, strength);
		gl.uniform1f(this.at.uInner, radius / reach);
		gl.uniform3f(this.at.uSquash, squash[0], squash[1], 1 / (1 - squash[2]) - 1);
		gl.uniform1f(this.at.uTime, (performance.now() / 1000) * (isCalm() ? 0.2 : 1));
		gl.uniform1f(this.at.uOwn, own);
		gl.blendFunc(gl.ONE, gl.ONE);
		gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
		gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
	}
}
