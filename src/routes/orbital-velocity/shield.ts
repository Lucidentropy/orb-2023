import { DAMAGE_TYPES } from '$lib/data/orbitalVelocity/weapons';
import type { DamageType, LinearColor, ShieldSting } from '$lib/types/orbitalVelocity';
import { STRAIN_ZONES } from '$lib/orbitalVelocity/shieldStrain';
import { compileProgram } from './compileProgram';
import { SHIP_FLOATS } from './modelMesh';

const SLICES = 48;
const AROUND = 40;
/** How far the shield is from the hull, in model units. */
const ROOM = 0.06;
/** The most hits that show at once. */
export const MOST_HITS = 8;
/** Seconds that a hit can be seen. */
const HIT_SECONDS = 1.5;
/** Seconds for the glow left where a shield was hit to fade to about a third. */
export const SPOT_SECONDS = 2.6;
/** The most places on a shield that hold a glow at once. */
export const MOST_SPOTS = 6;
/** How strong a spot's glow can get. From 1 it turns amber, and near this white-hot. */
export const MOST_SPOT = 4;
/** How much faster than the hit fades its ripples spread, so the mark lingers after they pass. */
const RIPPLE_PACE = (HIT_SECONDS / 0.8).toFixed(3);
/** Pixels across one cell of the pattern that shows around a hit. */
const CELL = 7;
const COLOR: LinearColor = [0.16, 0.48, 1];

/** How each kind of damage shows on a shield, in the order the shader has them. */
const STYLES: DamageType[] = ['energy', 'kinetic', 'explosive', 'thermal', 'emp'];
/** Weapons that sting a shield in a way of their own, which come after the kinds of damage. */
const STINGS: ShieldSting[] = ['breaker', 'phase', 'soft'];
const STING_TINTS: Record<ShieldSting, LinearColor> = {
	breaker: [1, 0.08, 0.34],
	phase: [0.72, 0.3, 1],
	soft: [0.5, 0.8, 1]
};

const VERTEX = `#version 300 es
layout(location = 0) in vec3 aPosition;
layout(location = 1) in vec3 aNormal;
uniform mat3 uRotation;
uniform float uReach;
uniform vec2 uNudge;
uniform float uPerspective;
out vec3 vPlace;
out vec3 vNormal;
void main() {
	vPlace = aPosition;
	vNormal = uRotation * aNormal;
	vec3 at = uRotation * aPosition;
	float distance = max(0.25, 1.0 - at.z * uPerspective);
	gl_Position = vec4(at.xy / uReach + uNudge * distance, 0.0, distance);
}`;

