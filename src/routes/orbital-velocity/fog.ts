import type { LinearColor, SystemSky } from '$lib/types/orbitalVelocity';
import { compileInBackground } from './compileProgram';
import { graphics } from './graphics';
import { seededRandom } from '$lib/orbitalVelocity/random';
import type { Stage } from './stage';

const NOISE_SIZE = 256;
/** Pixels until the fog repeats, and how much it moves with the ship next to the system itself. */
const SPREAD = 2600;
const DEPTH = 0.1;
/** How much of the background the thickest fog covers, at a strength of 1. */
const THICKEST = 0.3;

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
	float density = smoothstep(0.38, 0.85, bend * 0.55 + gas * 0.45);
	vec3 tint = mix(uCloud, uAccent, smoothstep(0.35, 0.65, gas));
	float alpha = density * uStrength;
	// Hides the bands that such faint gradients get in 8 bits.
	float grain = (hash(gl_FragCoord.xy) - 0.5) / 255.0;
	color = vec4(clamp(tint * alpha + grain, 0.0, alpha), alpha);
}`;

const VERTEX = `#version 300 es
void main() {
	gl_Position = vec4(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0, 0.0, 1.0);
}`;

const UNIFORMS = ['uView', 'uPlace', 'uDrift', 'uPixel', 'uStrength', 'uCloud', 'uAccent'] as const;

/** Soft noise that repeats without a seam, stretched to use the whole range. */
function makeNoise(seed: number): Uint8Array {
	const random = seededRandom(seed);
	const sums = new Float32Array(NOISE_SIZE * NOISE_SIZE);
	for (let cells = 4, weight = 1; cells <= 32; cells *= 2, weight *= 0.45) {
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
				sums[row * NOISE_SIZE + column] += weight * (top + (along(y.high) - top) * y.part);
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
function glowOf(color: LinearColor): number[] {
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

	/** Draws over what's on the stage, for a view `w` by `h` CSS pixels around (`x`, `y`). Time is in seconds. */
	draw(x: number, y: number, w: number, h: number, time: number, fade: number): void {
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
		gl.drawArrays(gl.TRIANGLES, 0, 3);
	}

	dispose(): void {
		this.stage.gl.deleteTexture(this.texture);
	}
}
