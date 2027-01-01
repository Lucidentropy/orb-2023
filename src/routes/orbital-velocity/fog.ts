import type { LinearColor, SystemSky } from '$lib/types/orbitalVelocity';
import { compileInBackground } from './compileProgram';
import { graphics } from './graphics';
import { seededRandom } from '$lib/orbitalVelocity/random';
import type { Stage } from './stage';

export const NOISE_SIZE = 256;
/** Pixels until the fog repeats, and how much it moves with the ship next to the system itself. */
const SPREAD = 2600;
const DEPTH = 0.1;
/** How much of the background the thickest fog covers, at a strength of 1. */
const THICKEST = 0.3;
/** How bright the sky gets right beside a star, of full white. */
const GLOW = 0.16;

/** A star's light on the sky around it: where its middle is in the view, in CSS pixels. */
export interface SkyGlow {
	x: number;
	y: number;
	/** Pixels from its middle at which the light is down to a quarter. */
	reach: number;
	color: LinearColor;
	/** 1 for a bright star. */
	strength: number;
}

/** Two sheets of noise, turned so their grids don't show, that bend each other and drift apart, so the fog changes shape as it moves. */
const FRAGMENT = `#version 300 es
precision highp float;
uniform sampler2D uNoise;
uniform vec2 uView;
uniform vec2 uPlace;
uniform vec2 uDrift;
uniform float uPixel;
uniform float uStrength;
uniform vec3 uCloud;
uniform vec3 uAccent;
uniform vec2 uGlowAt;
/** The star's color, and one over its reach. */
uniform vec4 uGlow;
out vec4 color;

float hash(vec2 p) {
	vec3 q = fract(vec3(p.xyx) * 0.1031);
	q += dot(q, q.yzx + 33.33);
	return fract((q.x + q.y) * q.z);
}

void main() {
	vec2 at = vec2(gl_FragCoord.x * uPixel, uView.y - gl_FragCoord.y * uPixel);
	vec2 uv = at / ${SPREAD}.0 + uPlace;
	float bend = texture(uNoise, mat2(0.8, 0.6, -0.6, 0.8) * uv + uDrift).r;
	float gas = texture(uNoise, mat2(-0.9, 1.8, -1.8, -0.9) * uv - uDrift + bend * 0.35).r;
	float thick = bend * 0.55 + gas * 0.45;
	float density = smoothstep(0.38, 0.85, thick);
	vec3 tint = mix(uCloud, uAccent, smoothstep(0.35, 0.65, gas));
	float alpha = density * uStrength;
	// Hides the bands that such faint gradients get in 8 bits.
	float grain = (hash(gl_FragCoord.xy) - 0.5) / 255.0;
	// Starlight shows on the gas it passes through, so the gaps in the fog stay dark. Anything
	// costlier here, even a square root, shows in the frame time of a weak graphics chip.
	vec2 off = (at - uGlowAt) * uGlow.a;
	float fall = 1.0 / (1.0 + dot(off, off));
	vec3 glow = uGlow.rgb * fall * fall * (0.12 + 1.5 * thick * thick);
	color = vec4(clamp(tint * alpha + glow + grain, 0.0, 1.0), alpha);
}`;

const VERTEX = `#version 300 es
void main() {
	gl_Position = vec4(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0, 0.0, 1.0);
}`;

const UNIFORMS = [
	'uView',
	'uPlace',
	'uDrift',
	'uPixel',
	'uStrength',
	'uCloud',
	'uAccent',
	'uGlowAt',
	'uGlow'
] as const;

/** Soft noise that repeats without a seam, stretched to use the whole range. With `veins` it's thin bright lines instead. */
export function makeNoise(seed: number, coarse = 4, fine = 32, veins = false): Uint8Array {
	const random = seededRandom(seed);
	const sums = new Float32Array(NOISE_SIZE * NOISE_SIZE);
	for (let cells = coarse, weight = 1; cells <= fine; cells *= 2, weight *= 0.45) {
		const grid = Float32Array.from({ length: cells * cells }, random);
		const steps = Array.from({ length: NOISE_SIZE }, (_, i) => {
			const at = (i / NOISE_SIZE) * cells;
			const low = Math.floor(at);
			const part = at - low;
			return { low, high: (low + 1) % cells, part: part * part * (3 - 2 * part) };
		});
		steps.forEach((y, row) =>
			steps.forEach((x, column) => {
				const along = (line: number) => {
					const from = grid[line * cells + x.low];
					return from + (grid[line * cells + x.high] - from) * x.part;
				};
				const top = along(y.low);
				const value = top + (along(y.high) - top) * y.part;
				sums[row * NOISE_SIZE + column] += weight * (veins ? 1 - Math.abs(value * 2 - 1) : value);
			})
		);
	}
	const [low, high] = sums.reduce(
		([low, high], sum) => [Math.min(low, sum), Math.max(high, sum)],
		[Infinity, -Infinity]
	);
	return Uint8Array.from(sums, (sum) => ((sum - low) / (high - low)) * 255);
}

