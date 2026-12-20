import { afterPaint } from '$lib/client/afterPaint';
import { DEBRIS } from '$lib/data/orbitalVelocity/stationModels';
import { STATIONS } from '$lib/data/orbitalVelocity/stations';
import type { StarSystem, Station } from '$lib/types/orbitalVelocity';
import { compileInBackground } from './compileProgram';
import { cropToView, drawCrop, startCrop, type Crop } from './crop';
import { DAMAGE_GLSL, scarOffset } from './damage';
import { uploadModel, type ModelMesh } from './modelMesh';
import { buildStationMesh, meshReach, PAINTS, STATION_LAYOUT } from './stationMesh';
import { sunUniforms, type Sunlight } from './lighting';
import { nextFrame, type Pause } from './pause';
import { axisBasis, SHADE_GLSL, SUN_GLSL, supersample } from './view';
import { finishGpu, watchGpu } from './gpuMeter';
import { SURFACE_GLSL } from './surface';
import { debrisAround, DEBRIS_DAMAGE, debrisReach, type Debris } from './debris';

const FADE_MS = 800;
/** How much brighter the lights are with no sunlight on the station. */
const DARK_GLOW = 0.45;

const VERTEX = `#version 300 es
layout(location = 0) in vec3 aPosition;
layout(location = 1) in vec3 aNormal;
layout(location = 2) in vec3 aColor;
layout(location = 3) in vec4 aLook;
layout(location = 4) in vec4 aPanel;
uniform mat3 uBasis;
uniform float uTurn;
uniform float uReach;
/** Where a loose piece floats, then its size, or 0 for the station itself. */
uniform vec4 uChunk;
uniform mat3 uTumble;
out vec3 vPlace;
out vec3 vPoint;
out vec3 vNormal;
out vec3 vColor;
out vec4 vLook;
out vec2 vCell;
flat out vec2 vHalf;

vec3 turn(vec3 p) {
	float c = cos(uTurn);
	float s = sin(uTurn);
	return vec3(c * p.x + s * p.z, p.y, c * p.z - s * p.x);
}

void main() {
	bool loose = uChunk.w > 0.0;
	vec3 p = loose ? uTumble * aPosition * uChunk.w + uChunk.xyz : uBasis * turn(aPosition);
	vPlace = loose ? aPosition * 0.5 + uChunk.xyz * 9.0 : aPosition;
	vPoint = p;
	vNormal = loose ? uTumble * aNormal : uBasis * turn(aNormal);
	vColor = aColor;
	vLook = aLook;
	vCell = aPanel.xy;
	vHalf = aPanel.zw;
	gl_Position = vec4(p.xy, -p.z, uReach);
}`;