const FRAGMENT = `#version 300 es
precision highp float;
in vec3 vPlace;
in vec3 vNormal;
/** Where each hit is, and how long ago from 0 to 1. */
uniform vec4 uHits[${MOST_HITS}];
/** Its strength, how far it spreads in model units, and which kind of damage it was. */
uniform vec3 uLooks[${MOST_HITS}];
uniform vec3 uTints[${MOST_HITS}];
/** How hot each zone of the shield is: four bands from the tail, left then right in each. */
uniform float uStrain[${STRAIN_ZONES}];
/** Places that hold a glow from the fire they took: where, how far it spreads, and how strong. */
uniform vec4 uSpots[${MOST_SPOTS}];
uniform vec3 uSpotTints[${MOST_SPOTS}];
/** Cells of the pattern for each model unit. */
uniform float uCells;
uniform float uTime;
out vec4 color;

float hash(vec2 p) {
	return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

float noise(vec2 p) {
	vec2 i = floor(p);
	vec2 f = fract(p);
	f = f * f * (3.0 - 2.0 * f);
	return mix(
		mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
		mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
		f.y
	);
}

/** How close a place is to the edge of its six-sided cell, 0 to 1, and a number for the cell. */
vec2 honeycomb(vec2 p) {
	const vec2 size = vec2(1.0, 1.7320508);
	vec2 a = mod(p, size) - size * 0.5;
	vec2 b = mod(p - size * 0.5, size) - size * 0.5;
	vec2 near = dot(a, a) < dot(b, b) ? a : b;
	vec2 cell = p - near;
	vec2 q = abs(near);
	float edge = max(q.x, q.x * 0.5 + q.y * 0.8660254) * 2.0;
	return vec2(edge, hash(cell));
}

void main() {
	vec3 normal = normalize(vNormal);
	if (normal.z < 0.0) discard;
	// Worked out once, however many hits there are.
	vec2 cell = honeycomb(vPlace.xy * uCells);
	float seam = smoothstep(0.8, 0.97, cell.x);
	float twinkle = step(0.55, fract(cell.y * 7.0 + uTime * 3.0));
	float cloud = noise(vPlace.xy * uCells * 0.22 + uTime * 2.6);
	float arcs = smoothstep(0.05, 0.0, abs(noise(vPlace.xy * uCells * 0.12 - uTime * 4.0) - 0.5));
	float jag = smoothstep(0.07, 0.0, abs(noise(vPlace.xy * uCells * 0.7 + 9.1) - 0.5));
	// Heat is blended between the zones around this place.
	float band = clamp((vPlace.y + 1.0) * 2.0 - 0.5, 0.0, 3.0);
	int low = int(floor(band));
	int high = min(low + 1, 3);
	float side = smoothstep(-0.35, 0.35, vPlace.x);
	float part = band - float(low);
	float heat = mix(
		mix(uStrain[low * 2], uStrain[low * 2 + 1], side),
		mix(uStrain[high * 2], uStrain[high * 2 + 1], side),
		part
	);
	// What the places hit again and again hold: the shot's color, then amber, then white-hot.
	float held = 0.0;
	vec3 holding = vec3(0.0);
	for (int i = 0; i < ${MOST_SPOTS}; i++) {
		float level = uSpots[i].w;
		if (level <= 0.0) continue;
		vec2 off = vPlace.xy - uSpots[i].xy;
		// More fire makes a spot hotter rather than much wider.
		float here = min(level, 1.3) * exp(-dot(off, off) / (uSpots[i].z * uSpots[i].z));
		vec3 tint = mix(uSpotTints[i], vec3(1.0, 0.5, 0.12), smoothstep(1.0, 2.2, level));
		tint = mix(tint, vec3(1.0, 0.95, 0.85), smoothstep(2.6, 3.8, level));
		float full = smoothstep(cell.y, cell.y + 0.4, here);
		holding += tint * min(here, 1.6) * (seam * 0.9 + (1.0 - seam) * (0.06 + 0.3 * full));
		held = max(held, min(here, 1.0));
	}
	// A place that already glows shows each new hit less, so heavy fire builds up rather than flickers.
	float damp = 1.0 - 0.5 * held;
	vec3 light = vec3(0.0);
	for (int i = 0; i < ${MOST_HITS}; i++) {
		float age = uHits[i].w;
		float moved = age * ${RIPPLE_PACE};
		float strength = uLooks[i].x * damp;
		if (strength <= 0.0) continue;
		float size = uLooks[i].y;
		float kind = uLooks[i].z;
		vec3 off = vPlace - uHits[i].xyz;
		float far = length(vec3(off.xy, off.z * 0.4)) / size;
		float fade = (1.0 - age) * (1.0 - age);
		float spot = exp(-far * far * 3.5);
		float ring = exp(-pow((far - 0.2 - moved * 1.6) * 5.0, 2.0)) * 0.6;
		float reach = exp(-far * far * 2.4);
		// Whole cells light up one after another as the hit spreads over them.
		float wave = exp(-pow((far - 0.1 - moved * 1.3) * 3.2, 2.0)) * (1.0 - seam);
		float cells = wave * (0.25 + 0.75 * step(0.35, cell.y)) * exp(-far * 0.9);
		// Spikes thrown out from the middle, a different set for each hit.
		float around = atan(off.y, off.x) + float(i) * 1.7;
		float spikes = pow(abs(sin(around * 3.5)), 24.0) * exp(-far * (2.6 - moved * 1.4));
		float here;
		if (kind < 0.5) {
			// Energy: a soft bloom, one ripple, and the cells around it lit along their seams.
			here = spot + ring * 0.7 + cells * 0.8 + reach * (seam * 0.8 + 0.06);
		} else if (kind < 1.5) {
			// Kinetic: a hard point, spikes, and tight ripples racing off it.
			float ripples = pow(max(sin(far * 16.0 - moved * 34.0), 0.0), 6.0) * exp(-far * 1.6);
			here = exp(-far * far * 14.0) * 1.6 + spikes * 0.9 + ripples * 0.7;
			here += reach * seam * twinkle * 0.7;
		} else if (kind < 2.5) {
			// Explosive: a wide wash that boils, and a slow thick ring.
			float thick = exp(-pow((far - 0.15 - moved * 1.1) * 2.6, 2.0)) * 0.7;
			here = spot * (0.7 + cloud * 0.9) + thick + cells * 0.6;
			here += reach * (cloud * 0.35 + seam * 0.3);
		} else if (kind < 3.5) {
			// Thermal: whole cells glow and are slow to cool.
			fade = 1.0 - age * age;
			here = spot * 0.8 + reach * (1.0 - seam) * (0.25 + 0.6 * step(cell.y, 1.0 - age)) * cloud;
		} else if (kind < 4.5) {
			// EMP: arcs crawl over far more of the shield than was hit.
			float wide = exp(-far * far * 0.12);
			here = spot * 0.6 + wide * (arcs * 1.3 + seam * twinkle * 0.5) + ring * 0.5;
		} else if (kind < 5.5) {
			// Shield breakers: a white-hot core, long spikes and jagged cracks tearing outward.
			float torn = exp(-far * far * 0.9) * step(far, 0.3 + moved * 2.2);
			float flash = step(0.5, fract(uTime * 14.0 + cell.y * 5.0));
			here = exp(-far * far * 9.0) * 2.4 + spikes * 2.0 + torn * (jag * 1.6 + seam * 0.7) * (0.5 + 0.5 * flash);
			here += cells * 1.2;
		} else if (kind < 6.5) {
			// Phase shots: the shield puckers inward around a hole where the shot went through.
			float closing = exp(-pow((far - max(0.0, 0.9 - moved * 1.5)) * 5.0, 2.0));
			float hole = smoothstep(0.0, 0.22, far);
			here = (closing * 1.3 + reach * seam * twinkle * 0.9 + spot * 0.4) * hole;
		} else {
			// Soft: a wide, faint wash and nothing sharp.
			here = exp(-far * far * 0.9) * (0.35 + 0.25 * cloud) + ring * 0.25;
		}
		light += uTints[i] * strength * fade * here;
	}
	float rim = pow(1.0 - normal.z, 2.0);
	light *= 0.4 + 1.5 * rim;
	vec3 warmth = vec3(0.0);
	warmth = holding * 0.55 * (0.6 + 1.1 * rim);
	if (heat > 0.5) {
		// A zone close to breaking shows it: cells glow amber in clumps, then crack and shatter.
		float warm = clamp((heat - 0.5) / 0.5, 0.0, 1.0);
		float clump = noise(vPlace.xy * uCells * 0.12 + 3.7);
		float order = cell.y * 0.4 + clump * 0.6;
		float hot = smoothstep(order, order + 0.18, warm * 0.8);
		vec3 amber = mix(vec3(0.25, 0.55, 1.0), vec3(1.0, 0.5, 0.14), smoothstep(0.1, 0.7, hot * warm));
		float glow = (seam * 0.8 + (1.0 - seam) * (0.05 + 0.12 * cloud)) * hot * hot;
		float broken = clamp((heat - 0.95) / 0.6, 0.0, 1.0);
		float shattered = step(order, broken * 0.75 + 0.15) * step(0.95, heat);
		float crack = smoothstep(0.06, 0.0, abs(noise(vPlace.xy * uCells * 1.9 + cell.y * 31.0) - 0.5));
		float flicker = 0.5 + 0.5 * step(0.35, fract(cell.y * 13.0 + uTime * 9.0));
		// A shattered cell loses its glow, leaving jagged white-hot edges that flicker.
		glow *= 1.0 - shattered * 0.9;
		vec3 shards = vec3(1.0, 0.85, 0.6) * (crack + seam * 0.8) * flicker * shattered;
		warmth += (amber * glow * 0.32 + shards * 0.6) * (0.7 + 0.8 * rim);
	}
	float most = max(light.r, max(light.g, light.b));
	vec3 shown = min(pow(light * 2.2 + most * most * 0.25, vec3(0.8)), 1.0);
	// Heat only adds light, so the hull under it isn't dimmed the way a hit's flash dims it.
	vec3 glowing = min(pow(warmth * 2.2, vec3(0.8)), 1.0);
	float covers = max(shown.r, max(shown.g, shown.b)) * 0.3;
	covers += max(glowing.r, max(glowing.g, glowing.b)) * 0.06;
	color = vec4(min(shown + glowing, 1.0), covers);
}`;

