import type { LinearColor } from '$lib/types/orbitalVelocity';
import { afterPaint } from '$lib/client/afterPaint';
import { compileInBackground } from './compileProgram';
import type { Stage } from './stage';

/** Place, size and kind, then four numbers that depend on the kind, the color, and a direction. */
const LAYOUT = [4, 4, 3, 3];
const FLOATS = 14;
const KINDS = { ball: 0, ring: 1 };

const VERTEX = `#version 300 es
layout(location = 0) in vec4 aPlace;
layout(location = 1) in vec4 aLife;
layout(location = 2) in vec3 aColor;
layout(location = 3) in vec3 aAxis;
uniform vec2 uView;
/** From -1 to 1 across what's drawn. */
out vec2 vPoint;
flat out vec4 vLife;
flat out vec3 vColor;
flat out vec3 vAxis;
flat out float vKind;
void main() {
	vPoint = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.0 - 1.0;
	vLife = aLife;
	vColor = aColor;
	vAxis = aAxis;
	vKind = aPlace.w;
	vec2 at = aPlace.xy + vPoint * aPlace.z;
	gl_Position = vec4((at / uView * 2.0 - 1.0) * vec2(1.0, -1.0), 0.0, 1.0);
}`;

const FRAGMENT = `#version 300 es
precision highp float;
in vec2 vPoint;
flat in vec4 vLife;
flat in vec3 vColor;
flat in vec3 vAxis;
flat in float vKind;
out vec4 color;

float hash(vec3 p) {
	p = fract(p * vec3(0.1031, 0.11369, 0.13787));
	p += dot(p, p.yxz + 19.19);
	return fract((p.x + p.y) * p.z);
}

float noise(vec3 p) {
	vec3 i = floor(p);
	vec3 f = fract(p);
	f = f * f * (3.0 - 2.0 * f);
	vec4 near = vec4(hash(i), hash(i + vec3(1, 0, 0)), hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)));
	i.z += 1.0;
	vec4 far = vec4(hash(i), hash(i + vec3(1, 0, 0)), hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)));
	vec4 m = mix(near, far, f.z);
	return mix(mix(m.x, m.y, f.x), mix(m.z, m.w, f.x), f.y);
}

float billow(vec3 p) {
	return noise(p) * 0.55 + noise(p * 2.03 + 11.3) * 0.3 + noise(p * 4.1 + 5.7) * 0.15;
}

/**
 * A wave going out in a flat disc that leans any way, so it shows as an ellipse. vLife is how far
 * out it has come, its own number, its strength and its thickness.
 */
vec4 ring() {
	// Where this pixel's line of sight meets the disc.
	float depth = -dot(vAxis.xy, vPoint) / vAxis.z;
	vec3 at = vec3(vPoint, depth);
	float far = length(at);
	float off = (far - vLife.x) / vLife.w;
	float wave = exp(-off * off);
	float wake = far < vLife.x ? exp((far - vLife.x) / (vLife.w * 5.0)) * 0.3 : 0.0;
	float uneven = 0.5 + noise(at / max(far, 0.001) * 3.2 + vLife.y * 17.0);
	float nearer = 1.0 + 0.45 * depth / max(far, 0.001);
	float inside = smoothstep(1.0, 0.92, length(vPoint));
	float light = (wave + wake) * uneven * nearer * vLife.z * inside;
	return vec4(mix(vColor, vec3(1.0), min(wave * vLife.z * 0.55, 1.0)) * light, 0.0);
}

/**
 * A ball of fire that boils as it swells, cools from the outside in and leaves smoke. vLife is its
 * age from 0 to 1, its own number, its strength, and how much of it is fire rather than plain light.
 */
vec4 ball() {
	float age = vLife.x;
	float fire = vLife.w;
	float size = mix(0.26, 0.86, 1.0 - pow(1.0 - age, 3.0));
	vec2 across = vPoint / size;
	float away = length(across);
	if (away > 1.5) return vec4(0.0);
	// The pattern lies on a ball, not on a disc, so it curves away at the edge.
	float front = sqrt(max(1.0 - away * away, 0.0));
	vec3 at = vec3(across, front);
	vec3 own = vec3(vLife.y * 37.1, vLife.y * 91.7, vLife.y * 53.3);
	float churn = age * 1.5;
	float lump = billow(at * 1.7 + own + vec3(0.0, 0.0, churn));
	float fine = billow(at * 4.2 + own.yzx - vec3(churn * 1.6, 0.0, 0.0));
	float far = away / (0.7 + 0.52 * lump + 0.12 * fine);
	float body = smoothstep(1.0, 0.6, far);
	float heat = (1.0 - far * 0.55) * 1.5 + (fine - 0.5) * 1.3 - age * mix(2.3, 1.55, fire);
	vec3 flame = mix(vec3(0.62, 0.06, 0.0), vec3(1.0, 0.42, 0.07), smoothstep(0.05, 0.45, heat));
	flame = mix(flame, vec3(1.0, 0.84, 0.44), smoothstep(0.4, 0.8, heat));
	flame = mix(flame, mix(flame, vColor, 0.6), fire * 0.5 * smoothstep(0.2, 0.6, heat));
	vec3 plain = mix(vColor * 0.55, vColor, smoothstep(0.0, 0.6, heat));
	vec3 hot = mix(mix(plain, flame, fire), vec3(1.0), smoothstep(0.8, 1.15, heat));
	float lit = smoothstep(-0.1, 0.4, heat) * body * smoothstep(1.0, 0.8, age) * vLife.z;
	float smoke = body * smoothstep(0.4, 0.0, heat) * fire * 0.8;
	smoke *= smoothstep(0.0, 0.12, age) * smoothstep(1.0, 0.5, age) * min(vLife.z, 1.0);
	vec3 soot = vec3(0.1, 0.088, 0.08) * (0.5 + 0.9 * lump) * (0.55 + 0.45 * front);
	return vec4(hot * lit * (0.8 + 0.2 * front) + soot * smoke, smoke);
}

void main() {
	color = vKind > 0.5 ? ring() : ball();
}`;