const FRAGMENT = `#version 300 es
precision highp float;
in vec3 vPlace;
in vec3 vPoint;
in vec3 vNormal;
in vec3 vColor;
in vec4 vLook;
in vec2 vCell;
flat in vec2 vHalf;
uniform vec3 uPaint[5];
uniform vec3 uWindows;
uniform float uBlink;
uniform float uPower;
/** Makes lamps and windows brighter in the dark. 1 is as they are by day. */
uniform float uGlow;
uniform float uLitWindows;
uniform float uDamage;
uniform vec3 uScar;
uniform float uSeconds;
/** Dirt and faded paint, 0 to 1. */
uniform float uWear;
out vec4 color;

${SUN_GLSL}

${SHADE_GLSL}

${DAMAGE_GLSL}

${SURFACE_GLSL}

/** soft is how much the value changes in a pixel, measured before it wraps. */
float band(float value, float middle, float halfWidth, float soft) {
	return 1.0 - smoothstep(halfWidth - soft, halfWidth + soft, abs(value - middle));
}

/** How much of a lit window is here. */
float windowsAt(float share) {
	vec2 soft = min(fwidth(vCell), 0.5);
	vec2 cell = floor(vCell + 0.5);
	vec2 off = vCell - cell;
	// Windows fade to an even glow before they get too small to tell apart.
	float clear = 1.0 - smoothstep(0.3, 0.5, max(soft.x, soft.y));
	float window = band(off.x, 0.0, 0.27, soft.x) * band(off.y, 0.0, 0.2, soft.y);
	window = mix(0.2, window * step(hash(cell + 40.0), share), clear) * step(0.001, share);
	if (abs(cell.x) + 0.4 > vHalf.x || abs(cell.y) + 0.4 > vHalf.y) window = 0.0;
	return window;
}

/** The cells of a solar panel or a glass roof. */
Surface cells() {
	vec2 soft = min(fwidth(vCell), 0.5);
	vec2 panel = vCell / vec2(4.0, 3.0);
	float seam = band(abs(fract(panel.x) - 0.5), 0.5, 0.02, soft.x * 0.25);
	if (vHalf.y > 2.0) seam = max(seam, band(abs(fract(panel.y) - 0.5), 0.5, 0.025, soft.y * 0.33));
	return Surface(seam * 0.6, 0.88 + 0.24 * hash(floor(panel) + 7.0), 1.0, vec2(0.0));
}

void main() {
	vec3 normal = normalize(vNormal);
	int code = int(vLook.x + 0.5);
	int paint = code % 8;
	bool boxed = code >= 8;
	vec3 base = paint > 0 ? uPaint[paint - 1] : vColor;
	bool lamp = vLook.y > 0.5;
	float share = vLook.w * uLitWindows * (1.0 - 0.6 * uDamage);
	float window = vLook.w > -0.5 ? windowsAt(share) : 0.0;
	Surface surface = Surface(0.0, 1.0, 1.0, vec2(0.0));
	bool glassy = vLook.z > 0.3;
	vec2 laid = boxed ? vCell : vCell / vec2(4.0, 3.0);
	if (boxed) surface = container(vCell, vHalf);
	else if (glassy) surface = cells();
	else if (!lamp && vLook.z > -0.5) surface = plates(laid);
	float power = uPower;
	float ember = 0.0;
	float inside = 0.0;
	float burnt = 0.0;
	if (uDamage > 0.0) {
		bool solid = vLook.z < -0.5;
		float left = strength(vPlace + uScar) - mix(0.2, 0.49, uDamage);
		if (left < 0.0 && !solid) discard;
		burnt = 1.0 - smoothstep(0.0, 0.05 + 0.12 * uDamage, left);
		power *= 1.0 - smoothstep(0.35, 0.6, burnt);
		if (!solid) {
			// The far side, seen through a hole.
			inside = smoothstep(0.05, 0.2, -normal.z);
			float flicker = 0.55 + 0.45 * noise(vec3(vPlace.xy * 9.0, uSeconds * 1.5));
			ember = (1.0 - smoothstep(0.0, 0.014, left)) * flicker * uPower;
		}
	}
	vec3 glowing = base;
	if (lamp) base *= 0.15;
	base *= mix(1.0, surface.tone, glassy ? 1.0 : uTexture);
	base *= 1.0 - 0.7 * surface.seam * (glassy ? 1.0 : uTexture);
	if (!glassy && !lamp) {
		normal = tilted(normal, vPoint, laid, surface.slope * uTexture);
		float grime = noise(vPlace * 5.0 + uScar) * 0.65 + noise(vPlace * 23.0 + uScar) * 0.35;
		float worn = smoothstep(1.0 - 0.85 * uWear, 1.25 - 0.85 * uWear, grime) * step(0.001, uWear);
		base = mix(base, vec3(0.075, 0.058, 0.045), worn * 0.8);
		base = mix(base, vec3(dot(base, vec3(0.33))), uWear * 0.35);
	}
	base = mix(base, vec3(0.03), window * 0.8);
	base = mix(base, vec3(0.012, 0.011, 0.01), burnt * 0.88);
	float reaches = outOfShade(vPoint);
	float sun = max(dot(normal, uSun), 0.0) * (1.0 - inside) * reaches;
	float shine = pow(max(dot(normal, normalize(uSun + vec3(0, 0, 1))), 0.0), 24.0) * (1.0 - burnt);
	vec3 around = vec3(0.16, 0.2, 0.29) * (0.6 + 0.4 * normal.z) * (0.6 + 0.4 * reaches);
	vec3 lit = base * (vec3(2.3, 2.15, 1.95) * uSunColor * sun + around);
	lit *= 1.0 - 0.6 * inside;
	lit += shine * reaches * uSunColor * mix(0.06 + 0.14 * uTexture * surface.shine, 0.8, max(vLook.z, 0.0));
	lit += uWindows * window * power * uGlow * (1.0 - inside);
	float glow = vLook.y > 1.5 ? uBlink : 1.0;
	if (lamp) lit = mix(lit, glowing * mix(0.15, 1.4, glow) * uGlow, power);
	lit += vec3(1.0, 0.3, 0.06) * ember;
	color = vec4(pow(min(lit, 1.0), vec3(1.0 / 2.2)), 1.0);
}`;

const UNIFORMS = [
	'uBasis',
	'uTurn',
	'uReach',
	'uPaint',
	'uWindows',
	'uBlink',
	'uPower',
	'uGlow',
	'uSun',
	'uSunColor',
	'uShadeAt',
	'uShadeSize',
	'uShadeFrom',
	'uLitWindows',
	'uDamage',
	'uScar',
	'uSeconds',
	'uWear',
	'uFinish',
	'uTexture',
	'uChunk',
	'uTumble'
];

