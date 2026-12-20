import { STAR_FIELD } from '$lib/data/orbitalVelocity/space';
import { compileProgram } from './compileProgram';
import type { Fog } from './fog';
import { finishGpu } from './gpuMeter';
import { graphics, isCalm } from './graphics';

/** Pixels across the halo of a bright star. */
const GLOW_SIZE = 96;
const MARGIN = GLOW_SIZE / 2;
/** How long a star's light smears for at high speed, in seconds. */
const SMEAR_SECONDS = 0.05;
/** Length of a smear, in pixels, that has turned a star all the way from a dot into a streak. */
const STREAK = 40;
/** Place, size, alpha, color and whether it has a halo. */
const FLOATS = 8;

const VERTEX = `#version 300 es
layout(location = 0) in vec4 aStar;
layout(location = 1) in vec4 aLook;
uniform vec2 uOffset;
uniform vec2 uTile;
uniform vec2 uView;
uniform vec2 uSmear;
uniform float uPixel;
uniform float uTime;
uniform float uTwinkle;
/** Along the smear from where the star is, and across it. */
out vec2 vAt;
flat out float vRadius;
flat out vec4 vLook;
flat out float vAlpha;
void main() {
	const vec2 FIELD = vec2(${STAR_FIELD.width}.0, ${STAR_FIELD.height}.0);
	vec2 corner = vec2(gl_VertexID & 1, gl_VertexID >> 1);
	vec2 at = mod(aStar.xy + uOffset + ${MARGIN}.0, FIELD) - ${MARGIN}.0 + uTile;
	vRadius = aStar.z / 2.0;
	vLook = aLook;
	// Each star keeps its own time. Two waves that rarely line up look less regular than one.
	vec2 own = fract(aStar.xy * vec2(0.137, 0.173)) * 6.28318;
	float wave = sin(uTime * (0.6 + own.x * 0.25) + own.y) * sin(uTime * 0.37 + own.x);
	vAlpha = min(1.0, aStar.w * (0.9 + (aLook.w > 0.5 ? 0.25 : 0.5) * wave * uTwinkle));
	float smear = length(uSmear);
	vec2 along = smear > 0.0 ? uSmear / smear : vec2(1.0, 0.0);
	float reach = aLook.w > 0.5 ? ${MARGIN}.0 : vRadius + uPixel;
	vAt = vec2(mix(-reach, smear + reach, corner.y), (corner.x * 2.0 - 1.0) * reach);
	at += along * vAt.x + vec2(-along.y, along.x) * vAt.y;
	gl_Position = vec4((at / uView * 2.0 - 1.0) * vec2(1.0, -1.0), 0.0, 1.0);
}`;

const FRAGMENT = `#version 300 es
precision highp float;
in vec2 vAt;
flat in float vRadius;
flat in vec4 vLook;
flat in float vAlpha;
uniform vec2 uSmear;
uniform float uPixel;
uniform float uFade;
out vec4 color;

float between(float from, float to, float low, float high, float at) {
	return mix(from, to, clamp((at - low) / (high - low), 0.0, 1.0));
}

void main() {
	float smear = length(uSmear);
	float streak = smoothstep(0.0, ${STREAK}.0, smear);
	float off = length(vec2(vAt.x - clamp(vAt.x, 0.0, smear), vAt.y));
	float radius = vRadius * mix(1.0, 0.55, streak);
	float alpha = clamp((radius - off) / max(radius * 0.65, uPixel), 0.0, 1.0);
	vec3 tint = mix(vLook.rgb, vec3(0.81, 0.886, 1.0), streak * 0.8);
	if (vLook.w > 0.5) {
		float reach = off / ${MARGIN}.0;
		float halo = between(0.565, 0.282, 0.0, 0.06, reach);
		halo = reach > 0.06 ? between(0.282, 0.086, 0.06, 0.2, reach) : halo;
		halo = reach > 0.2 ? between(0.086, 0.024, 0.2, 0.5, reach) : halo;
		halo = reach > 0.5 ? between(0.024, 0.0, 0.5, 1.0, reach) : halo;
		alpha += halo * (1.0 - alpha) * (1.0 - streak);
	}
	// The tail fades out toward where the star was.
	alpha *= mix(1.0, 0.15, streak * clamp(vAt.x / max(smear, 1.0), 0.0, 1.0));
	alpha *= vAlpha * uFade;
	color = vec4(tint * alpha, alpha);
}`;

