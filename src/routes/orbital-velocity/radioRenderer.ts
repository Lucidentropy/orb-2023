import { afterPaint } from '$lib/client/afterPaint';
import { SHIPS } from '$lib/data/orbitalVelocity/ships';
import { startingStationLook, STATIONS } from '$lib/data/orbitalVelocity/stations';
import type {
	Glow,
	RadioScene,
	ScenePiece,
	SceneShip,
	SceneStation
} from '$lib/data/orbitalVelocity/radioScenes';
import { CORNER, turned, type Point } from '$lib/orbitalVelocity/radioShapes';
import { compileInBackground } from './compileProgram';
import { graphics } from './graphics';
import {
	atRest,
	buildShipMesh,
	deleteModel,
	DETAIL_LEVELS,
	SHIP_FLOATS,
	uploadModel,
	type ModelMesh
} from './modelMesh';
import { buildStationMesh, PAINTS, STATION_LAYOUT } from './stationMesh';

/** Most lamps in a scene, and most beats that glowing things follow. */
const LAMPS = 3;
const BEATS = 4;
/** Floats for each soft light: place, size, color. */
const GLOW = 7;
const NEAR = 0.1;
const FAR = 80;

const SOLID_VERTEX = `#version 300 es
layout(location = 0) in vec3 aAt;
layout(location = 1) in vec3 aNormal;
layout(location = 2) in vec3 aColor;
layout(location = 3) in vec3 aLook;
uniform mat4 uView;
uniform mat4 uMove;
uniform float uBeats[${BEATS}];
out vec3 vAt;
out vec3 vNormal;
out vec3 vColor;
out vec2 vLook;
void main() {
	vec4 at = uMove * vec4(aAt, 1.0);
	vAt = at.xyz;
	vNormal = mat3(uMove) * aNormal;
	vColor = aColor;
	vLook = vec2(aLook.x * uBeats[int(aLook.z + 0.5)], aLook.y);
	gl_Position = uView * at;
}`;

const SOLID_FRAGMENT = `#version 300 es
precision highp float;
in vec3 vAt;
in vec3 vNormal;
in vec3 vColor;
in vec2 vLook;
uniform vec3 uEye;
uniform vec3 uSky;
uniform vec3 uGround;
uniform vec4 uLamps[${LAMPS}];
uniform vec3 uColors[${LAMPS}];
out vec4 color;
void main() {
	vec3 toEye = normalize(uEye - vAt);
	vec3 normal = normalize(vNormal);
	if (dot(normal, toEye) < 0.0) normal = -normal;
	vec3 light = mix(uGround, uSky, normal.y * 0.5 + 0.5);
	vec3 shine = vec3(0.0);
	for (int i = 0; i < ${LAMPS}; i++) {
		vec3 to = uLamps[i].xyz - vAt;
		float away = length(to) / uLamps[i].w;
		to = normalize(to);
		vec3 lamp = uColors[i] / (1.0 + away * away * 4.0);
		light += lamp * max(dot(normal, to), 0.0);
		shine += lamp * pow(max(dot(normal, normalize(to + toEye)), 0.0), 8.0 + 90.0 * vLook.y);
	}
	float edge = pow(1.0 - max(dot(normal, toEye), 0.0), 3.0);
	vec3 seen = vColor * (light + vLook.x) + shine * vLook.y * 0.6 + uSky * edge * (0.15 + vLook.y);
	seen = seen / (seen + 0.8) * 1.45;
	color = vec4(pow(clamp(seen, 0.0, 1.0), vec3(0.56)), 1.0);
}`;

const BACK_VERTEX = `#version 300 es
out vec2 vAt;
void main() {
	vAt = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.0 - 1.0;
	gl_Position = vec4(vAt, 0.0, 1.0);
}`;

const BACK_FRAGMENT = `#version 300 es
precision highp float;
in vec2 vAt;
uniform vec3 uTop;
uniform vec3 uLow;
uniform vec3 uGas;
uniform float uWide;
uniform float uTime;
out vec4 color;
void main() {
	vec2 at = vAt * vec2(uWide, 1.0) * 1.3;
	float gas = 0.5;
	for (int i = 0; i < 4; i++) {
		at += 0.8 * vec2(sin(at.y * 1.7 + float(i) * 2.1 + uTime * 0.02), cos(at.x * 1.4 - float(i)));
		gas = mix(gas, 0.5 + 0.5 * sin(at.x + at.y), 0.45);
	}
	vec3 seen = mix(uLow, uTop, vAt.y * 0.5 + 0.5) + uGas * gas * gas;
	float grain = fract(sin(dot(gl_FragCoord.xy, vec2(12.99, 78.23))) * 43758.5) - 0.5;
	color = vec4(pow(seen, vec3(0.5)) + grain / 160.0, 1.0);
}`;