/** Stations with the same key share their mesh. */
const meshKey = ({ stationClass, counts }: Station) => stationClass + JSON.stringify(counts);

interface StationMeshes {
	fixed: ModelMesh;
	spinning: ModelMesh;
	/** Half the drawn square, as a share of the station's radius. */
	reach: number;
}

/** Draws space stations in 3D, with some parts turning and the rest fixed. */
export class StationRenderer {
	private canvas = document.createElement('canvas');
	private gl: WebGL2RenderingContext | null = null;
	private uniforms: Record<string, WebGLUniformLocation | null> = {};
	/** By `meshKey`. */
	private meshes = new Map<string, StationMeshes>();
	/** The mesh each station was last drawn with, by its ID. */
	private shown = new Map<string, string>();
	/** A mesh for each of `DEBRIS`. */
	private debris: ModelMesh[] = [];
	private rebuilding = false;
	private readyAt: number | null = null;
	private flat = false;
	private disposed = false;
	private pause: Pause = afterPaint;

	private stations: Station[];

	constructor({ objects }: StarSystem) {
		this.stations = objects.filter((object) => object.kind === 'station');
	}

	/** How many models there are to make, as stations with the same parts share theirs. */
	get count(): number {
		return new Set(this.stations.map(meshKey)).size;
	}

	get made(): number {
		return this.meshes.size;
	}

	/** Without WebGL 2 the stations are plain circles. */
	async start(pause: Pause): Promise<void> {
		this.pause = pause;
		if (!this.stations.length) return;
		await this.pause();
		if (this.disposed) return;
		const gl = this.canvas.getContext('webgl2', { antialias: true });
		if (!gl) {
			this.flat = true;
			return;
		}
		this.gl = gl;
		watchGpu(gl, 'stations');
		try {
			const program = await compileInBackground(gl, VERTEX, FRAGMENT);
			if (this.disposed) return;
			gl.useProgram(program);
			for (const name of UNIFORMS) this.uniforms[name] = gl.getUniformLocation(program, name);
		} catch (err) {
			this.flat = true;
			throw err;
		}
		for (const station of this.stations) {
			if (this.meshes.has(meshKey(station))) continue;
			await this.pause();
			if (this.disposed) return;
			await this.build(station);
			if (this.disposed) return;
		}
		for (const parts of DEBRIS) {
			const mesh = await buildStationMesh({ detail: 5, parts }, false, this.pause);
			if (this.disposed) return;
			this.debris.push(uploadModel(gl, mesh, STATION_LAYOUT));
		}
		gl.enable(gl.DEPTH_TEST);
		this.readyAt = performance.now();
	}

	private async build(station: Station): Promise<void> {
		const key = meshKey(station);
		const { detail, parts } = STATIONS[station.stationClass].model;
		const model = { detail, parts: parts(station.counts) };
		const fixed = await buildStationMesh(model, false, this.pause);
		const spinning = await buildStationMesh(model, true, this.pause);
		if (this.disposed) return;
		this.meshes.set(key, {
			fixed: uploadModel(this.gl!, fixed, STATION_LAYOUT),
			spinning: uploadModel(this.gl!, spinning, STATION_LAYOUT),
			reach: Math.max(meshReach(fixed), meshReach(spinning)) + 0.03
		});
	}

	/** The station's mesh, or after an edit, its last one until the new one is built. */
	private meshesFor(station: Station): StationMeshes | undefined {
		const key = meshKey(station);
		const made = this.meshes.get(key);
		if (made) {
			this.shown.set(station.id, key);
			return made;
		}
		if (!this.flat && !this.rebuilding) {
			this.rebuilding = true;
			this.pause = nextFrame;
			void this.build(station)
				.then(() => this.dropUnused())
				.catch((err) => console.error('[orbital-velocity] station failed:', err))
				.finally(() => (this.rebuilding = false));
		}
		return this.meshes.get(this.shown.get(station.id) ?? '');
	}

	private dropUnused(): void {
		const used = new Set([...this.stations.map(meshKey), ...this.shown.values()]);
		for (const [key, { fixed, spinning }] of this.meshes) {
			if (used.has(key)) continue;
			for (const { vertices, buffer } of [fixed, spinning]) {
				this.gl!.deleteVertexArray(vertices);
				this.gl!.deleteBuffer(buffer);
			}
			this.meshes.delete(key);
		}
	}

