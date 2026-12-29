import { afterPaint } from '$lib/client/afterPaint';
import { fromHex } from '$lib/orbitalVelocity/colors';
import type { HelmetId, PilotHelmet } from '$lib/types/orbitalVelocity';
import { compileInBackground } from './compileProgram';
import { STRIDE } from './helmetForms';
import { helmetShape, shouldersShape } from './helmetModels';

/** Which way the shoulders face, and how far the head turns from there, in radians. */
export interface HelmetPose {
	turn: number;
	tilt: number;
	headTurn: number;
	headTilt: number;
	/** Seconds, for the screen and the lamps. */
	time: number;
}

/** Three quarters on, for portraits that don't move. */
export const PORTRAIT: HelmetPose = {
	turn: 0.42,
	tilt: 0.04,
	headTurn: 0.08,
	headTilt: 0,
	time: 0
};

/** How far away the eye is, and half of what's in view there from top to bottom. */
const EYE = 7.5;
const HALF = 1.95;
/** The height the picture is centered on. */
const MIDDLE = -0.14;
/** How long the context is kept after the last portrait goes, in ms. */
const LINGER = 10_000;

const VERTEX = `#version 300 es
layout(location = 0) in vec3 aAt;
layout(location = 1) in vec3 aNormal;
layout(location = 2) in vec3 aSurface;
uniform mat3 uTurn;
uniform vec3 uView; // How far the eye is, the size of the view, and its middle. In view from 4 to 11 away.
out vec3 vAt;
out vec3 vOwn;
out vec3 vNormal;
out vec2 vOver;
flat out int vKind;
void main() {
	vOwn = aAt;
	vAt = uTurn * aAt;
	vNormal = uTurn * aNormal;
	vOver = aSurface.yz;
	vKind = int(aSurface.x + 0.5);
	float away = uView.x - vAt.z;
	gl_Position = vec4(vAt.x * uView.x / uView.y, (vAt.y - uView.z) * uView.x / uView.y, (15.0 * away - 88.0) / 7.0, away);
}`;

