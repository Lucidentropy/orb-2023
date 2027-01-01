import { ARM_GROUPS } from '$lib/data/orbitalVelocity/robotArm';
import type {
	BlockPart,
	LinearColor,
	ModelPart,
	PlatePart,
	LathePart,
	RingPart,
	SailPart,
	ShipArm,
	SkinPart,
	SolidPart,
	ShipColors,
	ShipShape,
	SlabPart
} from '$lib/types/orbitalVelocity';

type Vec3 = [number, number, number];

/**
 * Floats per vertex: position, normal, color, then its paint and material, and light, gloss and
 * engine switches, then where it is on its face from the middle and half the face's size.
 */
const SHIP_LAYOUT = [3, 3, 3, 4, 4];
export const SHIP_FLOATS = 17;

/** Whose color a part has. */
const PAINT = { own: 0, accent: 1, faction: 2 };
/** What a part is made of, in steps of 4 so that its paint can be added. */
const MATERIAL = {
	plates: 0,
	container: 4,
	bare: 8,
	machinery: 12,
	ports: 16,
	radiator: 20,
	bell: 24,
	rough: 12,
	gold: 28,
	sail: 32,
	clear: 36
};
/** How many flat pieces a full hoop has, and its tube when that's round. */
const RING_STEPS = 40;
const TUBE_STEPS = 10;
const CIRCLE_STEPS = 12;
const LATHE_STEPS = 24;

/**
 * How simple a ship can be made, for when it's small on screen. `least` leaves out pieces that are
 * narrower than this, in model units, and `round` is the share of the flat pieces that round ones keep.
 */
export const DETAIL_LEVELS = [
	{ least: 0, round: 1 },
	{ least: 0.014, round: 0.67 },
	{ least: 0.034, round: 0.5 }
];
export type Detail = (typeof DETAIL_LEVELS)[number];

export interface ModelMesh {
	vertices: WebGLVertexArrayObject;
	buffer: WebGLBuffer;
	count: number;
	/** The first vertex of its see-through parts, which come last. */
	clearFrom?: number;
	/** The lines of whatever was drawn of it as a wireframe. */
	lines?: Map<string, { buffer: WebGLBuffer; count: number }>;
}

const SQUARE = [
	[-0.5, -0.5],
	[0.5, -0.5],
	[0.5, 0.5],
	[-0.5, 0.5]
];
const circle = (steps: number) =>
	Array.from({ length: steps }, (_, i) => {
		const angle = (i / steps) * Math.PI * 2;
		return [Math.cos(angle) / 2, Math.sin(angle) / 2];
	});

const subtract = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];

/** Where each corner is on a four-sided face. Others have no clear sides, so they're left at 0. */
function facePlaces(corners: Vec3[]): number[][] {
	if (corners.length !== 4) return corners.map(() => [0, 0, 0, 0]);
	const far = (a: number, b: number) => Math.hypot(...subtract(corners[a], corners[b]));
	const [x, y] = [(far(0, 1) + far(2, 3)) / 4, (far(0, 3) + far(1, 2)) / 4];
	return [
		[-x, -y, x, y],
		[x, -y, x, y],
		[x, y, x, y],
		[-x, y, x, y]
	];
}

/** Adds values to the end of `out`, much faster than spreading them into one `push`. */
function put(out: number[], values: readonly number[]): void {
	for (let i = 0; i < values.length; i++) out.push(values[i]);
}

function addFace(out: number[], corners: Vec3[], middle: Vec3, look: number[]): void {
	const [u, v] = [subtract(corners[1], corners[0]), subtract(corners[2], corners[0])];
	const normal = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
	const outward = subtract(corners[0], middle);
	const away = normal[0] * outward[0] + normal[1] * outward[1] + normal[2] * outward[2];
	const scale = (away < 0 ? -1 : 1) / (Math.hypot(...normal) || 1);
	const facing = normal.map((part) => part * scale);
	const places = facePlaces(corners);
	// Keep winding consistent with the outward normal, including mirrored pieces.
	for (let i = 1; i < corners.length - 1; i++)
		for (const at of away < 0 ? [0, i + 1, i] : [0, i, i + 1]) {
			put(out, corners[at]);
			put(out, facing);
			put(out, look);
			put(out, places[at]);
		}
}