const GLOW_VERTEX = `#version 300 es
layout(location = 0) in vec4 aAt;
layout(location = 1) in vec3 aColor;
uniform mat4 uView;
uniform float uPixels;
out vec3 vColor;
void main() {
	gl_Position = uView * vec4(aAt.xyz, 1.0);
	float size = aAt.w * uPixels / gl_Position.w;
	gl_PointSize = max(size, 1.5);
	vColor = aColor * min(1.0, size / 1.5);
}`;

const GLOW_FRAGMENT = `#version 300 es
precision highp float;
in vec3 vColor;
out vec4 color;
void main() {
	float away = length(gl_PointCoord - 0.5) * 2.0;
	float light = max(0.0, 1.0 - away);
	color = vec4(vColor * light * light * (1.0 + 2.0 * light * light), 0.0);
}`;

type Matrix = number[];

const multiply = (a: Matrix, b: Matrix): Matrix =>
	Array.from({ length: 16 }, (_, i) =>
		[0, 1, 2, 3].reduce((sum, k) => sum + a[(i % 4) + k * 4] * b[Math.floor(i / 4) * 4 + k], 0)
	);

function moving(at: Point = [0, 0, 0], turn: Point = [0, 0, 0], size = 1): Matrix {
	const [x, y, z] = (
		[
			[size, 0, 0],
			[0, size, 0],
			[0, 0, size]
		] as Point[]
	).map((axis) => turned(axis, turn));
	return [...x, 0, ...y, 0, ...z, 0, ...at, 1];
}

/** A camera at `eye` that looks at a point, with what it looks at moved across the picture. */
function viewing(eye: Point, to: Point, tall: number, wide: number, aside: number): Matrix {
	const back = eye.map((part, axis) => part - to[axis]);
	const far = Math.hypot(...back);
	const [bx, by, bz] = back.map((part) => part / far);
	const flat = Math.hypot(bx, bz);
	const right = [bz / flat, 0, -bx / flat];
	const up = [by * right[2], bz * right[0] - bx * right[2], -by * right[0]];
	const along = (way: number[]) => -way.reduce((sum, part, axis) => sum + part * eye[axis], 0);
	const place = [right, up, [bx, by, bz]];
	const camera = [0, 1, 2].flatMap((axis) => [...place.map((way) => way[axis]), 0]);
	camera.push(...place.map(along), 1);
	const depth = 1 / (NEAR - FAR);
	const lens = [1 / (tall * wide), 0, 0, 0, 0, 1 / tall, 0, 0];
	lens.push(-aside, 0, (FAR + NEAR) * depth, -1, 0, 0, 2 * FAR * NEAR * depth, 0);
	return multiply(lens, camera);
}

/** One of the game's ships in the way the scenes are built, nose along z and up along y. */
function shipShape({ ship, accent, dim = 1 }: SceneShip): Float32Array {
	const { model, look } = SHIPS[ship];
	const from = buildShipMesh(atRest(model.build(look.details)), look.colors, DETAIL_LEVELS[1]);
	const count = from.length / SHIP_FLOATS;
	const out = new Float32Array(count * CORNER);
	for (let i = 0; i < count; i++) {
		const [a, b] = [i * SHIP_FLOATS, i * CORNER];
		for (const part of [0, 3]) {
			out[b + part] = -from[a + part];
			out[b + part + 1] = from[a + part + 2];
			out[b + part + 2] = from[a + part + 1];
		}
		const engine = from[a + 12] > 0;
		const painted = from[a + 9] % 4 > 0;
		for (let part = 0; part < 3; part++)
			out[b + 6 + part] = engine
				? [1, 0.5, 0.2][part]
				: painted
					? accent[part]
					: from[a + 6 + part] * (from[a + 10] ? 1 : dim);
		out[b + 9] = engine ? 2.5 : from[a + 10] ? 1.6 : 0;
		out[b + 10] = 0.35;
	}
	return out;
}

/** How many pixels a station's radius is built for. */
const STATION_SHARPNESS = 250;
const breathe = () => new Promise<void>((resolve) => setTimeout(resolve));
const STATION_FLOATS = STATION_LAYOUT.reduce((sum, size) => sum + size, 0);

