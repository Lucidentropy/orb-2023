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
import { compileInBackground } from './compileProgram';
import type { Pause } from './pause';
import { between, seededRandom, type Random } from './random';

const FADE_MS = 1200;
/** The sky is painted a bit per frame, so making one in mid-flight never holds up the game. */
const STRIPS = 8;
const STARS_PER_STEP = 500;
const ASPECT = 1.6;
const MAX_WIDTH = 2560;
const DOT_SIZE = 8;
const GLOW_SIZE = 96;
const MARGIN = GLOW_SIZE / 2;
/** How long a star's light smears for at high speed, in seconds, and the shortest smear that shows. */
const SMEAR_SECONDS = 0.05;
const MIN_SMEAR = 3;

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

interface Star {
	x: number;
	y: number;
	size: number;
	alpha: number;
	sprite: HTMLCanvasElement;
	glow: HTMLCanvasElement | null;
}

const SMEAR_COLOR = '#cfe2ff';

const withinSystem = (value: number) => Math.min(SYSTEM_RADIUS, Math.max(-SYSTEM_RADIUS, value));

const wrap = (value: number, size: number) => ((value % size) + size) % size;

function makeCanvas(width: number, height = width): [HTMLCanvasElement, CanvasRenderingContext2D] {
	const canvas = document.createElement('canvas');
	canvas.width = width;
	canvas.height = height;
	return [canvas, canvas.getContext('2d')!];
}

function radialSprite(size: number, stops: [number, string][]): HTMLCanvasElement {
	const [canvas, ctx] = makeCanvas(size);
	const gradient = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
	for (const [at, color] of stops) gradient.addColorStop(at, color);
	ctx.fillStyle = gradient;
	ctx.fillRect(0, 0, size, size);
	return canvas;
}

function bellCurve(random: Random): number {
	return (random() + random() + random() + random() - 2) / 2;
}

function scatterStars(
	random: Random,
	layer: StarLayer,
	density: number,
	dots: HTMLCanvasElement[],
	glows: HTMLCanvasElement[]
): Star[] {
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
			sprite: dots[tint],
			glow: shines ? glows[tint] : null
		};
	});
}

/** The sky behind everything: a nebula generated once, then layers of stars that move at their own speeds. */
export class SpaceBackdrop {
	private nebula: HTMLCanvasElement | null = null;
	private layers: { depth: number; stars: Star[] }[] = [];
	private readyAt: number | null = null;
	private disposed = false;
	private pause: Pause = afterPaint;

	constructor(private sky: SystemSky) {}

	/** `width` is the widest the view can get, in device pixels. Without WebGL 2 there are only stars. */
	async start(width: number, pause: Pause): Promise<void> {
		this.pause = pause;
		await this.pause();
		if (this.disposed) return;
		const random = seededRandom(this.sky.seed);
		const dots = STAR_COLORS.map((color) =>
			radialSprite(DOT_SIZE, [
				[0, color],
				[0.35, color],
				[1, `${color}00`]
			])
		);
		const glows = STAR_COLORS.map((color) =>
			radialSprite(GLOW_SIZE, [
				[0, `${color}90`],
				[0.06, `${color}48`],
				[0.2, `${color}16`],
				[0.5, `${color}06`],
				[1, `${color}00`]
			])
		);
		this.layers = STAR_LAYERS.map((layer) => ({
			depth: layer.depth,
			stars: scatterStars(random, layer, this.sky.starDensity, dots, glows)
		}));

		await this.pause();
		if (this.disposed) return;
		const columns = Math.round(Math.min(MAX_WIDTH, width * 1.3));
		const [nebula, ctx] = makeCanvas(columns, Math.round(columns / ASPECT));
		try {
			await this.paintNebula(ctx);
		} finally {
			await this.paintDistantStars(ctx, random, dots);
			this.nebula = nebula;
			this.readyAt = performance.now();
		}
	}

	/** Draws it once in WebGL and keeps only the picture, so it costs a single image copy per frame. */
	private async paintNebula(ctx: CanvasRenderingContext2D): Promise<void> {
		const { width, height } = ctx.canvas;
		ctx.fillRect(0, 0, width, height);
		const { seed, nebula } = this.sky;
		if (!nebula) return;
		const canvas = document.createElement('canvas');
		canvas.width = width;
		canvas.height = height;
		const gl = canvas.getContext('webgl2', { antialias: false, depth: false });
		if (!gl) return;
		const program = await compileInBackground(gl, VERTEX, FRAGMENT);
		gl.useProgram(program);
		const at = (name: string) => gl.getUniformLocation(program, name);
		const offset = seededRandom(seed + 1);
		gl.uniform2f(at('uOffset'), offset() * 200, offset() * 200);
		gl.uniform1f(at('uBrightness'), nebula.brightness);
		gl.uniform1f(at('uZoom'), nebula.zoom);
		gl.uniform1f(at('uSoftness'), nebula.softness);
		gl.uniform3fv(at('uCloud'), nebula.cloud);
		gl.uniform3fv(at('uAccent'), nebula.accent);
		gl.uniform3fv(at('uCore'), nebula.core);
		gl.viewport(0, 0, width, height);
		gl.enable(gl.SCISSOR_TEST);
		const tall = Math.ceil(height / STRIPS);
		for (let top = 0; top < height && !this.disposed; top += tall) {
			await this.pause();
			const rows = Math.min(tall, height - top);
			gl.scissor(0, height - top - rows, width, rows);
			gl.drawArrays(gl.TRIANGLES, 0, 3);
			ctx.drawImage(canvas, 0, top, width, rows, 0, top, width, rows);
		}
		void afterPaint().then(() => gl.getExtension('WEBGL_lose_context')?.loseContext());
	}

