import { compileProgram } from './compileProgram';
import type { Sunlight } from './lighting';
import type { ModelMesh } from './modelMesh';
import type { Stage } from './stage';

/** The most ships whose shadows can fall on one ship at a time. */
export const MOST_CASTERS = 4;
/** How steeply shadows fall from one ship onto another: higher keeps them closer under the ship. */
const SHADOW_LIFT = 0.55;
/**
 * Smaller ships are drawn over larger ones, so they are taken to fly this far above whatever part
 * of the larger ship is under them, in their own reach.
 */
const HOVER = 0.55;
/** A ship that hasn't been drawn for this long casts nothing. */
const STALE_MS = 150;

// The ship seen from above, out to `uReach` model units each way. Red is how far it reaches up and
// green how far down, and blue is 1 wherever there is any of it, so blurred levels stay meaningful.
const VERTEX = `#version 300 es
layout(location = 0) in vec3 aPosition;
uniform float uReach;
out float height;
void main() {
	gl_Position = vec4(aPosition.xy / uReach, 0.0, 1.0);
	height = aPosition.z / uReach * 0.5;
}`;
const FRAGMENT = `#version 300 es
precision highp float;
in float height;
out vec4 color;
void main() {
	color = vec4(0.5 + height, 0.5 - height, 1.0, 1.0);
}`;

/** How much of the sunlight other ships keep off each point of this one, 0 to 1. */
export const CAST_GLSL = `
uniform int uCasters;
uniform sampler2D uCastMap0;
uniform sampler2D uCastMap1;
uniform sampler2D uCastMap2;
uniform sampler2D uCastMap3;
/** Turns the view into the other ship's model. */
uniform mat3 uCastTurn[${MOST_CASTERS}];
/** This ship's middle from the other's and this ship's size against it, then how far the other is above this point, all in the other's units. */
uniform vec4 uCastAt[${MOST_CASTERS}];
/** Toward the light in the other ship's model, and how far its outline reaches. */
uniform vec4 uCastRay[${MOST_CASTERS}];

// Walks toward the light through the box the other ship fits in. Each step checks whether the
// ray's span of heights there overlaps the ship's, and the outline blurs with distance.
float castBy(sampler2D map, mat3 turn, vec4 at, vec4 ray) {
	vec3 o = turn * vec3(vPoint.xy * at.z + at.xy, -at.w);
	vec3 d = ray.xyz;
	float r = ray.w;
	vec3 a = (vec3(-r) - o) / d;
	vec3 b = (vec3(r) - o) / d;
	vec3 lo = min(a, b);
	vec3 hi = max(a, b);
	float near = max(max(lo.x, lo.y), max(lo.z, 0.0));
	float far = min(min(hi.x, hi.y), hi.z);
	if (far <= near) return 0.0;
	float texels = float(textureSize(map, 0).x) / (2.0 * r);
	float step = (far - near) / 16.0;
	float rise = abs(d.z) * step * 0.5;
	float most = 0.0;
	for (int i = 0; i < 16; i++) {
		float t = near + step * (float(i) + 0.5);
		vec3 p = o + d * t;
		float blur = 0.01 + 0.03 * t;
		vec3 h = textureLod(map, p.xy / r * 0.5 + 0.5, log2(max(1.0, blur * texels))).rgb;
		if (h.b < 0.02) continue;
		float top = (h.r / h.b - 0.5) * 2.0 * r;
		float bottom = (0.5 - h.g / h.b) * 2.0 * r;
		float overlap = min(top - (p.z - rise), (p.z + rise) - bottom);
		most = max(most, smoothstep(0.0, 1.0, h.b * 1.3) * smoothstep(-blur, blur, overlap));
	}
	return most;
}

float castShadow() {
	float most = 0.0;
	if (uCasters > 0) most = castBy(uCastMap0, uCastTurn[0], uCastAt[0], uCastRay[0]);
	if (uCasters > 1) most = max(most, castBy(uCastMap1, uCastTurn[1], uCastAt[1], uCastRay[1]));
	if (uCasters > 2) most = max(most, castBy(uCastMap2, uCastTurn[2], uCastAt[2], uCastRay[2]));
	if (uCasters > 3) most = max(most, castBy(uCastMap3, uCastTurn[3], uCastAt[3], uCastRay[3]));
	return most;
}
`;

export const CAST_UNIFORMS = ['uCasters', 'uCastTurn', 'uCastAt', 'uCastRay'];

/** Where a ship was last drawn, in canvas pixels with y up, and how it was turned. */
interface Pose {
	at: number;
	x: number;
	y: number;
	/** Canvas pixels for one model unit. */
	unit: number;
	vx: number;
	vy: number;
	rotation: Float32Array;
	map: WebGLTexture;
	reach: number;
}

/** A ship's place in the frame it's being drawn in. */
export interface Placed {
	x: number;
	y: number;
	unit: number;
	reach: number;
}

const programs = new WeakMap<WebGL2RenderingContext, WebGLProgram>();