const FRAGMENT = `#version 300 es
precision highp float;
in vec3 vAt;
in vec3 vOwn;
in vec3 vNormal;
in vec2 vOver;
flat in int vKind;
uniform vec3 uShell;
uniform vec3 uTrim;
uniform vec3 uVisor;
uniform vec3 uSuit;
uniform vec3 uEye;
uniform float uTime;
uniform float uBody;
out vec4 color;

const vec3 KEY = normalize(vec3(-0.55, 0.75, 0.75));
const vec3 RIM = normalize(vec3(0.9, 0.35, -0.55));

float hash(vec3 at) { return fract(sin(dot(at, vec3(12.99, 78.23, 37.72))) * 43758.5); }
float noise(vec3 at) {
	vec3 cell = floor(at);
	vec3 part = at - cell;
	part = part * part * (3.0 - 2.0 * part);
	vec2 o = vec2(0.0, 1.0);
	return mix(
		mix(mix(hash(cell), hash(cell + o.yxx), part.x), mix(hash(cell + o.xyx), hash(cell + o.yyx), part.x), part.y),
		mix(mix(hash(cell + o.xxy), hash(cell + o.yxy), part.x), mix(hash(cell + o.xyy), hash(cell + o.yyy), part.x), part.y),
		part.z
	);
}

// A box of light seen in a direction, with edges as soft as the surface is rough.
float lamp(vec3 way, vec3 to, vec3 across, vec2 size, float soft) {
	float ahead = dot(way, to);
	if (ahead <= 0.0) return 0.0;
	vec2 at = vec2(dot(way, across), dot(way, cross(to, across))) / ahead;
	vec2 inside = smoothstep(size + soft, size - soft, abs(at));
	return inside.x * inside.y;
}

// The studio around the helmet: a big lamp up left, a strip at the back right, space below.
vec3 studio(vec3 way, float rough) {
	float soft = 0.03 + rough * 0.9;
	vec3 sky = mix(vec3(0.012, 0.02, 0.035), vec3(0.09, 0.14, 0.2), smoothstep(-0.5 - rough, 0.9, way.y));
	sky += vec3(0.05, 0.09, 0.13) * exp(-abs(way.y + 0.08) * (14.0 - 11.0 * rough));
	float spread = 1.0 / (1.0 + rough * 5.0);
	sky += vec3(1.0, 0.96, 0.9) * 3.4 * spread * lamp(way, KEY, normalize(cross(KEY, vec3(0.0, 1.0, 0.0))), vec2(0.42, 0.3), soft);
	sky += vec3(0.45, 0.75, 1.0) * 3.0 * spread * lamp(way, RIM, normalize(cross(RIM, vec3(0.0, 1.0, 0.0))), vec2(0.18, 0.9), soft);
	sky += vec3(0.6, 0.75, 1.0) * 0.5 * spread * lamp(way, normalize(vec3(0.75, 0.1, 0.65)), normalize(vec3(0.65, 0.0, -0.75)), vec2(0.1, 0.7), soft);
	return sky;
}

// How much of the light from a way gets past the helmet to the shoulders.
float past(vec3 way) {
	float near = max(0.0, -dot(vAt, way));
	float gap = length(vAt + way * near) - 1.0;
	return smoothstep(-0.25, 0.45, gap);
}

void main() {
	vec3 toEye = normalize(uEye - vAt);
	vec3 normal = normalize(vNormal);
	float metal = 0.0;
	float rough = 0.35;
	float coat = 0.0;
	vec3 base = uShell;
	vec3 glow = vec3(0.0);
	float grain = noise(vOwn * 9.0) * 0.6 + noise(vOwn * 27.0) * 0.4;

	if (vKind == 0) {
		rough = 0.42 + 0.12 * grain;
		coat = 1.0;
		base *= 0.92 + 0.12 * grain;
	} else if (vKind == 1) {
		base = uTrim;
		rough = 0.36 + 0.14 * grain;
		metal = 0.35;
		coat = 0.6;
	} else if (vKind == 2) {
		metal = 1.0;
		rough = 0.05;
	} else if (vKind == 3) {
		// Quilted cloth: a weave, with seams across it.
		float seam = abs(fract(vOwn.y * 3.2 + 0.1) - 0.5) * 2.0;
		normal.y += (smoothstep(0.8, 1.0, seam) * sign(fract(vOwn.y * 3.2 + 0.1) - 0.5)) * -0.35;
		normal += (vec3(noise(vOwn * 60.0), noise(vOwn.yzx * 60.0), noise(vOwn.zxy * 60.0)) - 0.5) * 0.16;
		normal = normalize(normal);
		base = uSuit * (0.8 + 0.3 * grain) * (1.0 - 0.4 * smoothstep(0.88, 1.0, seam));
		rough = 0.95;
	} else if (vKind == 4) {
		base = vec3(0.018, 0.02, 0.024);
		rough = 0.6;
	} else if (vKind == 5) {
		base = vec3(0.5, 0.52, 0.55);
		metal = 1.0;
		rough = 0.28 + 0.2 * grain;
	} else if (vKind == 6) {
		base = uVisor * 0.3;
		rough = 0.1;
		glow = (uVisor * 1.5 + 0.06) * (0.55 + 0.6 * max(dot(normal, toEye), 0.0));
	} else if (vKind == 8) {
		// Paint that runs from embers where a part starts to gold at its tip.
		float heat = vOver.y + 0.1 * vOwn.z + 0.04 * sin(vOwn.y * 4.0 - vOwn.z * 5.0);
		base = mix(uShell * vec3(0.7, 0.12, 0.4), uShell, smoothstep(0.12, 0.5, heat));
		base = mix(base, min(uShell * vec3(1.2, 2.8, 1.4), 1.0), smoothstep(0.6, 1.0, heat));
		rough = 0.34;
		coat = 1.0;
	} else {
		base = vec3(0.01);
		rough = 0.08;
		vec2 at = vOver * 2.0 - 1.0;
		float beat = exp(-pow((at.x + 0.12) * 16.0, 2.0)) * 0.5 - exp(-pow((at.x - 0.02) * 14.0, 2.0)) * 0.3;
		float wave = 0.07 * sin(at.x * 9.0 - uTime * 3.0) * (1.0 - at.x * at.x) + beat * (0.8 + 0.2 * sin(uTime * 2.1));
		float trace = exp(-abs(at.y - wave) * 26.0) + 0.35 * exp(-abs(at.y - wave) * 6.0);
		vec2 grid = abs(fract(vec2(at.x * 4.0, at.y * 3.0) + 0.5) - 0.5);
		float lines = 0.07 * (smoothstep(0.035, 0.0, grid.x) + smoothstep(0.045, 0.0, grid.y));
		float scan = 0.78 + 0.22 * sin(vOver.y * 260.0);
		float edge = smoothstep(1.0, 0.6, max(abs(at.x), abs(at.y)));
		glow = uVisor * (trace * 1.9 + lines + 0.09) * scan * (0.4 + 0.6 * edge) + trace * trace * 0.25;
	}

	float facing = max(dot(normal, toEye), 0.001);
	vec3 mirror = reflect(-toEye, normal);

	// Shade from the head on the shoulders, and under the chin.
	float key = 1.0;
	float rim = 1.0;
	float open = 1.0;
	if (uBody > 0.5) {
		key = past(KEY);
		rim = past(RIM);
		float away = max(length(vAt), 1.0);
		open = 1.0 - 0.75 * max(dot(normal, -vAt / away), 0.0) / (away * away);
		open *= mix(0.45, 1.0, smoothstep(0.75, 1.7, length(vAt - vec3(0.0, -0.75, 0.0))));
	} else open = 1.0 - 0.5 * smoothstep(-0.45, -1.0, vAt.y) * smoothstep(0.5, -0.6, normal.y);

	vec3 light = vec3(1.0, 0.95, 0.88) * 1.35 * max(dot(normal, KEY), 0.0) * key;
	light += vec3(0.4, 0.7, 1.0) * 1.0 * max(dot(normal, RIM), 0.0) * rim;
	light += mix(vec3(0.05, 0.07, 0.1), vec3(0.2, 0.26, 0.34), normal.y * 0.5 + 0.5) * open;
	light += vec3(0.3, 0.33, 0.38) * max(dot(normal, vec3(0.35, -0.1, 0.93)), 0.0) * open;

	vec3 shine = mix(vec3(0.04), base, metal);
	vec3 seen = base * (1.0 - metal) * light;
	float graze = pow(1.0 - facing, 5.0);
	vec3 around = studio(mirror, rough) * mix(1.0, min(key, 1.0), uBody * 0.6) * open;
	seen += around * (shine + (max(vec3(1.0 - rough), shine) - shine) * graze);
	if (coat > 0.0) seen += studio(mirror, 0.06) * open * coat * (0.035 + 0.6 * graze) * mix(1.0, key, uBody);
	if (vKind == 3) seen += uSuit * 0.25 * pow(1.0 - facing, 3.0) * open;
	if (vKind == 2) {
		// Tinted glass, dark straight on and lighter toward its edges.
		seen = studio(mirror, 0.03) * mix(uVisor, vec3(1.0), 0.18 + 0.7 * graze);
		seen += uVisor * (0.03 + 0.16 * pow(1.0 - facing, 2.0) + 0.22 * smoothstep(-0.2, 0.9, mirror.y));
	}
	seen += glow;

	seen = seen * (2.51 * seen + 0.03) / (seen * (2.43 * seen + 0.59) + 0.14);
	color = vec4(pow(clamp(seen, 0.0, 1.0), vec3(1.0 / 2.2)), 1.0);
}`;

