import { afterPaint } from '$lib/client/afterPaint';
import {
	createBlastDraw,
	createProjectileRenderer,
	type BlastAsset,
	type RecordedDisc,
	type RecordedExplosion,
	type ReplayJet
} from './replayProjectiles';
import type { ReplayMessage } from './replayChat';
import type { ReplayAudioData, ReplayJetSound, ReplayVoice } from './replayAudio';
import { createBaseCollision } from './baseCollision';
import { chaingunShots, tracerAt, SPARK_MS, type RecordedBurst } from './chaingun';
import { footstepCues } from './footsteps';
import type { ReplayCue } from './replayAudio';
import { createForceFieldDoor, type DoorSettings } from './forceFieldDoor';
import type { TribesMap, TribesReplay } from '$lib/types/tribes';
import { shotAt, shotFlights, type KillShot } from './killShots';
import { ARMORS } from '$lib/data/tribes/base/armors';
import { BOT_DELAY, createBotMatch } from './bots/match';
import type { Bot, Vec3 as GameVec } from './bots/types';

/**
 * A WebGL2 view of a Starsiege: Tribes mission, built from the game's own data:
 * terrain heights, baked lightmap and per-square ground tiles from the .ted, the world's sky
 * and palette, the haze distances and sun from the .MIS, and the interiors (bases, pads,
 * cargo) and outdoor shapes (turrets, sensors, solar panels, flags) the mission places, with
 * their game textures. World units are meters: x is game x, y is height, z is minus game y.
 */
/** A bot match's HUD readings at the last frame. */
export type BotHud = {
	time: number;
	/** The followed bot's health and energy (0 to 1), and whether an enemy can see it. */
	followed: { health: number; energy: number; spotted: boolean } | null;
};

export type ReplayScene = {
	/**
	 * Renders the view at `clock` ms along the camera's circuit and returns the canvas. Spot 0
	 * circles both bases, then come the mission's observer points, the Duel Cam and a follow cam
	 * per player. `zoom` scales the camera's distance.
	 */
	draw: (
		clock: number,
		w: number,
		h: number,
		spot: number,
		zoom: number,
		free?: FreeCamera,
		replayClock?: number
	) => HTMLCanvasElement;
	/** Where the last frame was drawn from. */
	camera: () => FreeCamera;
	/** Terrain height at game x, y. */
	ground: (x: number, y: number) => number;
	/** The live bot match's kill messages and how far into them the last frame got, if bots play. */
	botChat: () => { messages: ReplayMessage[]; time: number } | null;
	/** What the game's HUD shows in a bot match: the clock and the followed bot's readings. */
	botHud: () => BotHud | null;
	jetSounds: () => ReplayJetSound[];
	/** Whether the last frame was drawn from under a roof, out of the mission's rain or snow. */
	rainSheltered: () => boolean;
	spots: number;
	views: string[];
	replay:
		| (ReplayAudioData & {
				chat?: ReplayMessage[];
				kills: ReplayKill[];
				scoreboard?: ReplayScoreboard;
				/** When the recording lost sight of a player, so views of them should cut away. */
				absent: { player: string; from: number; to: number }[];
		  })
		| null;
	dispose: () => void;
};

/** A camera flown by hand in scene space. The draw call resolves collisions on its eye. */
/** A death on the timeline: when, who went down and who (if anyone) got the kill. */
/** The game's Tab scoreboard over the match; each list is [ms, ...], latest entry wins. */
export type ReplayScoreboard = {
	teamNames: string[];
	teams: [time: number, player: string, team: number][];
	teamScores: [time: number, team: number, score: number][];
	scores: [time: number, player: string, score: number][];
	pings: [time: number, player: string, ping: number, loss: number][];
};

export type ReplayKill = {
	time: number;
	victim: string;
	killer: string | null;
	/** The kill feed line the game printed for it. */
	message?: string;
};

export type FreeCamera = { eye: number[]; yaw: number; pitch: number };

const SQUARE = 8;
const SUN = 0.7;
const AMBIENT = 0.3;
// Squares either side of the mesh centre; past the haze limit, so the edge never shows.

/** Each armor's layer in armors.png (scripts/tribes/export-replay-armors.mjs). */
const armorSkins: Record<string, number> = Object.fromEntries(
	['harmor', 'larmor', 'marmor'].flatMap((armor, i) => [
		[`${armor}-beagle`, i * 2],
		[`${armor}-dsword`, i * 2 + 1]
	])
);
/** The full-detail rig's right and left foot nodes, where the jets fire from. */
const ARMOR_FEET: Record<string, [number, number]> = {
	harmor: [27, 33],
	larmor: [26, 32],
	marmor: [28, 35]
};
/** How fast spinning items such as repair packs turn, in radians per millisecond. */
const SPIN = 0.002;

const terrainVs = `#version 300 es
in vec2 grid;
in vec3 pos;
in float light;
uniform mat4 viewProj;
out vec2 vGrid;
out vec3 vPos;
out float vLight;
void main() {
	vGrid = grid;
	vPos = pos;
	vLight = light;
	gl_Position = viewProj * vec4(pos, 1.0);
}`;

// Each square's tile is turned and flipped by its flags (bit 0 rotate, 1 flip x, 2 flip y) and
// its rows run against game y. This table is the one under which neighbouring tiles' edges match.
const terrainFs = ({ haze }: TribesMap, size: number) => `#version 300 es
precision highp float;
precision highp sampler2DArray;
in vec2 vGrid;
in vec3 vPos;
in float vLight;
uniform sampler2DArray tiles;
uniform sampler2D squares;
uniform vec3 cam;
uniform vec3 look;
uniform vec3 haze;
out vec4 color;
const mat2 ORIENT[8] = mat2[8](
	mat2(1.0, 0.0, 0.0, -1.0),
	mat2(0.0, -1.0, -1.0, 0.0),
	mat2(-1.0, 0.0, 0.0, -1.0),
	mat2(0.0, -1.0, 1.0, 0.0),
	mat2(1.0, 0.0, 0.0, 1.0),
	mat2(0.0, 1.0, -1.0, 0.0),
	mat2(-1.0, 0.0, 0.0, 1.0),
	mat2(0.0, 1.0, 1.0, 0.0)
);
void main() {
	ivec2 sq = ivec2(mod(floor(vGrid), ${size}.0));
	vec2 info = texelFetch(squares, sq, 0).rg * 255.0;
	int flags = int(info.g + 0.5);
	// An empty square is a hole the mission opened in the terrain.
	if ((flags & 0x38) != 0) discard;
	mat2 m = ORIENT[flags & 7];
	vec2 uv = m * (fract(vGrid) - 0.5) + 0.5;
	vec3 tex = textureGrad(tiles, vec3(uv, info.r), m * dFdx(vGrid), m * dFdy(vGrid)).rgb;
	float f = clamp((dot(vPos - cam, look) - ${haze[0]}.0) / ${haze[1] - haze[0]}.0, 0.0, 1.0);
	color = vec4(mix(tex * vLight, haze, f), 1.0);
}`;

// Models are placed by offset and turn about up, lit by the mission's sun and ambient light.
// Shape vertices (part 0 and up) are first moved by their node's pose; interiors have part -1.
/** How many unshaded texture layers the model shader can take. */
const GLOWS = 32;

const modelVs = `#version 300 es
in vec3 pos;
in vec2 uv;
in float layer;
in vec3 normal;
in float part;
in vec2 light;
uniform mat4 viewProj;
uniform float lightRow;
uniform vec2 lightSize;
uniform mat4 parts[40];
uniform vec3 blinks;
uniform float glows[${GLOWS}];
uniform float blinkFrame;
uniform float texShift;
// A light track: its first and last texture layers and the frame it is on.
uniform vec3 lightTrack;
uniform vec3 offset;
uniform float turn;
uniform vec2 tilt;
uniform vec3 sun;
out vec3 vPos;
out vec3 vUv;
out float vLit;
out vec2 vLight;
// A mission object's turn about the game's y axis and then its x, before the turn about up.
vec3 tip(vec3 v) {
	vec3 g = vec3(v.x, -v.z, v.y);
	g = vec3(cos(tilt.y) * g.x + sin(tilt.y) * g.z, g.y, cos(tilt.y) * g.z - sin(tilt.y) * g.x);
	g = vec3(g.x, cos(tilt.x) * g.y - sin(tilt.x) * g.z, sin(tilt.x) * g.y + cos(tilt.x) * g.z);
	return vec3(g.x, g.z, -g.y);
}
void main() {
	vec3 q = pos;
	vec3 m = normal;
	if (part >= 0.0) {
		mat4 node = parts[int(part)];
		q = (node * vec4(pos, 1.0)).xyz;
		m = mat3(node) * normal;
	}
	q = tip(q);
	m = tip(m);
	float c = cos(turn);
	float s = sin(turn);
	vec3 p = offset + vec3(q.x * c - q.z * s, q.y, q.x * s + q.z * c);
	vec3 n = vec3(m.x * c - m.z * s, m.y, m.x * s + m.z * c);
	// Blinking lights glow, stepping through their blink frames.
	vec3 off = abs(layer - blinks);
	bool lamp = min(off.x, min(off.y, off.z)) < 0.5;
	// So do the other surfaces the game draws unshaded, such as wall displays and lamps.
	bool lit = layer > lightTrack.x - 0.5 && layer < lightTrack.y + 0.5;
	bool glow = lamp || lit;
	for (int i = 0; i < ${GLOWS}; i++) glow = glow || abs(layer - glows[i]) < 0.5;
	vLit = glow ? 1.0 : ${AMBIENT} + ${SUN} * abs(dot(n, sun));
	vUv = vec3(uv, lamp ? layer + blinkFrame : lit ? lightTrack.x + lightTrack.z : layer + texShift);
	// Interior surfaces with a baked lightmap use it in place of the sun (pixel coordinates).
	vLight = light.x < 0.0 ? vec2(-1.0) : (light + vec2(0.0, lightRow)) / lightSize;
	vPos = p;
	gl_Position = viewProj * vec4(p, 1.0);
}`;

const modelFs = ({ haze }: TribesMap) => `#version 300 es
precision highp float;
precision highp sampler2DArray;
in vec3 vPos;
in vec3 vUv;
in float vLit;
in vec2 vLight;
uniform sampler2DArray textures;
uniform sampler2DArray armorTextures;
uniform int armorSkin;
uniform bool muzzleFlash;
uniform float additive;
uniform sampler2D lightmap;
uniform vec3 cam;
uniform vec3 look;
uniform vec3 haze;
out vec4 color;
void main() {
	vec3 lit = vLight.x < 0.0 ? vec3(vLit) : texture(lightmap, vLight).rgb;
	vec4 surface = armorSkin < 0 ? texture(textures, vUv)
		: texture(armorTextures, vec3(vUv.xy, float(armorSkin)));
	vec3 tex = muzzleFlash ? surface.rgb : surface.rgb * lit;
	float f = clamp((dot(vPos - cam, look) - ${haze[0]}.0) / ${haze[1] - haze[0]}.0, 0.0, 1.0);
	// Force fields add their glow, scaled by how far they have faded in.
	if (additive > 0.0) {
		color = vec4(surface.rgb * additive * (1.0 - f), 1.0);
		return;
	}
	color = vec4(mix(tex, haze, f), muzzleFlash ? surface.a : 1.0);
}`;

// The sky is a band of panels around the horizon, repeated twice; below it is haze.
const skyVs = `#version 300 es
in vec2 corner;
out vec2 ndc;
void main() {
	ndc = corner;
	gl_Position = vec4(corner, 0.0, 1.0);
}`;

const skyFs = ({ skyHeight, skyShift = 0 }: TribesMap, panels: number) => `#version 300 es
precision highp float;
in vec2 ndc;
uniform sampler2D sky;
uniform vec3 forward;
uniform vec3 right;
uniform vec3 up;
uniform vec2 spread;
uniform vec3 haze;
out vec4 color;
void main() {
	vec3 dir = normalize(forward + ndc.x * spread.x * right + ndc.y * spread.y * up);
	float elevation = asin(clamp(dir.y, -1.0, 1.0));
	if (elevation <= 0.0) {
		color = vec4(haze, 1.0);
		return;
	}
	float azimuth = atan(dir.x, -dir.z);
	vec2 uv = vec2(azimuth / ${((Math.PI * panels) / 8).toFixed(6)} + ${(skyShift / panels).toFixed(4)}, 1.0 - min(elevation / ${skyHeight}, 1.0));
	// The azimuth jumps where it wraps around; measure its change without that jump so the seam keeps its mip level.
	vec2 dx = dFdx(uv), dy = dFdy(uv);
	dx.x -= round(dx.x);
	dy.x -= round(dy.x);
	color = vec4(textureGrad(sky, uv, dx, dy).rgb, 1.0);
}`;

// Rain drops wrap in a box that follows the camera, falling along the mission's wind.
const rainVs = `#version 300 es
in vec4 seed;
uniform mat4 viewProj;
uniform vec3 cam;
uniform vec3 fall;
uniform float box;
uniform vec3 streak;
out float vFade;
void main() {
	vec3 p = mod(seed.xyz * box + fall - cam + box * 0.5, box) + cam - box * 0.5;
	p -= streak * seed.w;
	vFade = 1.0 - length(p - cam) / box;
	gl_Position = viewProj * vec4(p, 1.0);
}`;

