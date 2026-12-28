import { afterPaint } from '$lib/client/afterPaint';
import {
	DISTANT_STARS,
	NEBULA_DEPTH,
	STAR_COLORS,
	STAR_FIELD,
	STAR_LAYERS,
	SYSTEM_RADIUS
} from '$lib/data/orbitalVelocity/space';
import type { StarLayer, SystemSky } from '$lib/types/orbitalVelocity';
import { compileInBackground, compileProgram } from './compileProgram';
import { Fog, type SkyGlow } from './fog';
import { graphics, isCalm } from './graphics';
import type { Pause } from './pause';
import { between, seededRandom, type Random } from '$lib/orbitalVelocity/random';
import { StarField, type Star } from './starField';
import { finishGpu, startGpu } from './gpuMeter';
import { fromHex } from '$lib/orbitalVelocity/colors';
import { textureTarget, type Stage } from './stage';

const FADE_MS = 1200;
/** The sky is painted a bit per frame, so making one in mid-flight never holds up the game. */
const STRIPS = 8;
const STARS_PER_STEP = 500;
const ASPECT = 1.6;
const MAX_WIDTH = 2560;
/** A small copy of the nebula, to find where the gas is. */
const MAP = { width: 160, height: 100 };

const VERTEX = `#version 300 es
out vec2 vUv;
void main() {
	vUv = vec2(gl_VertexID == 1 ? 2.0 : 0.0, gl_VertexID == 2 ? 2.0 : 0.0);
	gl_Position = vec4(vUv * 2.0 - 1.0, 0.0, 1.0);
}`;

const FRAGMENT = `#version 300 es
precision highp float;
in vec2 vUv;
uniform vec2 uOffset;
uniform float uBrightness;
uniform float uZoom;
uniform float uSoftness;
uniform vec3 uCloud;
uniform vec3 uAccent;
uniform vec3 uCore;
out vec4 color;

float hash(vec2 p) {
	vec3 q = fract(vec3(p.xyx) * 0.1031);
	q += dot(q, q.yzx + 33.33);
	return fract((q.x + q.y) * q.z);
}

float noise(vec2 p) {
	vec2 i = floor(p);
	vec2 f = fract(p);
	f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
	return mix(
		mix(hash(i), hash(i + vec2(1, 0)), f.x),
		mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x),
		f.y
	);
}

float fbm(vec2 p) {
	float sum = 0.0;
	float weight = 1.0;
	float total = 0.0;
	for (int i = 0; i < 6; i++) {
		sum += weight * noise(p);
		total += weight;
		p = mat2(1.6, 1.2, -1.2, 1.6) * p + 17.3;
		weight *= 0.5 - 0.3 * uSoftness;
	}
	return sum / total;
}

void main() {
	vec2 p = (vUv - 0.5) * vec2(${ASPECT}, 1.0) / uZoom;
	vec2 q = p * 2.4 + uOffset;
	vec2 warp = vec2(fbm(q), fbm(q + 5.2)) - 0.5;
	float gas = fbm(q + warp * 2.2);
	float wisps = fbm(q * 2.3 + warp * 3.5 + 11.0);

	// A loose diagonal river of gas, so there are bright regions and properly empty ones.
	float across = dot(p, normalize(vec2(-0.45, 1.0))) + warp.x * 0.55;
	float river = exp(-across * across * 11.0);
	float density = smoothstep(0.32, 0.8, gas) * (0.12 + 0.88 * river);
	density *= 0.55 + 0.9 * wisps;

	float dust = smoothstep(0.5, 0.72, fbm(q * 1.5 - warp * 3.0 + 31.0)) * river;
	float hue = smoothstep(0.4, 0.62, fbm(q * 0.7 + 47.0));
	float hot = pow(smoothstep(0.5, 0.82, gas * 0.65 + wisps * 0.4), 2.0) * river;

	vec3 light = mix(uCloud, uAccent, hue) * density * 1.9 + uCore * hot * 0.5;
	light *= (1.0 - 0.8 * dust) * uBrightness;
	vec3 shown = pow(light, vec3(1.0 / 2.2));
	// Dark gradients band badly in 8 bits, which a little noise hides.
	shown += (hash(gl_FragCoord.xy) + hash(gl_FragCoord.xy + 91.7) - 1.0) / 255.0;
	color = vec4(max(shown, 0.0), 1.0);
}`;

