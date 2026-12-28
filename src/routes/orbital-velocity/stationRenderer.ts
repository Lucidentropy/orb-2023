import { afterPaint } from '$lib/client/afterPaint';
import { DEBRIS } from '$lib/data/orbitalVelocity/stationModels';
import { STATIONS } from '$lib/data/orbitalVelocity/stations';
import type { StarSystem, Station, StationMove } from '$lib/types/orbitalVelocity';
import { compileInBackground } from './compileProgram';
import { cropToView, drawCrop, startCrop, type Crop } from './crop';
import { DAMAGE_GLSL, scarOffset } from './damage';
import { deleteModel, uploadModel, type ModelMesh } from './modelMesh';
import { graphics } from './graphics';
import { buildStationMesh, PAINTS, STATION_LAYOUT, STATION_PIXELS } from './stationMesh';
import { moveAt, movedReach, stationGroups } from './stationMoves';
import { sunUniforms, type Sunlight } from './lighting';
import { gentle, nextFrame, type Pause } from './pause';
import { axisBasis, cameraBasis, inCameraLight, SHADE_GLSL, SUN_GLSL } from './view';
import type { ViewRotation } from './chaseCamera';
import { finishGpu, startGpu } from './gpuMeter';
import type { Stage } from './stage';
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
uniform mat3 uCamera;
/** Where a part that moves on its own is by now. */
uniform mat4 uMove;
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
/** The depth pass has to land on exactly the same places. */
invariant gl_Position;

vec3 turn(vec3 p) {
	float c = cos(uTurn);
	float s = sin(uTurn);
	return vec3(c * p.x + s * p.z, p.y, c * p.z - s * p.x);
}