/** The color as shown on screen, at full brightness. */
export function glowOf(color: LinearColor): number[] {
	const shown = color.map((part) => part ** (1 / 2.2));
	const brightest = Math.max(...shown) || 1;
	return shown.map((part) => part / brightest);
}

/** Faint glowing fog over the stars. The noise is made once, so a frame only looks it up twice a pixel. */
export class Fog {
	private uniforms: Record<string, WebGLUniformLocation | null>;
	private texture: WebGLTexture;

	private constructor(
		private stage: Stage,
		private program: WebGLProgram,
		private strength: number,
		seed: number,
		private colors: { cloud: LinearColor; accent: LinearColor }
	) {
		const { gl } = stage;
		this.uniforms = Object.fromEntries(
			UNIFORMS.map((name) => [name, gl.getUniformLocation(program, name)])
		);
		this.texture = gl.createTexture();
		gl.bindTexture(gl.TEXTURE_2D, this.texture);
		gl.texStorage2D(gl.TEXTURE_2D, 1, gl.R8, NOISE_SIZE, NOISE_SIZE);
		gl.texSubImage2D(
			gl.TEXTURE_2D,
			0,
			0,
			0,
			NOISE_SIZE,
			NOISE_SIZE,
			gl.RED,
			gl.UNSIGNED_BYTE,
			makeNoise(seed)
		);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
	}

	/** Null for a sky without any. */
	static async create(stage: Stage, sky: SystemSky): Promise<Fog | null> {
		if (!sky.nebula || !sky.fog) return null;
		const program = await compileInBackground(stage.gl, VERTEX, FRAGMENT);
		return new Fog(stage, program, sky.fog * THICKEST, sky.seed + 2, sky.nebula);
	}

	/**
	 * Draws over what's on the stage, for a view `w` by `h` CSS pixels around (`x`, `y`). Time is in
	 * seconds. `glow` is the star that lights the sky.
	 */
	draw(
		x: number,
		y: number,
		w: number,
		h: number,
		time: number,
		fade: number,
		glow: SkyGlow | null = null
	): void {
		if (!graphics.fog) return;
		const { uniforms, colors } = this;
		const { gl, width } = this.stage;
		gl.useProgram(this.program);
		gl.uniform3fv(uniforms.uCloud, glowOf(colors.cloud));
		gl.uniform3fv(uniforms.uAccent, glowOf(colors.accent));
		gl.bindVertexArray(null);
		gl.bindTexture(gl.TEXTURE_2D, this.texture);
		gl.uniform2f(uniforms.uView, w, h);
		gl.uniform1f(uniforms.uPixel, w / width);
		gl.uniform2f(uniforms.uPlace, (x * DEPTH - w / 2) / SPREAD, (y * DEPTH - h / 2) / SPREAD);
		gl.uniform2f(uniforms.uDrift, (time / 420) % 1, (time / 660) % 1);
		gl.uniform1f(uniforms.uStrength, (this.strength * fade * graphics.fog) / 100);
		const bright = glow ? GLOW * fade * Math.min(glow.strength, 1.5) : 0;
		gl.uniform2f(uniforms.uGlowAt, glow?.x ?? 0, glow?.y ?? 0);
		gl.uniform4f(
			uniforms.uGlow,
			...(glowOf(glow?.color ?? [0, 0, 0]).map((part) => part * bright) as LinearColor),
			1 / (glow?.reach ?? 1)
		);
		gl.drawArrays(gl.TRIANGLES, 0, 3);
	}

	dispose(): void {
		this.stage.gl.deleteTexture(this.texture);
	}
}