const rainFs = `#version 300 es
precision highp float;
in float vFade;
out vec4 color;
void main() {
	color = vec4(0.75, 0.78, 0.82, 0.35 * clamp(vFade * 1.5, 0.0, 1.0));
}`;

type TerrainData = {
	heights: Uint16Array;
	light: Uint8Array;
	slots: Uint8Array;
	flags: Uint8Array;
	origin: number;
	low: number;
	span: number;
	/** Squares along each side of the block. */
	size: number;
};

const wrap = (v: number, n: number) => ((v % n) + n) % n;
const squareIndex = (size: number, x: number, y: number) => wrap(y, size) * size + wrap(x, size);
const hasTerrain = (map: TerrainData, x: number, y: number) =>
	!(map.flags[squareIndex(map.size, Math.floor(x), Math.floor(y))] & 0x38);

/** Height in meters at fractional square coordinates (game x, game y), bilinear between corners. */
function heightAt(map: TerrainData, gx: number, gy: number) {
	const x0 = Math.floor(gx);
	const y0 = Math.floor(gy);
	const tx = gx - x0;
	const ty = gy - y0;
	const at = (x: number, y: number) =>
		map.heights[wrap(y, map.size) * map.size + wrap(x, map.size)];
	const top = at(x0, y0) * (1 - tx) + at(x0 + 1, y0) * tx;
	const bot = at(x0, y0 + 1) * (1 - tx) + at(x0 + 1, y0 + 1) * tx;
	return map.low + ((top * (1 - ty) + bot * ty) / 65535) * map.span;
}

const toGrid = ({ origin }: TerrainData, x: number, z: number) => [
	(x - origin) / SQUARE,
	(-z - origin) / SQUARE
];

async function loadImage(src: string) {
	const img = new Image();
	img.src = src;
	await img.decode();
	const c = document.createElement('canvas');
	c.width = img.width;
	c.height = img.height;
	const ctx = c.getContext('2d', { willReadFrequently: true })!;
	ctx.drawImage(img, 0, 0);
	return ctx.getImageData(0, 0, img.width, img.height);
}

async function loadTerrain({ terrain, origin, heightRange }: TribesMap): Promise<TerrainData> {
	const res = await fetch(terrain, { signal: AbortSignal.timeout(15000) });
	if (!res.ok) throw new Error(`${terrain} ${res.status}`);
	const buf = await res.arrayBuffer();
	// The block is square: five bytes per square.
	const size = Math.round(Math.sqrt(buf.byteLength / 5));
	const area = size * size;
	return {
		heights: new Uint16Array(buf, 0, area),
		light: new Uint8Array(buf, area * 2, area),
		slots: new Uint8Array(buf, area * 3, area),
		flags: new Uint8Array(buf, area * 4, area),
		origin,
		low: heightRange[0],
		span: heightRange[1],
		size
	};
}

function program(gl: WebGL2RenderingContext, vs: string, fs: string) {
	const p = gl.createProgram()!;
	for (const [type, src] of [
		[gl.VERTEX_SHADER, vs],
		[gl.FRAGMENT_SHADER, fs]
	] as const) {
		const s = gl.createShader(type)!;
		gl.shaderSource(s, src);
		gl.compileShader(s);
		if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? '');
		gl.attachShader(p, s);
	}
	gl.linkProgram(p);
	if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) ?? '');
	return p;
}

function attribute(
	gl: WebGL2RenderingContext,
	p: WebGLProgram,
	name: string,
	data: Float32Array,
	size: number
) {
	const loc = gl.getAttribLocation(p, name);
	gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
	gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
	gl.enableVertexAttribArray(loc);
	gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0);
}

/** Terrain mesh centred between the bases: one vertex per map corner, wrapping the terrain block. */
function terrainMesh(
	gl: WebGL2RenderingContext,
	p: WebGLProgram,
	map: TerrainData,
	centre: number[],
	reach: number
) {
	const [ci, cj] = toGrid(map, centre[0], -centre[1]).map(Math.round);
	const side = reach * 2 + 1;
	const grid = new Float32Array(side * side * 2);
	const pos = new Float32Array(side * side * 3);
	const light = new Float32Array(side * side);
	for (let b = 0; b < side; b++)
		for (let a = 0; a < side; a++) {
			const k = b * side + a;
			const i = ci - reach + a;
			const j = cj - reach + b;
			const sq = wrap(j, map.size) * map.size + wrap(i, map.size);
			grid.set([i, j], k * 2);
			pos.set(
				[
					map.origin + i * SQUARE,
					map.low + (map.heights[sq] / 65535) * map.span,
					-(map.origin + j * SQUARE)
				],
				k * 3
			);
			light[k] = map.light[sq] / 255;
		}
	const index = new Uint32Array((side - 1) * (side - 1) * 6);
	let n = 0;
	for (let b = 0; b < side - 1; b++)
		for (let a = 0; a < side - 1; a++) {
			const k = b * side + a;
			index.set([k, k + 1, k + side, k + 1, k + side + 1, k + side], n);
			n += 6;
		}
	const vao = gl.createVertexArray()!;
	gl.bindVertexArray(vao);
	attribute(gl, p, 'grid', grid, 2);
	attribute(gl, p, 'pos', pos, 3);
	attribute(gl, p, 'light', light, 1);
	gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
	gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, index, gl.STATIC_DRAW);
	gl.bindVertexArray(null);
	return { vao, count: index.length };
}

type ShapeNode = { parent: number; rot: number[]; pos: number[] };
/** A looping sequence: per animated node, keys of [time 0..1, quaternion x y z w, position]. */
type ShapeAnim = { duration: number; tracks: Track[] };
type Track = { node: number; keys: number[][] };
/**
 * Tracks and rest angles for the turret models stored in the mission assets.
 */
type Engage = {
	power: { tracks: Track[] };
	turn: Track[];
	elevate: Track[];
	yaw0: number;
	sign: number;
	restElev: number;
};

type Interiors = {
	models: Record<string, { vertex: number; vertices: number; index: number; indices: number }>;
	shapes: Record<
		string,
		{
			nodes: ShapeNode[];
			anim: ShapeAnim | null;
			engage: Engage | null;
			/** Screens: when (0 to 1 through the loop) each next texture layer shows. */
			frames?: { duration: number; at: number[]; shift: number[] } | null;
			lights?: { first: number; last: number; duration: number; at: number[]; shift: number[] }[];
			cloth?: { duration: number; frames: number; at: number; count: number } | null;
			/** A player armor's sequences, played by `playerAt`. */
			moves?: Record<string, ShapeAnim>;
			/** Force fields: drawn additively; bounds are game-axis corners. */
			additive?: boolean;
			bounds?: [[number, number, number], [number, number, number]];
		}
	>;
	/** `light`: the row where this instance's block starts in the lightmap sheet. */
	placements: {
		model: string;
		pos: number[];
		rot: number;
		tilt?: [number, number];
		light?: number;
		spin?: boolean;
		door?: DoorSettings;
	}[];
	lightmapSize: number[];
	/** The world palette the shared shapes' textures are coloured with, such as lush.day. */
	palette?: string;
	/** First of the five texture layers each blinking light (blue, red, green) steps through. */
	blinks: number[];
	glows?: number[];
};

function lerpRotation(a: number[], b: number[], f: number) {
	const sign = a.reduce((sum, value, k) => sum + value * b[k], 0) < 0 ? -1 : 1;
	const rot = a.map((x, k) => x * (1 - f) + b[k] * sign * f);
	const len = Math.hypot(...rot) || 1;
	return rot.map((x) => x / len);
}

function sampleKeys(keys: number[][], t: number, loop = true) {
	let i = 0;
	while (i < keys.length - 1 && keys[i + 1][0] <= t) i++;
	const a = keys[i];
	const b = keys[loop ? (i + 1) % keys.length : Math.min(i + 1, keys.length - 1)];
	const span = (b[0] > a[0] ? b[0] : 1) - a[0];
	const f = span > 0 ? Math.min(1, Math.max(0, (t - a[0]) / span)) : 0;
	return {
		rot: lerpRotation(a.slice(1, 5), b.slice(1, 5), f),
		pos: [5, 6, 7].map((k) => a[k] + (b[k] - a[k]) * f)
	};
}

/** `inPlace` drops the root's travel across the ground, which the player's own motion supplies. */
type PoseLayer = { anim: ShapeAnim; t: number; weight: number; loop?: boolean; inPlace?: boolean };

/**
 * Writes each node's pose at `time` ms as a column-major matrix into `out`, turned from the
 * shape's z-up axes into the scene's y-up ones.
 */
function posePartsAt(
	shape: Interiors['shapes'][string],
	time: number,
	out: Float32Array,
	play?: PoseLayer[],
	aim?: { yaw: number; pitch: number; deployed: number }
) {
	const local = shape.nodes.map((n) => ({ rot: n.rot, pos: n.pos }));
	let total = 0;
	for (const { anim, t, weight, loop, inPlace } of play ?? []) {
		if (weight < 0.002) continue;
		total += weight;
		const f = weight / total;
		const pose = shape.nodes.slice();
		for (const track of anim.tracks) {
			const node = pose[track.node];
			const sampled = sampleKeys(track.keys, t, loop);
			// The run cycles carry the root a stride forward and loop it back, which snaps the body.
			if (inPlace && node.parent < 0) sampled.pos = [node.pos[0], node.pos[1], sampled.pos[2]];
			pose[track.node] = { ...node, ...sampled };
		}
		for (let i = 0; i < local.length; i++) {
			const a = local[i];
			const b = pose[i];
			local[i] =
				f === 1
					? b
					: {
							rot: lerpRotation(a.rot, b.rot, f),
							pos: a.pos.map((x, k) => x + (b.pos[k] - x) * f)
						};
		}
	}
	if (shape.anim) {
		const t = (time / 1000 / shape.anim.duration) % 1;
		for (const track of shape.anim.tracks) local[track.node] = sampleKeys(track.keys, t);
	}
	// The decoded replay has no turret state, so a turret rests in its placed pose unless aimed.
	if (shape.engage) {
		const e = shape.engage;
		const turn = aim ? aimTurn(e, aim.yaw) : forwardTurn(e);
		const elevate = aim
			? clamp01(e.restElev - (aim.pitch * 180) / Math.PI / ELEVATE_DEGREES)
			: e.restElev;
		for (const [tracks, t] of [
			[e.power.tracks, aim?.deployed ?? 0],
			[e.turn, turn],
			[e.elevate, elevate]
		] as const)
			for (const track of tracks) local[track.node] = sampleKeys(track.keys, t);
	}
	const world: { r: number[]; t: number[] }[] = [];
	const solve = (i: number): { r: number[]; t: number[] } => {
		if (world[i]) return world[i];
		const [x, y, z, w] = local[i].rot;
		const r = [
			1 - 2 * (y * y + z * z),
			2 * (x * y - z * w),
			2 * (x * z + y * w),
			2 * (x * y + z * w),
			1 - 2 * (x * x + z * z),
			2 * (y * z - x * w),
			2 * (x * z - y * w),
			2 * (y * z + x * w),
			1 - 2 * (x * x + y * y)
		];
		const p = local[i].pos;
		const parent = shape.nodes[i].parent;
		if (parent < 0) return (world[i] = { r, t: p });
		const up = solve(parent);
		const mr = (row: number, col: number) =>
			up.r[row * 3] * r[col] + up.r[row * 3 + 1] * r[3 + col] + up.r[row * 3 + 2] * r[6 + col];
		const mt = (row: number) =>
			up.t[row] + up.r[row * 3] * p[0] + up.r[row * 3 + 1] * p[1] + up.r[row * 3 + 2] * p[2];
		return (world[i] = {
			r: [0, 1, 2].flatMap((row) => [0, 1, 2].map((col) => mr(row, col))),
			t: [mt(0), mt(1), mt(2)]
		});
	};
	shape.nodes.forEach((_, i) => {
		const { r, t } = solve(i);
		// Scene x, y, z are shape x, z, -y.
		const rows = [
			[r[0], r[1], r[2], t[0]],
			[r[6], r[7], r[8], t[2]],
			[-r[3], -r[4], -r[5], -t[1]]
		];
		for (let col = 0; col < 4; col++) {
			for (let row = 0; row < 3; row++) out[i * 16 + col * 4 + row] = rows[row][col];
			out[i * 16 + col * 4 + 3] = col === 3 ? 1 : 0;
		}
	});
	return out;
}

/**
 * A stretch of a recorded duel: per player, samples of [ms, x, y, z (game axes), facing], the
 * facing only where the recording has it.
 */