const DOT_VERTEX = `#version 300 es
/** Place and size as shares of the picture's width and height, and how bright. */
layout(location = 0) in vec4 aDot;
layout(location = 1) in vec3 aColor;
out vec2 vPoint;
out vec4 vColor;
void main() {
	vec2 corner = vec2(gl_VertexID & 1, gl_VertexID >> 1);
	vPoint = corner * 2.0 - 1.0;
	vColor = vec4(aColor, aDot.w);
	vec2 at = aDot.xy + corner * aDot.z * vec2(1.0, ${ASPECT});
	gl_Position = vec4((at * 2.0 - 1.0) * vec2(1.0, -1.0), 0.0, 1.0);
}`;

const DOT_FRAGMENT = `#version 300 es
precision highp float;
in vec2 vPoint;
in vec4 vColor;
out vec4 color;
void main() {
	float alpha = clamp((1.0 - length(vPoint)) / 0.65, 0.0, 1.0) * vColor.a;
	color = vec4(vColor.rgb * alpha, alpha);
}`;

const withinSystem = (value: number) => Math.min(SYSTEM_RADIUS, Math.max(-SYSTEM_RADIUS, value));

const wrap = (value: number, size: number) => ((value % size) + size) % size;

function bellCurve(random: Random): number {
	return (random() + random() + random() + random() - 2) / 2;
}

function scatterStars(random: Random, layer: StarLayer, density: number): Star[] {
	const clusters = Array.from({ length: 14 }, () => ({
		x: random() * STAR_FIELD.width,
		y: random() * STAR_FIELD.height,
		spread: 130 + random() * 380
	}));
	return Array.from({ length: Math.round(layer.count * density) }, () => {
		let x = random() * STAR_FIELD.width;
		let y = random() * STAR_FIELD.height;
		if (random() < layer.clustered) {
			const cluster = clusters[Math.floor(random() * clusters.length)];
			x = wrap(cluster.x + bellCurve(random) * cluster.spread, STAR_FIELD.width);
			y = wrap(cluster.y + bellCurve(random) * cluster.spread, STAR_FIELD.height);
		}
		// Mostly faint with a few bright ones, like a real sky.
		const brightness = random() ** 4;
		const tint = Math.floor(random() * STAR_COLORS.length);
		const shines = random() < layer.glow;
		return {
			x,
			y,
			size: shines ? layer.size[1] * 1.5 : between(() => brightness, layer.size),
			alpha: shines ? 1 : between(() => brightness, layer.alpha),
			color: STAR_COLORS[tint],
			glow: shines
		};
	});
}

/** The sky behind everything: a nebula generated once, then layers of stars that move at their own speeds. */
export class SpaceBackdrop {
	/** How far from the middle the view can go. The nebula moves slower where that's farther, so its picture always reaches. */
	systemRadius = SYSTEM_RADIUS;
	private nebula: WebGLTexture | null = null;
	private stars: StarField | null = null;
	private readyAt: number | null = null;
	private disposed = false;
	/** Seconds the sky has been moving, which reduced motion holds still. */
	private time = 0;
	private drawnAt = performance.now();
	private pause: Pause = afterPaint;

	constructor(
		private stage: Stage,
		private sky: SystemSky
	) {}