export interface ShieldHit {
	/** Where it landed, in model units: to the right, and toward the nose. */
	x: number;
	y: number;
	/** 0 to 1. */
	strength: number;
	at: number;
	/** How far it spreads, in model units. */
	size: number;
	/** What hit it, which decides how it shows. */
	type: DamageType;
	color: LinearColor;
	sting?: ShieldSting;
}

/** A place on a shield that glows from the fire it took, in model units like a hit. */
export interface HotSpot {
	x: number;
	y: number;
	radius: number;
	/** Builds with each hit there, up to `MOST_SPOT`, and fades by itself. */
	level: number;
	color: LinearColor;
}

/** The color a shield lights up in for a weapon: partly its own blue, partly the shot's. */
export function shieldTint(type: DamageType, shot?: LinearColor, sting?: ShieldSting): LinearColor {
	// Weapons with a sting of their own show in its color, whatever the shield's is.
	if (sting)
		return STING_TINTS[sting].map(
			(part, i) => part * 0.75 + (shot?.[i] ?? part) * 0.25
		) as LinearColor;
	const kind = DAMAGE_TYPES[type].shield;
	return COLOR.map(
		(part, i) => part * 0.35 + kind[i] * 0.35 + (shot?.[i] ?? kind[i]) * 0.3
	) as LinearColor;
}