type Duel = {
	length: number;
	players: { name: string; skin: string; samples: number[][] }[];
	discs?: RecordedDisc[];
	explosions?: RecordedExplosion[];
	chat?: ReplayMessage[];
	voices?: ReplayVoice[];
	deaths?: [
		time: number,
		victim: string,
		killer: string | null,
		move: string,
		weapon?: string | null
	][];
	equipment?: [time: number, player: string, weapon: string, evidence?: 'kill' | 'spawn'][];
	bursts?: RecordedBurst[];
	/** grenadeExp blasts from hand grenades and the grenade launcher. */
	grenades?: RecordedExplosion[];
	/** Mortar, plasma and blaster shots rebuilt from kills. */
	shots?: KillShot[];
	/** The recording player's station use: [on ms, off ms]. */
	stations?: [number, number][];
	scoreboard?: ReplayScoreboard;
};
type ReplayDeath = { time: number; end: number; move: string; duration: number };
type Replay = {
	name: string;
	model: string;
	samples: number[][];
	facing: number[];
	walked: number[];
	deaths: ReplayDeath[];
	equipment: [number, string][];
	/** When this player's chaingun fires a round. */
	firing: number[];
	/** Stretches the recording has no position for, outside deaths: [from, to] ms. */
	gaps: [number, number][];
	/** When the player hit the ground hard enough to play the landing sequence. */
	landings: number[];
	aim: { time: number; yaw: number; pitch: number }[];
};

/** Fetches the duel; the header works without it. */
async function loadDuel(file: string): Promise<Duel | null> {
	try {
		const res = await fetch(file, {
			signal: AbortSignal.timeout(15000)
		});
		return res.ok ? ((await res.json()) as Duel) : null;
	} catch {
		return null;
	}
}

/** An explosion's cel mesh and frames, exported by scripts/tribes/export-blast.mjs. */
async function loadBlastAsset(name: string): Promise<BlastAsset | null> {
	try {
		const dir = '/images/tribes/replay';
		const [response, atlas] = await Promise.all([
			fetch(`${dir}/${name}.json`, { signal: AbortSignal.timeout(15000) }),
			loadImage(`${dir}/${name}.png`)
		]);
		if (!response.ok) return null;
		const meta: Omit<BlastAsset, 'atlas'> = await response.json();
		return { ...meta, atlas };
	} catch {
		return null;
	}
}

async function loadDeathMoves(): Promise<Record<string, ShapeAnim>> {
	try {
		const res = await fetch('/images/tribes/replay/heavy-deaths.json', {
			signal: AbortSignal.timeout(15000)
		});
		return res.ok ? await res.json() : {};
	} catch {
		return {};
	}
}

async function loadWeaponAssets() {
	try {
		const dir = '/images/tribes/replay';
		const [res, atlas] = await Promise.all([
			fetch(`${dir}/weapons.bin`, { signal: AbortSignal.timeout(15000) }),
			loadImage(`${dir}/weapons.png`)
		]);
		if (!res.ok) return null;
		const buffer = await res.arrayBuffer();
		const size = new DataView(buffer).getUint32(0, true);
		const { models, layers } = JSON.parse(
			new TextDecoder().decode(new Uint8Array(buffer, 4, size))
		) as {
			models: Record<string, { first: number; count: number }>;
			layers: number;
		};
		return {
			atlas,
			models,
			layers,
			vertices: new Float32Array(buffer, Math.ceil((4 + size) / 4) * 4)
		};
	} catch {
		return null;
	}
}

function sampleIndex(samples: number[][], t: number) {
	let lo = 0;
	let hi = samples.length;
	while (lo < hi) {
		const mid = (lo + hi) >> 1;
		if (samples[mid][0] <= t) lo = mid + 1;
		else hi = mid;
	}
	return Math.max(0, lo - 1);
}

function positionBreak(a: number[], b: number[]) {
	const gap = b[0] - a[0];
	const distance = Math.hypot(b[1] - a[1], b[2] - a[2], b[3] - a[3]);
	return gap > 600 || distance > 12 + gap * 0.12;
}

/** A silence this long in a player's track means the recording lost sight of them. */
const GAP_MS = 1000;
const missingAt = (r: Replay, t: number) => r.gaps.some(([from, to]) => t > from && t < to);

function respawnAt(samples: number[][], time: number, end: number, ghost: boolean) {
	const travel = (a: number[], b: number[]) => Math.hypot(b[1] - a[1], b[2] - a[2], b[3] - a[3]);
	let stillSince: number | undefined;
	for (let i = sampleIndex(samples, time) + 1; i < samples.length && samples[i][0] < end; i++) {
		const a = samples[i - 1];
		const b = samples[i];
		const gap = b[0] - a[0];
		const distance = travel(a, b);
		if (!ghost && gap > 1000) return b[0];
		if (b[0] < time + 700) continue;
		const far = distance > Math.max(24, gap * 0.09);
		const startedMoving = stillSince !== undefined && b[0] - stillSince >= 1200 && distance > 0.15;
		if (far || startedMoving || (gap > 1500 && distance > 8)) {
			if (!ghost) return b[0];
			// A ghost can snap to a static prop, so require sustained movement after reacquiring it.
			const middle = samples[sampleIndex(samples, b[0] + 425)];
			const later = samples[sampleIndex(samples, b[0] + 850)];
			const first = travel(b, middle);
			const second = travel(middle, later);
			if (first > 0.6 && first < 45 && second > 0.6 && second < 45) return b[0];
		}
		stillSince = distance < 0.15 ? (stillSince ?? a[0]) : undefined;
	}
	return end;
}

/** Fills in facing (from travel where the recording has none) and distance walked per sample. */
// The opponent's ghost updates arrive with late-90s latency; averaging nearby updates takes out
// the jitter at the cost of a few tens of milliseconds of exact timing.
const SMOOTH_MS = 120;

/** Weighted average of each position with its neighbours within SMOOTH_MS, never across a break. */
function smoothTrack(samples: number[][]) {
	return samples.map((sample, i) => {
		let total = 1;
		const sum = [sample[1], sample[2], sample[3]];
		for (const step of [-1, 1]) {
			for (let j = i + step, prev = sample; j >= 0 && j < samples.length; j += step) {
				const other = samples[j];
				const distance = Math.abs(other[0] - sample[0]);
				if (
					distance > SMOOTH_MS ||
					positionBreak(...((step > 0 ? [prev, other] : [other, prev]) as [number[], number[]]))
				)
					break;
				const weight = 1 - distance / SMOOTH_MS;
				for (let k = 0; k < 3; k++) sum[k] += other[k + 1] * weight;
				total += weight;
				prev = other;
			}
		}
		return [sample[0], ...sum.map((v) => v / total), ...sample.slice(4)];
	});
}

/** The inventory station's open and working sounds, at the station nearest the player. */
// Hand grenades (Mine.cs, item.cs) go off 2 s after the throw, which adds 9 m/s to the
// thrower's own velocity, under the terrain's 20 m/s² gravity.
const GRENADE_FUSE = 2000;
const GRENADE_THROW = 9;
const GRAVITY = 20;

type GrenadeFlight = {
	from: number;
	land: number;
	to: number;
	origin: number[];
	velocity: number[];
	rest: number[];
};

/** Rebuilds each grenade's throw from its blast: the thrower and flight time whose arc needs a throw nearest 9 m/s. */
function grenadeFlights(
	blasts: RecordedExplosion[],
	players: Replay[],
	ground: (x: number, y: number) => number
): GrenadeFlight[] {
	return blasts.flatMap(([to, bx, by, bz]) => {
		const from = to - GRENADE_FUSE;
		let best: (GrenadeFlight & { miss: number }) | null = null;
		for (const r of players) {
			if (r.gaps.some(([a, b]) => from > a && from < b)) continue;
			const a = r.samples[sampleIndex(r.samples, from - 100)];
			const b = r.samples[sampleIndex(r.samples, from + 100)];
			const p = r.samples[sampleIndex(r.samples, from)];
			if (Math.abs(p[0] - from) > 300) continue;
			const span = (b[0] - a[0]) / 1000;
			const pv =
				span > 0.05 && !positionBreak(a, b)
					? [1, 2, 3].map((k) => (b[k] - a[k]) / span)
					: [0, 0, 0];
			const origin = [p[1], p[2], p[3] + 1.5];
			for (let t = 0.2; t <= 1.95; t += 0.05) {
				const velocity = [
					(bx - origin[0]) / t,
					(by - origin[1]) / t,
					(bz - origin[2] + 0.5 * GRAVITY * t * t) / t
				];
				const miss = Math.abs(Math.hypot(...velocity.map((v, k) => v - pv[k])) - GRENADE_THROW);
				const buried = [0.25, 0.5, 0.75, 0.9].some((part) => {
					const u = t * part;
					const z = origin[2] + velocity[2] * u - 0.5 * GRAVITY * u * u;
					return z < ground(origin[0] + velocity[0] * u, origin[1] + velocity[1] * u) - 0.3;
				});
				if (buried) continue;
				if (!best || miss < best.miss)
					best = { from, land: from + t * 1000, to, origin, velocity, rest: [bx, by, bz], miss };
			}
		}
		return best && best.miss < 12 ? [best] : [];
	});
}

/** Where a thrown grenade is, in scene coordinates. */
function grenadeAt(g: GrenadeFlight, time: number) {
	const t = (Math.min(time, g.land) - g.from) / 1000;
	const [x, y, z] =
		time >= g.land
			? g.rest
			: g.origin.map((v, k) => v + g.velocity[k] * t - (k === 2 ? 0.5 * GRAVITY * t * t : 0));
	return [x, z, -y];
}

type StationVisit = { on: number; off: number; placement: number };

/** Each station visit, at the inventory station (placement index) nearest the player. */
function stationVisits(
	uses: [number, number][],
	player: Replay | undefined,
	placements: { model: string; pos: number[] }[]
): StationVisit[] {
	if (!player) return [];
	return uses.flatMap(([on, off]) => {
		const [, x, y, z] = player.samples[sampleIndex(player.samples, on)];
		let placement = -1;
		let best = Infinity;
		placements.forEach(({ model, pos }, i) => {
			const d = Math.hypot(pos[0] - x, pos[1] - y, pos[2] - z);
			if (model === 'inventory_sta' && d < best) [placement, best] = [i, d];
		});
		return placement < 0 ? [] : [{ on, off, placement }];
	});
}

/** How far a station's opening sequence has run (0 shut, 1 open): it opens on use and closes after. */
function stationOpen(visits: StationVisit[], placement: number, time: number, duration: number) {
	const visit = visits.find(
		(v) => v.placement === placement && time >= v.on && time < v.off + duration
	);
	if (!visit) return 0;
	const opened = clamp01((Math.min(time, visit.off) - visit.on) / duration);
	return time < visit.off ? opened : Math.max(0, opened - (time - visit.off) / duration);
}

/** The station's open and working sounds. */
function stationCues(
	visits: StationVisit[],
	placements: { pos: number[] }[],
	sound: string
): ReplayCue[] {
	return visits.flatMap(({ on, off, placement }) => {
		const { pos } = placements[placement];
		const point = [pos[0], pos[2], -pos[1]];
		return [
			{ time: on, point, url: `${sound}/inv_activate.wav`, level: 0.8, range: [2, 40] },
			{ time: off, point, url: `${sound}/inv_use.wav`, level: 0.8, range: [2, 40] }
		];
	});
}

