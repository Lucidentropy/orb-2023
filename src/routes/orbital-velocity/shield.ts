import type { LinearColor } from '$lib/types/orbitalVelocity';
import { compileProgram } from './compileProgram';
import { SHIP_FLOATS } from './modelMesh';

const SLICES = 24;
const AROUND = 28;
/** How far the shield is from the hull, in model units. */
const ROOM = 0.06;
/** The most hits that show at once. */
export const MOST_HITS = 4;
/** Seconds that a hit can be seen. */
const HIT_SECONDS = 0.7;
const COLOR: LinearColor = [0.16, 0.48, 1];

const VERTEX = `#version 300 es
layout(location = 0) in vec3 aPosition;
layout(location = 1) in vec3 aNormal;
uniform mat3 uRotation;
uniform float uReach;
out vec3 vPlace;
out vec3 vNormal;
void main() {
	vPlace = aPosition;
	vNormal = uRotation * aNormal;
	vec3 at = uRotation * aPosition;
	gl_Position = vec4(at.xy / uReach, 0.0, 1.0);
}`;

const FRAGMENT = `#version 300 es
precision highp float;
in vec3 vPlace;
in vec3 vNormal;
uniform vec3 uColor;
/** Where each hit is, and how long ago from 0 to 1. */
uniform vec4 uHits[${MOST_HITS}];
uniform float uStrengths[${MOST_HITS}];
out vec4 color;
void main() {
	vec3 normal = normalize(vNormal);
	if (normal.z < 0.0) discard;
	float light = 0.0;
	for (int i = 0; i < ${MOST_HITS}; i++) {
		float age = uHits[i].w;
		float far = length(vPlace - uHits[i].xyz);
		float spot = exp(-far * far * 14.0);
		float wave = exp(-pow((far - age * 1.5) * 7.0, 2.0)) * 0.55;
		light += uStrengths[i] * (1.0 - age) * (1.0 - age) * (spot + wave + 0.06);
	}
	float rim = pow(1.0 - normal.z, 2.0);
	light *= 0.4 + 1.5 * rim;
	vec3 shown = min(pow(uColor * light * 2.2 + light * light * 0.25, vec3(0.8)), 1.0);
	color = vec4(shown, max(shown.r, max(shown.g, shown.b)) * 0.3);
}`;

export interface ShieldHit {
	/** Where it landed, in model units: to the right, and toward the nose. */
	x: number;
	y: number;
	/** 0 to 1. */
	strength: number;
	at: number;
}

/** A smooth shell around a ship that follows its outline. */
export interface ShieldShell {
	vertices: WebGLVertexArrayObject;
	buffer: WebGLBuffer;
	count: number;
	/** Half its width along the ship, from the tail on. */
	widths: number[];
	/** Where its tail and nose are. */
	ends: [number, number];
	/** The furthest it gets from the ship's middle. */
	reach: number;
}

/** Half the width, the top and the bottom of a mesh in each of its slices. */
function outline(mesh: Float32Array, [tail, nose]: [number, number]) {
	const slices = Array.from({ length: SLICES + 1 }, () => ({ wide: 0, top: 0, bottom: 0 }));
	const step = (nose - tail) / SLICES;
	const corner = (i: number) => [mesh[i], mesh[i + 1], mesh[i + 2]];
	for (let i = 0; i < mesh.length; i += SHIP_FLOATS * 3) {
		const corners = [0, 1, 2].map((k) => corner(i + k * SHIP_FLOATS));
		corners.forEach((a, k) => {
			const b = corners[(k + 1) % 3];
			const [low, high] = [Math.min(a[1], b[1]), Math.max(a[1], b[1])];
			const from = Math.max(0, Math.floor((low - tail) / step));
			const to = Math.min(SLICES, Math.ceil((high - tail) / step));
			for (let s = from; s <= to; s++) {
				const y = Math.min(high, Math.max(low, tail + s * step));
				const t = high > low ? (y - a[1]) / (b[1] - a[1]) : 0;
				const slice = slices[s];
				slice.wide = Math.max(slice.wide, Math.abs(a[0] + (b[0] - a[0]) * t));
				const z = a[2] + (b[2] - a[2]) * t;
				slice.top = Math.max(slice.top, z);
				slice.bottom = Math.min(slice.bottom, z);
			}
		});
	}
	return slices;
}

/** Evens out bumps without cutting into them much. */
function smooth(values: number[]): number[] {
	const at = (i: number) => values[Math.min(values.length - 1, Math.max(0, i))];
	const wide = values.map((_, i) => Math.max(at(i - 1), at(i), at(i + 1)));
	const from = (i: number) => wide[Math.min(wide.length - 1, Math.max(0, i))];
	return wide.map(
		(_, i) => (from(i - 2) + 2 * from(i - 1) + 3 * from(i) + 2 * from(i + 1) + from(i + 2)) / 9
	);
}

/** Draws the light on ships' shields where something hit them. */
export class Shields {
	private program: WebGLProgram;
	private at: Record<string, WebGLUniformLocation | null>;

