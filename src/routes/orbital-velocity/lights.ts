import type { LinearColor } from '$lib/types/orbitalVelocity';
import { compileProgram } from './compileProgram';
import type { Stage } from './stage';

/** Both ends, then half the width, shape and strength, then the color. */
const LAYOUT = [4, 3, 3];
const FLOATS = 10;

/**
 * A line with round ends, a soft round glow, a tongue that narrows to nothing, a haze that fades out
 * along a line, a line with soft edges, or a thin ring of the size a glow would be.
 */
const SHAPES = { line: 0, glow: 1, tongue: 2, haze: 3, soft: 4, ring: 5 };
/** Added to a shape's number for one that's solid, covering what's behind it rather than adding to it. */
const SOLID = 10;

const VERTEX = `#version 300 es
layout(location = 0) in vec4 aEnds;
layout(location = 1) in vec3 aLook;
layout(location = 2) in vec3 aColor;
uniform vec2 uView;
/** Along the line and across it, in pixels. */
out vec2 vAt;
flat out float vLength;
flat out vec3 vLook;
flat out vec3 vColor;
void main() {
	vec2 corner = vec2(gl_VertexID & 1, gl_VertexID >> 1);
	vec2 run = aEnds.zw - aEnds.xy;
	vLength = length(run);
	vec2 along = vLength > 0.0 ? run / vLength : vec2(1.0, 0.0);
	float room = aLook.x + 1.0;
	vAt = vec2(mix(-room, vLength + room, corner.x), (corner.y * 2.0 - 1.0) * room);
	vec2 at = aEnds.xy + along * vAt.x + vec2(-along.y, along.x) * vAt.y;
	vLook = aLook;
	vColor = aColor;
	gl_Position = vec4((at / uView * 2.0 - 1.0) * vec2(1.0, -1.0), 0.0, 1.0);
}`;

const FRAGMENT = `#version 300 es
precision highp float;
in vec2 vAt;
flat in float vLength;
flat in vec3 vLook;
flat in vec3 vColor;
out vec4 color;
void main() {
	float wide = vLook.x;
	bool solid = vLook.y > 9.5;
	float shape = solid ? vLook.y - 10.0 : vLook.y;
	float off = length(vec2(vAt.x - clamp(vAt.x, 0.0, vLength), vAt.y));
	float light;
	if (shape < 0.5) light = clamp(wide - off + 0.5, 0.0, 1.0);
	else if (shape < 1.5) light = pow(max(1.0 - off / wide, 0.0), 2.2);
	else if (shape > 4.5) {
		float edge = (off / wide - 0.86) / 0.1;
		light = exp(-edge * edge);
	} else if (shape > 3.5) {
		float across = min(off / wide, 1.0);
		light = exp(-across * across * 4.5) * (1.0 - across * across);
	} else if (shape > 2.5) {
		float share = clamp(vAt.x / max(vLength, 1.0), 0.0, 1.0);
		float across = vAt.y / wide;
		light = exp(-across * across * 3.0) * pow(1.0 - share, 2.0) * step(0.0, vAt.x);
	} else {
		float share = clamp(vAt.x / max(vLength, 1.0), 0.0, 1.0);
		float here = wide * (1.0 - share) * (1.0 - 0.25 * share);
		light = clamp(here - abs(vAt.y) + 0.5, 0.0, 1.0) * step(0.0, vAt.x) * pow(1.0 - share, 0.8);
	}
	color = vec4(vColor * light * vLook.z, solid ? light : 0.0);
}`;

/**
 * Simple shapes made of light, which add to whatever is behind them, or `solid` ones that cover it.
 * They're kept until `draw`, and drawn in the order they were added.
 */
export class Lights {
	private data = new Float32Array(FLOATS * 64);
	private count = 0;
	private program: WebGLProgram;
	private view: WebGLUniformLocation | null;
	private array: WebGLVertexArrayObject;
	private buffer: WebGLBuffer;

	constructor(private stage: Stage) {
		const { gl } = stage;
		this.program = compileProgram(gl, VERTEX, FRAGMENT);
		this.view = gl.getUniformLocation(this.program, 'uView');
		this.array = gl.createVertexArray();
		this.buffer = gl.createBuffer();
		gl.bindVertexArray(this.array);
		gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
		let offset = 0;
		LAYOUT.forEach((size, location) => {
			gl.enableVertexAttribArray(location);
			gl.vertexAttribPointer(location, size, gl.FLOAT, false, FLOATS * 4, offset);
			gl.vertexAttribDivisor(location, 1);
			offset += size * 4;
		});
		gl.bindVertexArray(null);
	}

	/** Adds a shape from one place to another, `half` its width to each side. `color` is as shown on screen. */
	add(
		shape: keyof typeof SHAPES,
		x0: number,
		y0: number,
		x1: number,
		y1: number,
		half: number,
		[r, g, b]: LinearColor,
		strength: number,
		solid = false
	): void {
		if (strength <= 0) return;
		const segment = this.stage.effectLine(x0, y0, x1, y1);
		if (!segment) return;
		const [ax, ay, bx, by, scale] = segment;
		const at = this.count * FLOATS;
		if (at === this.data.length) {
			const larger = new Float32Array(this.data.length * 2);
			larger.set(this.data);
			this.data = larger;
		}
		const width =
			this.stage.perspectiveEffects && half > 0 ? Math.max(0.65, half * scale) : half * scale;
		this.data.set(
			[ax, ay, bx, by, width, SHAPES[shape] + (solid ? SOLID : 0), strength, r, g, b],
			at
		);
		this.count++;
	}

	glow(x: number, y: number, radius: number, color: LinearColor, strength: number): void {
		this.add('glow', x, y, x, y, radius, color, strength);
	}

	/** A thin circle of light, as a blast wave. */
	ring(x: number, y: number, radius: number, color: LinearColor, strength: number): void {
		this.add('ring', x, y, x, y, radius, color, strength);
	}

	draw(): void {
		if (!this.count) return;
		const { stage } = this;
		const { gl } = stage;
		stage.startFull();
		gl.useProgram(this.program);
		gl.uniform2f(this.view, stage.width, stage.height);
		gl.bindVertexArray(this.array);
		gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
		const used = this.data.subarray(0, this.count * FLOATS);
		gl.bufferData(gl.ARRAY_BUFFER, used, gl.STREAM_DRAW);
		gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.count);
		this.count = 0;
	}
}
