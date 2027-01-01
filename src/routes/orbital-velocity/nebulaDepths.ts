import { hasWeather } from '$lib/data/orbitalVelocity/gasClouds';
import type { GasClouds } from '$lib/types/orbitalVelocity';
import { compileInBackground } from './compileProgram';
import { glowOf } from './fog';
import type { GasLight } from './gasLight';
import { finishGpu, startGpu } from './gpuMeter';
import { graphics } from './graphics';
import { HUE_GLSL, HUE_UNIFORMS, setHues } from './nebulaHues';
import { BOLT_GLSL, LIT } from './plasmaBolt';
import type { Stage } from './stage';

export const DEEP_FLASHES = 4;

/**
 * The layers of gas far below the ships, nearest first: how much each moves with the ship, and how much
 * its outline does. Then its size in pixels until it repeats, how often it repeats in a full turn of the
 * chase view, and the pixels a second that it drifts.
 */
const LAYERS = [
	{ depth: 0.5, outline: 0.95, size: 7000, around: 1, drift: [11, 5] },
	{ depth: 0.27, outline: 0.9, size: 4700, around: 2, drift: [-7, 9] },
	{ depth: 0.12, outline: 0.84, size: 3100, around: 3, drift: [3, -10] }
];

const VERTEX = `#version 300 es
void main() {
	gl_Position = vec4(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0, 0.0, 1.0);
}`;

/** The noise is only turned by whole numbers, so that it still repeats without a seam. */
const FRAGMENT = `#version 300 es
precision highp float;
uniform sampler2D uNoise;
uniform sampler2D uShape;
/** Where the middle of the view is in the picture of the outline, and how much of it a pixel is. */
uniform vec3 uPlace;
uniform float uOutline[${LAYERS.length}];
/** Where the large regions of each layer are, and how large they are next to the layer. */
uniform vec3 uRegion[${LAYERS.length}];
uniform vec3 uView;
uniform vec3 uLayer[${LAYERS.length}];
uniform int uLayers;
uniform float uTurn;
uniform vec3 uCloud;
uniform vec3 uAccent;
uniform vec2 uThick;
/** The side the light comes from, and how much of it there is. */
uniform vec3 uSun;
uniform vec3 uKey;
uniform vec4 uShadow;
uniform vec4 uFlash[${DEEP_FLASHES}];
out vec4 color;
${HUE_GLSL}${BOLT_GLSL}
void main() {
	vec2 at = vec2(gl_FragCoord.x, -gl_FragCoord.y) * uView.z + uView.xy;
	float flash = 0.0;
	vec2 torn = (texture(uNoise, at * uLayer[0].z * 3.0 + uLayer[0].xy).rg - vec2(0.5, 0.4)) * 2.0;
	if (uBolts > 0) flash += boltGlow(at + torn * 0.45 / uBolt[0].z);
	for (int i = 0; i < ${DEEP_FLASHES}; i++) {
		vec2 away = (at - uFlash[i].xy) * uFlash[i].z + torn * 0.5;
		float fall = 1.0 / (1.0 + dot(away, away));
		flash += uFlash[i].w * fall * fall;
	}
	vec3 shown = vec3(0.0);
	float clear = 1.0;
	float reach = 0.0;
	for (int i = 0; i < uLayers; i++) {
		float far = float(i) * 0.5;
		vec2 region = texture(uNoise, at * uLayer[i].z * uRegion[i].z + uRegion[i].xy).rg;
		float inside = smoothstep(0.0, 1.0, texture(uShape, uPlace.xy * uOutline[i] + at * uPlace.z + (region - 0.45) * 0.16 + 0.5).r);
		reach = max(reach, inside);
		vec2 uv = at * uLayer[i].z + uLayer[i].xy + (region - 0.5) * 1.3;
		vec2 broad = texture(uNoise, uv + uTurn).rg;
		vec2 bend = broad * 0.24 - uTurn;
		mat2 turned = mat2(2.0, 1.0, -1.0, 2.0);
		vec2 fine = texture(uNoise, turned * uv + bend).rg;
		float shade = texture(uNoise, turned * uv + bend + mat2(0.89, 0.45, -0.45, 0.89) * vec2(uSun.x, -uSun.y) * 0.06).r;
		float tiny = texture(uNoise, mat2(5.0, -3.0, 3.0, 5.0) * uv + fine * 0.14).g;
		float wisp = fine.g * 0.5 + tiny * 0.5;
		if (i == 0) wisp += (texture(uNoise, mat2(15.0, -9.0, 9.0, 15.0) * uv + fine * 0.3).g - 0.4) * 0.35;
		float thick = smoothstep(0.36, 0.72, broad.r * 0.6 + fine.r * 0.25 + wisp * 0.15);
		float lit = clamp(0.4 + (fine.r - shade) * (2.8 + 1.5 * uSun.z), 0.0, 1.0);
		vec3 gas = mix(uCloud, uAccent, smoothstep(0.3, 0.75, broad.g * 0.35 + fine.r * 0.25 + region.r * 0.4));
		gas = mix(gas, gas * 0.3 + vec3(0.06, 0.16, 0.62), 0.45 + far * 0.35);
		vec4 hue = hueAt(uPlace.xy * uOutline[i] + at * uPlace.z + 0.5 + vec2(0.03, -0.05) * (far + 0.5));
		gas = hued(gas, hue);
		float light = mix(1.15, 0.7, far) * (0.14 + lit * lit * 0.75 + wisp * wisp * lit);
		light += flash * mix(0.2, 0.7, far) * (0.15 + wisp);
		light *= 0.55 + 0.9 * region.g;
		light += max(hue.w, 0.0) * (0.15 + 0.5 * wisp) * (1.0 - 0.4 * far);
		float body = inside * inside * thick * mix(0.85, 0.95, far) * (0.55 + 0.45 * wisp);
		shown += clear * body * gas * light * mix(vec3(1.0), uKey, uSun.z);
		clear *= 1.0 - body;
	}
	shown += clear * reach * vec3(0.1, 0.16, 0.34) * (0.28 + flash * 0.5);
	vec2 under = (at - uShadow.xy) * uShadow.z;
	shown *= 1.0 - uShadow.w * exp(-dot(under, under) * 2.0);
	float alpha = (1.0 - clear * (1.0 - 0.45 * reach)) * uThick.x;
	color = vec4(min(shown * uThick.x * uThick.y, 1.0), alpha);
}`;

