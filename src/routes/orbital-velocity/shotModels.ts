import { SHOT_MODELS } from '$lib/data/orbitalVelocity/shotModels';
import type {
	LinearColor,
	ShotBox,
	ShotFin,
	ShotLathe,
	ShotModelId,
	ShotPaint,
	Weapon
} from '$lib/types/orbitalVelocity';
import { afterPaint } from '$lib/client/afterPaint';
import { compileInBackground } from './compileProgram';
import { cameraBasis } from './view';
import type { Stage } from './stage';

type Vec3 = [number, number, number];

/** Position, normal, color, then how much of the weapon's color it takes and how it glows. */
const VERTEX_LAYOUT = [3, 3, 3, 2];
const VERTEX_FLOATS = 11;
/** Place and size, then its three turns and its lamp, then its color and motor. */
const SHOT_LAYOUT = [4, 4, 4];
const SHOT_FLOATS = 12;
const LATHE_SIDES = 12;
/** Pixels kept free around the shots, for the smoothing of their edges. */
const MARGIN = 3;
/** Shots far apart are each drawn in a square of their own, where those come to less than this share of what's around them all. */
const APART = 0.5;

/** Each paint's color, the share of the weapon's color in it, and its glow: 1 for a lamp, -1 for a motor. */
const PAINTS: Record<ShotPaint, [LinearColor, number, number]> = {
	steel: [[0.56, 0.57, 0.62], 0, 0],
	dark: [[0.24, 0.25, 0.3], 0, 0],
	pale: [[0.86, 0.86, 0.83], 0, 0],
	black: [[0.07, 0.07, 0.09], 0, 0],
	warhead: [[0, 0, 0], 1, 0],
	lamp: [[0.1, 0.1, 0.12], 1, 1],
	motor: [[0.05, 0.05, 0.06], 0, -1]
};

const VERTEX = `#version 300 es
layout(location = 0) in vec3 aPosition;
layout(location = 1) in vec3 aNormal;
layout(location = 2) in vec3 aColor;
layout(location = 3) in vec2 aLook;
/** Where it is in pixels, then its length and width. */
layout(location = 4) in vec4 aPlace;
/** Its heading, how far it's tipped end over end and rolled, and how bright its lamps are. */
layout(location = 5) in vec4 aTurn;
/** The weapon's color, and how bright its motor burns. */
layout(location = 6) in vec4 aTint;
/** The left and top of what's drawn, and its size, in pixels. */
uniform vec4 uBox;
uniform mat3 uCamera;
out vec3 vNormal;
out vec3 vColor;
out vec2 vLook;
out float vAlong;
flat out vec4 vTint;
flat out float vLamp;

vec3 turned(vec3 p) {
	float c = cos(aTurn.z), s = sin(aTurn.z);
	p = vec3(p.x * c + p.z * s, p.y, p.z * c - p.x * s);
	c = cos(aTurn.y), s = sin(aTurn.y);
	p = vec3(p.x, p.y * c - p.z * s, p.z * c + p.y * s);
	c = cos(aTurn.x), s = sin(aTurn.x);
	return vec3(p.x * c + p.y * s, p.y * c - p.x * s, p.z);
}

void main() {
	vec3 size = vec3(aPlace.w, aPlace.z, aPlace.w);
	vec3 p = uCamera * turned(aPosition * size);
	vNormal = uCamera * turned(normalize(aNormal / size));
	vColor = aColor;
	vLook = aLook;
	vAlong = -aPosition.y;
	vTint = aTint;
	vLamp = aTurn.w;
	vec2 at = (aPlace.xy + vec2(p.x, -p.y) - uBox.xy) / uBox.zw;
	gl_Position = vec4((at * 2.0 - 1.0) * vec2(1.0, -1.0), -p.z / 1024.0, 1.0);
}`;