/** A number from 0 to 0.4 that a part keeps, so lights that go on and off don't all do it together. */
function ownPace(part: ModelPart): number {
	if (part.light !== 'blips' && part.light !== 'arc') return 0;
	let sum = 0;
	for (const number of JSON.stringify(part).match(/-?\d+\.?\d*/g) ?? [])
		sum = (sum * 31.7 + Number(number) * 977.3) % 1000;
	return (Math.abs(sum) % 1) * 0.4;
}

function partLook(part: ModelPart, colors: ShipColors): number[] {
	const [color, paint]: [LinearColor, number] =
		part.color === 'accent' || part.color === 'faction'
			? [[0, 0, 0], PAINT[part.color]]
			: [colors[part.color], PAINT.own];
	let material = MATERIAL.plates;
	if ('cloth' in part) material = MATERIAL.sail;
	else if (part.clear) material = MATERIAL.clear;
	else if (part.surface) material = MATERIAL[part.surface];
	else if (part.container) material = MATERIAL.container;
	else if (part.color === 'trim') material = MATERIAL.bare;
	else if (part.color === 'nozzles') material = MATERIAL.machinery;
	const light = { steady: 1, blink: 2, pulse: 3, flow: 4, fired: 5, blips: 6, arc: 7, off: 0 }[
		part.light ?? 'off'
	];
	return [...color, paint + material, light + ownPace(part), part.gloss ?? 0, 0];
}

/** A square with its corners cut off, by shares of its width and height. */
const cutSquare = (x: number, z: number) => [
	[-0.5, -0.5 + z],
	[-0.5 + x, -0.5],
	[0.5 - x, -0.5],
	[0.5, -0.5 + z],
	[0.5, 0.5 - z],
	[0.5 - x, 0.5],
	[-0.5 + x, 0.5],
	[-0.5, 0.5 - z]
];

/** Closes a ring of corners around a hole that's `share` of its size and goes `depth` in along y. */
function addHole(out: number[], ring: Vec3[], share: number, depth: number, look: number[]): void {
	const center = [0, 1, 2].map(
		(axis) => ring.reduce((sum, corner) => sum + corner[axis], 0) / ring.length
	) as Vec3;
	const toward = (corner: Vec3, scale: number) =>
		corner.map((part, axis) => center[axis] + (part - center[axis]) * scale) as Vec3;
	const rim = ring.map((corner) => toward(corner, share));
	const floor = rim.map(([x, y, z]): Vec3 => [x, y + depth, z]);
	const behind: Vec3 = [center[0], center[1] + depth * 4, center[2]];
	ring.forEach((_, i) => {
		const next = (i + 1) % ring.length;
		addFace(out, [ring[i], ring[next], rim[next], rim[i]], behind, look);
		// Faces point away from the place given, so one outside the hole turns its walls inward.
		const outside = toward(rim[i], 3);
		addFace(out, [rim[i], rim[next], floor[next], floor[i]], outside, look);
	});
	addFace(out, floor, behind, look);
}

/** A flat shape with some thickness. `low` and `high` are its two sides, corner by corner. */
function addSheet(out: number[], low: Vec3[], high: Vec3[], look: number[]): void {
	const all = [...low, ...high];
	const middle = [0, 1, 2].map(
		(axis) => all.reduce((sum, corner) => sum + corner[axis], 0) / all.length
	) as Vec3;
	addFace(out, low, middle, look);
	addFace(out, high, middle, look);
	low.forEach((_, i) => {
		const next = (i + 1) % low.length;
		addFace(out, [low[i], low[next], high[next], high[i]], middle, look);
	});
}