void main() {
	bool loose = uChunk.w > 0.0;
	vec3 p = loose ? uTumble * aPosition * uChunk.w + uChunk.xyz : uBasis * turn((uMove * vec4(aPosition, 1.0)).xyz);
	vPlace = loose ? aPosition * 0.5 + uChunk.xyz * 9.0 : aPosition;
	p = uCamera * p;
	vPoint = p;
	vNormal = uCamera * (loose ? uTumble * aNormal : uBasis * turn(mat3(uMove) * aNormal));
	vColor = aColor;
	vLook = aLook;
	vCell = aPanel.xy;
	vHalf = aPanel.zw;
	gl_Position = vec4(p.xy, -p.z, uReach);
}`;

/** Only fills in the depth, so that what's hidden behind something nearer is never shaded. */
const DEPTH_FRAGMENT = `#version 300 es
precision mediump float;
out vec4 color;
void main() {
	color = vec4(0.0);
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
uniform vec3 uSky;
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
	// Some decks have one long window, and here and there a bay has none, as whatever is inside needs no view.
	float deck = hash(vec2(cell.y, 61.0));
	float window = band(off.x, 0.0, deck < 0.14 ? 0.46 : 0.27, soft.x) * band(off.y, 0.0, 0.2, soft.y);
	if (hash(floor(cell / vec2(9.0, 4.0)) + 71.0) < 0.2) share = 0.0;
	// Rooms are lit a few windows at a time along a deck, rather than one here and one there.
	float room = hash(vec2(floor(cell.x / 3.0), cell.y) + 40.0);
	float lit = step(mix(room, hash(cell + 40.0), 0.3), share);
	window = mix(0.2, window * lit, clear) * step(0.001, share);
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

/** Diagonal yellow and black stripes, about two windows wide. */
vec3 hazard(vec3 base) {
	float soft = min(fwidth(vCell.x + vCell.y), 1.0);
	float stripe = band(fract((vCell.x + vCell.y) * 0.25), 0.5, 0.25, soft * 0.25);
	vec3 striped = mix(vec3(0.04, 0.035, 0.03), vec3(0.62, 0.42, 0.04), stripe);
	return mix(striped, base, smoothstep(0.6, 1.0, soft));
}

/** A painted pressure hull: a few long seams, the odd hatch, and paint that isn't quite even. */
Surface hull() {
	int finish = int(uFinish + 0.5);
	if (finish >= 4) return material(vCell / vec2(4.0, 3.0), finish);
	vec2 soft = min(fwidth(vCell), 0.5);
	vec2 big = vCell / vec2(8.0, 4.0);
	vec2 edge = abs(fract(big) - 0.5);
	float seam = max(band(edge.x, 0.5, 0.012, soft.x / 8.0), band(edge.y, 0.5, 0.02, soft.y / 4.0));
	vec2 id = floor(big);
	vec2 inside = fract(big);
	float hatch = step(hash(id + 31.0), 0.3) * band(inside.x, 0.18, 0.05, soft.x / 8.0)
		* band(inside.y, 0.7, 0.1, soft.y / 4.0);
	// Each panel is one sheet, or two to eight smaller ones, and a few of those are vents.
	float kind = hash(id + 51.0);
	vec2 sheets = kind < 0.3 ? vec2(2.0, 1.0) : kind < 0.5 ? vec2(2.0) : kind < 0.66 ? vec2(4.0, 2.0) : vec2(1.0);
	vec2 at = inside * sheets;
	vec2 sheet = id * 7.0 + floor(at);
	at = fract(at);
	vec2 fine = soft * sheets / vec2(8.0, 4.0);
	vec2 rim = abs(at - 0.5);
	float joint = max(band(rim.x, 0.5, 0.012 * sheets.x, fine.x), band(rim.y, 0.5, 0.016 * sheets.y, fine.y));
	joint *= step(0.001, 0.66 - kind) * (1.0 - smoothstep(0.1, 0.4, max(fine.x, fine.y)));
	float vent = step(hash(sheet + 13.0), 0.07) * band(at.x, 0.5, 0.34, fine.x) * band(at.y, 0.5, 0.32, fine.y);
	vent *= mix(0.5, band(fract(at.y * 7.0), 0.5, 0.25, min(fine.y * 7.0, 0.5)), 1.0 - smoothstep(0.05, 0.12, fine.y));
	float tone = 1.0 + (hash(id + 5.0) - 0.5) * 0.07 + (hash(sheet + 3.0) - 0.5) * 0.13 + (noise(vPlace * 3.0) - 0.5) * 0.08;
	return Surface(max(seam * 0.45, joint * 0.3) + hatch * 0.6 + vent * 0.7, tone, 1.4, vec2(0.0));
}

/** Quilted insulation blanket, puffed up between the stitching. */
Surface blanket() {
	vec2 at = vCell * 0.7;
	vec2 f = fract(at) - 0.5;
	vec2 soft = fwidth(at);
	float clear = 1.0 - smoothstep(0.2, 0.6, max(soft.x, soft.y));
	float puff = cos(f.x * 3.14159) * cos(f.y * 3.14159);
	float stitch = max(band(abs(f.x), 0.5, 0.04, soft.x), band(abs(f.y), 0.5, 0.04, soft.y));
	float tone = 0.9 + (0.1 * puff + (hash(floor(at)) - 0.5) * 0.06) * clear;
	return Surface(stitch * 0.35 * clear, tone, 0.5, -sin(f * 6.28318) * 0.35 * clear);
}

/** Ribs around a tank or a drum. */
Surface ribbed() {
	float at = vCell.y * 1.5;
	float f = fract(at) - 0.5;
	float soft = fwidth(at);
	float clear = 1.0 - smoothstep(0.2, 0.6, soft);
	return Surface(band(abs(f), 0.5, 0.08, soft) * 0.6 * clear, 1.0, 1.2, vec2(0.0, -sin(f * 6.28318) * 0.6 * clear));
}

/** Rows of solar cells with silver lines between them, and the clipped corners of cells cut from round wafers. */
vec3 solarCells(vec3 base) {
	vec2 at = vCell * 2.0;
	vec2 soft = fwidth(at);
	float clear = 1.0 - smoothstep(0.25, 0.7, max(soft.x, soft.y));
	vec2 f = abs(fract(at) - 0.5);
	float grid = max(band(f.x, 0.5, 0.05, soft.x), band(f.y, 0.5, 0.05, soft.y));
	float corner = smoothstep(0.76, 0.8, f.x + f.y);
	float fingers = band(abs(fract(at.y * 4.0) - 0.5), 0.5, 0.06, soft.y * 4.0) * 0.25;
	vec3 cell = base * (0.85 + 0.3 * hash(floor(at)));
	vec3 silver = vec3(0.4, 0.42, 0.46);
	return mix(mix(cell, silver, min(grid + corner + fingers, 1.0) * 0.85), mix(base, silver, 0.15), 1.0 - clear);
}

void main() {
	vec3 normal = normalize(vNormal);
	int code = int(vLook.x + 0.5);
	int skin = code / 32;
	int paint = code % 8;
	bool boxed = (code / 8) % 2 == 1;
	vec3 base = paint > 0 ? uPaint[paint - 1] : vColor;
	if ((code / 16) % 2 == 1) base = hazard(base);
	bool lamp = vLook.y > 0.5;
	bool rock = vLook.z < -0.5;
	float share = vLook.w * uLitWindows * (1.0 - 0.6 * uDamage);
	float window = vLook.w > -0.5 ? windowsAt(share) : 0.0;
	Surface surface = Surface(0.0, 1.0, 1.0, vec2(0.0));
	bool glassy = vLook.z > 0.3;
	vec2 laid = boxed ? vCell : vCell / vec2(4.0, 3.0);
	if (boxed) surface = container(vCell, vHalf);
	else if (skin == 2) base = solarCells(base);
	else if (glassy) surface = cells();
	else if (!lamp && !rock) {
		if (skin == 1) surface = plates(laid);
		else if (skin == 3) surface = blanket();
		else if (skin == 4) surface = ribbed();
		else if (skin == 5) surface.tone = 1.0 + (noise(vPlace * 2.0) - 0.5) * 0.06;
		else surface = hull();
	}
	if (rock) {
		// Dust, darker gravel and brighter flecks, on lumps too small for the model.
		float broad = noise(vPlace * 3.0);
		float fine = noise(vPlace * 14.0 + 5.0);
		base *= 0.55 + 0.55 * broad + 0.35 * fine + 0.5 * step(0.985, hash(floor(vPlace.xy * 90.0)));
		vec3 bump = vec3(noise(vPlace * 9.0 + 1.0), noise(vPlace * 9.0 + 2.0), noise(vPlace * 9.0 + 3.0)) - 0.5;
		vec3 grit = vec3(noise(vPlace * 31.0 + 4.0), noise(vPlace * 31.0 + 6.0), noise(vPlace * 31.0 + 8.0)) - 0.5;
		normal = normalize(normal + bump * 1.1 + grit * 0.45);
	}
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
		if (uWear > 0.001) {
			float grime = noise(vPlace * 5.0 + uScar) * 0.65 + noise(vPlace * 23.0 + uScar) * 0.35;
			float worn = smoothstep(1.0 - 0.85 * uWear, 1.25 - 0.85 * uWear, grime);
			base = mix(base, vec3(0.075, 0.058, 0.045), worn * 0.8);
			base = mix(base, vec3(dot(base, vec3(0.33))), uWear * 0.35);
		}
	}
	base = mix(base, vec3(0.03), window * 0.8);
	base = mix(base, vec3(0.012, 0.011, 0.01), burnt * 0.88);
	float reaches = outOfShade(vPoint);
	float sun = max(dot(normal, uSun), 0.0) * (1.0 - inside) * reaches;
	float shine = pow(max(dot(normal, normalize(uSun + vec3(0, 0, 1))), 0.0), 24.0) * (1.0 - burnt);
	vec3 around = vec3(0.16, 0.2, 0.29) * uSky * (0.6 + 0.4 * normal.z) * (0.6 + 0.4 * reaches);
	vec3 lit = base * (vec3(2.3, 2.15, 1.95) * uSunColor * sun + around);
	lit *= 1.0 - 0.6 * inside;
	lit += shine * reaches * uSunColor * mix(0.06 + 0.14 * uTexture * surface.shine, 0.8, max(vLook.z, 0.0));
	// Light off the hull's edges, from the sky and whatever is nearby.
	float rim = pow(1.0 - max(normal.z, 0.0), 3.0) * (1.0 - inside) * (1.0 - burnt);
	lit += base * vec3(0.22, 0.27, 0.36) * uSky * rim * 0.5;
	// Some rooms have warmer lamps than others.
	vec3 tint = mix(vec3(1.0), vec3(1.12, 0.92, 0.75), hash(floor(vCell + 0.5) + 3.0) * 0.5);
	lit += uWindows * tint * window * power * uGlow * (1.0 - inside);
	float glow = vLook.y > 3.5
		? 0.62 + 0.38 * noise(vec3(vPlace.xz * 3.0, uSeconds * 2.2 - vPlace.y * 9.0))
		: vLook.y > 2.5
		? pow(1.0 - fract(uSeconds * 0.7 + length(vPlace) * 1.6), 6.0)
		: vLook.y > 1.5 ? uBlink : 1.0;
	if (lamp) lit = mix(lit, glowing * mix(0.15, 1.4, glow) * uGlow, power);
	lit += vec3(1.0, 0.3, 0.06) * ember;
	color = vec4(pow(min(lit, 1.0), vec3(1.0 / 2.2)), 1.0);
}`;

/** What the vertex shader needs, whichever fragment shader it's with. */
const PLACING = ['uBasis', 'uCamera', 'uTurn', 'uReach', 'uMove', 'uChunk', 'uTumble'];
const UNIFORMS = [
	...PLACING,
	'uPaint',
	'uWindows',
	'uBlink',
	'uPower',
	'uGlow',
	'uSun',
	'uSunColor',
	'uSky',
	'uShadeAt',
	'uShadeSize',
	'uShadeFrom',
	'uLitWindows',
	'uDamage',
	'uScar',
	'uSeconds',
	'uWear',
	'uFinish',
	'uTexture'
];

/** Stations with the same key share their mesh. */
const meshKey = ({ stationClass, counts }: Station) => stationClass + JSON.stringify(counts);

type StationMesh = { mesh: ModelMesh; spins: boolean; moves?: StationMove }[];
type Uniforms = Record<string, WebGLUniformLocation | null>;

interface StationMeshes {
	/** One for each of `STATION_PIXELS`. The finest is made the first time a station is seen that close. */
	levels: (StationMesh | undefined)[];
	/** Half the drawn square, as a share of the station's radius. */
	reach: number;
}

/** Draws space stations in 3D, with some parts turning and the rest fixed. */
export class StationRenderer {
	private program: WebGLProgram | null = null;
	private uniforms: Uniforms = {};
	private depth: WebGLProgram | null = null;
	private depthUniforms: Uniforms = {};
	/** By `meshKey`. */
	private meshes = new Map<string, StationMeshes>();
	/** The mesh each station was last drawn with, by its ID. */
	private shown = new Map<string, string>();
	/** A mesh for each of `DEBRIS`. */
	private debris: ModelMesh[] = [];
	private rebuilding = false;
	private refining = false;
	private readyAt: number | null = null;
	private disposed = false;
	private pause: Pause = afterPaint;

	private stations: Station[];

	constructor(
		private stage: Stage,
		{ objects }: StarSystem
	) {
		this.stations = objects.filter((object) => object.kind === 'station');
	}

	/** How many models there are to make, as stations with the same parts share theirs. */
	get count(): number {
		return new Set(this.stations.map(meshKey)).size;
	}

	get made(): number {
		return this.meshes.size;
	}

	async start(pause: Pause): Promise<void> {
		this.pause = pause;
		if (!this.stations.length) return;
		await this.pause();
		if (this.disposed) return;
		const { gl } = this.stage;
		const program = await compileInBackground(gl, VERTEX, FRAGMENT);
		const depth = await compileInBackground(gl, VERTEX, DEPTH_FRAGMENT);
		if (this.disposed) return;
		this.program = program;
		this.depth = depth;
		for (const name of PLACING) this.depthUniforms[name] = gl.getUniformLocation(depth, name);
		for (const name of UNIFORMS) this.uniforms[name] = gl.getUniformLocation(program, name);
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
		this.readyAt = performance.now();
	}

	private async build(station: Station): Promise<void> {
		const levels: StationMeshes['levels'] = [undefined];
		let reach = 0;
		for (const pixels of STATION_PIXELS.slice(1)) {
			const made = await this.buildLevel(station, pixels, this.pause);
			if (!made) return this.drop(levels);
			reach = Math.max(reach, made.reach);
			levels.push(made.level);
		}
		this.meshes.set(meshKey(station), { levels, reach: reach + 0.03 });
	}

	/** Returns null once there's nothing left to make it for. */
	private async buildLevel(
		{ stationClass, counts }: Station,
		pixels: number,
		pause: Pause
	): Promise<{ level: StationMesh; reach: number } | null> {
		const { detail, parts: partsFor } = STATIONS[stationClass].model;
		const { gl } = this.stage;
		const level: StationMesh = [];
		let reach = 0;
		for (const { parts, spins, moves } of stationGroups(partsFor(counts))) {
			const mesh = await buildStationMesh({ detail, parts }, spins, pause, pixels);
			if (this.disposed) {
				this.drop([level]);
				return null;
			}
			if (!mesh.length) continue;
			reach = Math.max(reach, movedReach(mesh, moves));
			level.push({ mesh: uploadModel(gl, mesh, STATION_LAYOUT), spins, moves });
		}
		return { level, reach };
	}

	/** Makes a station's finest mesh in the background, while the next one stands in for it. */
	private refine(station: Station, meshes: StationMeshes): void {
		if (this.refining) return;
		this.refining = true;
		void this.buildLevel(station, STATION_PIXELS[0], gentle)
			.then((made) => {
				if (!made) return;
				// An edit may have thrown out the rest of them by now.
				if ([...this.meshes.values()].includes(meshes)) meshes.levels[0] = made.level;
				else this.drop([made.level]);
			})
			.catch((err) => console.error('[orbital-velocity] station failed:', err))
			.finally(() => (this.refining = false));
	}

	/** The station's mesh, or after an edit, its last one until the new one is built. */
	private meshesFor(station: Station): StationMeshes | undefined {
		const key = meshKey(station);
		const made = this.meshes.get(key);
		if (made) {
			this.shown.set(station.id, key);
			return made;
		}
		if (!this.rebuilding) {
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
		for (const [key, { levels }] of this.meshes) {
			if (used.has(key)) continue;
			this.drop(levels);
			this.meshes.delete(key);
		}
	}

	private drop(levels: StationMeshes['levels']): void {
		for (const { mesh } of levels.flatMap((level) => level ?? [])) deleteModel(this.stage.gl, mesh);
	}

	/** Whether a station has been made and has finished fading in. */
	shows(station: Station): boolean {
		const since = this.readyAt === null ? 0 : performance.now() - this.readyAt;
		return since >= FADE_MS && this.meshes.has(meshKey(station));
	}

	/** Draws a station, if it's in view, in a view `w` by `h` CSS pixels whose middle is at (`x`, `y`) in the system. */
	draw(
		station: Station,
		x: number,
		y: number,
		w: number,
		h: number,
		sun: Sunlight,
		face?: ViewRotation
	): void {
		const { stage } = this;
		if (this.readyAt === null) return;
		const meshes = this.meshesFor(station);
		if (!meshes) return;
		const reach = Math.max(meshes.reach, debrisReach(station.damage));
		const size = station.radius * reach;
		const [cx, cy] = [w / 2 + station.x - x, h / 2 + station.y - y];
		const dpr = stage.width / w;
		const crop = cropToView(cx, cy, size, w, h, dpr);
		if (!crop) return;
		startGpu(stage.gl, 'stations');
		// The simplest mesh that still looks right for a station this large.
		const pixels = station.radius * dpr * graphics.shipDetail;
		const wanted = Math.max(
			0,
			STATION_PIXELS.findLastIndex((most) => pixels <= most)
		);
		const mesh = meshes.levels[wanted] ?? meshes.levels[1]!;
		if (!meshes.levels[wanted]) this.refine(station, meshes);
		this.render(station, mesh, reach, crop, inCameraLight(sun, face), cameraBasis(face));
		stage.alpha = Math.min(1, (performance.now() - this.readyAt) / FADE_MS);
		drawCrop(stage, crop, cx, cy, size);
		stage.alpha = 1;
		finishGpu(stage.gl);
	}

	private render(
		station: Station,
		parts: StationMesh,
		reach: number,
		crop: Crop,
		sun: Sunlight,
		camera: number[]
	): void {
		const { uniforms } = this;
		const { colors, powered, litWindows, damage, seed, finish, texture, wear } = station;
		const { gl } = this.stage;
		startCrop(this.stage, crop, true);
		// The wall clock, so everyone sees it at the same point.
		const seconds = Date.now() / 1000;
		const basis = axisBasis(station.axis, station.turn);
		const drawParts = (at: Uniforms) => {
			gl.uniformMatrix3fv(at.uBasis, false, basis);
			gl.uniformMatrix3fv(at.uCamera, false, camera);
			gl.uniform1f(at.uReach, reach);
			gl.uniform4f(at.uChunk, 0, 0, 0, 0);
			for (const { mesh, spins, moves } of parts) {
				gl.uniform1f(at.uTurn, spins ? (station.spin * seconds) % (Math.PI * 2) : 0);
				gl.uniformMatrix4fv(at.uMove, false, moveAt(moves, seconds));
				gl.bindVertexArray(mesh.vertices);
				gl.drawArrays(gl.TRIANGLES, 0, mesh.count);
			}
		};
		// Holes from damage let what's behind them show, so a damaged station goes without.
		if (!damage) {
			gl.useProgram(this.depth);
			gl.colorMask(false, false, false, false);
			drawParts(this.depthUniforms);
			gl.colorMask(true, true, true, true);
			gl.depthFunc(gl.LEQUAL);
		}
		gl.useProgram(this.program);
		gl.uniform3fv(
			uniforms.uPaint,
			PAINTS.flatMap((paint) => colors[paint])
		);
		gl.uniform3fv(uniforms.uWindows, colors.windows);
		for (const [name, value] of Object.entries(sunUniforms(sun)))
			if (typeof value === 'number') gl.uniform1f(uniforms[name], value);
			else gl.uniform3fv(uniforms[name], value);
		gl.uniform3fv(uniforms.uSky, sun.sky);
		const daylight = Math.min(1, Math.max(...sun.color)) * sun.lit;
		gl.uniform1f(uniforms.uGlow, 1 + DARK_GLOW * (1 - daylight));
		gl.uniform1f(uniforms.uPower, powered ? 1 : 0);
		gl.uniform1f(uniforms.uLitWindows, litWindows);
		gl.uniform1f(uniforms.uDamage, damage);
		gl.uniform1f(uniforms.uWear, wear);
		gl.uniform1f(uniforms.uFinish, finish);
		gl.uniform1f(uniforms.uTexture, texture);
		gl.uniform3fv(uniforms.uScar, scarOffset(seed));
		gl.uniform1f(uniforms.uSeconds, seconds % 1000);
		gl.uniform1f(uniforms.uBlink, seconds % 1.6 < 0.25 ? 1 : 0);
		drawParts(uniforms);
		gl.depthFunc(gl.LESS);
		if (damage > 0) this.drawDebris(debrisAround(seed, damage, basis, seconds));
	}

	private drawDebris(pieces: Debris[]): void {
		const { uniforms } = this;
		const { gl } = this.stage;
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
		const { gl } = this.stage;
		for (const { levels } of this.meshes.values()) this.drop(levels);
		for (const mesh of this.debris) deleteModel(gl, mesh);
		this.meshes.clear();
		this.debris = [];
		this.readyAt = null;
	}
}