const FRAGMENT = `#version 300 es
precision highp float;
in vec3 vNormal;
in vec3 vColor;
in vec2 vLook;
in float vAlong;
flat in vec4 vTint;
flat in float vLamp;
/** Points at the light: x right, y up the screen, z toward the viewer. */
uniform vec3 uSun;
uniform vec3 uSunColor;
out vec4 color;
void main() {
	// Whatever can be seen faces the viewer, so fins need no second side.
	vec3 normal = normalize(vNormal);
	if (normal.z < 0.0) normal = -normal;
	vec3 paint = mix(vColor, vTint.rgb * 0.82, vLook.x);
	float sun = max(dot(normal, uSun), 0.0);
	float sheen = pow(max(dot(normal, normalize(uSun + vec3(0.0, 0.0, 1.0))), 0.0), 26.0);
	float edge = pow(1.0 - normal.z, 2.0);
	// More light than there is out here, or they couldn't be followed on their way.
	vec3 light = uSunColor * sun * 0.95 + vec3(0.24, 0.26, 0.32) + vec3(0.1, 0.13, 0.2) * edge;
	vec3 shown = paint * light + uSunColor * sheen * 0.4 * (1.0 - vLook.x * 0.4);
	// The motor lights its own tail.
	shown += vTint.rgb * smoothstep(0.6, 1.0, vAlong) * vTint.a * 0.45;
	float glow = vLook.y > 0.0 ? vLook.y * vLamp : -vLook.y * vTint.a;
	shown = mix(shown, mix(vTint.rgb, vec3(1.0), 0.35) * 1.2, min(glow, 1.0));
	color = vec4(min(shown, 1.0), 1.0);
}`;

/** Two directions square to `axis` and to each other. */
function across([x, y, z]: Vec3): [Vec3, Vec3] {
	const u: Vec3 = Math.abs(y) > 0.9 ? [1, 0, 0] : [-z, 0, x];
	const length = Math.hypot(...u);
	const side = u.map((part) => part / length) as Vec3;
	return [side, [y * side[2] - z * side[1], z * side[0] - x * side[2], x * side[1] - y * side[0]]];
}

function addLathe(out: number[], part: ShotLathe): void {
	const { lathe, at = [0, 0, 0], axis = [0, -1, 0], sides = LATHE_SIDES } = part;
	const [color, tint, glow] = PAINTS[part.paint];
	const [u, v] = across(axis);
	const slopes = lathe.map((_, i) => {
		const [t0, r0] = lathe[Math.max(0, i - 1)];
		const [t1, r1] = lathe[Math.min(lathe.length - 1, i + 1)];
		return (r1 - r0) / (t1 - t0 || 1e-6);
	});
	const vertex = (ring: number, side: number, facing?: Vec3) => {
		const turn = (side / sides) * Math.PI * 2;
		const [c, s] = [Math.cos(turn), Math.sin(turn)];
		const [t, r] = lathe[ring];
		for (let i = 0; i < 3; i++) out.push(at[i] + axis[i] * t + (u[i] * c + v[i] * s) * r);
		const normal = facing ?? [0, 1, 2].map((i) => u[i] * c + v[i] * s - axis[i] * slopes[ring]);
		const length = Math.hypot(...normal) || 1;
		for (const value of normal) out.push(value / length);
		out.push(...color, tint, glow);
	};
	for (let ring = 0; ring < lathe.length - 1; ring++)
		for (let side = 0; side < sides; side++)
			for (const [r, s] of [
				[0, 0],
				[0, 1],
				[1, 1],
				[0, 0],
				[1, 1],
				[1, 0]
			])
				vertex(ring + r, side + s);
	// Closed off at whichever end doesn't come to a point.
	for (const end of [0, lathe.length - 1]) {
		if (lathe[end][1] <= 0) continue;
		const facing = axis.map((part) => (end ? part : -part)) as Vec3;
		for (let side = 1; side < sides - 1; side++)
			for (const corner of [0, side, side + 1]) vertex(end, corner, facing);
	}
}

function addFin(out: number[], { fin, turns, paint }: ShotFin): void {
	const [color, tint, glow] = PAINTS[paint];
	for (const degrees of turns) {
		const turn = (degrees * Math.PI) / 180;
		const [s, c] = [Math.sin(turn), Math.cos(turn)];
		for (let corner = 1; corner < fin.length - 1; corner++)
			for (const [back, far] of [fin[0], fin[corner], fin[corner + 1]])
				out.push(s * far, -back, c * far, c, 0, -s, ...color, tint, glow);
	}
}

function addBox(out: number[], { box, at = [0, 0, 0], paint }: ShotBox): void {
	const [color, tint, glow] = PAINTS[paint];
	for (let axis = 0; axis < 3; axis++)
		for (const side of [-0.5, 0.5])
			for (const [u, v] of [
				[-0.5, -0.5],
				[0.5, -0.5],
				[0.5, 0.5],
				[-0.5, -0.5],
				[0.5, 0.5],
				[-0.5, 0.5]
			]) {
				const corner: Vec3 = [0, 0, 0];
				const normal: Vec3 = [0, 0, 0];
				corner[axis] = side;
				corner[(axis + 1) % 3] = u;
				corner[(axis + 2) % 3] = v;
				normal[axis] = side * 2;
				out.push(...corner.map((part, i) => at[i] + part * box[i]), ...normal);
				out.push(...color, tint, glow);
			}
}