function addPlate(out: number[], part: PlatePart, side: number, look: number[]): void {
	const { plan, z, outer = z, top = 1 } = part;
	const across = plan.map(([x]) => Math.abs(x));
	const [inmost, outmost] = [Math.min(...across), Math.max(...across)];
	const center = [0, 1].map((axis) => plan.reduce((sum, at) => sum + at[axis], 0) / plan.length);
	const corners = (level: 0 | 1, share: number) =>
		plan.map(([x, y], i): Vec3 => {
			const outward = (across[i] - inmost) / (outmost - inmost || 1);
			return [
				(center[0] + (x - center[0]) * share) * side,
				center[1] + (y - center[1]) * share,
				z[level] + (outer[level] - z[level]) * outward
			];
		});
	addSheet(out, corners(0, 1), corners(1, top), look);
}

function addSlab(out: number[], part: SlabPart, side: number, look: number[]): void {
	const { foot = 0, lean = 0 } = part;
	const corners = (offset: number) =>
		part.side.map(([y, z]): Vec3 => [(part.x + (z - foot) * lean + offset) * side, y, z]);
	addSheet(out, corners(-part.thick / 2), corners(part.thick / 2), look);
}

function addSolid(out: number[], part: SolidPart, side: number, look: number[]): void {
	const corners = (outline: Vec3[]) => outline.map(([x, y, z]): Vec3 => [x * side, y, z]);
	addSheet(out, corners(part.low), corners(part.high), look);
}

/** One layer of cloth, shaded smoothly. In place of a face's size, it gets which panel it's on and how far out. */
function addSail(out: number[], { cloth, panels }: SailPart, side: number, look: number[]): void {
	const at = (row: number, step: number) => {
		const line = cloth[Math.max(0, Math.min(cloth.length - 1, row))];
		return line[Math.max(0, Math.min(line.length - 1, step))];
	};
	const vertex = (row: number, step: number) => {
		const [x, y, z] = at(row, step);
		const along = subtract(at(row, step + 1), at(row, step - 1));
		// Rows can start from a single point, which has no direction of its own.
		const outward = subtract(at(row + 1, step), at(row - 1, step));
		const [u, v] = row ? [along, outward] : [subtract(at(1, step + 1), at(1, step - 1)), outward];
		const normal = [
			(u[1] * v[2] - u[2] * v[1]) * side,
			u[2] * v[0] - u[0] * v[2],
			u[0] * v[1] - u[1] * v[0]
		];
		const length = Math.hypot(...normal) || 1;
		const place = [(step / (cloth[0].length - 1)) * panels, row / (cloth.length - 1)];
		return [x * side, y, z, ...normal.map((part) => part / length), ...look, ...place, 1, 1];
	};
	for (let row = 0; row < cloth.length - 1; row++)
		for (let step = 0; step < cloth[0].length - 1; step++)
			for (const [r, s] of [
				[0, 0],
				[0, 1],
				[1, 1],
				[0, 0],
				[1, 1],
				[1, 0]
			])
				put(out, vertex(row + r, step + s));
}