/** One of the game's own stations, which has its mast along y. */
async function stationShape({ station }: SceneStation): Promise<Float32Array> {
	const { model } = STATIONS[station];
	const { colors, counts } = startingStationLook(station);
	const from = { parts: model.parts(counts), detail: model.detail };
	const meshes = [
		await buildStationMesh(from, false, breathe, STATION_SHARPNESS),
		await buildStationMesh(from, true, breathe, STATION_SHARPNESS)
	];
	const out = new Float32Array(
		(meshes.reduce((sum, { length }) => sum + length, 0) / STATION_FLOATS) * CORNER
	);
	let at = 0;
	for (const mesh of meshes)
		for (let i = 0; i < mesh.length; i += STATION_FLOATS, at += CORNER) {
			const paint = mesh[i + 9] % 8;
			out.set(mesh.subarray(i, i + 9), at);
			if (paint) out.set(colors[PAINTS[paint - 1]], at + 6);
			out[at + 9] = mesh[i + 10] ? 2.5 : 0;
			out[at + 10] = 0.3;
		}
	return out;
}

const LAYOUT = [3, 3, 3, 3];

/** Draws the scenes of the radio's stations, one at a time. */
export class RadioRenderer {
	private pieces: { mesh: ModelMesh; move: ScenePiece['move'] }[] = [];
	private scene: RadioScene | null = null;
	/** Counts up with every scene asked for, so one that's no longer wanted stops being built. */
	private wanted = 0;
	private uniforms = new Map<WebGLProgram, Record<string, WebGLUniformLocation>>();
	private glows: { vertices: WebGLVertexArrayObject; buffer: WebGLBuffer };
	private empty: WebGLVertexArrayObject;