	private async paintDistantStars(
		ctx: CanvasRenderingContext2D,
		random: Random,
		dots: HTMLCanvasElement[]
	): Promise<void> {
		// Reading the picture back waits for the graphics card, which is done with it by now.
		await this.pause();
		const { width, height } = ctx.canvas;
		const count = DISTANT_STARS * this.sky.starDensity;
		const [map, mapCtx] = makeCanvas(160, 100);
		mapCtx.drawImage(ctx.canvas, 0, 0, map.width, map.height);
		const { data } = mapCtx.getImageData(0, 0, map.width, map.height);
		const unit = width / 1600;
		for (let placed = 0, tries = 0; placed < count && tries < count * 12; tries++) {
			const [x, y] = [random(), random()];
			const i = (Math.floor(y * map.height) * map.width + Math.floor(x * map.width)) * 4;
			const gas = (data[i] + data[i + 1] + data[i + 2]) / 170;
			if (random() > 0.1 + gas * gas) continue;
			placed++;
			if (placed % STARS_PER_STEP === 0) await this.pause();
			if (this.disposed) return;
			const brightness = random() ** 3;
			const size = (1.5 + brightness * 1.3) * unit;
			ctx.globalAlpha = 0.22 + brightness * 0.7;
			const dot = dots[Math.floor(random() * dots.length)];
			ctx.drawImage(dot, x * width, y * height, size, size);
		}
		ctx.globalAlpha = 1;
	}

	/**
	 * Fills a view `w` by `h` CSS pixels whose middle is at (`x`, `y`) in the system. Stars stretch into
	 * lines at high speed, given in pixels per second.
	 */
	draw(
		ctx: CanvasRenderingContext2D,
		x: number,
		y: number,
		w: number,
		h: number,
		velocity: { x: number; y: number }
	): void {
		ctx.fillStyle = '#000';
		ctx.fillRect(0, 0, w, h);
		if (!this.nebula || this.readyAt === null) return;
		const fade = Math.min(1, (performance.now() - this.readyAt) / FADE_MS);

		ctx.globalAlpha = fade;
		const pan = SYSTEM_RADIUS * NEBULA_DEPTH * 2;
		const width = Math.max(w + pan, (h + pan) * ASPECT);
		const height = width / ASPECT;
		ctx.drawImage(
			this.nebula,
			// A jumping ship goes past the edge, where the picture ends.
			(w - width) / 2 - withinSystem(x) * NEBULA_DEPTH,
			(h - height) / 2 - withinSystem(y) * NEBULA_DEPTH,
			width,
			height
		);

		for (const { depth, stars } of this.layers) {
			const [left, top] = [w / 2 - x * depth, h / 2 - y * depth];
			const [smearX, smearY] = [velocity.x, velocity.y].map((v) => v * depth * SMEAR_SECONDS);
			const smeared = Math.hypot(smearX, smearY) > MIN_SMEAR;
			if (smeared) ctx.strokeStyle = SMEAR_COLOR;
			for (const star of stars) {
				const { size, alpha, glow, sprite } = star;
				const firstX = wrap(star.x + left + MARGIN, STAR_FIELD.width) - MARGIN;
				const firstY = wrap(star.y + top + MARGIN, STAR_FIELD.height) - MARGIN;
				for (let sx = firstX; sx < w + MARGIN; sx += STAR_FIELD.width) {
					for (let sy = firstY; sy < h + MARGIN; sy += STAR_FIELD.height) {
						ctx.globalAlpha = alpha * fade;
						if (smeared) {
							ctx.lineWidth = size * 0.45;
							ctx.beginPath();
							ctx.moveTo(sx, sy);
							ctx.lineTo(sx + smearX, sy + smearY);
							ctx.stroke();
							continue;
						}
						if (glow) ctx.drawImage(glow, sx - GLOW_SIZE / 2, sy - GLOW_SIZE / 2);
						ctx.drawImage(sprite, sx - size / 2, sy - size / 2, size, size);
					}
				}
			}
		}
		ctx.globalAlpha = 1;
	}

	dispose(): void {
		this.disposed = true;
	}
}