/** A smooth surface through a grid of points, with fewer of them when it's far away. */
function addSkin(
	out: number[],
	{ skin }: SkinPart,
	side: number,
	look: number[],
	detail: Detail
): void {
	const keep = <T>(all: T[]) =>
		detail.round === 1 ? all : all.filter((_, i) => i % 2 === 0 || i === all.length - 1);
	const grid = keep(skin).map(keep);
	const [rows, columns] = [grid.length - 1, grid[0].length - 1];
	const loop = grid.every((row) => Math.hypot(...subtract(row[0], row[columns])) < 1e-6);
	const normalAt = (row: number, step: number): number[] => {
		const [before, after] = loop
			? [(step || columns) - 1, (step % columns) + 1]
			: [Math.max(0, step - 1), Math.min(columns, step + 1)];
		// A row that's a single point has no direction of its own, so it takes its neighbor's.
		let along = subtract(grid[row][after], grid[row][before]);
		if (Math.hypot(...along) < 1e-6) {
			const near = grid[row ? row - 1 : 1];
			along = subtract(near[after], near[before]);
		}
		const outward = subtract(grid[Math.min(rows, row + 1)][step], grid[Math.max(0, row - 1)][step]);
		const normal = [
			(along[1] * outward[2] - along[2] * outward[1]) * side,
			along[2] * outward[0] - along[0] * outward[2],
			along[0] * outward[1] - along[1] * outward[0]
		];
		const length = Math.hypot(...normal) || 1;
		return normal.map((value) => value / length);
	};
	const vertices = grid.map((points, row) =>
		points.map(([x, y, z], step) => [x * side, y, z, ...normalAt(row, step), ...look, 0, 0, 0, 0])
	);
	for (let row = 0; row < rows; row++)
		for (let step = 0; step < columns; step++) {
			const corners = [
				vertices[row][step],
				vertices[row][step + 1],
				vertices[row + 1][step + 1],
				vertices[row + 1][step]
			];
			for (const corner of side > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2])
				put(out, corners[corner]);
		}
}

/** The outline of a round tube, across its thickness and along y. */
function addRing(
	out: number[],
	part: RingPart,
	side: number,
	look: number[],
	detail: Detail
): void {
	const { ring, at, tube, round, arc = [0, 1], squash = 1 } = part;
	const outline = round ? circle(Math.round(TUBE_STEPS * detail.round)) : SQUARE;
	const steps = Math.ceil(RING_STEPS * detail.round * (arc[1] - arc[0]));
	const angleAt = (step: number) => (arc[0] + (step / steps) * (arc[1] - arc[0])) * Math.PI * 2;
	const place = (angle: number, [across, along]: number[]): Vec3 => {
		const r = ring + across * tube[0];
		return [
			(at[0] + Math.cos(angle) * r) * side,
			at[1] + along * tube[1],
			at[2] + Math.sin(angle) * r * squash
		];
	};
	const normalAt = (angle: number, [across, along]: number[]): number[] => {
		const outward = across / tube[0];
		const normal = [
			Math.cos(angle) * outward * side,
			along / tube[1],
			(Math.sin(angle) * outward) / squash
		];
		const length = Math.hypot(...normal);
		return normal.map((value) => value / length);
	};
	for (let step = 0; step < steps; step++) {
		const [from, to] = [angleAt(step), angleAt(step + 1)];
		outline.forEach((here, i) => {
			const next = outline[(i + 1) % outline.length];
			const flat = [(here[0] + next[0]) / 2, (here[1] + next[1]) / 2];
			const corners: [number, number[]][] = [
				[from, here],
				[to, here],
				[to, next],
				[from, next]
			];
			// Smooth all the way along, and around the tube too if that's round.
			for (const [angle, spot] of sweepOrder(side).map((corner) => corners[corner])) {
				put(out, place(angle, spot));
				put(out, normalAt(angle, round ? spot : flat));
				put(out, look);
				out.push(0, 0, 0, 0);
			}
		});
	}
	if (arc[1] - arc[0] >= 1) return;
	for (const [end, inward] of [
		[0, 1],
		[steps, steps - 1]
	]) {
		const face = outline.map((spot) => place(angleAt(end), spot));
		addFace(out, face, place(angleAt(inward), [0, 0]), look);
	}
}

/** Sweeping around +y reverses the winding, mirroring across x reverses it again. */
const sweepOrder = (side: number) => (side > 0 ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3]);

/** Adds one piece as flat-shaded triangles. `side` is -1 for its mirrored copy. */
function addPart(
	out: number[],
	part: ModelPart,
	side: number,
	colors: ShipColors,
	detail: Detail
): void {
	const look = partLook(part, colors);
	if ('plan' in part) addPlate(out, part, side, look);
	else if ('side' in part) addSlab(out, part, side, look);
	else if ('ring' in part) addRing(out, part, side, look, detail);
	else if ('low' in part) addSolid(out, part, side, look);
	else if ('skin' in part) addSkin(out, part, side, look, detail);
	else if ('cloth' in part) addSail(out, part, side, look);
	else if ('profile' in part) addLathe(out, part, side, look, detail);
	else addBlock(out, part, side, look, detail);
}