function replays(duel: Duel, deathMoves: Record<string, ShapeAnim>): Replay[] {
	return duel.players.flatMap(({ name, skin, samples: recorded }) => {
		// A zero horizontal position is a placeholder in the opponent's ghost track.
		const kept = recorded.filter((sample) => sample[1] !== 0 || sample[2] !== 0);
		if (!kept.length) return [];
		const samples = kept[0].length < 5 ? smoothTrack(kept) : kept;
		const facing: number[] = [];
		const walked: number[] = [0];
		const discTimes = new Set(
			(duel.equipment ?? [])
				.filter(
					([, player, weapon, evidence]) =>
						player === name && weapon === 'disc' && evidence === 'spawn'
				)
				.map(([time]) => time)
		);
		const aim = (duel.discs ?? []).flatMap(([time, , , , vx, vy, vz]) => {
			if (!discTimes.has(time) || Math.hypot(vx, vy) <= 5) return [];
			const a = samples[sampleIndex(samples, time - 100)];
			const b = samples[sampleIndex(samples, time + 100)];
			const span = b[0] - a[0];
			const inherit = span > 60 && !positionBreak(a, b) ? 500 / span : 0;
			const x = vx - (b[1] - a[1]) * inherit;
			const y = vy - (b[2] - a[2]) * inherit;
			const z = vz - (b[3] - a[3]) * inherit;
			return [{ time, yaw: Math.atan2(y, x), pitch: Math.atan2(z, Math.hypot(x, y)) }];
		});
		let aimed = 0;
		samples.forEach((p, i) => {
			const a = samples[Math.max(0, i - 4)];
			const b = samples[Math.min(samples.length - 1, i + 4)];
			const dx = b[1] - a[1],
				dy = b[2] - a[2];
			const speed = Math.hypot(dx, dy) / Math.max(0.001, (b[0] - a[0]) / 1000);
			let heading = speed > 2 && speed < 120 ? Math.atan2(dy, dx) : (facing[i - 1] ?? 0);
			while (
				aimed + 1 < aim.length &&
				Math.abs(aim[aimed + 1].time - p[0]) < Math.abs(aim[aimed].time - p[0])
			)
				aimed++;
			const shot = aim[aimed];
			if (shot && p[4] === undefined) {
				// A nearby shot reveals the opponent's aim even when their rotation isn't available.
				const recent = 1 - smooth(200, 1000, Math.abs(shot.time - p[0]));
				heading += turnDelta(heading, shot.yaw) * recent;
			}
			facing.push(p[4] ?? heading);
			if (i)
				walked.push(
					walked[i - 1] +
						(positionBreak(samples[i - 1], p)
							? 0
							: Math.hypot(p[1] - samples[i - 1][1], p[2] - samples[i - 1][2]))
				);
		});
		const victimEvents = (duel.deaths ?? []).filter(([, victim]) => victim === name);
		const deaths = victimEvents.map(([time, , , move], i) => {
			const nextDeath = victimEvents[i + 1]?.[0] ?? duel.length;
			const nextKill = (duel.deaths ?? []).find(
				([at, , killer]) => killer === name && at > time + 6500
			)?.[0];
			const nextShot = (duel.equipment ?? []).find(
				([at, player, weapon, evidence]) =>
					player === name && weapon === 'disc' && evidence === 'spawn' && at > time + 2500
			)?.[0];
			const end = respawnAt(
				samples,
				time,
				Math.min(nextDeath, nextKill ?? nextDeath, nextShot ?? nextDeath),
				samples[0].length < 5
			);
			return { time, end, move, duration: 1000 * (deathMoves[move]?.duration ?? 2.5) };
		});
		const gaps: [number, number][] = [];
		for (let i = 1; i < samples.length; i++) {
			const [from, to] = [samples[i - 1][0], samples[i][0]];
			if (to - from < GAP_MS) continue;
			if (deaths.some(({ time, end }) => from < end && to > time)) continue;
			gaps.push([from, to]);
		}
		const equipment: [number, string][] = (duel.equipment ?? [])
			.filter(([, player]) => player === name)
			.map(([time, , weapon]) => [time, weapon]);
		return [
			{
				name,
				model: `harmor-${skin}`,
				samples,
				facing,
				walked,
				deaths,
				equipment,
				firing: [] as number[],
				gaps,
				landings: [] as number[],
				aim
			}
		];
	});
}

const STRIDE: Record<string, number> = { run: 7, runback: 5, 'side left': 3.5 };
type Ground = (x: number, y: number, height?: number) => number;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
function smooth(from: number, to: number, value: number) {
	const f = clamp01((value - from) / (to - from));
	return f * f * (3 - 2 * f);
}

function turnDelta(a: number, b: number) {
	const delta = b - a;
	return delta - Math.round(delta / (2 * Math.PI)) * 2 * Math.PI;
}

function followAim(r: Replay, time: number, facing: number, pitch: number | undefined) {
	const next = r.aim.findIndex((shot) => shot.time > time);
	const last = next < 0 ? r.aim.at(-1) : (r.aim[next - 1] ?? r.aim[next]);
	if (!last) return { yaw: facing, pitch: pitch ?? 0 };
	const upcoming = r.aim[next] ?? last;
	const blend =
		upcoming === last ? 0 : smooth(Math.max(last.time, upcoming.time - 450), upcoming.time, time);
	const shotYaw = last.yaw + turnDelta(last.yaw, upcoming.yaw) * blend;
	const shotPitch = last.pitch + (upcoming.pitch - last.pitch) * blend;
	return { yaw: r.samples[0].length >= 5 ? facing : shotYaw, pitch: pitch ?? shotPitch };
}

/** Where a replayed player is at `t` ms, which way it faces, and which sequence it plays. */
function playerAt(r: Replay, t: number, ground: Ground) {
	const death = r.deaths.findLast(({ time }) => time <= t);
	if (death && t < death.end) {
		const pose = playerMotionAt(r, Math.min(t, death.time + death.duration), ground);
		return {
			...pose,
			facing: r.facing[sampleIndex(r.samples, death.time - 1)],
			deathMove: death.move,
			jet: 0,
			deathAge: t - death.time
		};
	}
	return { ...easedMotionAt(r, t, ground), deathAge: undefined, deathMove: undefined };
}

// The heavy armor's landing sequence (harmor.DTS).
const LANDING_MS = 1167;
const LANDING_SOUND = 'land_on_ground.wav';
// Blends between sequences ease over this long, as the game's do, rather than snapping.
const BLEND_MS = 150;

/** The motion at `t`, with sequence weights averaged over the last BLEND_MS and the landing sequence after a hard landing. */
function easedMotionAt(r: Replay, t: number, ground: Ground) {
	const now = playerMotionAt(r, t, ground);
	const before = [BLEND_MS / 2, BLEND_MS].map((back) => playerMotionAt(r, t - back, ground).layers);
	const layers = now.layers.map((layer, i) => ({
		...layer,
		weight: (layer.weight + before[0][i].weight + before[1][i].weight) / 3
	}));
	const landed = r.landings.findLast((time) => time <= t);
	const age = landed === undefined ? Infinity : t - landed;
	if (age < LANDING_MS) {
		const hold = 1 - smooth(LANDING_MS * 0.45, LANDING_MS, age);
		for (const layer of layers) layer.weight *= 1 - hold;
		layers.push({ move: 'landing', weight: hold, t: age / LANDING_MS, loop: false });
	}
	return { ...now, layers };
}

function playerMotionAt(r: Replay, t: number, ground: Ground) {
	const s = r.samples;
	const lo = sampleIndex(s, t);
	const hi = Math.min(lo + 1, s.length - 1);
	const a = s[lo],
		b = s[hi];
	const f = positionBreak(a, b)
		? 0
		: Math.min(1, Math.max(0, (t - a[0]) / Math.max(1, b[0] - a[0])));
	const pos = [1, 2, 3].map((k) => a[k] + (b[k] - a[k]) * f);
	const facing = r.facing[lo] + turnDelta(r.facing[lo], r.facing[hi]) * f;
	const pitch = a[6] === undefined ? undefined : a[6] + ((b[6] ?? a[6]) - a[6]) * f;
	const walked = r.walked[lo] + (r.walked[hi] - r.walked[lo]) * f;
	const past = s[sampleIndex(s, t - 140)];
	const future = s[Math.min(s.length - 1, sampleIndex(s, t + 140) + 1)];
	const p = positionBreak(past, a) ? a : past;
	const q = positionBreak(b, future) ? b : future;
	const velocity = (from: number[], to: number[], axis: number) =>
		to[0] - from[0] > 0 && !positionBreak(from, to)
			? ((to[axis] - from[axis]) * 1000) / (to[0] - from[0])
			: 0;
	const [vx, vy, vz] = [1, 2, 3].map((axis) => velocity(p, q, axis));
	const clearance = pos[2] - ground(pos[0], pos[1], pos[2]);
	const air = smooth(0.25, 1.2, clearance);
	const upBefore = velocity(p, a, 3);
	const upAfter = velocity(b, q, 3);
	const accel = ((upAfter - upBefore) * 2000) / Math.max(1, q[0] - p[0]);
	const inputJet = (a[5] ?? 0) * (1 - f) + (b[5] ?? 0) * f;
	// The network track has positions but no jet flag. Thrust counters the game's downward acceleration.
	const inferredJet = air * smooth(-7, 9, accel) * smooth(1.5, 5, Math.hypot(vx, vy, vz));
	const jet = a.length >= 6 ? inputJet : inferredJet;
	const airborne = Math.max(air, 0.8 * jet);
	const locomotion = (1 - airborne) * smooth(0.7, 3.6, Math.hypot(vx, vy));
	const advance = vx * Math.cos(facing) + vy * Math.sin(facing);
	const left = vy * Math.cos(facing) - vx * Math.sin(facing);
	const direction = Math.abs(advance) + Math.abs(left) || 1;
	const stride = (move: string) => (walked / STRIDE[move]) % 1;
	const forward = advance >= 0 ? 'run' : 'runback';
	const jump = (1 - jet) * smooth(1.5, 4, vz) * (1 - smooth(1.2, 3.2, clearance));
	const layers = [
		{ move: 'root', weight: 1 - airborne - locomotion, t: 0 },
		{
			move: forward,
			weight: (locomotion * Math.abs(advance)) / direction,
			t: stride(forward),
			inPlace: true
		},
		{
			move: 'side left',
			weight: (locomotion * Math.abs(left)) / direction,
			t: left < 0 ? 1 - stride('side left') : stride('side left'),
			inPlace: true
		},
		{ move: 'jet', weight: airborne * jet, t: 0 },
		{ move: 'jump run', weight: airborne * jump, t: clamp01(clearance / 3), loop: false },
		{ move: 'fall', weight: airborne * (1 - jet - jump), t: 0 }
	];
	return { pos, facing, pitch, layers, jet };
}

/** Turn that points the barrel along the shape's forward axis, which the mission faces at the enemy. */
function forwardTurn(e: Engage) {
	return aimTurn(e, Math.PI / 2);
}

/** Turn that points the barrel at `yaw`, an angle in the shape's own plane (its forward is π/2). */
function aimTurn(e: Engage, yaw: number) {
	return (((((yaw - e.yaw0) * e.sign) / (2 * Math.PI)) % 1) + 1) % 1;
}

/** Degrees of barrel pitch per unit of the plasma turret's (hellfiregun) elevate track; less is up. */
const ELEVATE_DEGREES = 100;

/**
 * Fetches the interiors file: a uint32 length, JSON (models and their mission placements),
 * then vertices (position, uv, texture layer, normal, shape node, lightmap pixel as float32)
 * and uint32 triangle indices.
 */
async function loadInteriors(file: string) {
	const res = await fetch(file, { signal: AbortSignal.timeout(15000) });
	if (!res.ok) throw new Error(`${file} ${res.status}`);
	const buf = await res.arrayBuffer();
	const len = new DataView(buf).getUint32(0, true);
	const meta = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, len))) as Interiors;
	const start = Math.ceil((4 + len) / 4) * 4;
	const vertexCount = Object.values(meta.models).reduce((n, m) => n + m.vertices, 0);
	const vertices = new Float32Array(buf, start, vertexCount * 12);
	const indices = new Uint32Array(buf, start + vertices.byteLength);
	// Each model's indices count from its own first vertex.
	for (const m of Object.values(meta.models))
		for (let i = m.index; i < m.index + m.indices; i++) indices[i] += m.vertex;
	return { ...meta, vertices, indices };
}

/** The shapes every map shares (stations, turrets, flags, armors), fetched once. */
let sharedShapes: ReturnType<typeof loadInteriors> | null = null;

/**
 * A map's interiors with the shared shapes added after its own models, and one texture sheet with
 * the shapes' cells (in the map's palette) below the map's.
 */
async function loadMapInteriors({ interiors: files }: TribesMap) {
	sharedShapes ??= loadInteriors('/data/tribes/base/shapes.bin');
	sharedShapes.catch(() => (sharedShapes = null));
	const [map, mapImg] = await Promise.all([loadInteriors(files.data), loadImage(files.textures)]);
	const [shapes, shapeImg] = await Promise.all([
		sharedShapes,
		loadImage(`/images/tribes/base/shapes/${map.palette ?? 'lush.day'}.png`)
	]);
	const cell = mapImg.width / 8;
	const offset = (mapImg.height / cell) * 8;
	const vertices = new Float32Array(map.vertices.length + shapes.vertices.length);
	vertices.set(map.vertices);
	vertices.set(shapes.vertices, map.vertices.length);
	const mapVertices = map.vertices.length / 12;
	for (let i = map.vertices.length + 5; i < vertices.length; i += 12) vertices[i] += offset;
	const indices = new Uint32Array(map.indices.length + shapes.indices.length);
	indices.set(map.indices);
	for (let i = 0; i < shapes.indices.length; i++)
		indices[map.indices.length + i] = shapes.indices[i] + mapVertices;
	const shapeModels = Object.fromEntries(
		Object.entries(shapes.models).map(([name, m]) => [
			name,
			{ ...m, vertex: m.vertex + mapVertices, index: m.index + map.indices.length }
		])
	);
	const shapeData = Object.fromEntries(
		Object.entries(shapes.shapes).map(([name, shape]) => [
			name,
			{
				...shape,
				lights: shape.lights?.map((l) => ({ ...l, first: l.first + offset, last: l.last + offset }))
			}
		])
	);
	const image = new ImageData(mapImg.width, mapImg.height + shapeImg.height);
	image.data.set(mapImg.data);
	image.data.set(shapeImg.data, mapImg.data.length);
	return {
		interiors: {
			...map,
			models: { ...map.models, ...shapeModels },
			shapes: shapeData,
			blinks: shapes.blinks.map((layer) => layer + offset),
			glows: shapes.glows?.map((layer) => layer + offset),
			vertices,
			indices
		},
		image
	};
}