type Matrix = [number, number, number, number, number, number, number, number, number];

/** Turns by an angle around the y axis and then tips toward the eye, column by column. */
function turning(turn: number, tilt: number): Matrix {
	const [s, c, u, v] = [Math.sin(turn), Math.cos(turn), Math.sin(tilt), Math.cos(tilt)];
	return [c, u * s, -v * s, 0, v, u, s, -u * c, v * c];
}

interface Mesh {
	corners: WebGLVertexArrayObject;
	count: number;
}

/**
 * Draws every portrait on one canvas of its own and copies them to where they're shown, as a page can
 * only have a few WebGL contexts.
 */
class HelmetStudio {
	private readonly meshes = new Map<HelmetId | 'shoulders', Mesh>();
	private building: Promise<unknown> = Promise.resolve();

	private constructor(
		private readonly gl: WebGL2RenderingContext,
		private readonly program: WebGLProgram
	) {}

	static async open(): Promise<HelmetStudio | null> {
		await afterPaint();
		const gl = document.createElement('canvas').getContext('webgl2', { antialias: true });
		if (!gl) return null;
		return new HelmetStudio(gl, await compileInBackground(gl, VERTEX, FRAGMENT));
	}

	get lost(): boolean {
		return this.gl.isContextLost();
	}

	/** Builds a helmet if it's new. They take turns, with room for a frame between them. */
	ready(id: HelmetId): Promise<unknown> {
		if (this.meshes.has(id)) return Promise.resolve();
		return (this.building = this.building.then(async () => {
			if (this.meshes.has(id)) return;
			await new Promise((next) => setTimeout(next, 20));
			this.meshOf(id);
		}));
	}