/** A smooth surface of revolution, with normals that follow its curve both ways. */
function addLathe(
	out: number[],
	part: LathePart,
	side: number,
	look: number[],
	detail: Detail
): void {
	const { profile, squash = 1 } = part;
	const [cx, cz] = [part.at[0] * side, part.at[1]];
	const steps = Math.round(LATHE_STEPS * detail.round);
	/** The profile's slope at each point, from its neighbours, so the shading is smooth along it. */
	const slopes = profile.map((_, i) => {
		const [y0, r0] = profile[Math.max(0, i - 1)];
		const [y1, r1] = profile[Math.min(profile.length - 1, i + 1)];
		return (r1 - r0) / (y1 - y0 || 1);
	});
	const vertex = (i: number, step: number) => {
		const angle = (step / steps) * Math.PI * 2;
		const [c, s] = [Math.cos(angle), Math.sin(angle)];
		const [y, r] = profile[i];
		const normal = [c * side, -slopes[i], s / squash];
		const length = Math.hypot(...normal);
		return [
			cx + c * r * side,
			y,
			cz + s * r * squash,
			...normal.map((value) => value / length),
			...look,
			0,
			0,
			0,
			0
		];
	};
	for (let i = 0; i < profile.length - 1; i++)
		for (let step = 0; step < steps; step++) {
			const corners = [
				[i, step],
				[i, step + 1],
				[i + 1, step + 1],
				[i + 1, step]
			];
			for (const corner of sweepOrder(side))
				put(out, vertex(corners[corner][0], corners[corner][1]));
		}
	for (const end of [0, profile.length - 1]) {
		const [y, r] = profile[end];
		if (r <= 0) continue;
		const face = Array.from({ length: steps }, (_, step): Vec3 => {
			const angle = (step / steps) * Math.PI * 2;
			return [cx + Math.cos(angle) * r * side, y, cz + Math.sin(angle) * r * squash];
		});
		addFace(out, face, [cx, y + (end ? -1 : 1), cz], look);
	}
}

/** Extra facets are only useful up close. Keep the original distant silhouettes. */
const roundSteps = (detail: Detail, segments?: number) =>
	detail.round === 1 && segments ? segments : Math.round(CIRCLE_STEPS * detail.round);

function addBlock(
	out: number[],
	part: BlockPart,
	side: number,
	look: number[],
	detail: Detail
): void {
	const middle: Vec3 = [part.at[0] * side, part.at[1], part.at[2]];
	const [width, length, height] = part.size;
	const [frontWidth, frontHeight] = part.front ?? [1, 1];
	const { bevel = 0, hollow, open = 'back' } = part;
	const square = bevel ? cutSquare(bevel / width, bevel / height) : SQUARE;
	const outline = part.round ? circle(roundSteps(detail, part.segments)) : square;
	const back = outline.map(
		([x, z]): Vec3 => [middle[0] + x * width, middle[1] - length / 2, middle[2] + z * height]
	);
	const front = outline.map(
		([x, z]): Vec3 => [
			middle[0] + x * width * frontWidth,
			middle[1] + length / 2,
			middle[2] + z * height * frontHeight - (part.drop ?? 0)
		]
	);
	if (hollow && open === 'back') addHole(out, back, hollow, length * 0.7, look);
	else addFace(out, back, middle, look);
	if (hollow && open === 'front') addHole(out, front, hollow, length * -0.7, look);
	else addFace(out, front, middle, look);
	outline.forEach((_, i) => {
		const next = (i + 1) % outline.length;
		addFace(out, [back[i], back[next], front[next], front[i]], middle, look);
	});
}

