import { ASTEROID_CLASSES } from '$lib/data/orbitalVelocity/asteroids';
import type {
	StationModel,
	StationPaint,
	StationPart,
	StationShape,
	StationSkin
} from '$lib/types/orbitalVelocity';
import { generateAsteroid } from './asteroids';

type Vec3 = [number, number, number];
/** Where a point is on its surface, in windows across and up from the middle, then half the surface's size. */
type Panel = [number, number, number, number];
type Shape<K extends StationShape['kind']> = Extract<StationShape, { kind: K }>;
type Emit = (position: Vec3, normal: Vec3, panel: Panel) => void;

/** The order the shader has the station's own colors in. */
export const PAINTS: StationPaint[] = ['hull', 'plating', 'frame', 'accent', 'lights'];

/** Added to the paint of a container, for the shader. */
const CONTAINER = 8;
/** Added to the paint of a part with warning stripes. */
const HAZARD = 16;
/** The paint is then added to the skin's number times this. */
const SKIN = 32;
/** In the order the shader numbers them. */
const SKINS: StationSkin[] = ['hull', 'plates', 'solar', 'blanket', 'ribbed', 'bare'];

/** Floats per vertex: position, normal, color, then paint, light, gloss and windows, then the panel. */
export const STATION_LAYOUT = [3, 3, 3, 4, 4];
const FLOATS = STATION_LAYOUT.reduce((sum, size) => sum + size, 0);
/** How long to build for before letting the game draw a frame. */
const BUILD_MS = 3;

/** How many flat pieces a round shape can be made of. */
const SEGMENTS = [6, 12, 24, 48, 96, 144];
/** The most those pieces may cut into the curve, in pixels. */
const COARSEST = 0.25;
/** How many pixels a station's radius can be before each of its meshes, the finest first, stops looking right. */
export const STATION_PIXELS = [1000, 400, 100];
/** Pieces narrower than this many pixels are left out of all but the finest. */
const LEAST = 1.2;
const SEAM_CELLS = 4;
/** Surfaces that narrow more than this have no windows, as they'd be squeezed together. */
const NARROWEST = 0.8;
const PLAIN: Panel = [0, 0, 0, 0];

const add = (a: Vec3, b: Vec3): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const subtract = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const times = (a: Vec3, by: number): Vec3 => [a[0] * by, a[1] * by, a[2] * by];
const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: Vec3, b: Vec3): Vec3 => [
	a[1] * b[2] - a[2] * b[1],
	a[2] * b[0] - a[0] * b[2],
	a[0] * b[1] - a[1] * b[0]
];
const unit = (a: Vec3): Vec3 => times(a, 1 / (Math.hypot(...a) || 1));

/** A flat face whose first edge runs across it, facing away from `middle`. */
function addQuad(emit: Emit, corners: Vec3[], middle: Vec3, detail: number): void {
	const across = unit(subtract(corners[1], corners[0]));
	let normal = unit(cross(across, subtract(corners[3], corners[0])));
	const up = cross(normal, across);
	const center = times(corners.reduce(add), 1 / 4);
	if (dot(normal, subtract(center, middle)) < 0) normal = times(normal, -1);
	const spots = corners.map((corner) => {
		const from = subtract(corner, center);
		return [dot(from, across) * detail, dot(from, up) * detail];
	});
	const half = (axis: number) => Math.min(...spots.map((spot) => Math.abs(spot[axis])));
	const [halfWide, halfTall] = [half(0), half(1)];
	for (const i of [0, 1, 2, 0, 2, 3])
		emit(corners[i], normal, [spots[i][0], spots[i][1], halfWide, halfTall]);
}

/** The fewest pieces that still look round on a curve with a radius of this many pixels. */
const segmentsFor = (radius: number): number =>
	SEGMENTS.find((segments) => radius * (1 - Math.cos(Math.PI / segments)) <= COARSEST) ??
	SEGMENTS[SEGMENTS.length - 1];