/** Puts the smaller picture of the layers over the whole view. */
const SPREAD_OUT = `#version 300 es
precision highp float;
uniform sampler2D uPicture;
uniform vec2 uSize;
out vec4 color;
void main() {
	color = texture(uPicture, gl_FragCoord.xy / uSize);
}`;

/** They're so soft that a picture this many times smaller looks the same. */
const SMALLER = 2;

interface Picture {
	texture: WebGLTexture;
	framebuffer: WebGLFramebuffer;
	width: number;
	height: number;
}

const UNIFORMS = [
	'uNoise',
	'uShape',
	'uPlace',
	'uOutline',
	'uRegion',
	'uView',
	'uLayer',
	'uLayers',
	'uTurn',
	'uCloud',
	'uAccent',
	'uThick',
	'uSun',
	'uKey',
	'uShadow',
	'uFlash',
	'uBolt',
	'uBolts',
	...HUE_UNIFORMS
] as const;

/** A view of the depths, in pixels on screen. */
export interface DepthsView {
	/** What's in the middle of the view. */
	x: number;
	y: number;
	w: number;
	h: number;
	zoom: number;
	/** Which way the chase view looks, in radians. */
	heading?: number;
}

/** The gas far below the ships. Nothing clears it, so there's more nebula wherever a ship has been. */
export class NebulaDepths {
	private program: WebGLProgram | null = null;
	private uniforms: Record<string, WebGLUniformLocation | null> = {};
	private spread: { program: WebGLProgram; size: WebGLUniformLocation | null } | null = null;
	private picture: Picture | null = null;

	constructor(private stage: Stage) {}

	async start(): Promise<void> {
		const { gl } = this.stage;
		const program = await compileInBackground(gl, VERTEX, FRAGMENT);
		const spread = await compileInBackground(gl, VERTEX, SPREAD_OUT);
		this.spread = { program: spread, size: gl.getUniformLocation(spread, 'uSize') };
		this.uniforms = Object.fromEntries(
			UNIFORMS.map((name) => [name, gl.getUniformLocation(program, name)])
		);
		this.program = program;
	}