const sidesOf = ({ mirror }: ModelPart) => (mirror === 'only' ? [-1] : mirror ? [1, -1] : [1]);

const span = (values: number[]) => Math.max(...values) - Math.min(...values);

/** The second largest side of a piece, as one that's narrow in two directions can't be seen from afar. */
function breadth(part: ModelPart): number {
	let sides: number[];
	if ('plan' in part) sides = [0, 1].map((i) => span(part.plan.map((corner) => corner[i])));
	else if ('side' in part) sides = [0, 1].map((i) => span(part.side.map((corner) => corner[i])));
	else if ('low' in part)
		sides = [0, 1, 2].map((i) => span([...part.low, ...part.high].map((corner) => corner[i])));
	else if ('skin' in part)
		sides = [0, 1, 2].map((i) => span(part.skin.flat().map((corner) => corner[i])));
	else if ('cloth' in part)
		sides = [0, 1, 2].map((i) => span(part.cloth.flat().map((corner) => corner[i])));
	else if ('ring' in part) sides = [part.ring * 2, Math.max(...part.tube)];
	else if ('profile' in part) {
		const widest = Math.max(...part.profile.map(([, r]) => r)) * 2;
		sides = [span(part.profile.map(([y]) => y)), widest, widest * (part.squash ?? 1)];
	} else sides = part.size;
	return sides.toSorted((a, b) => b - a)[1];
}

/** Turns a ship's parts into flat-shaded triangles, with a glowing disc in each engine. */
/** A shape with the parts that spin or turn included, where they start out. */
export const atRest = (shape: ShipShape): ShipShape => ({
	...shape,
	parts: [
		...shape.parts,
		...(shape.spinning?.parts ?? []),
		...(shape.turning ?? []).flatMap(({ parts }) => parts),
		...(shape.rolling ?? []).flatMap(({ parts }) => parts),
		...(shape.belt?.stretches ?? []).flatMap(({ parts }) => parts),
		...armsAtRest(shape.arms)
	]
});

/** Arms without what they carry off. */
export const armsAtRest = (arms: ShipArm[] = []): ModelPart[] =>
	arms.flatMap(({ parts }) => parts.filter((_, i) => ARM_GROUPS[i] !== 'load').flat());

/** Whether some of a shape's parts are drawn apart from the rest, to move on their own. */
export const hasMovingParts = (shape: ShipShape): boolean =>
	!!(
		shape.spinning ||
		shape.turning?.length ||
		shape.rolling?.length ||
		shape.belt ||
		shape.arms?.length
	);

export function buildShipMesh(
	{ parts, engines }: ShipShape,
	colors: ShipColors,
	detail = DETAIL_LEVELS[0]
): Float32Array {
	const out: number[] = [];
	const seeThrough = parts.filter((part) => 'cloth' in part || part.clear);
	for (const part of parts) {
		if ('cloth' in part || part.clear) continue;
		if (part.closeUp && detail.least > 0) continue;
		// Lights stand out even when they're tiny.
		if (breadth(part) < detail.least * (part.light ? 0.5 : 1)) continue;
		for (const side of sidesOf(part)) addPart(out, part, side, colors, detail);
	}
	for (const { at, radius, segments } of engines) {
		const disc = circle(roundSteps(detail, segments)).map(
			([x, z]): Vec3 => [at[0] + x * radius * 2, at[1], at[2] + z * radius * 2]
		);
		const start = out.length;
		addFace(out, disc, [at[0], at[1] + 1, at[2]], [0, 0, 0, 0, 0, 0, 1]);
		// A disc has no rectangular face coordinates. Use that space for the
		// burn pattern, in radii from the centre, on detailed engines.
		if (segments && detail.round === 1) {
			for (let i = start; i < out.length; i += SHIP_FLOATS) {
				out[i + 13] = (out[i] - at[0]) / radius;
				out[i + 14] = (out[i + 2] - at[2]) / radius;
				out[i + 15] = -1;
			}
		}
	}
	for (const part of seeThrough)
		for (const side of sidesOf(part)) addPart(out, part, side, colors, detail);
	return new Float32Array(out);
}

