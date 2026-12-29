import type { LinearColor, ParticleStyle } from '$lib/types/orbitalVelocity';
import { compileProgram } from '../compileProgram';
import { between } from '$lib/orbitalVelocity/random';
import { TONE_GLSL, type EffectView } from './shared';

/** The most there can be at once. Past this, new ones replace the oldest. */
export const MAX_PARTICLES = 16384;
/** Place and velocity, birth, life, drag and opacity, color and heat, then sizes, brightness and twinkle. */
const LAYOUT = [4, 4, 4, 4];
const FLOATS = LAYOUT.reduce((sum, size) => sum + size, 0);

const VERTEX = `#version 300 es
layout(location = 0) in vec4 aMotion;
layout(location = 1) in vec4 aTime;
layout(location = 2) in vec4 aColor;
layout(location = 3) in vec4 aSize;
uniform vec4 uView;
uniform float uNow;
out vec2 vPoint;
out float vLeft;
out vec4 vColor;
out vec2 vLook;
void main() {
	float seconds = uNow - aTime.x;
	float age = seconds / aTime.y;
	if (age < 0.0 || age >= 1.0) {
		gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
		return;
	}
	vPoint = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.0 - 1.0;
	vLeft = 1.0 - age;
	vColor = aColor;
	float glint = 0.5 + 0.5 * sin(seconds * aSize.w + aMotion.z * 1.7 + aMotion.w * 0.9);
	vLook = vec2(aTime.w, aSize.z * (aSize.w > 0.0 ? 0.3 + 2.4 * pow(glint, 5.0) : 1.0));
	float gone = aTime.z > 0.0 ? (1.0 - exp(-aTime.z * seconds)) / aTime.z : seconds;
	vec2 place = aMotion.xy + aMotion.zw * gone + vPoint * mix(aSize.x, aSize.y, age);
	gl_Position = vec4((place - uView.xy) * uView.zw, 0.0, 1.0);
}`;

const FRAGMENT = `#version 300 es
precision highp float;
in vec2 vPoint;
in float vLeft;
in vec4 vColor;
in vec2 vLook;
out vec4 color;
${TONE_GLSL}
void main() {
	float near = max(1.0 - length(vPoint), 0.0);
	float light = near * min(vLeft * 1.6, 1.0) * vLook.y;
	color = tone(vColor.rgb, light, light * near * vLeft * vColor.a, vLook.x);
}`;

export interface Burst {
	x: number;
	y: number;
	/** What the particles are thrown from, whose motion they keep. */
	vx?: number;
	vy?: number;
	/** Radians, clockwise from up. */
	heading?: number;
	color: LinearColor;
	count: number;
	/** Multiplies the speeds and sizes of the style. */
	speed?: number;
	size?: number;
	/** Spreads them over this many seconds that just went by, for a steady stream. */
	over?: number;
}

/**
 * Particles in a ring of slots. Each is written once, when it's born, and the graphics card works
 * out where it is from then on, so thousands in flight cost next to nothing in script.
 */
export class Particles {
	private data = new Float32Array(MAX_PARTICLES * FLOATS);
	private expiry = new Float64Array(MAX_PARTICLES);
	/** Both only go up. The slot is the remainder. */
	private oldest = 0;
	private newest = 0;
	private uploaded = 0;
	private program: WebGLProgram;
	private uniforms: { view: WebGLUniformLocation | null; now: WebGLUniformLocation | null };
	private array: WebGLVertexArrayObject;
	private buffer: WebGLBuffer;
	/** Times are kept from here, as a 32-bit float gets coarse for large ones. */
	private epoch = performance.now();

	constructor(private gl: WebGL2RenderingContext) {
		this.program = compileProgram(gl, VERTEX, FRAGMENT);
		this.uniforms = {
			view: gl.getUniformLocation(this.program, 'uView'),
			now: gl.getUniformLocation(this.program, 'uNow')
		};
		this.array = gl.createVertexArray();
		this.buffer = gl.createBuffer();
		gl.bindVertexArray(this.array);
		gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
		gl.bufferData(gl.ARRAY_BUFFER, this.data.byteLength, gl.DYNAMIC_DRAW);
		LAYOUT.forEach((_, location) => {
			gl.enableVertexAttribArray(location);
			gl.vertexAttribDivisor(location, 1);
		});
	}

	get alive(): number {
		return this.newest - this.oldest;
	}

	add(style: ParticleStyle, now: number, burst: Burst): void {
		const { data, expiry } = this;
		const { x, y, vx = 0, vy = 0, heading = 0, color, speed = 1, size = 1, over = 0 } = burst;
		for (let i = 0; i < Math.min(burst.count, MAX_PARTICLES); i++) {
			const slot = this.newest % MAX_PARTICLES;
			const at = slot * FLOATS;
			const angle = heading + (Math.random() * 2 - 1) * style.spread;
			const away = between(Math.random, style.speed) * speed;
			const life = between(Math.random, style.life);
			const born = now - Math.random() * over * 1000;
			data[at] = x - (vx * (now - born)) / 1000;
			data[at + 1] = y - (vy * (now - born)) / 1000;
			data[at + 2] = vx + Math.sin(angle) * away;
			data[at + 3] = vy - Math.cos(angle) * away;
			data[at + 4] = (born - this.epoch) / 1000;
			data[at + 5] = life;
			data[at + 6] = style.drag;
			data[at + 7] = style.opacity;
			data[at + 8] = color[0];
			data[at + 9] = color[1];
			data[at + 10] = color[2];
			data[at + 11] = style.heat;
			data[at + 12] = style.size[0] * size;
			data[at + 13] = style.size[1] * size;
			data[at + 14] = style.brightness;
			data[at + 15] = (style.twinkle ?? 0) * (0.6 + Math.random() * 0.8);
			expiry[slot] = born + life * 1000;
			this.newest++;
		}
		this.oldest = Math.max(this.oldest, this.newest - MAX_PARTICLES);
	}

	clear(): void {
		this.oldest = this.newest;
	}

	/** Skips past those that are gone. One that lasts longer keeps the ones after it until it's gone too. */
	expire(now: number): void {
		while (this.oldest < this.newest && this.expiry[this.oldest % MAX_PARTICLES] <= now)
			this.oldest++;
	}

	draw(view: EffectView, now: number): void {
		const { gl } = this;
		if (!this.alive) return;
		gl.useProgram(this.program);
		gl.uniform4fv(this.uniforms.view, view);
		gl.uniform1f(this.uniforms.now, (now - this.epoch) / 1000);
		gl.bindVertexArray(this.array);
		gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
		this.inSlots(Math.max(this.uploaded, this.oldest), (slot, count) =>
			gl.bufferSubData(gl.ARRAY_BUFFER, slot * FLOATS * 4, this.data, slot * FLOATS, count * FLOATS)
		);
		this.uploaded = this.newest;
		this.inSlots(this.oldest, (slot, count) => {
			let offset = slot * FLOATS * 4;
			LAYOUT.forEach((size, location) => {
				gl.vertexAttribPointer(location, size, gl.FLOAT, false, FLOATS * 4, offset);
				offset += size * 4;
			});
			gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, count);
		});
	}

	/** Runs over the slots from `from` up to the newest, in two parts where they wrap around. */
	private inSlots(from: number, run: (slot: number, count: number) => void): void {
		const count = this.newest - from;
		if (!count) return;
		const slot = from % MAX_PARTICLES;
		const first = Math.min(count, MAX_PARTICLES - slot);
		run(slot, first);
		if (count > first) run(0, count - first);
	}
}