	private constructor(
		private readonly canvas: HTMLCanvasElement,
		private readonly gl: WebGL2RenderingContext,
		private readonly solid: WebGLProgram,
		private readonly back: WebGLProgram,
		private readonly glow: WebGLProgram
	) {
		for (const program of [solid, back, glow]) {
			const found: Record<string, WebGLUniformLocation> = {};
			const count = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS) as number;
			for (let i = 0; i < count; i++) {
				const { name } = gl.getActiveUniform(program, i)!;
				found[name.replace('[0]', '')] = gl.getUniformLocation(program, name)!;
			}
			this.uniforms.set(program, found);
		}
		const { vertices, buffer } = uploadModel(gl, new Float32Array(GLOW), [4, 3]);
		this.glows = { vertices, buffer };
		this.empty = gl.createVertexArray();
	}

	/** Returns null without WebGL 2, or when the canvas is gone before it's ready. */
	static async open(canvas: HTMLCanvasElement): Promise<RadioRenderer | null> {
		await afterPaint();
		if (!canvas.isConnected) return null;
		const gl = canvas.getContext('webgl2', { alpha: false, antialias: graphics.smoothing });
		if (!gl) return null;
		const programs: WebGLProgram[] = [];
		try {
			for (const [vertex, fragment] of [
				[SOLID_VERTEX, SOLID_FRAGMENT],
				[BACK_VERTEX, BACK_FRAGMENT],
				[GLOW_VERTEX, GLOW_FRAGMENT]
			]) {
				programs.push(await compileInBackground(gl, vertex, fragment));
				await afterPaint();
			}
			if (canvas.isConnected) {
				const [solid, back, glow] = programs;
				return new RadioRenderer(canvas, gl, solid, back, glow);
			}
		} catch (err) {
			console.error('[orbital-velocity] radio scene failed:', err);
		}
		gl.getExtension('WEBGL_lose_context')?.loseContext();
		return null;
	}

	get lost(): boolean {
		return this.gl.isContextLost();
	}

	/**
	 * Builds a scene in place of the last one, which stays until then. `before` runs just before it goes.
	 * Returns false if another was asked for meanwhile.
	 */
	async show(scene: RadioScene, before = () => {}): Promise<boolean> {
		const turn = ++this.wanted;
		const made: typeof this.pieces = [];
		for (const { shape, move } of scene.pieces()) {
			await afterPaint();
			if (turn !== this.wanted) {
				for (const { mesh } of made) deleteModel(this.gl, mesh);
				return false;
			}
			const data =
				'ship' in shape
					? shipShape(shape)
					: 'station' in shape
						? await stationShape(shape)
						: new Float32Array(shape);
			made.push({ mesh: uploadModel(this.gl, data, LAYOUT), move });
		}
		before();
		for (const { mesh } of this.pieces) deleteModel(this.gl, mesh);
		this.pieces = made;
		this.scene = scene;
		return true;
	}

	/** Draws the scene as it is after `time` seconds. */
	draw(time: number): void {
		const { canvas, gl, scene } = this;
		if (!scene || this.lost) return;
		const most = graphics.smoothing ? 1.5 : 1;
		const sharp = (Math.min(most, window.devicePixelRatio || 1) * graphics.resolution) / 100;
		const [w, h] = [canvas.clientWidth, canvas.clientHeight].map((side) =>
			Math.max(1, Math.round(side * sharp))
		);
		if (canvas.width !== w) canvas.width = w;
		if (canvas.height !== h) canvas.height = h;
		gl.viewport(0, 0, w, h);
		gl.clear(gl.DEPTH_BUFFER_BIT);

		const wide = w / h;
		const beats = [1, ...(scene.beats?.(time) ?? [])];
		while (beats.length < BEATS) beats.push(1);
		const drift = Math.sin(time * 0.17) * scene.drift;
		const lift = Math.sin(time * 0.11 + 1) * scene.drift * 0.3;
		const off = scene.eye.map((part, axis) => part - scene.look[axis]) as Point;
		const swung = turned(off, [0, drift, 0]);
		const eye = swung.map((part, axis) => part + scene.look[axis]) as Point;
		eye[1] += lift * Math.hypot(...off);
		// On a narrow screen the words cover all of it, so the scene stays nearer the middle.
		const aside = wide > 2.2 ? 0.44 : 0.3;
		const view = viewing(eye, scene.look, scene.tall, wide, aside);

		const back = this.use(this.back);
		gl.disable(gl.DEPTH_TEST);
		gl.disable(gl.BLEND);
		gl.uniform3fv(back.uTop, scene.back.top);
		gl.uniform3fv(back.uLow, scene.back.low);
		gl.uniform3fv(back.uGas, scene.back.gas ?? [0, 0, 0]);
		gl.uniform1f(back.uWide, wide);
		gl.uniform1f(back.uTime, time);
		gl.bindVertexArray(this.empty);
		gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
		if (scene.stars) this.drawGlows(scene.stars(time), view, h / scene.tall);

		const solid = this.use(this.solid);
		gl.enable(gl.DEPTH_TEST);
		gl.disable(gl.BLEND);
		gl.uniformMatrix4fv(solid.uView, false, view);
		gl.uniform3fv(solid.uEye, eye);
		gl.uniform3fv(solid.uSky, scene.sky);
		gl.uniform3fv(solid.uGround, scene.ground);
		gl.uniform1fv(solid.uBeats, beats);
		const lamps = Array.from({ length: LAMPS }, (_, i) => scene.lamps[i]);
		gl.uniform4fv(
			solid.uLamps,
			lamps.flatMap((lamp) => (lamp ? [...lamp.at, lamp.reach] : [0, 1, 0, 1]))
		);
		gl.uniform3fv(
			solid.uColors,
			lamps.flatMap((lamp) =>
				lamp ? lamp.color.map((part) => part * beats[lamp.beat ?? 0]) : [0, 0, 0]
			)
		);
		for (const { mesh, move } of this.pieces) {
			const { at, turn, size } = move?.(time) ?? {};
			gl.uniformMatrix4fv(solid.uMove, false, moving(at, turn, size));
			gl.bindVertexArray(mesh.vertices);
			gl.drawArrays(gl.TRIANGLES, 0, mesh.count);
		}
		if (scene.glows) this.drawGlows(scene.glows(time), view, h / scene.tall);
	}

	private use(program: WebGLProgram): Record<string, WebGLUniformLocation> {
		this.gl.useProgram(program);
		return this.uniforms.get(program)!;
	}

	private drawGlows(glows: Glow[], view: Matrix, pixels: number): void {
		const { gl } = this;
		const at = this.use(this.glow);
		gl.enable(gl.BLEND);
		gl.blendFunc(gl.ONE, gl.ONE);
		gl.depthMask(false);
		gl.uniformMatrix4fv(at.uView, false, view);
		gl.uniform1f(at.uPixels, pixels / 2);
		gl.bindVertexArray(this.glows.vertices);
		gl.bindBuffer(gl.ARRAY_BUFFER, this.glows.buffer);
		const data = new Float32Array(glows.length * GLOW);
		glows.forEach(({ at: place, size, color }, i) =>
			data.set([...place, size, ...color], i * GLOW)
		);
		gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW);
		gl.drawArrays(gl.POINTS, 0, glows.length);
		gl.depthMask(true);
	}

	dispose(): void {
		this.wanted++;
		void afterPaint().then(() => this.gl.getExtension('WEBGL_lose_context')?.loseContext());
	}
}