	/** The smaller picture, made again when the view has another size. */
	private pictureFor(width: number, height: number): Picture {
		const { gl } = this.stage;
		if (this.picture?.width === width && this.picture.height === height) return this.picture;
		gl.deleteTexture(this.picture?.texture ?? null);
		gl.deleteFramebuffer(this.picture?.framebuffer ?? null);
		const texture = gl.createTexture();
		gl.bindTexture(gl.TEXTURE_2D, texture);
		gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, width, height);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
		const framebuffer = gl.createFramebuffer();
		gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
		gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
		return (this.picture = { texture, framebuffer, width, height });
	}

	/** `flashes` has four numbers for each: where it is from the middle of the view, one over its reach, and its strength. */
	draw(
		{ x, y, w, h, zoom, heading }: DepthsView,
		clouds: GasClouds,
		sun: GasLight,
		noise: WebGLTexture,
		shape: { picture: WebGLTexture; hues: WebGLTexture; span: number },
		shadow: { x: number; y: number; reach: number },
		seconds: number,
		flashes: Float32Array,
		bolt: number[],
		bright: number,
		edge: number
	): void {
		const { program, uniforms, spread, stage } = this;
		const thick = Math.min(1, (clouds.amount - 0.3) / 0.45);
		if (!program || !spread || thick <= 0) return;
		const { gl } = stage;
		startGpu(gl, 'gas');
		stage.startFull();
		const picture = this.pictureFor(
			Math.ceil(stage.width / SMALLER),
			Math.ceil(stage.height / SMALLER)
		);
		gl.bindFramebuffer(gl.FRAMEBUFFER, picture.framebuffer);
		gl.viewport(0, 0, picture.width, picture.height);
		gl.disable(gl.SCISSOR_TEST);
		gl.disable(gl.BLEND);
		gl.useProgram(program);
		gl.bindVertexArray(null);
		gl.bindTexture(gl.TEXTURE_2D, noise);
		gl.activeTexture(gl.TEXTURE1);
		gl.bindTexture(gl.TEXTURE_2D, shape.picture);
		gl.activeTexture(gl.TEXTURE2);
		gl.bindTexture(gl.TEXTURE_2D, shape.hues);
		gl.activeTexture(gl.TEXTURE0);
		gl.uniform1i(uniforms.uHues, 2);
		gl.uniform1i(uniforms.uNoise, 0);
		gl.uniform1i(uniforms.uShape, 1);
		const across = heading === undefined ? 1 / (zoom * shape.span) : 0;
		gl.uniform3f(uniforms.uPlace, x / shape.span, y / shape.span, across);
		const pixel = (w / stage.width) * SMALLER;
		const bottom = (stage.height * w) / stage.width - h / 2;
		gl.uniform3f(uniforms.uView, -w / 2, bottom, pixel);
		const turn = (heading ?? 0) / (2 * Math.PI);
		const layers = LAYERS.flatMap(({ depth, size, around, drift }, i) => {
			const seed = clouds.seed * (0.37 + i * 0.211);
			return [
				((x * depth + seconds * drift[0]) / size + seed + turn * around) % 1,
				((y * depth + seconds * drift[1]) / size + seed * 1.7) % 1,
				1 / (size * zoom ** depth)
			];
		});
		const regions = LAYERS.flatMap(({ depth, size, around, drift }, i) => {
			const part = heading === undefined ? 0.11 : 1 / around;
			return [
				(((x * depth + seconds * drift[0]) / size) * part + clouds.seed * 0.13 + i * 0.31 + turn) %
					1,
				(((y * depth + seconds * drift[1]) / size) * part + clouds.seed * 0.29 + i * 0.47) % 1,
				part
			];
		});
		gl.uniform3fv(uniforms.uLayer, layers);
		gl.uniform3fv(uniforms.uRegion, regions);
		gl.uniform1fv(
			uniforms.uOutline,
			LAYERS.map(({ outline }) => outline)
		);
		gl.uniform1i(uniforms.uLayers, graphics.fog ? LAYERS.length : 1);
		gl.uniform1f(uniforms.uTurn, (seconds / 800) % 1);
		gl.uniform3fv(uniforms.uCloud, glowOf(clouds.color));
		gl.uniform3fv(uniforms.uAccent, glowOf(clouds.accent));
		const murk = hasWeather(clouds, 'murk');
		gl.uniform2f(uniforms.uThick, thick, (murk ? 0.4 : 1) * bright);
		gl.uniform3f(uniforms.uSun, ...sun.from, sun.strength);
		gl.uniform3fv(uniforms.uKey, sun.key);
		gl.uniform4f(uniforms.uShadow, shadow.x, shadow.y, 1 / shadow.reach, 0.5 * sun.strength);
		gl.uniform4fv(uniforms.uFlash, flashes);
		gl.uniform1i(uniforms.uBolts, bolt.length / (LIT * 4));
		if (bolt.length) gl.uniform4fv(uniforms.uBolt, bolt);
		setHues(gl, uniforms, clouds, murk, seconds, edge);
		gl.drawArrays(gl.TRIANGLES, 0, 3);
		stage.startFull();
		gl.useProgram(spread.program);
		gl.bindVertexArray(null);
		gl.activeTexture(gl.TEXTURE0);
		gl.bindTexture(gl.TEXTURE_2D, picture.texture);
		gl.uniform2f(spread.size, picture.width * SMALLER, picture.height * SMALLER);
		gl.drawArrays(gl.TRIANGLES, 0, 3);
		finishGpu(gl);
	}
}