	constructor(private gl: WebGL2RenderingContext) {
		this.program = compileProgram(gl, VERTEX, FRAGMENT);
		this.at = Object.fromEntries(
			['uRotation', 'uReach', 'uColor', 'uHits', 'uStrengths'].map((name) => [
				name,
				gl.getUniformLocation(this.program, name)
			])
		);
	}

	build(mesh: Float32Array): ShieldShell {
		let [tail, nose] = [0, 0];
		for (let i = 0; i < mesh.length; i += SHIP_FLOATS) {
			tail = Math.min(tail, mesh[i + 1]);
			nose = Math.max(nose, mesh[i + 1]);
		}
		const ends: [number, number] = [tail, nose];
		const slices = outline(mesh, ends);
		const widths = smooth(slices.map(({ wide }) => wide * 1.06 + ROOM));
		const tops = smooth(slices.map(({ top }) => top * 1.1 + ROOM));
		const bottoms = smooth(slices.map(({ bottom }) => bottom * 1.1 - ROOM));
		const place = (slice: number, turn: number): number[] => {
			const t = (slice / SLICES) * 2 - 1;
			const round = Math.sqrt(1 - Math.abs(t) ** 7);
			const angle = (turn / AROUND) * Math.PI * 2;
			const tall = Math.sin(angle) > 0 ? tops[slice] : -bottoms[slice];
			return [
				Math.cos(angle) * widths[slice] * round,
				(tail + nose) / 2 + t * ((nose - tail) / 2 + ROOM),
				Math.sin(angle) * tall * round
			];
		};
		const normal = (slice: number, turn: number): number[] => {
			const s = Math.min(SLICES - 1, Math.max(1, slice));
			const [a, b] = [place(s - 1, turn), place(s + 1, turn)];
			const [c, d] = [place(s, turn - 1), place(s, turn + 1)];
			const [along, across] = [b.map((v, i) => v - a[i]), d.map((v, i) => v - c[i])];
			const out = [
				across[1] * along[2] - across[2] * along[1],
				across[2] * along[0] - across[0] * along[2],
				across[0] * along[1] - across[1] * along[0]
			];
			const middle = place(s, turn);
			const facing = out[0] * middle[0] + out[2] * middle[2] < 0 ? -1 : 1;
			const length = Math.hypot(...out) * facing || 1;
			return out.map((v) => v / length);
		};
		const data: number[] = [];
		let reach = 0;
		for (let slice = 0; slice < SLICES; slice++)
			for (let turn = 0; turn < AROUND; turn++)
				for (const [s, t] of [
					[0, 0],
					[1, 0],
					[1, 1],
					[0, 0],
					[1, 1],
					[0, 1]
				]) {
					const at = place(slice + s, turn + t);
					reach = Math.max(reach, Math.hypot(...at));
					data.push(...at, ...normal(slice + s, turn + t));
				}

		const { gl } = this;
		const vertices = gl.createVertexArray();
		const buffer = gl.createBuffer();
		gl.bindVertexArray(vertices);
		gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
		gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
		for (const location of [0, 1]) {
			gl.enableVertexAttribArray(location);
			gl.vertexAttribPointer(location, 3, gl.FLOAT, false, 24, location * 12);
		}
		return { vertices, buffer, count: data.length / 6, widths, ends, reach };
	}

	/** Adds the light of recent hits to the picture being drawn. Returns those that still show. */
	draw(
		{ vertices, count, widths, ends }: ShieldShell,
		hits: ShieldHit[],
		rotation: Float32Array,
		reach: number
	): ShieldHit[] {
		const now = performance.now();
		const shown = hits.filter(({ at }) => now - at < HIT_SECONDS * 1000);
		if (!shown.length) return shown;
		const { gl, at } = this;
		const places = new Float32Array(MOST_HITS * 4);
		const strengths = new Float32Array(MOST_HITS);
		shown.slice(-MOST_HITS).forEach((hit, i) => {
			const y = Math.min(ends[1], Math.max(ends[0], hit.y));
			const slice = Math.round(((y - ends[0]) / (ends[1] - ends[0])) * SLICES);
			const x = Math.min(widths[slice], Math.max(-widths[slice], hit.x));
			places.set([x, y, 0, (now - hit.at) / 1000 / HIT_SECONDS], i * 4);
			strengths[i] = hit.strength;
		});
		gl.useProgram(this.program);
		gl.disable(gl.DEPTH_TEST);
		gl.enable(gl.BLEND);
		gl.uniformMatrix3fv(at.uRotation, false, rotation);
		gl.uniform1f(at.uReach, reach);
		gl.uniform3fv(at.uColor, COLOR);
		gl.uniform4fv(at.uHits, places);
		gl.uniform1fv(at.uStrengths, strengths);
		gl.bindVertexArray(vertices);
		gl.drawArrays(gl.TRIANGLES, 0, count);
		return shown;
	}

	discard({ vertices, buffer }: ShieldShell): void {
		this.gl.deleteVertexArray(vertices);
		this.gl.deleteBuffer(buffer);
	}
}