/** Which model a weapon's shots are drawn with, or null where they're only light. */
export function shotModelOf({ shot, body }: Weapon): ShotModelId | null {
	if (shot === 'torpedo' || shot === 'mine' || shot === 'bomb' || shot === 'drone') return shot;
	if (shot === 'rocket') return body ?? 'warhead';
	return shot === 'missile' ? (body ?? 'standard') : null;
}

interface Mesh {
	array: WebGLVertexArrayObject;
	buffer: WebGLBuffer;
	count: number;
}

/** Shots of one model that are waiting to be drawn. */
interface Batch {
	data: Float32Array;
	count: number;
}

export interface ShotPose {
	/** Radians, clockwise from up. */
	heading: number;
	/** Seconds since it was fired, and a number from 0 to 1 of its own, which set how it has turned. */
	age: number;
	seed: number;
	/** How far it leans into a turn. */
	bank?: number;
	/** How far its nose is tipped toward the viewer, for a picture. */
	tip?: number;
	/** How bright its lamps and its motor are, from 0 to 1. */
	lamp: number;
	motor: number;
}

/**
 * Missiles, torpedoes, mines and bombs as models. Like `Lights` they're kept until `draw`, and then
 * all of one kind go to the graphics card at once, in one picture the size of what they cover.
 */