function interiorMesh(
	gl: WebGL2RenderingContext,
	p: WebGLProgram,
	vertices: Float32Array,
	indices?: Uint32Array
) {
	const vao = gl.createVertexArray()!;
	gl.bindVertexArray(vao);
	gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
	gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);
	for (const [name, size, at] of [
		['pos', 3, 0],
		['uv', 2, 3],
		['layer', 1, 5],
		['normal', 3, 6],
		['part', 1, 9],
		['light', 2, 10]
	] as const) {
		const loc = gl.getAttribLocation(p, name);
		gl.enableVertexAttribArray(loc);
		gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 48, at * 4);
	}
	if (indices) {
		gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
		gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);
	}
	gl.bindVertexArray(null);
	return vao;
}

/** Uploads a sheet of square tiles as a mipmapped texture array, one layer per tile. */
function textureArray(
	gl: WebGL2RenderingContext,
	img: ImageData,
	size: number,
	layers: number,
	wrap: number
) {
	const tex = gl.createTexture();
	gl.bindTexture(gl.TEXTURE_2D_ARRAY, tex);
	gl.texStorage3D(gl.TEXTURE_2D_ARRAY, Math.log2(size) + 1, gl.RGBA8, size, size, layers);
	const cols = img.width / size;
	const layer = new Uint8Array(size * size * 4);
	for (let k = 0; k < layers; k++) {
		const ox = (k % cols) * size;
		const oy = Math.floor(k / cols) * size;
		for (let y = 0; y < size; y++) {
			const row = ((oy + y) * img.width + ox) * 4;
			layer.set(img.data.subarray(row, row + size * 4), y * size * 4);
		}
		gl.texSubImage3D(
			gl.TEXTURE_2D_ARRAY,
			0,
			0,
			0,
			k,
			size,
			size,
			1,
			gl.RGBA,
			gl.UNSIGNED_BYTE,
			layer
		);
	}
	gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
	gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
	gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
	gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_S, wrap);
	gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_T, wrap);
	const aniso = gl.getExtension('EXT_texture_filter_anisotropic');
	if (aniso) gl.texParameterf(gl.TEXTURE_2D_ARRAY, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8);
	return tex;
}

function lookAt(eye: number[], target: number[]) {
	const sub = (a: number[], b: number[]) => a.map((v, i) => v - b[i]);
	const norm = (a: number[]) => {
		const l = Math.hypot(...a);
		return a.map((v) => v / l);
	};
	const cross = (a: number[], b: number[]) => [
		a[1] * b[2] - a[2] * b[1],
		a[2] * b[0] - a[0] * b[2],
		a[0] * b[1] - a[1] * b[0]
	];
	const forward = norm(sub(target, eye));
	const right = norm(cross(forward, [0, 1, 0]));
	const up = cross(right, forward);
	return { forward, right, up };
}

/** Loads a mission (and a recording, if given) and sets up WebGL2; null where either fails. */
/** A one-pixel image of a solid colour (0 to 1 channels), for missions without a sky. */
function solidImage([r, g, b]: number[]) {
	return new ImageData(new Uint8ClampedArray([r * 255, g * 255, b * 255, 255]), 1, 1);
}

/** Fetches what a map's scene needs, so a recording can be added later without loading it twice. */
export async function loadReplayMap(mission: TribesMap) {
	await afterPaint();
	const withShapes = loadMapInteriors(mission);
	return Promise.all([
		loadTerrain(mission),
		withShapes.then(({ interiors }) => interiors),
		loadImage(mission.world.tiles),
		mission.world.sky
			? loadImage(mission.world.sky)
			: Promise.resolve(solidImage(mission.skyColor ?? [0.6, 0.6, 0.6])),
		withShapes.then(({ image }) => image),
		loadImage(mission.interiors.lightmaps),
		loadBlastAsset('bluex'),
		loadBlastAsset('fiery'),
		loadImage('/images/tribes/replay/armors.png').catch(() => null),
		loadDeathMoves(),
		loadWeaponAssets()
	]);
}

// Snowflakes wrap in the same box, falling along the mission's wind with a little sway.
const snowVs = `#version 300 es
in vec4 seed;
uniform mat4 viewProj;
uniform vec3 cam;
uniform vec3 fall;
uniform float box;
uniform float time;
uniform float flake;
out float vFade;
void main() {
	vec3 p = mod(seed.xyz * box + fall - cam + box * 0.5, box) + cam - box * 0.5;
	float phase = seed.w * 6.2832;
	p.xz += vec2(sin(time * 1.3 + phase), cos(time * 1.1 + phase * 1.7)) * 0.35;
	float d = length(p - cam);
	vFade = 1.0 - d / box;
	gl_Position = viewProj * vec4(p, 1.0);
	gl_PointSize = clamp(flake / max(d, 0.5), 1.5, 10.0);
}`;

const snowFs = `#version 300 es
precision highp float;
in float vFade;
out vec4 color;
void main() {
	float r = length(gl_PointCoord - 0.5) * 2.0;
	if (r > 1.0) discard;
	color = vec4(0.95, 0.96, 1.0, 0.8 * clamp(vFade * 1.5, 0.0, 1.0) * (1.0 - r * r));
}`;

type MapAssets = Awaited<ReturnType<typeof loadReplayMap>>;

/** The live bot match for a mission that asks for bots, on its outdoor drop points. */
function createBots(
	mission: TribesMap,
	map: TerrainData,
	interiors: Interiors,
	collision: ReturnType<typeof createBaseCollision>,
	ground: Ground,
	deathMoves: Record<string, ShapeAnim>
) {
	const flags = ['beagle', 'dsword'].map(
		(skin) => interiors.placements.find(({ model }) => model === `flag-${skin}`)?.pos
	);
	if (!mission.bots || !mission.spawns || !flags.every(Boolean)) return null;
	const sceneOf = (p: number[]): [number, number, number] => [p[0], p[2], -p[1]];
	const terrainAt = (x: number, y: number) => {
		const [gx, gy] = toGrid(map, x, -y);
		return heightAt(map, gx, gy);
	};
	// Drop points inside a base are on its floors, high above the ground or under a roof.
	const outdoors = mission.spawns.map((team) => {
		const open = team.filter(
			([x, y, h]) => h - terrainAt(x, y) < 3 && !collision.hasCover(sceneOf([x, y, h + 1]))
		);
		return open.length ? open : team;
	});
	return createBotMatch(
		{
			ground,
			move: (from, to) => {
				const [x, h, z] = collision.slide(sceneOf(from), sceneOf(to), (p) =>
					terrainAt(p[0], -p[2])
				);
				return [x, -z, h];
			},
			solid: (p) => p[2] < terrainAt(p[0], p[1]) || collision.touches(sceneOf(p)),
			flags: flags as GameVec[],
			spawns: outdoors,
			nav: mission.botNav,
			// The export keeps no teams, so a turret belongs to the team whose flag is nearer.
			turrets: interiors.placements.flatMap(({ model, pos, rot }, placement) => {
				if (model !== 'hellfiregun') return [];
				const reach = flags.map((f) => Math.hypot(f![0] - pos[0], f![1] - pos[1]));
				const team = reach[0] <= reach[1] ? 0 : 1;
				return [{ placement, team, pos: [pos[0], pos[1], pos[2]] as GameVec, rot }];
			})
		},
		{
			perTeam: mission.bots,
			deathMoves: Object.fromEntries(
				Object.entries(deathMoves).map(([name, move]) => [name, move.duration * 1000])
			)
		}
	);
}

/** Rain streaks around the camera. */
const RAIN_DROPS = 1800;
const RAIN_BOX = 30;
const SNOW_FLAKES = 2500;

