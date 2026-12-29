import type { LinearColor } from '$lib/types/orbitalVelocity';
import { compileProgram } from '../compileProgram';
import { TONE_GLSL, type EffectView } from './shared';
import type { Trail } from './trail';

export type TrailColor = LinearColor | ((born: number) => LinearColor);

/** Floats per vertex: place, across, light, core, opacity, color. */
const LAYOUT = [2, 1, 3, 3];
const FLOATS = 9;
const START_VERTICES = 4096;
/** How far past its half width a ribbon is drawn, where its soft edge has faded out. */
const EDGE = 1.35;

const VERTEX = `#version 300 es
layout(location = 0) in vec2 aPlace;
layout(location = 1) in float aAcross;
layout(location = 2) in vec3 aLight;
layout(location = 3) in vec3 aColor;
uniform vec4 uView;
out float vAcross;
out vec3 vLight;
out vec3 vColor;
void main() {
	vAcross = aAcross;
	vLight = aLight;
	vColor = aColor;
	gl_Position = vec4((aPlace - uView.xy) * uView.zw, 0.0, 1.0);
}`;

const FRAGMENT = `#version 300 es
precision highp float;
in float vAcross;
in vec3 vLight;
in vec3 vColor;
out vec4 color;
${TONE_GLSL}
void main() {
	float across = vAcross * vAcross;
	color = tone(vColor, vLight.x * exp(-across * 2.5), vLight.y * exp(-across * 9.0), vLight.z);
}`;

/** Draws every trail of a frame in one call. */
export class Ribbons {
	private vertices = new Float32Array(START_VERTICES * FLOATS);
	private used = 0;
	private program: WebGLProgram;
	private view: WebGLUniformLocation | null;
	private array: WebGLVertexArrayObject;
	private buffer: WebGLBuffer;
	private allocated = 0;
	private point = new Float64Array(6);
	private next = new Float64Array(6);

	constructor(private gl: WebGL2RenderingContext) {
		this.program = compileProgram(gl, VERTEX, FRAGMENT);
		this.view = gl.getUniformLocation(this.program, 'uView');
		this.array = gl.createVertexArray();
		this.buffer = gl.createBuffer();
		gl.bindVertexArray(this.array);
		gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
		let offset = 0;
		LAYOUT.forEach((size, location) => {
			gl.enableVertexAttribArray(location);
			gl.vertexAttribPointer(location, size, gl.FLOAT, false, FLOATS * 4, offset * 4);
			offset += size;
		});
	}

	get empty(): boolean {
		return !this.used;
	}

	/** Adds a trail to this frame, drawn around (`x`, `y`) and `width` pixels to each side, times `size`. */
	add(
		trail: Trail,
		now: number,
		x: number,
		y: number,
		width: number,
		paint: TrailColor,
		size: number
	): void {
		const { count, style } = trail;
		if (count < 2) return;
		// Two vertices per point, and one more at each end to step over to the next trail.
		const needed = this.used + (count * 2 + 2) * FLOATS;
		if (needed > this.vertices.length) {
			const larger = new Float32Array(Math.max(needed, this.vertices.length * 2));
			larger.set(this.vertices);
			this.vertices = larger;
		}
		const { point, next } = this;
		const [near, far] = style.width;
		let [beforeX, beforeY] = [0, 0];
		trail.read(count - 1, now, point);
		for (let i = count - 1; i >= 0; i--) {
			if (i) trail.read(i - 1, now, next);
			let alongX = (i ? next[0] : point[0]) - (i < count - 1 ? beforeX : point[0]);
			let alongY = (i ? next[1] : point[1]) - (i < count - 1 ? beforeY : point[1]);
			let length = Math.hypot(alongX, alongY);
			// Too close together to tell a direction, so it goes by the way it's drifting.
			if (length < 0.5) {
				[alongX, alongY] = [point[4], point[5]];
				length = Math.hypot(alongX, alongY) || 1;
			}
			const [, , age, strength] = point;
			const half = (width * size * (near + (far - near) * age) * EDGE) / length;
			const [sideX, sideY] = [-alongY * half, alongX * half];
			const light = strength * style.brightness * (1 - age) ** style.falloff;
			const core = light * style.heat * (1 - age) ** (style.falloff * 0.9);
			const [px, py] = [x + point[0] * size, y + point[1] * size];
			const color = typeof paint === 'function' ? paint(now - age * style.life * 1000) : paint;
			if (i === count - 1)
				this.vertex(px + sideX, py + sideY, EDGE, light, core, style.opacity, color);
			this.vertex(px + sideX, py + sideY, EDGE, light, core, style.opacity, color);
			this.vertex(px - sideX, py - sideY, -EDGE, light, core, style.opacity, color);
			if (i === 0) this.vertex(px - sideX, py - sideY, -EDGE, light, core, style.opacity, color);
			[beforeX, beforeY] = point;
			point.set(next);
		}
	}

	private vertex(
		x: number,
		y: number,
		across: number,
		light: number,
		core: number,
		opacity: number,
		color: LinearColor
	): void {
		const { vertices, used } = this;
		vertices[used] = x;
		vertices[used + 1] = y;
		vertices[used + 2] = across;
		vertices[used + 3] = light;
		vertices[used + 4] = core;
		vertices[used + 5] = opacity;
		vertices[used + 6] = color[0];
		vertices[used + 7] = color[1];
		vertices[used + 8] = color[2];
		this.used += FLOATS;
	}

	/** Forgets the trails added to this frame. */
	clear(): void {
		this.used = 0;
	}

	/** Draws what was added and starts over. */
	draw(view: EffectView): void {
		const { gl, vertices } = this;
		if (!this.used) return;
		gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
		if (this.allocated < vertices.length) {
			gl.bufferData(gl.ARRAY_BUFFER, vertices.byteLength, gl.DYNAMIC_DRAW);
			this.allocated = vertices.length;
		}
		gl.bufferSubData(gl.ARRAY_BUFFER, 0, vertices, 0, this.used);
		gl.useProgram(this.program);
		gl.uniform4fv(this.view, view);
		gl.bindVertexArray(this.array);
		gl.drawArrays(gl.TRIANGLE_STRIP, 0, this.used / FLOATS);
		this.used = 0;
	}
}