	/** Draws a station, if it's in view, onto a 2D canvas `w` by `h` CSS pixels whose middle is at (`x`, `y`) in the system. */
	draw(
		ctx: CanvasRenderingContext2D,
		station: Station,
		x: number,
		y: number,
		w: number,
		h: number,
		sun: Sunlight
	): void {
		if (!this.flat && this.readyAt === null) return;
		const meshes = this.meshesFor(station);
		const reach = Math.max(meshes?.reach ?? 1, debrisReach(station.damage));
		const size = station.radius * reach;
		const [cx, cy] = [w / 2 + station.x - x, h / 2 + station.y - y];
		const dpr = ctx.canvas.width / w;
		const crop = cropToView(cx, cy, size, w, h, dpr * supersample(dpr));
		if (!crop) return;
		if (!meshes || this.flat || this.gl!.isContextLost()) {
			ctx.strokeStyle = '#8b97a8';
			ctx.lineWidth = station.radius * 0.17;
			ctx.beginPath();
			ctx.arc(cx, cy, station.radius * 0.9, 0, Math.PI * 2);
			ctx.stroke();
			ctx.lineWidth = 1;
			return;
		}
		this.render(station, meshes, reach, crop, sun);
		finishGpu(this.gl!);
		ctx.globalAlpha = Math.min(1, (performance.now() - this.readyAt!) / FADE_MS);
		drawCrop(ctx, this.canvas, crop, cx, cy, size);
		ctx.globalAlpha = 1;
	}

	private render(
		station: Station,
		{ fixed, spinning }: StationMeshes,
		reach: number,
		crop: Crop,
		sun: Sunlight
	): void {
		const { uniforms } = this;
		const { colors, powered, litWindows, damage, seed, finish, texture, wear } = station;
		const gl = this.gl!;
		startCrop(gl, crop, gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

		// The wall clock, so everyone sees it at the same point.
		const seconds = Date.now() / 1000;
		const basis = axisBasis(station.axis);
		gl.uniformMatrix3fv(uniforms.uBasis, false, basis);
		gl.uniform1f(uniforms.uReach, reach);
		gl.uniform3fv(
			uniforms.uPaint,
			PAINTS.flatMap((paint) => colors[paint])
		);
		gl.uniform3fv(uniforms.uWindows, colors.windows);
		for (const [name, value] of Object.entries(sunUniforms(sun)))
			if (typeof value === 'number') gl.uniform1f(uniforms[name], value);
			else gl.uniform3fv(uniforms[name], value);
		const daylight = Math.min(1, Math.max(...sun.color)) * sun.lit;
		gl.uniform1f(uniforms.uGlow, 1 + DARK_GLOW * (1 - daylight));
		gl.uniform1f(uniforms.uPower, powered ? 1 : 0);
		gl.uniform1f(uniforms.uLitWindows, litWindows);
		gl.uniform1f(uniforms.uDamage, damage);
		gl.uniform1f(uniforms.uWear, wear);
		gl.uniform1f(uniforms.uFinish, finish);
		gl.uniform1f(uniforms.uTexture, texture);
		gl.uniform4f(uniforms.uChunk, 0, 0, 0, 0);
		gl.uniform3fv(uniforms.uScar, scarOffset(seed));
		gl.uniform1f(uniforms.uSeconds, seconds % 1000);
		gl.uniform1f(uniforms.uBlink, seconds % 1.6 < 0.25 ? 1 : 0);
		for (const [mesh, turn] of [
			[fixed, 0],
			[spinning, (station.spin * seconds) % (Math.PI * 2)]
		] as const) {
			gl.uniform1f(uniforms.uTurn, turn);
			gl.bindVertexArray(mesh.vertices);
			gl.drawArrays(gl.TRIANGLES, 0, mesh.count);
		}
		if (damage > 0) this.drawDebris(debrisAround(seed, damage, basis, seconds));
	}

	private drawDebris(pieces: Debris[]): void {
		const { uniforms } = this;
		const gl = this.gl!;
		// The pieces have no power, and their edges are as torn as the holes they came from.
		gl.uniform1f(uniforms.uPower, 0);
		gl.uniform1f(uniforms.uDamage, DEBRIS_DAMAGE);
		for (const { shape, at, size, tumble } of pieces) {
			const mesh = this.debris[shape % this.debris.length];
			gl.uniform4f(uniforms.uChunk, ...at, size);
			gl.uniformMatrix3fv(uniforms.uTumble, false, tumble);
			gl.bindVertexArray(mesh.vertices);
			gl.drawArrays(gl.TRIANGLES, 0, mesh.count);
		}
	}

	dispose(): void {
		this.disposed = true;
		void afterPaint().then(() => this.gl?.getExtension('WEBGL_lose_context')?.loseContext());
	}
}