export async function createReplayScene(
	mission: TribesMap,
	recording?: TribesReplay,
	assets?: Promise<MapAssets>
): Promise<ReplayScene | null> {
	const { bases, observers: OBSERVERS } = mission;
	const CENTRE = [(bases[0][0] + bases[1][0]) / 2, (bases[0][1] + bases[1][1]) / 2];
	const DUEL_VIEW = 1 + OBSERVERS.length;
	await afterPaint();
	const canvas = document.createElement('canvas');
	const gl = canvas.getContext('webgl2', { antialias: true });
	if (!gl) return null;
	try {
		const [
			[
				map,
				interiors,
				tileImg,
				skyImg,
				interiorImg,
				lightImg,
				blast,
				grenadeBlast,
				armorImg,
				deaths,
				weapons
			],
			duel
		] = await Promise.all([
			assets ?? loadReplayMap(mission),
			recording ? loadDuel(recording.file) : null
		]);
		await afterPaint();
		const players = duel ? replays(duel, deaths) : [];
		const killShots = shotFlights(duel?.shots ?? []);
		const shotBlasts = await Promise.all(
			(['mortar', 'plasma'] as const).map(async (weapon) => {
				const events: RecordedExplosion[] = killShots
					.filter((f) => f.weapon === weapon)
					.map((f): RecordedExplosion => [f.time + f.flight, f.to[0], -f.to[2], f.to[1]])
					.sort((a, b) => a[0] - b[0]);
				const asset = events.length ? await loadBlastAsset(`${weapon}ex`) : null;
				return { events, asset };
			})
		);
		const baseCollision = createBaseCollision(interiors);
		const groundAt: Ground = (x, y, height) => {
			if (height !== undefined && baseCollision.hasSupport(x, height, -y)) return height;
			const [gx, gy] = toGrid(map, x, -y);
			return heightAt(map, gx, gy);
		};
		const bots = !duel
			? createBots(mission, map, interiors, baseCollision, groundAt, deaths)
			: null;
		const projectiles = createProjectileRenderer(
			gl,
			program,
			duel?.discs ?? [],
			duel?.explosions ?? [],
			groundAt,
			blast,
			players.length > 0 || !!bots,
			!!weapons?.models['disc-shell'],
			duel?.grenades,
			grenadeBlast,
			shotBlasts
		);
		const scenePoint = (p: number[], rise = 0): [number, number, number] => [
			p[0],
			p[2] + rise,
			-p[1]
		];
		const standing = (name: string, time: number, other: boolean) => {
			const r = players.find((p) => (p.name === name) !== other);
			const at = r && playerAt(r, time, groundAt);
			return at && at.deathAge === undefined ? at.pos : null;
		};
		const visits = stationVisits(duel?.stations ?? [], players[0], interiors?.placements ?? []);
		const thrown = grenadeFlights(duel?.grenades ?? [], players, groundAt);
		const shots = chaingunShots(
			duel?.bursts ?? [],
			(name, time) => {
				const pos = standing(name, time, false);
				return pos && scenePoint(pos, 1.4);
			},
			(name, time) => {
				const pos = standing(name, time, true);
				return pos && scenePoint(pos, 1.2);
			},
			(p) => {
				const [gx, gy] = toGrid(map, p[0], p[2]);
				return p[1] < heightAt(map, gx, gy) || baseCollision.touches(p);
			}
		);
		for (const r of players) r.firing = shots.filter((s) => s.player === r.name).map((s) => s.time);
		const sound = '/audio/tribes/replay';
		const near: [number, number] = [5, 40];
		const cues: ReplayCue[] = [
			...shots.flatMap((shot): ReplayCue[] => [
				{
					time: shot.time,
					point: shot.origin,
					url: `${sound}/machinegun.wav`,
					level: 0.45,
					range: [10, 100],
					duration: 0.2
				},
				{
					time: shot.time + shot.flight,
					point: shot.impact,
					url: `${sound}/ricoche${shot.variant + 1}.wav`,
					level: 0.5,
					range: near
				}
			]),
			...(duel?.bursts ?? []).flatMap(([from, to, name]) =>
				[
					[from, 'machgun3'],
					[to, 'machgun2']
				].flatMap(([time, file]): ReplayCue[] => {
					const pos = standing(name, +time, false);
					return pos
						? [
								{
									time: +time,
									point: scenePoint(pos),
									url: `${sound}/${file}.wav`,
									level: 0.5,
									range: near
								}
							]
						: [];
				})
			),
			...(duel?.grenades ?? []).map(
				([time, x, y, z]): ReplayCue => ({
					time,
					point: [x, z, -y],
					url: `${sound}/bxplo3.wav`,
					level: 0.85,
					range: [8, 500]
				})
			),
			...killShots.flatMap((f): ReplayCue[] => {
				const [fire, boom] = {
					mortar: ['mortar_fire', 'shockexp'],
					plasma: ['plasma2', 'explo4'],
					blaster: [null, 'energyexp']
				}[f.weapon] ?? [null, null];
				return [
					...(fire
						? [
								{
									time: f.time,
									point: f.from,
									url: `${sound}/${fire}.wav`,
									level: 0.5,
									range: near
								}
							]
						: []),
					...(boom
						? [
								{
									time: f.time + f.flight,
									point: f.to,
									url: `${sound}/${boom}.wav`,
									level: f.weapon === 'mortar' ? 0.85 : 0.6,
									range: [8, f.weapon === 'mortar' ? 500 : 200] as [number, number]
								}
							]
						: [])
				];
			}),
			...stationCues(visits, interiors?.placements ?? [], sound),
			...players.flatMap((r) => {
				const steps = footstepCues(r.samples, (x, y, height) =>
					baseCollision.hasSupport(x, height, -y)
						? { height, hard: true }
						: { height: groundAt(x, y), hard: false }
				);
				r.landings = steps.filter(({ url }) => url.endsWith(LANDING_SOUND)).map(({ time }) => time);
				return steps;
			})
		];
		const effectPose = new Float32Array(40 * 16);
		const stationPose = new Float32Array(40 * 16);

		await afterPaint();
		const terrainProg = program(gl, terrainVs, terrainFs(mission, map.size));
		const modelProg = program(gl, modelVs, modelFs(mission));
		// Sky sheets are eight panels shown twice around, or sixteen shown once.
		const skyProg = program(gl, skyVs, skyFs(mission, skyImg.width >= 16 * 128 ? 16 : 8));
		const rainProg = mission.rain ? program(gl, rainVs, rainFs) : null;
		const rainVao = rainProg ? gl.createVertexArray() : null;
		if (rainProg && rainVao) {
			// Each drop is a line: a seed per end, both sharing the drop's random place in the box.
			const seeds = new Float32Array(RAIN_DROPS * 2 * 4);
			const count = Math.round(RAIN_DROPS * Math.min(1, mission.rain!.intensity));
			for (let i = 0; i < count; i++) {
				const seed = [Math.random(), Math.random(), Math.random()];
				seeds.set([...seed, 0, ...seed, 1], i * 8);
			}
			gl.bindVertexArray(rainVao);
			attribute(gl, rainProg, 'seed', seeds, 4);
			gl.bindVertexArray(null);
		}
		const rainCount = mission.rain
			? Math.round(RAIN_DROPS * Math.min(1, mission.rain.intensity)) * 2
			: 0;
		// Wind is in game axes; the game's fall speed is far faster than reads well here.
		const rainVelocity = mission.rain
			? [mission.rain.wind[0] * 0.3, mission.rain.wind[2] * 0.3, -mission.rain.wind[1] * 0.3]
			: [0, 0, 0];
		const ru = rainProg
			? Object.fromEntries(
					['viewProj', 'cam', 'fall', 'box', 'streak'].map((n) => [
						n,
						gl.getUniformLocation(rainProg, n)
					])
				)
			: {};
		const snowProg = mission.snow && !mission.rain ? program(gl, snowVs, snowFs) : null;
		const snowVao = snowProg ? gl.createVertexArray() : null;
		const snowCount = mission.snow
			? Math.round(SNOW_FLAKES * Math.min(1, mission.snow.intensity))
			: 0;
		if (snowProg && snowVao) {
			const seeds = new Float32Array(snowCount * 4).map(() => Math.random());
			gl.bindVertexArray(snowVao);
			attribute(gl, snowProg, 'seed', seeds, 4);
			gl.bindVertexArray(null);
		}
		// The same scale as rain, so snow keeps the mission's slower fall next to it.
		const snowVelocity = mission.snow
			? [mission.snow.wind[0] * 0.3, mission.snow.wind[2] * 0.3, -mission.snow.wind[1] * 0.3]
			: [0, 0, 0];
		const snowU = snowProg
			? Object.fromEntries(
					['viewProj', 'cam', 'fall', 'box', 'time', 'flake'].map((n) => [
						n,
						gl.getUniformLocation(snowProg, n)
					])
				)
			: {};
		const doors = interiors.placements.map(({ model, door }) =>
			door ? createForceFieldDoor(door, interiors.shapes[model]?.bounds ?? null) : null
		);
		let sheltered = false;
		// Enough ground to reach the mission's visible distance from either base, at least 800 m.
		const spread = Math.hypot(bases[0][0] - bases[1][0], bases[0][1] - bases[1][1]) / 2;
		const reach = Math.max(100, Math.ceil((spread + mission.haze[1] + 100) / SQUARE));
		const terrain = terrainMesh(gl, terrainProg, map, CENTRE, reach);
		const interiorVao = interiorMesh(gl, modelProg, interiors.vertices, interiors.indices);
		const weaponVao = weapons ? interiorMesh(gl, modelProg, weapons.vertices) : null;

		const skyVao = gl.createVertexArray()!;
		gl.bindVertexArray(skyVao);
		attribute(gl, skyProg, 'corner', new Float32Array([-1, -1, 3, -1, -1, 3]), 2);
		gl.bindVertexArray(null);

		gl.activeTexture(gl.TEXTURE0);
		textureArray(gl, tileImg, 64, Math.max(...map.slots) + 1, gl.CLAMP_TO_EDGE);
		gl.activeTexture(gl.TEXTURE3);
		let interiorLayers = 0;
		for (let i = 5; i < interiors.vertices.length; i += 12)
			interiorLayers = Math.max(interiorLayers, interiors.vertices[i] + 1);
		// Eight cells to a row.
		textureArray(gl, interiorImg, interiorImg.width / 8, interiorLayers, gl.REPEAT);
		if (armorImg) {
			gl.activeTexture(gl.TEXTURE6);
			textureArray(gl, armorImg, 256, armorImg.width / 256, gl.REPEAT);
		}
		if (weapons) {
			gl.activeTexture(gl.TEXTURE7);
			textureArray(gl, weapons.atlas, 128, weapons.layers, gl.REPEAT);
		}
		gl.activeTexture(gl.TEXTURE4);
		gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
		gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, lightImg);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

		const squares = new Uint8Array(map.size * map.size * 2);
		for (let i = 0; i < map.size * map.size; i++) squares.set([map.slots[i], map.flags[i]], i * 2);
		gl.activeTexture(gl.TEXTURE1);
		gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
		gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
		gl.texImage2D(
			gl.TEXTURE_2D,
			0,
			gl.RG8,
			map.size,
			map.size,
			0,
			gl.RG,
			gl.UNSIGNED_BYTE,
			squares
		);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);

		gl.activeTexture(gl.TEXTURE2);
		gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
		gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, skyImg);
		gl.generateMipmap(gl.TEXTURE_2D);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

		// The sky's bottom row fades into the haze, so the haze matches it.
		const haze = [0, 1, 2].map((c) => {
			let sum = 0;
			const y = skyImg.height - 1;
			for (let x = 0; x < skyImg.width; x++) sum += skyImg.data[(y * skyImg.width + x) * 4 + c];
			return sum / skyImg.width / 255;
		});
		const sun = [
			Math.sin(mission.sun.azimuth) * Math.cos(mission.sun.incidence),
			Math.sin(mission.sun.incidence),
			-Math.cos(mission.sun.azimuth) * Math.cos(mission.sun.incidence)
		];

		const uniforms = (p: WebGLProgram, names: string[]) =>
			Object.fromEntries(names.map((n) => [n, gl.getUniformLocation(p, n)]));
		const tu = uniforms(terrainProg, ['viewProj', 'tiles', 'squares', 'cam', 'look', 'haze']);
		const mu = uniforms(modelProg, [
			'viewProj',
			'offset',
			'turn',
			'tilt',
			'sun',
			'textures',
			'armorTextures',
			'armorSkin',
			'muzzleFlash',
			'additive',
			'cam',
			'look',
			'haze',
			'parts',
			'blinks',
			'glows',
			'blinkFrame',
			'texShift',
			'lightTrack',
			'lightmap',
			'lightRow',
			'lightSize'
		]);
		// Points the shader at a shape's light track and the frame it is on, or at none.
		const setLightTrack = (
			light: NonNullable<Interiors['shapes'][string]['lights']>[number] | undefined,
			clock: number
		) => {
			if (!light) return gl.uniform3f(mu.lightTrack, -9, -9, 0);
			const t = (clock / 1000 / light.duration) % 1;
			let shift = 0;
			light.at.forEach((from, k) => {
				if (t >= from) shift = light.shift[k];
			});
			gl.uniform3f(mu.lightTrack, light.first, light.last, shift);
		};
		const poses = Object.fromEntries(
			Object.keys(interiors.shapes).map((name) => [name, new Float32Array(40 * 16)])
		);
		for (const [name, shape] of Object.entries(interiors.shapes))
			if (!shape.anim) posePartsAt(shape, 0, poses[name]);
		const su = uniforms(skyProg, ['sky', 'forward', 'right', 'up', 'spread', 'haze']);
		const baseHeight = (bases[0][2] + bases[1][2]) / 2;
		const views = [
			'Cinematic Cam',
			...OBSERVERS.map(([name]) => name),
			// Only the recording player's track is smooth enough to follow; the others' are pieced together.
			...(players.length === 2 ? ['Duel Cam'] : []),
			...(players.length ? [`Follow ${players[0].name}`] : []),
			...(bots?.bots.map(({ name }) => `Follow ${name}`) ?? [])
		];
		const botBlasts = bots && blast ? createBlastDraw(gl, program, bots.blasts, blast) : null;
		const plasmaAsset = bots?.turrets.length ? await loadBlastAsset('plasmaex') : null;
		const boltBlasts =
			bots && plasmaAsset ? createBlastDraw(gl, program, bots.plasmaBlasts, plasmaAsset) : null;
		let shownBotTime = 0;
		let shownFollowed: Bot | null = null;
		const turretAt = new Map(bots?.turrets.map((turret) => [turret.placement, turret]) ?? []);

		let seen = { eye: [0, 0, 0], target: [0, 0, 1] };
		let previousFree: FreeCamera | undefined;
		let previousEye: number[] = [];
		let jetSounds: ReplayJetSound[] = [];

		return {
			spots: views.length,
			views,
			jetSounds: () => jetSounds,
			ground: (x, y) => groundAt(x, y),
			botChat: () => (bots ? { messages: bots.chat, time: shownBotTime } : null),
			botHud: () =>
				bots && {
					time: Math.max(0, shownBotTime),
					followed: shownFollowed && {
						health: shownFollowed.alive
							? Math.max(0, shownFollowed.health) / ARMORS[shownFollowed.armor].maxDamage
							: 0,
						energy: shownFollowed.energy / ARMORS[shownFollowed.armor].maxEnergy,
						spotted: bots.spotted(shownFollowed)
					}
				},
			rainSheltered: () => sheltered,
			replay: duel
				? {
						length: duel.length,
						chat: duel.chat,
						absent: players.flatMap(({ name, gaps }) =>
							gaps.map(([from, to]) => ({ player: name, from, to }))
						),
						scoreboard: duel.scoreboard,
						kills: (duel.deaths ?? []).map(([time, victim, killer]) => ({
							time,
							victim,
							killer,
							message: duel.chat?.find(([at, , sender]) => at === time && !sender)?.[1]
						})),
						flights: projectiles?.flights ?? [],
						explosions: duel.explosions ?? [],
						voices: duel.voices ?? [],
						deathCues: players.flatMap((r) =>
							r.deaths.map(({ time }) => {
								const [x, y, z] = playerAt(r, time, groundAt).pos;
								return { time, point: [x, z, -y] };
							})
						),
						cues,
						hums: (interiors?.placements ?? [])
							.filter(({ model }) => model === 'inventory_sta')
							.map(({ pos }) => ({
								url: `${sound}/inv_power.wav`,
								level: 0.35,
								point: [pos[0], pos[2] + 1, -pos[1]],
								range: [1, 10] as [number, number]
							}))
					}
				: null,
			camera() {
				const d = seen.target.map((x, k) => x - seen.eye[k]);
				const len = Math.hypot(d[0], d[1], d[2]) || 1;
				return {
					eye: seen.eye.slice(),
					yaw: Math.atan2(d[0], d[2]),
					pitch: Math.asin(d[1] / len)
				};
			},
			draw(clock, w, h, spot, zoom, free, replayClock = clock) {
				const dpr = Math.min(devicePixelRatio, 2);
				const pw = Math.round(w * dpr);
				const ph = Math.round(h * dpr);
				if (canvas.width !== pw || canvas.height !== ph) {
					canvas.width = pw;
					canvas.height = ph;
				}
				gl.viewport(0, 0, pw, ph);

				let eye: number[];
				let target: number[];
				const watch = OBSERVERS[spot - 1];
				const followed = players[spot - DUEL_VIEW - 1];
				const replayTime = duel ? replayClock % duel.length : 0;
				bots?.step(clock);
				const botTime = clock - BOT_DELAY;
				shownBotTime = botTime;
				const followedBot = bots?.bots[spot - DUEL_VIEW]?.spawned
					? bots.bots[spot - DUEL_VIEW]
					: undefined;
				shownFollowed = followedBot ?? null;
				const follow = followed
					? { r: followed, time: replayTime }
					: followedBot
						? { r: followedBot.track, time: botTime }
						: null;
				if (free) {
					const from = free === previousFree ? previousEye : free.eye;
					// Squares the mission opened have no ground to stop the camera.
					eye = baseCollision.slide(from, free.eye, (p) => {
						const [gx, gy] = toGrid(map, p[0], p[2]);
						return hasTerrain(map, gx, gy) ? groundAt(p[0], -p[2]) + 1.5 : -Infinity;
					});
					free.eye = eye.slice();
					previousEye = eye;
					const flat = Math.cos(free.pitch);
					target = [
						eye[0] + Math.sin(free.yaw) * flat,
						eye[1] + Math.sin(free.pitch),
						eye[2] + Math.cos(free.yaw) * flat
					];
				} else if (follow) {
					const at = playerAt(follow.r, follow.time, groundAt);
					const [x, y, z] = at.pos;
					const aim = followAim(follow.r, follow.time, at.facing, at.pitch);
					const c = Math.cos(aim.yaw);
					const s = Math.sin(aim.yaw);
					const flat = Math.cos(aim.pitch);
					const anchor = [x, z + 1.65, -y];
					eye = [x - 7.5 * c - 1.1 * s, z + 3.4, -y + 7.5 * s - 1.1 * c];
					// Sample the short sightline so a ski slope does not hide the followed player.
					for (const f of [0, 0.25, 0.5, 0.75]) {
						const gx = eye[0] + (x - eye[0]) * f;
						const gy = -eye[2] + (y + eye[2]) * f;
						eye[1] = Math.max(eye[1], (groundAt(gx, gy) + 0.7 - f * anchor[1]) / (1 - f));
					}
					eye = baseCollision.shorten(anchor, eye);
					target = [x + c * flat * 18, anchor[1] + Math.sin(aim.pitch) * 18, -y - s * flat * 18];
				} else if (spot === DUEL_VIEW && players.length) {
					// Circles slowly around the middle of the fight, a little above it.
					const mid = [0, 1, 2].map(
						(k) =>
							players.reduce((sum, r) => sum + playerAt(r, replayTime, groundAt).pos[k], 0) /
							players.length
					);
					const a = clock * 0.0001;
					target = [mid[0], mid[2] + 1, -mid[1]];
					eye = [target[0] + Math.cos(a) * 25, target[1] + 8, target[2] + Math.sin(a) * 25];
					const [ex, ey] = toGrid(map, eye[0], eye[2]);
					eye[1] = Math.max(eye[1], heightAt(map, ex, ey) + 3);
				} else if (watch) {
					// The game's own view, panning gently either side; zooming out backs away along it.
					const [, gx, gy, gz, tilt, heading] = watch;
					const yaw = heading + Math.sin(clock * 0.00015) * 0.12;
					const look = [
						-Math.sin(yaw) * Math.cos(tilt),
						Math.sin(tilt),
						-Math.cos(yaw) * Math.cos(tilt)
					];
					const back = (zoom - 1) * 40;
					eye = [gx - look[0] * back, gz - look[1] * back, -gy - look[2] * back];
					const [ex, ey] = toGrid(map, eye[0], eye[2]);
					eye[1] = Math.max(eye[1], heightAt(map, ex, ey) + 2);
					target = eye.map((x, k) => x + look[k] * 100);
				} else {
					const angle = clock * 0.000018 + 0.6;
					const radius = 380 * zoom;
					const centre = [CENTRE[0], baseHeight, -CENTRE[1]];
					eye = [centre[0] + Math.cos(angle) * radius, 0, centre[2] + Math.sin(angle) * radius];
					let ground = 0;
					for (let k = 0; k <= 12; k++) {
						const [gx, gy] = toGrid(
							map,
							eye[0] + ((centre[0] - eye[0]) * k) / 12,
							eye[2] + ((centre[2] - eye[2]) * k) / 12
						);
						ground = Math.max(ground, heightAt(map, gx, gy));
					}
					eye[1] = Math.max(ground + 15, baseHeight + 5);
					// Aim a little left of the midpoint so the bases sit clear of the logo.
					const aim = Math.atan2(centre[0] - eye[0], centre[2] - eye[2]) + 0.23;
					const pitch = Math.atan2(centre[1] - 25 - eye[1], radius) + 0.09;
					target = [
						eye[0] + Math.sin(aim) * radius,
						eye[1] + Math.tan(pitch) * radius,
						eye[2] + Math.cos(aim) * radius
					];
				}
				previousFree = free;
				seen = { eye, target };
				sheltered = !!(mission.rain || mission.snow) && baseCollision.hasCover(eye);
				const { forward, right, up } = lookAt(eye, target);

				const tanX = 1;
				const tanY = (tanX * h) / w;
				const near = free || follow ? 0.25 : 1;
				const far = 2000;
				const view = [
					right[0],
					up[0],
					-forward[0],
					0,
					right[1],
					up[1],
					-forward[1],
					0,
					right[2],
					up[2],
					-forward[2],
					0,
					-(right[0] * eye[0] + right[1] * eye[1] + right[2] * eye[2]),
					-(up[0] * eye[0] + up[1] * eye[1] + up[2] * eye[2]),
					forward[0] * eye[0] + forward[1] * eye[1] + forward[2] * eye[2],
					1
				];
				const proj = [
					1 / tanX,
					0,
					0,
					0,
					0,
					1 / tanY,
					0,
					0,
					0,
					0,
					-(far + near) / (far - near),
					-1,
					0,
					0,
					(-2 * far * near) / (far - near),
					0
				];
				const viewProj = new Float32Array(16);
				for (let c = 0; c < 4; c++)
					for (let r = 0; r < 4; r++) {
						let s = 0;
						for (let k = 0; k < 4; k++) s += proj[k * 4 + r] * view[c * 4 + k];
						viewProj[c * 4 + r] = s;
					}

				gl.disable(gl.DEPTH_TEST);
				gl.useProgram(skyProg);
				gl.uniform1i(su.sky, 2);
				gl.uniform3fv(su.forward, forward);
				gl.uniform3fv(su.right, right);
				gl.uniform3fv(su.up, up);
				gl.uniform2f(su.spread, tanX, tanY);
				gl.uniform3fv(su.haze, haze);
				gl.bindVertexArray(skyVao);
				gl.drawArrays(gl.TRIANGLES, 0, 3);

				gl.enable(gl.DEPTH_TEST);
				gl.clear(gl.DEPTH_BUFFER_BIT);
				gl.useProgram(terrainProg);
				gl.uniformMatrix4fv(tu.viewProj, false, viewProj);
				gl.uniform1i(tu.tiles, 0);
				gl.uniform1i(tu.squares, 1);
				gl.uniform3fv(tu.cam, eye);
				gl.uniform3fv(tu.look, forward);
				gl.uniform3fv(tu.haze, haze);
				gl.bindVertexArray(terrain.vao);
				gl.drawElements(gl.TRIANGLES, terrain.count, gl.UNSIGNED_INT, 0);

				gl.useProgram(modelProg);
				setLightTrack(undefined, 0);
				gl.uniformMatrix4fv(mu.viewProj, false, viewProj);
				gl.uniform3fv(mu.sun, sun);
				gl.uniform3fv(mu.cam, eye);
				gl.uniform3fv(mu.look, forward);
				gl.uniform3fv(mu.haze, haze);
				gl.uniform1i(mu.textures, 3);
				gl.uniform1i(mu.armorTextures, armorImg ? 6 : 3);
				gl.uniform1i(mu.armorSkin, -1);
				gl.uniform1i(mu.muzzleFlash, 0);
				gl.uniform1f(mu.additive, 0);
				gl.uniform1i(mu.lightmap, 4);
				gl.uniform2f(mu.lightSize, interiors.lightmapSize[0], interiors.lightmapSize[1]);
				gl.bindVertexArray(interiorVao);
				for (const [name, shape] of Object.entries(interiors.shapes))
					if (shape.anim) posePartsAt(shape, clock, poses[name]);
				// One fade-in for each of the four stops the light makes along the panel per loop.
				const lamp = interiors.shapes.solar_med?.anim;
				// Maps without a solar panel blink on its 2.9 s loop all the same.
				const step = ((clock / 1000 / (lamp?.duration ?? 2.9)) * 4) % 1;
				const blinks = [0, 1, 2].map((k) => interiors.blinks?.[k] ?? -10);
				gl.uniform3fv(mu.blinks, blinks);
				gl.uniform1fv(
					mu.glows,
					Array.from({ length: GLOWS }, (_, k) => interiors.glows?.[k] ?? -10)
				);
				gl.uniform1f(mu.blinkFrame, Math.floor(step * 5));
				const fields: number[] = [];
				interiors.placements.forEach(({ model, pos, rot, tilt, light, spin }, index) => {
					if (interiors.shapes[model]?.additive) {
						fields.push(index);
						return;
					}
					gl.uniform1f(mu.lightRow, light ?? 0);
					const m = interiors.models[model];
					const opening = interiors.shapes[model]?.moves?.activate;
					const open = opening
						? stationOpen(visits, index, replayTime, opening.duration * 1000)
						: 0;
					if (opening && open > 0) {
						posePartsAt(interiors.shapes[model], 0, stationPose, [
							{ anim: opening, t: open, weight: 1, loop: false }
						]);
						gl.uniformMatrix4fv(mu.parts, false, stationPose);
					} else if (turretAt.has(index)) {
						const turret = turretAt.get(index)!;
						posePartsAt(interiors.shapes[model], 0, stationPose, undefined, {
							yaw: turret.yaw - turret.rot,
							pitch: turret.pitch,
							deployed: turret.deployed
						});
						gl.uniformMatrix4fv(mu.parts, false, stationPose);
					} else if (poses[model]) gl.uniformMatrix4fv(mu.parts, false, poses[model]);
					gl.uniform3f(mu.offset, pos[0], pos[2], -pos[1]);
					gl.uniform1f(mu.turn, -rot - (spin ? clock * SPIN : 0));
					gl.uniform2f(mu.tilt, tilt?.[0] ?? 0, tilt?.[1] ?? 0);
					const screen = interiors.shapes[model]?.frames;
					let shift = 0;
					if (screen) {
						const at = (clock / 1000 / screen.duration) % 1;
						screen.at.forEach((t, k) => {
							if (at >= t) shift = screen.shift[k];
						});
					}
					gl.uniform1f(mu.texShift, shift);
					setLightTrack(interiors.shapes[model]?.lights?.[0], clock);
					const cloth = interiors.shapes[model]?.cloth;
					if (!cloth) {
						gl.drawElements(gl.TRIANGLES, m.indices, gl.UNSIGNED_INT, m.index * 4);
						return;
					}
					// Cloth frames follow the solid parts, one block of indices per frame.
					const frame = Math.floor(((clock / 1000 / cloth.duration) % 1) * cloth.frames);
					gl.drawElements(gl.TRIANGLES, cloth.at, gl.UNSIGNED_INT, m.index * 4);
					const at = m.index + cloth.at + frame * cloth.count;
					gl.drawElements(gl.TRIANGLES, cloth.count, gl.UNSIGNED_INT, at * 4);
				});
				// The recorded duel loops; each player's legs follow the ground it covers.
				const jets: ReplayJet[] = [];
				jetSounds = [];
				const actors: { r: Replay; time: number; live: Bot | null }[] = [
					...(duel ? players : [])
						.filter((r) => !missingAt(r, replayTime))
						.map((r) => ({ r, time: replayTime, live: null })),
					...(bots?.bots ?? [])
						.filter((live) => live.spawned)
						.map((live) => ({ r: live.track, time: botTime, live }))
				];
				for (const { r, time, live } of actors) {
					const shape = interiors.shapes[r.model];
					const model = interiors.models[r.model];
					if (!shape?.moves || !model) continue;
					const at = playerAt(r, time, groundAt);
					const death = at.deathMove ? (shape.moves[at.deathMove] ?? deaths[at.deathMove]) : null;
					const pose =
						death && at.deathAge !== undefined
							? [
									{
										anim: death,
										t: Math.min(1, at.deathAge / (death.duration * 1000)),
										weight: 1,
										loop: false
									}
								]
							: at.layers.map(({ move, ...layer }) => ({
									...layer,
									anim: shape.moves?.[move] ?? shape.moves!.root
								}));
					posePartsAt(shape, 0, poses[r.model], pose);
					gl.uniformMatrix4fv(mu.parts, false, poses[r.model]);
					gl.uniform1i(mu.armorSkin, armorImg ? (armorSkins[r.model] ?? -1) : -1);
					gl.uniform1f(mu.lightRow, 0);
					gl.uniform1f(mu.texShift, 0);
					setLightTrack(undefined, 0);
					gl.uniform3f(mu.offset, at.pos[0], at.pos[2], -at.pos[1]);
					gl.uniform1f(mu.turn, Math.PI / 2 - at.facing);
					gl.uniform2f(mu.tilt, 0, 0);
					gl.drawElements(gl.TRIANGLES, model.indices, gl.UNSIGNED_INT, model.index * 4);
					if (at.jet > 0.07) {
						const [x, y, z] = at.pos;
						const turn = Math.PI / 2 - at.facing;
						const [c, s] = [Math.cos(turn), Math.sin(turn)];
						const matrices = poses[r.model];
						const feet = ARMOR_FEET[r.model.split('-')[0]].map((node): [number, number, number] => {
							const i = node * 16 + 12;
							const [px, py, pz] = matrices.subarray(i, i + 3);
							return [x + px * c - pz * s, z + py - 0.12, -y + px * s + pz * c];
						});
						jetSounds.push({
							player: r.name,
							point: feet[0].map((v, k) => (v + feet[1][k]) / 2),
							strength: at.jet
						});
						for (const origin of feet) {
							jets.push({
								origin,
								direction: [-0.36 * s, -0.93, 0.36 * c],
								strength: at.jet
							});
						}
					}
					if (!weapons || at.deathAge !== undefined) continue;
					const equip = r.equipment.findLast(([at]) => at <= time + 350);
					const lastRespawn = r.deaths.findLast(({ end }) => end <= time)?.end ?? -Infinity;
					const chainFlash = r.firing.some((at) => time >= at && time - at < 60);
					const spinning = live
						? live.weapon === 'chaingun'
						: r.firing.some((at) => Math.abs(at - time) < 1500);
					// Bots always hold their weapon; the recording only shows one around when it was used.
					if (!live && !spinning && (!equip || equip[0] < lastRespawn || time - equip[0] > 6000))
						continue;
					const weapon =
						weapons.models[live?.weapon ?? (spinning ? 'chaingun' : (equip?.[1] ?? ''))];
					if (!weapon) continue;
					gl.bindVertexArray(weaponVao);
					gl.uniform1i(mu.textures, 7);
					gl.uniform1i(mu.armorSkin, -1);
					gl.drawArrays(gl.TRIANGLES, weapon.first, weapon.count);
					if (chainFlash) {
						const flash = weapons.models['chaingun-flash'];
						gl.enable(gl.BLEND);
						gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
						gl.depthMask(false);
						gl.uniform1i(mu.muzzleFlash, 1);
						gl.drawArrays(gl.TRIANGLES, flash.first, flash.count);
						gl.uniform1i(mu.muzzleFlash, 0);
						gl.depthMask(true);
						gl.disable(gl.BLEND);
					}
					gl.uniform1i(mu.textures, 3);
					gl.bindVertexArray(interiorVao);
				}
				if (weapons && (players.length || bots)) {
					// Discs, tracers and ricochet sparks use the game's shapes, placed through part 10.
					const place = (x: number[], y: number[], z: number[], at: number[], name: string) => {
						const model = weapons.models[name];
						if (!model) return;
						effectPose.set([...x, 0, ...y, 0, ...z, 0, 0, 0, 0, 1], 160);
						gl.uniformMatrix4fv(mu.parts, false, effectPose);
						gl.uniform3f(mu.offset, at[0], at[1], at[2]);
						gl.drawArrays(gl.TRIANGLES, model.first, model.count);
					};
					gl.bindVertexArray(weaponVao);
					gl.uniform1i(mu.textures, 7);
					gl.uniform1i(mu.armorSkin, -1);
					gl.uniform1f(mu.lightRow, 0);
					gl.uniform1f(mu.turn, 0);
					gl.uniform2f(mu.tilt, 0, 0);
					const discPoses = [
						...(projectiles?.flights ?? [])
							.filter((d) => replayTime >= d.time && replayTime < d.time + d.duration)
							.map((d) => ({ ...d, age: replayTime - d.time })),
						...(bots?.projectiles ?? [])
							.filter(
								(d) => d.kind === 'disc' && botTime >= d.time && botTime < (d.end ?? Infinity)
							)
							.map((d) => ({
								origin: scenePoint(d.origin),
								velocity: scenePoint(d.vel).map((v) => v / 1000),
								age: botTime - d.time
							}))
					].map((d) => {
						const age = d.age;
						const at = d.origin.map((v, k) => v + d.velocity[k] * age);
						const flat = Math.hypot(d.velocity[0], d.velocity[2]) || 1;
						const ahead = [d.velocity[0] / flat, 0, d.velocity[2] / flat];
						const spin = age * 0.03;
						const [c, s] = [Math.cos(spin), Math.sin(spin)];
						const side = [-ahead[2], 0, ahead[0]];
						const x = side.map((v, k) => v * c + ahead[k] * s);
						const y = ahead.map((v, k) => v * c - side[k] * s);
						return { x, y, at };
					});
					for (const { x, y, at } of discPoses) place(x, y, [0, 1, 0], at, 'disc-shell');
					for (const g of thrown) {
						if (replayTime < g.from || replayTime >= g.to) continue;
						const spin = (Math.min(replayTime, g.land) - g.from) * 0.012;
						const [c, s] = [Math.cos(spin), Math.sin(spin)];
						place([1, 0, 0], [0, c, s], [0, -s, c], grenadeAt(g, replayTime), 'grenade');
					}
					for (const f of killShots) {
						const age = replayTime - f.time;
						if (f.weapon !== 'mortar' || age < 0 || age >= f.flight) continue;
						const { at, dir } = shotAt(f, age);
						const flat = Math.hypot(dir[0], dir[2]) || 1;
						const side = [-dir[2] / flat, 0, dir[0] / flat];
						const lift = [
							side[1] * dir[2] - side[2] * dir[1],
							side[2] * dir[0] - side[0] * dir[2],
							side[0] * dir[1] - side[1] * dir[0]
						];
						place(side, dir, lift, at, 'mortar-shell');
					}
					gl.enable(gl.BLEND);
					gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
					gl.depthMask(false);
					gl.uniform1i(mu.muzzleFlash, 1);
					for (const { x, y, at } of discPoses) place(x, y, [0, 1, 0], at, 'disc-glow');
					for (const f of killShots) {
						const age = replayTime - f.time;
						if (age < 0 || age >= f.flight || f.weapon === 'mortar') continue;
						const { at, dir } = shotAt(f, age);
						const flat = Math.hypot(dir[0], dir[2]) || 1;
						const side = [-dir[2] / flat, 0, dir[0] / flat];
						const lift = [
							side[1] * dir[2] - side[2] * dir[1],
							side[2] * dir[0] - side[0] * dir[2],
							side[0] * dir[1] - side[1] * dir[0]
						];
						place(side, dir, lift, at, f.weapon === 'plasma' ? 'plasma-bolt' : 'tracer');
					}
					for (const bolt of bots?.projectiles ?? []) {
						const age = botTime - bolt.time;
						if (bolt.kind !== 'fusion' || age < 0 || botTime >= (bolt.end ?? Infinity)) continue;
						const at = scenePoint(bolt.origin.map((v, k) => v + (bolt.vel[k] * age) / 1000));
						const speed = Math.hypot(...bolt.vel) || 1;
						const dir = scenePoint(bolt.vel).map((v) => v / speed);
						const flat = Math.hypot(dir[0], dir[2]) || 1;
						const side = [-dir[2] / flat, 0, dir[0] / flat];
						const lift = [
							side[1] * dir[2] - side[2] * dir[1],
							side[2] * dir[0] - side[0] * dir[2],
							side[0] * dir[1] - side[1] * dir[0]
						];
						place(side, dir, lift, at, 'fusion-bolt');
					}
					const first = shots.findIndex((s) => s.time > replayTime - 2000);
					const rounds: {
						time: number;
						age: number;
						direction: number[];
						flight: number;
						impact: number[];
						variant: number;
						head: number[];
						spark: boolean;
					}[] = [];
					for (let i = Math.max(0, first); i < shots.length && shots[i].time <= replayTime; i++) {
						const shot = shots[i];
						const age = replayTime - shot.time;
						rounds.push({ ...shot, age, head: tracerAt(shot, age), spark: true });
					}
					for (const shot of bots?.shots ?? []) {
						const age = botTime - shot.time;
						if (age < 0 || age > shot.flight + SPARK_MS) continue;
						const origin = scenePoint(shot.origin);
						const direction = scenePoint(shot.dir);
						const along = (ms: number) =>
							origin.map((v, k) => v + (direction[k] * shot.speed * ms) / 1000);
						rounds.push({
							time: shot.time,
							age,
							direction,
							flight: shot.flight,
							impact: along(shot.flight),
							variant: shot.variant,
							head: along(age),
							spark: shot.weapon === 'chaingun'
						});
					}
					for (const shot of rounds) {
						const { age, head } = shot;
						const d = shot.direction;
						if (age < shot.flight) {
							const flat = Math.hypot(d[0], d[2]) || 1;
							const side = [-d[2] / flat, 0, d[0] / flat];
							const lift = [
								side[1] * d[2] - side[2] * d[1],
								side[2] * d[0] - side[0] * d[2],
								side[0] * d[1] - side[1] * d[0]
							];
							place(
								side,
								d,
								lift,
								head.map((v, k) => v - d[k] * 2),
								'tracer'
							);
						} else if (shot.spark && age < shot.flight + SPARK_MS) {
							const spark = (age - shot.flight) / SPARK_MS;
							const turn = shot.variant * 2.1 + shot.time;
							const [c, s] = [Math.cos(turn), Math.sin(turn)];
							gl.uniform1f(mu.texShift, Math.min(9, Math.floor(spark * 10)));
							place(
								right.map((v, k) => v * c + up[k] * s),
								up.map((v, k) => v * c - right[k] * s),
								forward,
								shot.impact,
								'chain-spark'
							);
							gl.uniform1f(mu.texShift, 0);
							setLightTrack(undefined, 0);
						}
					}
					gl.uniform1i(mu.muzzleFlash, 0);
					gl.depthMask(true);
					gl.disable(gl.BLEND);
					gl.uniform1i(mu.textures, 3);
				}
				projectiles?.draw(
					duel ? replayTime : botTime,
					viewProj,
					eye,
					right,
					up,
					forward,
					w / tanX,
					jets
				);
				if (botBlasts || boltBlasts) {
					gl.enable(gl.BLEND);
					gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
					gl.depthMask(false);
					const scale = (p: number[]) => {
						const depth = forward.reduce((sum, dir, k) => sum + dir * (p[k] - eye[k]), 0);
						return (2 * Math.max(0, depth)) / (w / tanX);
					};
					botBlasts?.(botTime, viewProj, right, up, forward, scale);
					boltBlasts?.(botTime, viewProj, right, up, forward, scale);
					gl.depthMask(true);
					gl.disable(gl.BLEND);
				}
				if (fields.length) {
					gl.useProgram(modelProg);
					gl.bindVertexArray(interiorVao);
					gl.uniform1i(mu.textures, 3);
					gl.uniform1i(mu.armorSkin, -1);
					gl.uniform1f(mu.lightRow, 0);
					gl.enable(gl.BLEND);
					gl.blendFunc(gl.ONE, gl.ONE);
					gl.depthMask(false);
					for (const index of fields) {
						const { model, pos, rot, tilt } = interiors.placements[index];
						const m = interiors.models[model];
						const door = doors[index]?.(clock, free ? eye : undefined);
						const at = door?.pos ?? pos;
						const turn = door ? door.rot[2] : rot;
						const [pitch, roll] = door ? door.rot : (tilt ?? [0, 0]);
						const fade = door?.opacity ?? 1;
						if (fade <= 0.01) continue;
						if (poses[model]) gl.uniformMatrix4fv(mu.parts, false, poses[model]);
						gl.uniform3f(mu.offset, at[0], at[2], -at[1]);
						gl.uniform1f(mu.turn, -turn);
						gl.uniform2f(mu.tilt, pitch, roll);
						const screen = interiors.shapes[model]?.frames;
						let shift = 0;
						if (screen) {
							const t = (clock / 1000 / screen.duration) % 1;
							screen.at.forEach((from, k) => {
								if (t >= from) shift = screen.shift[k];
							});
						}
						gl.uniform1f(mu.texShift, shift);
						gl.uniform1f(mu.additive, fade);
						setLightTrack(undefined, 0);
						gl.drawElements(gl.TRIANGLES, m.indices, gl.UNSIGNED_INT, m.index * 4);
					}
					gl.uniform1f(mu.additive, 0);
					gl.uniform1f(mu.texShift, 0);
					setLightTrack(undefined, 0);
					gl.depthMask(true);
					gl.disable(gl.BLEND);
				}
				if (rainProg && rainVao && !sheltered) {
					gl.useProgram(rainProg);
					gl.bindVertexArray(rainVao);
					gl.uniformMatrix4fv(ru.viewProj, false, viewProj);
					gl.uniform3fv(ru.cam, eye);
					gl.uniform3fv(
						ru.fall,
						rainVelocity.map((v) => (v * clock) / 1000)
					);
					gl.uniform1f(ru.box, RAIN_BOX);
					gl.uniform3fv(
						ru.streak,
						rainVelocity.map((v) => v * 0.025)
					);
					gl.enable(gl.BLEND);
					gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
					gl.depthMask(false);
					gl.drawArrays(gl.LINES, 0, rainCount);
					gl.depthMask(true);
					gl.disable(gl.BLEND);
				}
				if (snowProg && snowVao && !sheltered) {
					gl.useProgram(snowProg);
					gl.bindVertexArray(snowVao);
					gl.uniformMatrix4fv(snowU.viewProj, false, viewProj);
					gl.uniform3fv(snowU.cam, eye);
					gl.uniform3fv(
						snowU.fall,
						snowVelocity.map((v) => (v * clock) / 1000)
					);
					gl.uniform1f(snowU.box, RAIN_BOX);
					gl.uniform1f(snowU.time, clock / 1000);
					gl.uniform1f(snowU.flake, canvas.height * 0.06);
					gl.enable(gl.BLEND);
					gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
					gl.depthMask(false);
					gl.drawArrays(gl.POINTS, 0, snowCount);
					gl.depthMask(true);
					gl.disable(gl.BLEND);
				}
				gl.bindVertexArray(null);
				return canvas;
			},
			dispose() {
				void afterPaint().then(() => gl.getExtension('WEBGL_lose_context')?.loseContext());
			}
		};
	} catch {
		gl.getExtension('WEBGL_lose_context')?.loseContext();
		return null;
	}
}