/** A smooth shell around a ship that follows its outline. */
export interface ShieldShell {
	vertices: WebGLVertexArrayObject;
	buffer: WebGLBuffer;
	count: number;
	/** Half its width along the ship, from the tail on. */
	widths: number[];
	/** The hull under it as seen from above, for what hits it once the shield is down. */
	hull: Footprint;
	/** Where its tail and nose are. */
	ends: [number, number];
	/** The furthest it gets from the ship's middle. */
	reach: number;
}

/** Which squares of a grid a hull covers, seen from above. Gaps and notches in it stay open. */
export interface Footprint {
	cells: Uint8Array;
	columns: number;
	rows: number;
	/** How long a square's side is, and where the grid's corner is. */
	size: number;
	left: number;
	tail: number;
}

/** How many squares a footprint has from tail to nose. */
const FOOT_ROWS = 128;

/** How far a point is from a line between two others, squared. */
function offLine(px: number, py: number, ax: number, ay: number, bx: number, by: number): number {
	const [dx, dy] = [bx - ax, by - ay];
	const along = Math.min(
		1,
		Math.max(0, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1))
	);
	return (px - ax - dx * along) ** 2 + (py - ay - dy * along) ** 2;
}

/** Marks every square that a triangle of the mesh is over, or within half a square of. */
function footprint(mesh: Float32Array, [tail, nose]: [number, number]): Footprint {
	let wide = 0;
	for (let i = 0; i < mesh.length; i += SHIP_FLOATS) wide = Math.max(wide, Math.abs(mesh[i]));
	const size = (nose - tail) / FOOT_ROWS || 1;
	const columns = Math.ceil((wide * 2) / size) + 2;
	const rows = FOOT_ROWS + 2;
	const [left, low] = [(-columns * size) / 2, tail - size];
	const cells = new Uint8Array(columns * rows);
	const near = (size * 0.5) ** 2;
	for (let i = 0; i < mesh.length; i += SHIP_FLOATS * 3) {
		const [ax, ay] = [mesh[i], mesh[i + 1]];
		const [bx, by] = [mesh[i + SHIP_FLOATS], mesh[i + SHIP_FLOATS + 1]];
		const [cx, cy] = [mesh[i + SHIP_FLOATS * 2], mesh[i + SHIP_FLOATS * 2 + 1]];
		const area = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
		const from = Math.max(0, Math.floor((Math.min(ax, bx, cx) - left) / size - 0.5));
		const to = Math.min(columns - 1, Math.floor((Math.max(ax, bx, cx) - left) / size + 0.5));
		const first = Math.max(0, Math.floor((Math.min(ay, by, cy) - low) / size - 0.5));
		const last = Math.min(rows - 1, Math.floor((Math.max(ay, by, cy) - low) / size + 0.5));
		for (let row = first; row <= last; row++)
			for (let column = from; column <= to; column++) {
				if (cells[row * columns + column]) continue;
				const [px, py] = [left + (column + 0.5) * size, low + (row + 0.5) * size];
				const sides = [
					((bx - ax) * (py - ay) - (by - ay) * (px - ax)) * area,
					((cx - bx) * (py - by) - (cy - by) * (px - bx)) * area,
					((ax - cx) * (py - cy) - (ay - cy) * (px - cx)) * area
				];
				const inside = area !== 0 && sides.every((side) => side >= 0);
				const close =
					inside ||
					offLine(px, py, ax, ay, bx, by) <= near ||
					offLine(px, py, bx, by, cx, cy) <= near ||
					offLine(px, py, cx, cy, ax, ay) <= near;
				if (close) cells[row * columns + column] = 1;
			}
	}
	return { cells, columns, rows, size, left, tail: low };
}