	/** `width` is the widest the view can get, and `most` the widest the nebula is painted, in device pixels. */
	async start(width: number, pause: Pause, most = MAX_WIDTH): Promise<void> {
		this.pause = pause;
		await this.pause();
		if (this.disposed) return;
		const random = seededRandom(this.sky.seed);
		const layers = STAR_LAYERS.map((layer) => ({
			depth: layer.depth,
			stars: scatterStars(random, layer, this.sky.starDensity)
		}));

		await this.pause();
		if (this.disposed) return;
		const columns = Math.round(Math.min(most, width * 1.3));
		const rows = Math.round(columns / ASPECT);
		const { gl } = this.stage;
		const { texture, framebuffer } = textureTarget(gl, columns, rows);
		this.nebula = texture;
		await this.paintNebula(framebuffer, columns, rows);
		await this.paintDistantStars(framebuffer, columns, rows, random);
		gl.deleteFramebuffer(framebuffer);
		const fog = await Fog.create(this.stage, this.sky);
		const stars = new StarField(this.stage, layers, fog);
		if (this.disposed) {
			stars.dispose();
			return;
		}
		this.stars = stars;
		this.readyAt = performance.now();
	}

	/** Whether it has finished fading in. */
	get shown(): boolean {
		return this.readyAt !== null && performance.now() - this.readyAt >= FADE_MS;
	}

	skipFade(): void {
		if (this.readyAt !== null) this.readyAt -= FADE_MS;
	}

	/** Draws into a picture of the sky. Frames are drawn in between, so everything is set again each time. */
	private into(framebuffer: WebGLFramebuffer, width: number, height: number): void {
		const { gl } = this.stage;
		this.stage.startFull();
		gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
		gl.viewport(0, 0, width, height);
	}

	/** Draws it once and keeps the picture, so a frame only has to look it up. */
	private async paintNebula(
		framebuffer: WebGLFramebuffer,
		width: number,
		height: number
	): Promise<void> {
		const { gl } = this.stage;
		this.into(framebuffer, width, height);
		gl.clearColor(0, 0, 0, 1);
		gl.clear(gl.COLOR_BUFFER_BIT);
		const { seed, nebula } = this.sky;
		if (!nebula) return;
		const program = await compileInBackground(gl, VERTEX, FRAGMENT);
		const at = (name: string) => gl.getUniformLocation(program, name);
		const random = seededRandom(seed + 1);
		const offset = [random() * 200, random() * 200];
		const tall = Math.ceil(height / STRIPS);
		for (let top = 0; top < height; top += tall) {
			await this.pause();
			if (this.disposed) return;
			this.into(framebuffer, width, height);
			gl.useProgram(program);
			gl.uniform2fv(at('uOffset'), offset);
			gl.uniform1f(at('uBrightness'), nebula.brightness);
			gl.uniform1f(at('uZoom'), nebula.zoom);
			gl.uniform1f(at('uSoftness'), nebula.softness);
			gl.uniform3fv(at('uCloud'), nebula.cloud);
			gl.uniform3fv(at('uAccent'), nebula.accent);
			gl.uniform3fv(at('uCore'), nebula.core);
			gl.enable(gl.SCISSOR_TEST);
			gl.scissor(0, top, width, tall);
			gl.drawArrays(gl.TRIANGLES, 0, 3);
		}
	}