export interface Star {
	x: number;
	y: number;
	size: number;
	alpha: number;
	/** As `#rrggbb`. */
	color: string;
	glow: boolean;
}

interface Layer {
	depth: number;
	count: number;
	vertices: WebGLVertexArrayObject;
}

const UNIFORMS = [
	'uOffset',
	'uTile',
	'uView',
	'uSmear',
	'uPixel',
	'uFade',
	'uTime',
	'uTwinkle'
] as const;

const wrap = (value: number, size: number) => ((value % size) + size) % size;

/** Draws every star of a layer in one batch, so wide views cost hardly more than small ones. */
export class StarField {
	private program: WebGLProgram;
	private uniforms: Record<string, WebGLUniformLocation | null>;
	private layers: Layer[];

	constructor(
		private gl: WebGL2RenderingContext,
		layers: { depth: number; stars: Star[] }[],
		private fog: Fog | null
	) {
		this.program = compileProgram(gl, VERTEX, FRAGMENT);
		this.uniforms = Object.fromEntries(
			UNIFORMS.map((name) => [name, gl.getUniformLocation(this.program, name)])
		);
		this.layers = layers.map(({ depth, stars }) => {
			const data = stars.flatMap(({ x, y, size, alpha, color, glow }) => {
				const hex = parseInt(color.slice(1), 16);
				const tint = [hex >> 16, (hex >> 8) & 255, hex & 255].map((part) => part / 255);
				return [x, y, size, alpha, ...tint, glow ? 1 : 0];
			});
			const vertices = gl.createVertexArray();
			gl.bindVertexArray(vertices);
			gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
			gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
			for (const location of [0, 1]) {
				gl.enableVertexAttribArray(location);
				gl.vertexAttribPointer(location, 4, gl.FLOAT, false, FLOATS * 4, location * 16);
				gl.vertexAttribDivisor(location, 1);
			}
			return { depth, count: stars.length, vertices };
		});
	}

	/**
	 * Draws the stars around (`x`, `y`), and the fog over them, onto a 2D canvas `w` by `h` CSS pixels.
	 * `velocity` stretches the stars. `time` is in seconds.
	 */
	draw(
		ctx: CanvasRenderingContext2D,
		x: number,
		y: number,
		w: number,
		h: number,
		velocity: { x: number; y: number },
		fade: number,
		time: number
	): void {
		const { gl, uniforms } = this;
		const canvas = gl.canvas as HTMLCanvasElement;
		const { width, height } = ctx.canvas;
		if (gl.isContextLost() || !width || !height) return;
		if (canvas.width !== width || canvas.height !== height) {
			canvas.width = width;
			canvas.height = height;
		}
		gl.viewport(0, 0, width, height);
		gl.disable(gl.SCISSOR_TEST);
		gl.clearColor(0, 0, 0, 0);
		gl.clear(gl.COLOR_BUFFER_BIT);
		gl.enable(gl.BLEND);
		gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
		gl.useProgram(this.program);
		gl.uniform2f(uniforms.uView, w, h);
		gl.uniform1f(uniforms.uPixel, w / width);
		gl.uniform1f(uniforms.uFade, fade);
		gl.uniform1f(uniforms.uTime, time);
		gl.uniform1f(uniforms.uTwinkle, graphics.twinkle && !isCalm() ? 1 : 0);
		for (const { depth, count, vertices } of this.layers) {
			const smear = [velocity.x, velocity.y].map((v) => v * depth * SMEAR_SECONDS);
			gl.uniform2fv(uniforms.uSmear, smear);
			gl.uniform2f(
				uniforms.uOffset,
				wrap(w / 2 - x * depth, STAR_FIELD.width),
				wrap(h / 2 - y * depth, STAR_FIELD.height)
			);
			// Stars are in no particular order, so leaving out the last ones thins them evenly.
			const shown = Math.round((count * graphics.stars) / 100);
			gl.bindVertexArray(vertices);
			for (let left = 0; left < w + MARGIN * 2; left += STAR_FIELD.width) {
				for (let top = 0; top < h + MARGIN * 2; top += STAR_FIELD.height) {
					gl.uniform2f(uniforms.uTile, left, top);
					gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, shown);
				}
			}
		}
		this.fog?.draw(x, y, w, h, time, fade);
		finishGpu(gl);
		ctx.drawImage(canvas, 0, 0, w, h);
	}
}