/**
 * What an explosion is made of besides plain light: balls of fire and waves that go out in a disc.
 * Like `Lights` they're kept until `draw`, and then all go to the graphics card at once.
 */
export class Blasts {
	private data = new Float32Array(FLOATS * 32);
	private count = 0;
	private program: WebGLProgram | null = null;
	private view: WebGLUniformLocation | null = null;
	private array: WebGLVertexArrayObject | null = null;
	private buffer: WebGLBuffer | null = null;
	private started = false;

	constructor(private stage: Stage) {}

	get ready(): boolean {
		return !!this.program;
	}

	/** Gets the shader going, which nothing is drawn without. */
	async start(): Promise<void> {
		if (this.started) return;
		this.started = true;
		await afterPaint();
		const { gl } = this.stage;
		const program = await compileInBackground(gl, VERTEX, FRAGMENT);
		this.view = gl.getUniformLocation(program, 'uView');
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
		this.program = program;
	}

	private add(
		kind: keyof typeof KINDS,
		x: number,
		y: number,
		radius: number,
		life: [number, number, number, number],
		color: LinearColor,
		axis: LinearColor
	): void {
		if (!this.program || life[2] <= 0) return;
		const { stage } = this;
		const { scale, origin } = stage;
		const [px, py, reach] = [x * scale + origin[0], y * scale + origin[1], radius * scale];
		if (px < -reach || py < -reach || px > stage.width + reach || py > stage.height + reach) return;
		const at = this.count * FLOATS;
		if (at === this.data.length) {
			const larger = new Float32Array(this.data.length * 2);
			larger.set(this.data);
			this.data = larger;
		}
		this.data.set([px, py, reach, KINDS[kind], ...life, ...color, ...axis], at);
		this.count++;
	}

	/**
	 * A ball of fire that fills most of `radius` by the end of its life. `age` goes from 0 to 1 and
	 * `seed` is its own number. `fire` is 1 for flame and smoke, 0 for a ball of light in its color.
	 */
	ball(
		x: number,
		y: number,
		radius: number,
		color: LinearColor,
		age: number,
		seed: number,
		strength: number,
		fire: number
	): void {
		if (age < 0 || age >= 1) return;
		this.add('ball', x, y, radius, [age, seed, strength, fire], color, [0, 0, 1]);
	}

	/**
	 * A wave in a disc that faces along `facing`, which has z toward the viewer. `front` is how far
	 * out it has come and `thick` how thick it is, as shares of `radius`.
	 */
	ring(
		x: number,
		y: number,
		radius: number,
		color: LinearColor,
		front: number,
		seed: number,
		strength: number,
		thick: number,
		[fx, fy, fz]: LinearColor
	): void {
		// Never quite edge on, where it would be a line with no end.
		const z = Math.max(0.3, Math.abs(fz));
		const length = Math.hypot(fx, fy, z);
		const axis: LinearColor = [fx / length, fy / length, z / length];
		this.add('ring', x, y, radius, [Math.min(front, 1), seed, strength, thick], color, axis);
	}

	draw(): void {
		if (!this.count || !this.program) return;
		const { stage } = this;
		const { gl } = stage;
		stage.startFull();
		gl.useProgram(this.program);
		gl.uniform2f(this.view, stage.width, stage.height);
		gl.bindVertexArray(this.array);
		gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
		gl.bufferData(gl.ARRAY_BUFFER, this.data.subarray(0, this.count * FLOATS), gl.STREAM_DRAW);
		gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.count);
		this.count = 0;
	}
}