function addLathe(emit: Emit, shape: Shape<'lathe'>, detail: number, pixels: number): void {
	const { profile, smooth, sides, arc = [0, 1] } = shape;
	const share = arc[1] - arc[0];
	const broadest = Math.max(...profile.map(([r]) => r));
	const steps = Math.ceil((sides ?? segmentsFor(broadest * pixels)) * share);
	const slopes = profile.slice(1).map(([r, y], i): [number, number] => {
		const [dr, dy] = [r - profile[i][0], y - profile[i][1]];
		const length = Math.hypot(dr, dy) || 1;
		return [dy / length, -dr / length];
	});
	const slopeAt = (segment: number, end: number): [number, number] => {
		const own = slopes[segment];
		const other = slopes[segment + (end ? 1 : -1)];
		if (!smooth || !other) return own;
		const sum: [number, number] = [own[0] + other[0], own[1] + other[1]];
		const length = Math.hypot(...sum) || 1;
		return [sum[0] / length, sum[1] / length];
	};
	const lengths = profile
		.slice(1)
		.map(([r, y], i) => Math.hypot(r - profile[i][0], y - profile[i][1]) * detail);
	const total = lengths.reduce((sum, length) => sum + length, 0);
	let passed = 0;

	slopes.forEach((_, i) => {
		const [[r0, y0], [r1, y1]] = [profile[i], profile[i + 1]];
		const widest = Math.max(r0, r1);
		// Panels carry on across a rounded profile, and start again on each face of a sharp one.
		const turn = (smooth ? broadest : widest) * Math.PI * 2 * detail;
		// A whole number of panels, so they meet up again on the far side.
		const cells = Math.max(1, Math.round(turn / SEAM_CELLS)) * SEAM_CELLS;
		const tall = smooth ? total : lengths[i];
		const bottom = smooth ? passed - total / 2 : -tall / 2;
		passed += lengths[i];
		const straight = Math.min(r0, r1) / (smooth ? broadest : widest) > (smooth ? 0.5 : NARROWEST);
		const angleOf = (step: number) => (arc[0] + (step / steps) * share) * Math.PI * 2;
		const vertex = (step: number, end: number, facing: number) => {
			const [r, y] = end ? [r1, y1] : [r0, y0];
			const [outward, upward] = slopeAt(i, end);
			const angle = angleOf(step);
			const face = sides ? angleOf(facing) : angle;
			emit(
				[r * Math.sin(angle), y, r * Math.cos(angle)],
				[outward * Math.sin(face), upward, outward * Math.cos(face)],
				[(angle / Math.PI / 2) * cells, bottom + end * lengths[i], straight ? 1e4 : 0, tall / 2]
			);
		};
		for (let step = 0; step < steps; step++) {
			const facing = step + 0.5;
			vertex(step, 0, facing);
			vertex(step + 1, 0, facing);
			vertex(step + 1, 1, facing);
			vertex(step, 0, facing);
			vertex(step + 1, 1, facing);
			vertex(step, 1, facing);
		}
	});
}

function addBlock(emit: Emit, { size, front = [1, 1] }: Shape<'block'>, detail: number): void {
	const end = (y: number, wide: number, deep: number) =>
		[
			[-1, -1],
			[1, -1],
			[1, 1],
			[-1, 1]
		].map(([x, z]): Vec3 => [(x * size[0] * wide) / 2, y, (z * size[2] * deep) / 2]);
	const bottom = end(-size[1] / 2, 1, 1);
	const top = end(size[1] / 2, ...front);
	const middle: Vec3 = [0, 0, 0];
	addQuad(emit, bottom, middle, detail);
	addQuad(emit, top, middle, detail);
	for (let i = 0; i < 4; i++) {
		const next = (i + 1) % 4;
		addQuad(emit, [bottom[i], bottom[next], top[next], top[i]], middle, detail);
	}
}