/** Heights this far apart in model units count as the same, and nothing is this far from the middle. */
const HEIGHT_STEP = 1 / 4096;
const HIGHEST = 16;

/**
 * The first `solid` vertices' triangles with the highest first. Ships are seen from above, so what's
 * underneath then fails the depth test, where it would have been shaded and painted over.
 */
function topFirst(data: Float32Array, solid: number): Float32Array {
	const size = SHIP_FLOATS * 3;
	const count = Math.floor(solid / 3);
	// How far down each is in steps, then its place, so those at one height keep their order.
	const keys = new Float64Array(count);
	for (let t = 0; t < count; t++) {
		const z = t * size + 2;
		const top = Math.max(data[z], data[z + SHIP_FLOATS], data[z + SHIP_FLOATS * 2]);
		keys[t] = Math.max(0, Math.round((HIGHEST - top) / HEIGHT_STEP)) * count + t;
	}
	keys.sort();
	const sorted = data.slice();
	keys.forEach((key, to) => {
		const from = (key % count) * size;
		sorted.set(data.subarray(from, from + size), to * size);
	});
	return sorted;
}

/** A ship's vertices in the order they're drawn in. */
export interface SortedMesh {
	data: Float32Array;
	/** The first vertex of its see-through parts, which come last. */
	clearFrom: number;
}

export function sortShip(data: Float32Array): SortedMesh {
	let clearFrom = data.length / SHIP_FLOATS;
	while (clearFrom && data[(clearFrom - 1) * SHIP_FLOATS + 9] >= MATERIAL.sail) clearFrom--;
	return { data: topFirst(data, clearFrom), clearFrom };
}

export function uploadSorted(
	gl: WebGL2RenderingContext,
	{ data, clearFrom }: SortedMesh
): ModelMesh {
	return { ...uploadModel(gl, data), clearFrom };
}

/** A ship's mesh on the GPU, with its see-through parts marked. */
export function uploadShip(gl: WebGL2RenderingContext, data: Float32Array): ModelMesh {
	return uploadSorted(gl, sortShip(data));
}

/** How much of the light around an engine has to fit in the picture, in its radii. */
const GLOW_REACH = 4.4;

/** How far a ship reaches from its middle, the light around its engines included. */
export function reachOf(mesh: Float32Array, { engines }: ShipShape): number {
	let most = 1;
	for (let i = 0; i < mesh.length; i += SHIP_FLOATS)
		most = Math.max(most, Math.hypot(mesh[i], mesh[i + 1], mesh[i + 2]));
	for (const { at, radius } of engines)
		most = Math.max(most, Math.hypot(...at) + radius * GLOW_REACH);
	return most + 0.04;
}

/** `layout` is how many floats each attribute has, in order. */
export function uploadModel(
	gl: WebGL2RenderingContext,
	data: Float32Array,
	layout = SHIP_LAYOUT
): ModelMesh {
	const floats = layout.reduce((sum, size) => sum + size, 0);
	let offset = 0;
	const vertices = gl.createVertexArray();
	gl.bindVertexArray(vertices);
	const buffer = gl.createBuffer();
	gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
	gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
	layout.forEach((size, location) => {
		gl.enableVertexAttribArray(location);
		gl.vertexAttribPointer(location, size, gl.FLOAT, false, floats * 4, offset * 4);
		offset += size;
	});
	return { vertices, buffer, count: data.length / floats };
}

export function deleteModel(
	gl: WebGL2RenderingContext,
	{ vertices, buffer, lines }: ModelMesh
): void {
	gl.deleteVertexArray(vertices);
	gl.deleteBuffer(buffer);
	for (const one of lines?.values() ?? []) gl.deleteBuffer(one.buffer);
}