	/** Returns the colors of a small copy of the picture, its bottom row first. */
	private readMap(framebuffer: WebGLFramebuffer, width: number, height: number): Uint8Array {
		const { gl } = this.stage;
		const small = textureTarget(gl, MAP.width, MAP.height);
		this.stage.startFull();
		gl.bindFramebuffer(gl.READ_FRAMEBUFFER, framebuffer);
		gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, small.framebuffer);
		const to = [0, 0, MAP.width, MAP.height] as const;
		gl.blitFramebuffer(0, 0, width, height, ...to, gl.COLOR_BUFFER_BIT, gl.LINEAR);
		gl.bindFramebuffer(gl.FRAMEBUFFER, small.framebuffer);
		const data = new Uint8Array(MAP.width * MAP.height * 4);
		gl.readPixels(...to, gl.RGBA, gl.UNSIGNED_BYTE, data);
		gl.deleteFramebuffer(small.framebuffer);
		gl.deleteTexture(small.texture);
		return data;
	}

	private async paintDistantStars(
		framebuffer: WebGLFramebuffer,
		width: number,
		height: number,
		random: Random
	): Promise<void> {
		// Reading the picture back waits for the graphics card, which is done with it by now.
		await this.pause();
		if (this.disposed) return;
		const count = DISTANT_STARS * this.sky.starDensity;
		const data = this.readMap(framebuffer, width, height);
		const tints = STAR_COLORS.map((color) => fromHex(color).map((part) => part ** (1 / 2.2)));
		const dots: number[] = [];
		for (let placed = 0, tries = 0; placed < count && tries < count * 12; tries++) {
			const [x, y] = [random(), random()];
			const i = (Math.floor((1 - y) * MAP.height) * MAP.width + Math.floor(x * MAP.width)) * 4;
			const gas = (data[i] + data[i + 1] + data[i + 2]) / 170;
			if (random() > 0.1 + gas * gas) continue;
			placed++;
			if (placed % STARS_PER_STEP === 0) await this.pause();
			if (this.disposed) return;
			const brightness = random() ** 3;
			const size = (1.5 + brightness * 1.3) / 1600;
			const tint = tints[Math.floor(random() * tints.length)];
			dots.push(x, y, size, 0.22 + brightness * 0.7, ...tint);
		}
		if (!dots.length) return;
		const { gl } = this.stage;
		const program = compileProgram(gl, DOT_VERTEX, DOT_FRAGMENT);
		this.into(framebuffer, width, height);
		const [array, buffer] = [gl.createVertexArray(), gl.createBuffer()];
		gl.bindVertexArray(array);
		gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
		gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(dots), gl.STATIC_DRAW);
		for (const [location, size, offset] of [
			[0, 4, 0],
			[1, 3, 16]
		]) {
			gl.enableVertexAttribArray(location);
			gl.vertexAttribPointer(location, size, gl.FLOAT, false, 28, offset);
			gl.vertexAttribDivisor(location, 1);
		}
		gl.useProgram(program);
		gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, dots.length / 7);
		gl.bindVertexArray(null);
		gl.deleteVertexArray(array);
		gl.deleteBuffer(buffer);
	}

	/**
	 * Fills a view `w` by `h` CSS pixels whose middle is at (`x`, `y`) in the system. Stars stretch into
	 * lines at high speed, given in pixels per second. `glow` is the star that lights the sky.
	 */
	draw(
		x: number,
		y: number,
		w: number,
		h: number,
		velocity: { x: number; y: number },
		glow?: SkyGlow | null,
		heading = 0
	): void {
		const { stage } = this;
		if (!this.nebula || this.readyAt === null) return;
		const now = performance.now();
		const fade = Math.min(1, (now - this.readyAt) / FADE_MS);
		if (!isCalm()) this.time += (now - this.drawnAt) / 1000;
		this.drawnAt = now;

		startGpu(stage.gl, 'sky');
		stage.alpha = (fade * graphics.nebula) / 100;
		const pan = SYSTEM_RADIUS * NEBULA_DEPTH * 2;
		const share = Math.min(1, SYSTEM_RADIUS / this.systemRadius);
		const width = Math.max(w + pan, (h + pan) * ASPECT);
		const height = width / ASPECT;
		stage.put(
			this.nebula,
			// A jumping ship goes past the edge, where the picture ends.
			(w - width) / 2 - withinSystem(x * share) * NEBULA_DEPTH,
			(h - height) / 2 - withinSystem(y * share) * NEBULA_DEPTH,
			width,
			height
		);

		stage.alpha = 1;
		this.stars?.draw(x, y, w, h, velocity, fade, this.time, glow, heading);
		finishGpu(stage.gl);
	}

	dispose(): void {
		this.disposed = true;
		this.stage.gl.deleteTexture(this.nebula);
		this.nebula = null;
		this.stars?.dispose();
	}
}