export class ShotModels {
	private program: WebGLProgram | null = null;
	private uniforms: Record<string, WebGLUniformLocation | null> = {};
	private meshes = new Map<ShotModelId, Mesh>();
	private batches = new Map<ShotModelId, Batch>();
	private shots: WebGLBuffer | null = null;
	/** The pixels that the waiting shots cover: left, top, right and bottom. */
	private box = [Infinity, Infinity, -Infinity, -Infinity];
	/** Pixels from the middle of the largest waiting shot to its edge. */
	private largest = 0;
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
		for (const name of ['uBox', 'uSun', 'uSunColor', 'uCamera'])
			this.uniforms[name] = gl.getUniformLocation(program, name);
		this.shots = gl.createBuffer();
		this.program = program;
	}

	private meshOf(id: ShotModelId): Mesh {
		const known = this.meshes.get(id);
		if (known) return known;
		const { gl } = this.stage;
		const out: number[] = [];
		for (const part of SHOT_MODELS[id].parts)
			if ('fin' in part) addFin(out, part);
			else if ('box' in part) addBox(out, part);
			else addLathe(out, part);
		const array = gl.createVertexArray();
		gl.bindVertexArray(array);
		const buffer = gl.createBuffer();
		gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
		gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(out), gl.STATIC_DRAW);
		let offset = 0;
		VERTEX_LAYOUT.forEach((size, location) => {
			gl.enableVertexAttribArray(location);
			gl.vertexAttribPointer(location, size, gl.FLOAT, false, VERTEX_FLOATS * 4, offset);
			offset += size * 4;
		});
		gl.bindBuffer(gl.ARRAY_BUFFER, this.shots);
		offset = 0;
		SHOT_LAYOUT.forEach((size, i) => {
			const location = VERTEX_LAYOUT.length + i;
			gl.enableVertexAttribArray(location);
			gl.vertexAttribPointer(location, size, gl.FLOAT, false, SHOT_FLOATS * 4, offset);
			gl.vertexAttribDivisor(location, 1);
			offset += size * 4;
		});
		gl.bindVertexArray(null);
		const mesh = { array, buffer, count: out.length / VERTEX_FLOATS };
		this.meshes.set(id, mesh);
		return mesh;
	}

	/** Adds a shot at (`x`, `y`): the tip of its nose, or its middle if its model is centered. `color` is as shown on screen. */
	add(
		id: ShotModelId,
		x: number,
		y: number,
		{ length, width }: Pick<Weapon, 'length' | 'width'>,
		color: LinearColor,
		pose: ShotPose
	): void {
		if (!this.program) return;
		const { stage } = this;
		const { x: px, y: py, scale } = stage.effectPoint(x, y);
		if (!scale) return;
		const { reach: own } = SHOT_MODELS[id];
		const reach = (own ? length * own : Math.max(length, width * 3)) * scale + MARGIN;
		if (px < -reach || py < -reach || px > stage.width + reach || py > stage.height + reach) return;
		let batch = this.batches.get(id);
		if (!batch)
			this.batches.set(id, (batch = { data: new Float32Array(SHOT_FLOATS * 16), count: 0 }));
		if (batch.count * SHOT_FLOATS === batch.data.length) {
			const larger = new Float32Array(batch.data.length * 2);
			larger.set(batch.data);
			batch.data = larger;
		}
		const { roll = 0, tumble = 0, girth = 1 } = SHOT_MODELS[id];
		const { age, seed, bank = 0, tip = 0 } = pose;
		batch.data.set(
			[
				px,
				py,
				length * scale,
				width * girth * scale,
				pose.heading,
				tumble * age + (tumble ? seed * 6.28 : 0) + tip,
				roll * age + seed * 6.28 * (roll ? 1 : 0) + bank,
				pose.lamp,
				...color,
				pose.motor
			],
			batch.count * SHOT_FLOATS
		);
		batch.count++;
		this.largest = Math.max(this.largest, reach);
		const { box } = this;
		box[0] = Math.min(box[0], px - reach);
		box[1] = Math.min(box[1], py - reach);
		box[2] = Math.max(box[2], px + reach);
		box[3] = Math.max(box[3], py + reach);
	}

	/** Moves the waiting shots next to each other, or returns null where one picture around them all is smaller. */
	private pack(columns: number, rows: number) {
		const cell = Math.ceil(this.largest) * 2 + 1;
		const waiting = [...this.batches.values()];
		const count = waiting.reduce((sum, batch) => sum + batch.count, 0);
		const across = Math.min(Math.ceil(Math.sqrt(count)), Math.floor(this.stage.width / cell));
		if (count < 2 || across < 1) return null;
		const down = Math.ceil(count / across);
		if (across * down * cell * cell > columns * rows * APART) return null;
		if (down * cell > this.stage.height) return null;
		const cells: [number, number, number, number][] = [];
		for (const { data, count } of waiting)
			for (let at = 0; at < count * SHOT_FLOATS; at += SHOT_FLOATS) {
				const u = (cells.length % across) * cell;
				const v = Math.floor(cells.length / across) * cell;
				const x = Math.floor(data[at] - cell / 2);
				const y = Math.floor(data[at + 1] - cell / 2);
				data[at] += u - x;
				data[at + 1] += v - y;
				cells.push([u, v, x, y]);
			}
		return { cell, cells, columns: across * cell, rows: down * cell };
	}

	/** Draws the waiting shots onto the stage, lit from `sun`, which points at the light with z toward the viewer. */
	draw(sun: LinearColor = [0.3, 0.5, 0.81], sunColor: LinearColor = [1, 1, 1]): void {
		const { stage, program, box } = this;
		const { gl } = stage;
		const left = Math.max(0, Math.floor(box[0]));
		const top = Math.max(0, Math.floor(box[1]));
		const columns = Math.min(stage.width, Math.ceil(box[2])) - left;
		const rows = Math.min(stage.height, Math.ceil(box[3])) - top;
		this.box = [Infinity, Infinity, -Infinity, -Infinity];
		if (!program || columns <= 0 || rows <= 0) {
			for (const batch of this.batches.values()) batch.count = 0;
			this.largest = 0;
			return;
		}
		const sheet = this.pack(columns, rows);
		this.largest = 0;
		stage.startPicture(sheet?.columns ?? columns, sheet?.rows ?? rows, true);
		gl.useProgram(program);
		if (sheet) gl.uniform4f(this.uniforms.uBox, 0, 0, sheet.columns, sheet.rows);
		else gl.uniform4f(this.uniforms.uBox, left, top, columns, rows);
		const rotate = stage.effectRotation;
		gl.uniformMatrix3fv(this.uniforms.uCamera, false, cameraBasis(rotate));
		gl.uniform3fv(this.uniforms.uSun, rotate ? rotate(...sun) : sun);
		gl.uniform3fv(this.uniforms.uSunColor, sunColor);
		for (const [id, batch] of this.batches) {
			if (!batch.count) continue;
			const mesh = this.meshOf(id);
			gl.bindVertexArray(mesh.array);
			gl.bindBuffer(gl.ARRAY_BUFFER, this.shots);
			gl.bufferData(
				gl.ARRAY_BUFFER,
				batch.data.subarray(0, batch.count * SHOT_FLOATS),
				gl.STREAM_DRAW
			);
			gl.drawArraysInstanced(gl.TRIANGLES, 0, mesh.count, batch.count);
			batch.count = 0;
		}
		if (sheet) return stage.paintCells(sheet.columns, sheet.rows, sheet.cell, sheet.cells);
		const { scale, origin } = stage;
		stage.paint(
			columns,
			rows,
			(left - origin[0]) / scale,
			(top - origin[1]) / scale,
			columns / scale,
			rows / scale
		);
	}
}