function addBeam(emit: Emit, from: Vec3, to: Vec3, thickness: number): void {
	const along = unit(subtract(to, from));
	const side = unit(cross(along, Math.abs(along[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]));
	const up = cross(along, side);
	const corners = [
		[-1, -1],
		[1, -1],
		[1, 1],
		[-1, 1]
	].map(([a, b]) => times(add(times(side, a), times(up, b)), thickness / 2));
	const middle = times(add(from, to), 0.5);
	corners.forEach((corner, i) => {
		const next = corners[(i + 1) % 4];
		addQuad(emit, [add(from, corner), add(from, next), add(to, next), add(to, corner)], middle, 0);
	});
}

function addTruss(emit: Emit, { length, width, bays }: Shape<'truss'>): void {
	const thickness = width * 0.14;
	const corner = (i: number, bay: number): Vec3 => [
		(i % 4 === 1 || i % 4 === 2 ? 1 : -1) * (width / 2),
		(bay / bays - 0.5) * length,
		(i % 4 >= 2 ? 1 : -1) * (width / 2)
	];
	for (let side = 0; side < 4; side++) {
		addBeam(emit, corner(side, 0), corner(side, bays), thickness);
		for (let bay = 0; bay <= bays; bay++) {
			addBeam(emit, corner(side, bay), corner(side + 1, bay), thickness * 0.8);
			if (bay === bays) continue;
			const odd = (bay + side) % 2;
			addBeam(emit, corner(side + odd, bay), corner(side + 1 - odd, bay + 1), thickness * 0.6);
		}
	}
}

function addRock(emit: Emit, { seed, size }: Shape<'rock'>, pixels: number): void {
	const type = ASTEROID_CLASSES[pixels <= STATION_PIXELS[2] ? 'small' : 'large'];
	const { vertices, indices } = generateAsteroid(seed, {
		...ASTEROID_CLASSES.large,
		detail: type.detail
	});
	for (const index of indices) {
		const [x, y, z, nx, ny, nz] = vertices.subarray(index * 7);
		emit([x * size, y * size, z * size], [nx, ny, nz], PLAIN);
	}
}

function addShape(emit: Emit, part: StationPart, detail: number, pixels: number): void {
	switch (part.kind) {
		case 'lathe':
			return addLathe(emit, part, detail, pixels);
		case 'block':
			return addBlock(emit, part, detail);
		case 'truss':
			return addTruss(emit, part);
		case 'rock':
			return addRock(emit, part, pixels);
	}
}

const spinY = ([x, y, z]: Vec3, angle: number): Vec3 => {
	const [c, s] = [Math.cos(angle), Math.sin(angle)];
	return [c * x + s * z, y, c * z - s * x];
};

function turned([x, y, z]: Vec3, [rx, ry, rz]: Vec3): Vec3 {
	const [cx, sx] = [Math.cos(rx), Math.sin(rx)];
	const [a, b, c] = spinY([x, cx * y - sx * z, sx * y + cx * z], ry);
	const [cz, sz] = [Math.cos(rz), Math.sin(rz)];
	return [cz * a - sz * b, sz * a + cz * b, c];
}

/** Color, then which paint replaces it, light, gloss and windows. */
function partLook({
	kind,
	color,
	light,
	gloss = 0,
	windows,
	container,
	hazard,
	skin = 'hull'
}: StationPart): number[] {
	const [own, paint] =
		typeof color === 'string' ? [[0, 0, 0], PAINTS.indexOf(color) + 1] : [color, 0];
	const glow = { steady: 1, blink: 2, chase: 3, flame: 4, off: 0 }[light ?? 'off'];
	// Rock is too solid for damage to make holes in.
	return [
		...own,
		paint + (container ? CONTAINER : 0) + (hazard ? HAZARD : 0) + SKINS.indexOf(skin) * SKIN,
		glow,
		kind === 'rock' ? -1 : gloss,
		windows ?? -1
	];
}

/** The second largest side of a piece, as one that's narrow in two directions can't be seen from afar. */
function breadth(part: StationPart): number {
	if (part.kind === 'truss') return part.width;
	if (part.kind === 'rock') return part.size;
	if (part.kind === 'block') return part.size.toSorted((a, b) => b - a)[1];
	const [rs, ys] = [0, 1].map((axis) => part.profile.map((point) => point[axis]));
	const span = (values: number[]) => Math.max(...values) - Math.min(...values);
	const wide = Math.max(...rs) * 2;
	// A hoop is as broad as its section.
	return Math.min(...rs) > 0
		? Math.max(span(rs), span(ys))
		: Math.min(wide, Math.max(span(ys), wide));
}

/** A part and its copies, ready to draw. */
function buildPart(part: StationPart, detail: number, pixels: number): Float32Array {
	const { at = [0, 0, 0], turn = [0, 0, 0], around = 1 } = part;
	const look = partLook(part);
	const vertices: [Vec3, Vec3, Panel][] = [];
	addShape(
		(position, normal, panel) =>
			vertices.push([add(turned(position, turn), at), turned(normal, turn), panel]),
		part,
		detail,
		pixels
	);

	const sides = part.mirror ? [1, -1] : [1];
	const out = new Float32Array(vertices.length * around * sides.length * FLOATS);
	let i = 0;
	for (const side of sides)
		for (let copy = 0; copy < around; copy++) {
			const angle = (copy / around) * Math.PI * 2;
			const [c, s] = [Math.cos(angle), Math.sin(angle)];
			for (const [position, normal, panel] of vertices) {
				for (const [x, y, z] of [position, normal]) {
					out[i++] = c * x * side + s * z;
					out[i++] = y;
					out[i++] = c * z - s * x * side;
				}
				out.set(look, i);
				out.set(panel, i + look.length);
				i += look.length + panel.length;
			}
		}
	return out;
}

/** The triangles of the parts that spin, or of those that don't. Waits for `pause` every few milliseconds. */
export async function buildStationMesh(
	{ parts, detail }: Pick<StationModel, 'detail'> & { parts: StationPart[] },
	spins: boolean,
	pause: () => Promise<void>,
	pixels = STATION_PIXELS[0]
): Promise<Float32Array> {
	const built: Float32Array[] = [];
	const least = pixels < STATION_PIXELS[0] ? LEAST / pixels : 0;
	let since = performance.now();
	for (const part of parts) {
		if (!!part.spins !== spins || breadth(part) < least) continue;
		built.push(buildPart(part, detail, pixels));
		if (performance.now() - since < BUILD_MS) continue;
		await pause();
		since = performance.now();
	}
	const mesh = new Float32Array(built.reduce((sum, part) => sum + part.length, 0));
	let offset = 0;
	for (const part of built) {
		mesh.set(part, offset);
		offset += part.length;
	}
	return mesh;
}

/** How far a mesh reaches from the station's middle, or from another point. */
export function meshReach(mesh: Float32Array, [x, y, z]: Vec3 = [0, 0, 0]): number {
	let furthest = 0;
	for (let i = 0; i < mesh.length; i += FLOATS)
		furthest = Math.max(
			furthest,
			(mesh[i] - x) ** 2 + (mesh[i + 1] - y) ** 2 + (mesh[i + 2] - z) ** 2
		);
	return Math.sqrt(furthest);
}