/** Whether a place, in the mesh's own measure, is on the hull. */
export function onHull(
	{ cells, columns, rows, size, left, tail }: Footprint,
	x: number,
	y: number
) {
	const [column, row] = [Math.floor((x - left) / size), Math.floor((y - tail) / size)];
	return (
		column >= 0 && column < columns && row >= 0 && row < rows && !!cells[row * columns + column]
	);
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
			[
				'uRotation',
				'uReach',
				'uNudge',
				'uPerspective',
				'uHits',
				'uLooks',
				'uTints',
				'uStrain',
				'uSpots',
				'uSpotTints',
				'uCells',
				'uTime'
			].map((name) => [name, gl.getUniformLocation(this.program, name)])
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
		const hull = footprint(mesh, ends);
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
		return { vertices, buffer, count: data.length / 6, widths, hull, ends, reach };
	}

	/**
	 * Adds the light of recent hits, of zones still hot from them (`strain`) and of the glow zones hold
	 * (`spots`) to the picture being drawn. `half` is half the ship's length in pixels, which keeps the pattern as fine on a cruiser
	 * as on a shuttle. Returns the hits that still show.
	 */
	draw(
		{ vertices, count, widths, ends }: ShieldShell,
		hits: ShieldHit[],
		rotation: Float32Array,
		reach: number,
		nudge: [number, number],
		half: number,
		seconds: number,
		strain: number[] | null = null,
		spots: HotSpot[] | null = null,
		perspective = 0
	): ShieldHit[] {
		const now = performance.now();
		const shown = hits.filter(({ at }) => now - at < HIT_SECONDS * 1000);
		if (!shown.length && !strain && !spots?.length) return shown;
		const { gl, at } = this;
		const places = new Float32Array(MOST_HITS * 4);
		const looks = new Float32Array(MOST_HITS * 3);
		const tints = new Float32Array(MOST_HITS * 3);
		shown.slice(-MOST_HITS).forEach((hit, i) => {
			const y = Math.min(ends[1], Math.max(ends[0], hit.y));
			const slice = Math.round(((y - ends[0]) / (ends[1] - ends[0])) * SLICES);
			const x = Math.min(widths[slice], Math.max(-widths[slice], hit.x));
			places.set([x, y, 0, (now - hit.at) / 1000 / HIT_SECONDS], i * 4);
			const kind = hit.sting ? STYLES.length + STINGS.indexOf(hit.sting) : STYLES.indexOf(hit.type);
			looks.set([hit.strength, hit.size, kind], i * 3);
			tints.set(hit.color, i * 3);
		});
		gl.useProgram(this.program);
		gl.disable(gl.DEPTH_TEST);
		gl.enable(gl.BLEND);
		gl.uniformMatrix3fv(at.uRotation, false, rotation);
		gl.uniform1f(at.uReach, reach);
		gl.uniform2fv(at.uNudge, nudge);
		gl.uniform1f(at.uPerspective, perspective);
		gl.uniform4fv(at.uHits, places);
		gl.uniform3fv(at.uLooks, looks);
		gl.uniform3fv(at.uTints, tints);
		gl.uniform1fv(at.uStrain, strain ?? new Float32Array(STRAIN_ZONES));
		const held = new Float32Array(MOST_SPOTS * 4);
		const heldTints = new Float32Array(MOST_SPOTS * 3);
		(spots ?? []).slice(0, MOST_SPOTS).forEach((spot, i) => {
			held.set([spot.x, spot.y, spot.radius, spot.level], i * 4);
			heldTints.set(spot.color, i * 3);
		});
		gl.uniform4fv(at.uSpots, held);
		gl.uniform3fv(at.uSpotTints, heldTints);
		gl.uniform1f(at.uCells, half / CELL);
		gl.uniform1f(at.uTime, seconds % 600);
		gl.bindVertexArray(vertices);
		gl.drawArrays(gl.TRIANGLES, 0, count);
		return shown;
	}

	discard({ vertices, buffer }: ShieldShell): void {
		this.gl.deleteVertexArray(vertices);
		this.gl.deleteBuffer(buffer);
	}
}