	private meshOf(id: HelmetId | 'shoulders'): Mesh {
		const known = this.meshes.get(id);
		if (known) return known;
		const { gl } = this;
		const model = id === 'shoulders' ? shouldersShape() : helmetShape(id);
		const corners = gl.createVertexArray();
		gl.bindVertexArray(corners);
		gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
		gl.bufferData(gl.ARRAY_BUFFER, model.corners, gl.STATIC_DRAW);
		gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
		gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, model.triangles, gl.STATIC_DRAW);
		for (let part = 0; part < 3; part++) {
			gl.enableVertexAttribArray(part);
			gl.vertexAttribPointer(part, 3, gl.FLOAT, false, STRIDE * 4, part * 12);
		}
		const mesh = { corners, count: model.triangles.length };
		this.meshes.set(id, mesh);
		return mesh;
	}

	/** Draws a pilot on a square canvas, over whatever its box has behind it. `size` is for one that isn't on the page. */
	draw(
		onto: HTMLCanvasElement,
		{ id, colors }: PilotHelmet,
		pose: HelmetPose,
		size = Math.round(onto.clientWidth * Math.min(2, window.devicePixelRatio || 1))
	): void {
		const { gl, program } = this;
		if (!size) return;
		const stage = gl.canvas as HTMLCanvasElement;
		if (Math.min(stage.width, stage.height) < size) stage.width = stage.height = size;
		const [helmet, shoulders] = [this.meshOf(id), this.meshOf('shoulders')];
		const uniform = (name: string) => gl.getUniformLocation(program, name);
		gl.viewport(0, stage.height - size, size, size);
		gl.enable(gl.DEPTH_TEST);
		gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
		gl.useProgram(program);
		gl.uniform3f(uniform('uView'), EYE, HALF, MIDDLE);
		gl.uniform3f(uniform('uEye'), 0, MIDDLE, EYE);
		gl.uniform1f(uniform('uTime'), pose.time);
		gl.uniform3fv(uniform('uShell'), fromHex(colors.shell));
		gl.uniform3fv(uniform('uTrim'), fromHex(colors.trim));
		gl.uniform3fv(uniform('uVisor'), fromHex(colors.visor));
		gl.uniform3fv(uniform('uSuit'), fromHex(colors.suit));
		const put = ({ corners, count }: Mesh, body: boolean, turn: number, tilt: number) => {
			gl.uniform1f(uniform('uBody'), body ? 1 : 0);
			gl.uniformMatrix3fv(uniform('uTurn'), false, turning(turn, tilt));
			gl.bindVertexArray(corners);
			gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_INT, 0);
		};
		put(shoulders, true, pose.turn, pose.tilt);
		put(helmet, false, pose.turn + pose.headTurn, pose.tilt + pose.headTilt);
		if (onto.width !== size) onto.width = onto.height = size;
		const ctx = onto.getContext('2d')!;
		ctx.clearRect(0, 0, size, size);
		ctx.drawImage(stage, 0, 0, size, size, 0, 0, size, size);
	}

	dispose(): void {
		this.gl.getExtension('WEBGL_lose_context')?.loseContext();
	}
}

export type { HelmetStudio };

let opening: Promise<HelmetStudio | null> | null = null;
let users = 0;
let closing: ReturnType<typeof setTimeout> | undefined;

/** Borrows the studio, or null where there's no WebGL. Each one that's borrowed has to be given back. */
export async function borrowStudio(): Promise<HelmetStudio | null> {
	users++;
	clearTimeout(closing);
	if ((await opening)?.lost) opening = null;
	return (opening ??= HelmetStudio.open());
}

export function returnStudio(): void {
	if (--users) return;
	closing = setTimeout(() => {
		const last = opening;
		opening = null;
		void last?.then((studio) => studio?.dispose());
	}, LINGER);
}