/** Bakes the outline other ships are shaded by. Call it before startCrop, which resets the stage. */
export function bakeOutline(
	gl: WebGL2RenderingContext,
	mesh: ModelMesh,
	reach: number,
	large: boolean
): WebGLTexture {
	let program = programs.get(gl);
	if (!program) programs.set(gl, (program = compileProgram(gl, VERTEX, FRAGMENT)));
	const size = large ? 512 : 256;
	const texture = gl.createTexture();
	gl.activeTexture(gl.TEXTURE0);
	gl.bindTexture(gl.TEXTURE_2D, texture);
	gl.texStorage2D(gl.TEXTURE_2D, Math.log2(size) + 1, gl.RGBA8, size, size);
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
	const target = gl.createFramebuffer();
	gl.bindFramebuffer(gl.FRAMEBUFFER, target);
	gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
	gl.viewport(0, 0, size, size);
	gl.disable(gl.SCISSOR_TEST);
	gl.disable(gl.DEPTH_TEST);
	gl.disable(gl.CULL_FACE);
	gl.enable(gl.BLEND);
	gl.blendEquation(gl.MAX);
	gl.clearColor(0, 0, 0, 0);
	gl.clear(gl.COLOR_BUFFER_BIT);
	gl.useProgram(program);
	gl.uniform1f(gl.getUniformLocation(program, 'uReach'), reach);
	gl.bindVertexArray(mesh.vertices);
	gl.drawArrays(gl.TRIANGLES, 0, mesh.clearFrom ?? mesh.count);
	gl.blendEquation(gl.FUNC_ADD);
	gl.deleteFramebuffer(target);
	gl.generateMipmap(gl.TEXTURE_2D);
	return texture;
}

/** Points at the light the way shadows fall, in the same space as `Sunlight.from`. */
function shadowFrom({ from: [x, y] }: Sunlight): [number, number, number] {
	const length = Math.hypot(x, y, SHADOW_LIFT);
	return [x / length, y / length, SHADOW_LIFT / length];
}

/** Remembers where every ship was drawn, so each can be shaded by the others near it. */
export class ShipShadows {
	private poses = new Map<string, Pose>();
	private turn = new Float32Array(9 * MOST_CASTERS);
	private place = new Float32Array(4 * MOST_CASTERS);
	private ray = new Float32Array(4 * MOST_CASTERS);

	/** Where a ship is being drawn, from the stage's place and scale. */
	static placed(stage: Stage, x: number, y: number, half: number, reach: number): Placed {
		const [left, top] = stage.origin;
		const { scale } = stage;
		return { x: left + x * scale, y: -(top + y * scale), unit: half * scale, reach };
	}

	/** Keeps where a ship is now, after its rotation has been set for this frame. */
	keep(id: string, { x, y, unit, reach }: Placed, rotation: Float32Array, map: WebGLTexture): void {
		const at = performance.now();
		const old = this.poses.get(id);
		const since = old ? at - old.at : 0;
		const moving = old && since > 0 && since < STALE_MS;
		this.poses.set(id, {
			at,
			x,
			y,
			unit,
			vx: moving ? (x - old.x) / since : 0,
			vy: moving ? (y - old.y) / since : 0,
			rotation: Float32Array.from(rotation),
			map,
			reach
		});
	}

	forget(id: string): void {
		this.poses.delete(id);
	}

	/** Forgets every ship using an outline that's about to be deleted. */
	drop(map: WebGLTexture): void {
		for (const [id, pose] of this.poses) if (pose.map === map) this.poses.delete(id);
	}

	/**
	 * Sets the shader's casters for a ship about to be drawn: the nearest smaller ships whose shadow
	 * can reach it. Ships drawn later this frame are moved on to now.
	 */
	use(
		gl: WebGL2RenderingContext,
		uniforms: Record<string, WebGLUniformLocation | null>,
		id: string,
		me: Placed,
		sun: Sunlight
	): void {
		const now = performance.now();
		const from = shadowFrom(sun);
		const found: { pose: Pose; x: number; y: number; hover: number; off: number }[] = [];
		for (const [other, pose] of this.poses) {
			const since = now - pose.at;
			if (since > STALE_MS) {
				this.poses.delete(other);
				continue;
			}
			if (other === id || pose.unit >= me.unit) continue;
			const x = pose.x + pose.vx * since;
			const y = pose.y + pose.vy * since;
			const size = pose.unit * pose.reach;
			const hover = HOVER * size;
			// Where the shadow of its middle lands, against how far both reach.
			const fall = hover / from[2];
			const [dx, dy] = [x - from[0] * fall - me.x, y - from[1] * fall - me.y];
			const off = Math.hypot(dx, dy) - me.unit * me.reach - size * 1.5;
			if (off < 0) found.push({ pose, x, y, hover, off });
		}
		found.sort((a, b) => a.off - b.off);
		const count = Math.min(MOST_CASTERS, found.length);
		for (let i = 0; i < count; i++) {
			const { pose, x, y, hover } = found[i];
			const r = pose.rotation;
			// The caster's rotation transposed takes the view into its model.
			for (let row = 0; row < 3; row++)
				for (let col = 0; col < 3; col++) this.turn[i * 9 + col * 3 + row] = r[row * 3 + col];
			this.place.set(
				[(me.x - x) / pose.unit, (me.y - y) / pose.unit, me.unit / pose.unit, hover / pose.unit],
				i * 4
			);
			for (let row = 0; row < 3; row++) {
				const d = r[row * 3] * from[0] + r[row * 3 + 1] * from[1] + r[row * 3 + 2] * from[2];
				// No part can be exactly 0, since the shader divides by each.
				this.ray[i * 4 + row] = Math.abs(d) < 1e-6 ? 1e-6 : d;
			}
			this.ray[i * 4 + 3] = pose.reach;
			gl.activeTexture(gl.TEXTURE1 + i);
			gl.bindTexture(gl.TEXTURE_2D, pose.map);
		}
		gl.activeTexture(gl.TEXTURE0);
		gl.uniform1i(uniforms['hull.uCasters'], count);
		if (!count) return;
		gl.uniformMatrix3fv(uniforms['hull.uCastTurn'], false, this.turn);
		gl.uniform4fv(uniforms['hull.uCastAt'], this.place);
		gl.uniform4fv(uniforms['hull.uCastRay'], this.ray);
	}
}
