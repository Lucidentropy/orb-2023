export type Point = [number, number, number];
/** A place on a form: how far around from the front and how far up from the middle, in radians. */
export type Spot = [around: number, up: number];
/** How far the surface is from the middle in each direction. */
export type Form = (way: Point) => number;
/** Rows of points that make a smooth surface. Two grids that meet have a sharp edge between them. */
export type Grid = Point[][];

/** What each part is made of, in the order the shader has them. */
export const MATERIALS = [
	'shell',
	'trim',
	'visor',
	'suit',
	'rubber',
	'metal',
	'light',
	'screen',
	'flame'
] as const;
export type Material = (typeof MATERIALS)[number];

/** Floats for each corner: place, normal, material, and place on the surface from 0 to 1. */
export const STRIDE = 9;

const TAU = Math.PI * 2;
/** Edges of a turned part sharper than this stay sharp, in radians. */
const CREASE = 0.6;

const add = (a: Point, b: Point): Point => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const minus = (a: Point, b: Point): Point => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const times = (a: Point, by: number): Point => [a[0] * by, a[1] * by, a[2] * by];
const dot = (a: Point, b: Point) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: Point, b: Point): Point => [
	a[1] * b[2] - a[2] * b[1],
	a[2] * b[0] - a[0] * b[2],
	a[0] * b[1] - a[1] * b[0]
];
const unit = (a: Point): Point => times(a, 1 / (Math.hypot(...a) || 1));
/** A cosine or sine squared off, for boxes with rounded corners. */
const squared = (value: number, square: number) =>
	Math.sign(value) * Math.abs(value) ** (2 / square);
const steps = (count: number) => Array.from({ length: count + 1 }, (_, step) => step / count);

const wayTo = ([around, up]: Spot): Point => [
	Math.sin(around) * Math.cos(up),
	Math.sin(up),
	Math.cos(around) * Math.cos(up)
];

/** A box with rounded corners, or an egg when `square` is 2. */
export const block =
	(wide: number, high: number, deep: number, square = 2): Form =>
	([x, y, z]) =>
		(Math.abs(x / wide) ** square + Math.abs(y / high) ** square + Math.abs(z / deep) ** square) **
		(-1 / square);

/** The larger of two forms, blended over a width where they meet. */
export const joined =
	(one: Form, other: Form, blend = 0.08): Form =>
	(way) => {
		const [a, b] = [one(way), other(way)];
		const mix = Math.max(0, 1 - Math.abs(a - b) / blend);
		return Math.max(a, b) + (mix * mix * blend) / 4;
	};

/** Cuts a form flat on the side that faces a way, this far from the middle. */
export const cut =
	(form: Form, facing: Point, distance: number, blend = 0.05): Form =>
	(way) => {
		const toward = dot(way, unit(facing));
		if (toward <= 0.01) return form(way);
		const [a, b] = [form(way), distance / toward];
		const mix = Math.max(0, 1 - Math.abs(a - b) / blend);
		return Math.min(a, b) - (mix * mix * blend) / 4;
	};

export function normalOn(form: Form, spot: Spot): Point {
	const way = wayTo(spot);
	const side = unit(cross(Math.abs(way[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], way));
	const over = cross(way, side);
	const near = (toward: Point, by: number) => {
		const to = unit(add(way, times(toward, by)));
		return times(to, form(to));
	};
	const normal = unit(
		cross(minus(near(side, 0.01), near(side, -0.01)), minus(near(over, 0.01), near(over, -0.01)))
	);
	return dot(normal, way) < 0 ? times(normal, -1) : normal;
}

/** The place on a form at a spot, lifted off it. */
export function on(form: Form, spot: Spot, lift = 0): Point {
	const way = wayTo(spot);
	const at = times(way, form(way));
	return lift ? add(at, times(normalOn(form, spot), lift)) : at;
}

/** All of a form. */
export const whole = (form: Form, around = 72, up = 48): Grid[] => [
	steps(up).map((v) => steps(around).map((u) => on(form, [u * TAU, (v - 0.5) * Math.PI])))
];

/**
 * A line around a spot, from an ellipse to a rounded box. `lean` makes the top wider, and `droop`
 * pulls the sides down.
 */
export const outline = (
	[around, up]: Spot,
	wide: number,
	high: number,
	{ square = 2.6, lean = 0, droop = 0 } = {}
): Spot[] =>
	steps(72)
		.slice(0, -1)
		.map((step) => {
			const [x, y] = [Math.cos(step * TAU), Math.sin(step * TAU)].map((at) => squared(at, square));
			return [around + x * wide * (1 + lean * y), up + y * high - droop * x * x];
		});

/** Spots from one to another, for a line across a form. */
export const line = (from: Spot, to: Spot, count = 32): Spot[] =>
	steps(count).map((step) => [
		from[0] + (to[0] - from[0]) * step,
		from[1] + (to[1] - from[1]) * step
	]);

/** A line around straight sides, with enough points along them to follow a curved form. */
export const corners = (spots: Spot[], between = 10): Spot[] =>
	spots.flatMap((from, index) =>
		line(from, spots[(index + 1) % spots.length], between).slice(0, -1)
	);

const middleOf = (spots: Spot[]): Spot => [
	spots.reduce((sum, [around]) => sum + around, 0) / spots.length,
	spots.reduce((sum, [, up]) => sum + up, 0) / spots.length
];

/** A plate that lies on a form inside a line, `thick` at its edge and `bulge` more in the middle. */
export function plate(form: Form, edge: Spot[], thick: number, bulge = 0): Grid[] {
	const middle = middleOf(edge);
	const closed = [...edge, edge[0]];
	const ring = (part: number, lift: number) =>
		closed.map(([around, up]) =>
			on(form, [middle[0] + (around - middle[0]) * part, middle[1] + (up - middle[1]) * part], lift)
		);
	const bevel = Math.min(thick * 0.5, 0.02);
	return [
		[ring(1, -0.03), ring(1, thick - bevel)],
		[ring(1, thick - bevel), ring(0.975, thick)],
		steps(14).map((step) => ring(0.975 * (1 - step), thick + bulge * (1 - (1 - step) ** 2)))
	];
}

interface BarStyle {
	closed?: boolean;
	/** 2 is round, and more is squarer. */
	square?: number;
	/** The way out at each point of the path. */
	out?: Point[];
}

/** A bar along a path: its radius, or half its width and height at each part of the way. */
export function bar(
	path: Point[],
	size: number | ((along: number) => [wide: number, high: number]),
	{ closed = false, square = 2, out }: BarStyle = {}
): Grid[] {
	const points = closed ? [...path, path[0]] : path;
	const last = points.length - 1;
	let up: Point = [0, 0, 0];
	const rings = points.map((at, index) => {
		const before = points[index ? index - 1 : closed ? last - 1 : 0];
		const after = points[index < last ? index + 1 : closed ? 1 : last];
		const along = unit(minus(after, before));
		if (out) up = out[index % path.length];
		else if (!index) up = Math.abs(along[1]) > 0.9 ? [0, 0, 1] : [0, 1, 0];
		up = unit(minus(up, times(along, dot(up, along))));
		const side = cross(along, up);
		const [wide, high] = typeof size === 'number' ? [size, size] : size(index / last);
		return steps(16).map((step) => {
			const [x, y] = [Math.cos(step * TAU), Math.sin(step * TAU)].map((part) =>
				squared(part, square)
			);
			return add(at, add(times(side, x * wide), times(up, y * high)));
		});
	});
	if (closed) return [rings];
	const point = (ring: Point[], at: Point) => ring.map(() => at);
	return [
		[point(rings[0], points[0]), rings[0]],
		rings,
		[rings[last], point(rings[last], points[last])]
	];
}

/** A bar that lies on a form along a line. */
export const trimOn = (
	form: Form,
	spots: Spot[],
	wide: number,
	high: number,
	{ closed = true, square = 3 } = {}
): Grid[] =>
	bar(
		spots.map((spot) => on(form, spot)),
		() => [wide, high],
		{ closed, square, out: spots.map((spot) => normalOn(form, spot)) }
	);

/** A shape turned around the y axis, from its radius at each height. */
export function turned(profile: [radius: number, y: number][], around = 40): Grid[] {
	const ring = ([radius, y]: [number, number]) =>
		steps(around).map(
			(step): Point => [Math.sin(step * TAU) * radius, y, Math.cos(step * TAU) * radius]
		);
	const heading = (from: number) =>
		Math.atan2(profile[from + 1][1] - profile[from][1], profile[from + 1][0] - profile[from][0]);
	const grids: Grid[] = [[ring(profile[0])]];
	for (let index = 1; index < profile.length; index++) {
		grids[grids.length - 1].push(ring(profile[index]));
		if (index === profile.length - 1) break;
		const bend = Math.abs(heading(index) - heading(index - 1));
		if (Math.min(bend, TAU - bend) > CREASE) grids.push([ring(profile[index])]);
	}
	return grids;
}

/** A flat shape seen from the side, half this thick in the middle and at its edge. */
export function fin(side: [z: number, y: number][], thick: number, edge = thick): Grid[] {
	const loop = [...side, side[0]];
	const middle = [0, 1].map((axis) => side.reduce((sum, at) => sum + at[axis], 0) / side.length);
	const face = (part: number, x: number) =>
		loop.map(
			([z, y]): Point => [x, middle[1] + (y - middle[1]) * part, middle[0] + (z - middle[0]) * part]
		);
	return [
		[face(0, -thick), face(0.88, -thick)],
		[face(0.88, -thick), face(1, -edge)],
		[face(1, -edge), face(1, edge)],
		[face(1, edge), face(0.88, thick)],
		[face(0.88, thick), face(0, thick)]
	];
}

const changed = (grids: Grid[], change: (at: Point) => Point): Grid[] =>
	grids.map((grid) => grid.map((row) => row.map(change)));

export const moved = (by: Point, grids: Grid[]) => changed(grids, (at) => add(at, by));

/** Stands something turned around the y axis along another way, from a place. */
export function facing(at: Point, way: Point, grids: Grid[], size = 1): Grid[] {
	const up = unit(way);
	const side = unit(cross(Math.abs(up[1]) > 0.95 ? [0, 0, 1] : [0, 1, 0], up));
	const front = cross(side, up);
	return changed(grids, ([x, y, z]) =>
		add(at, times(add(times(side, x), add(times(up, y), times(front, z))), size))
	);
}

/** Stands something turned around the y axis on a form. */
export const seated = (form: Form, spot: Spot, grids: Grid[], size = 1): Grid[] =>
	facing(on(form, spot), normalOn(form, spot), grids, size);

export interface Model {
	/** `STRIDE` floats for each corner. */
	corners: Float32Array<ArrayBuffer>;
	/** Three corners for each triangle, by number. */
	triangles: Uint32Array<ArrayBuffer>;
}

/** Collects the parts of a model. */
export class Shape {
	private readonly corners: number[] = [];
	private readonly triangles: number[] = [];

	model(): Model {
		return {
			corners: new Float32Array(this.corners),
			triangles: new Uint32Array(this.triangles)
		};
	}

	/**
	 * Adds a part. `lies` is for one that's open underneath and lies on something around the middle,
	 * and `both` adds it on the other side too.
	 */
	add(material: Material, grids: Grid[], { lies = false, both = false } = {}): this {
		this.put(material, grids, lies);
		if (both)
			this.put(
				material,
				changed(grids, ([x, y, z]) => [-x, y, z]),
				lies
			);
		return this;
	}

	/** Corners at one place share a normal within a grid, and the sign of the volume says which way is out. */
	private put(material: Material, grids: Grid[], lies: boolean): void {
		const all = grids.flat(2);
		const sum = [0, 0, 0];
		for (const at of all) for (let axis = 0; axis < 3; axis++) sum[axis] += at[axis];
		const middle = sum.map((total) => (lies ? 0 : total / all.length));
		const key = (at: Point) =>
			((Math.round(at[0] * 5000) + 5e4) * 1e5 + Math.round(at[1] * 5000) + 5e4) * 1e5 +
			Math.round(at[2] * 5000) +
			5e4;
		let outward = 0;
		const made = grids.map((grid) => {
			const wide = grid[0].length;
			const points = grid.flat();
			// Which normal each point has. Points at the same place have the same one.
			const places = new Map<number, number>();
			const place = points.map((at) => {
				const id = key(at);
				const known = places.get(id);
				if (known !== undefined) return known;
				places.set(id, places.size);
				return places.size - 1;
			});
			const normals = new Float64Array(places.size * 3);
			const triangles: number[] = [];
			for (let row = 1; row < grid.length; row++)
				for (let column = 1; column < wide; column++) {
					const to = row * wide + column;
					const from = to - wide - 1;
					triangles.push(from, to - 1, to, from, to, from + 1);
				}
			for (let corner = 0; corner < triangles.length; corner += 3) {
				const [a, b, c] = [
					points[triangles[corner]],
					points[triangles[corner + 1]],
					points[triangles[corner + 2]]
				];
				const [ux, uy, uz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
				const [vx, vy, vz] = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
				const [x, y, z] = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
				outward += x * (a[0] - middle[0]) + y * (a[1] - middle[1]) + z * (a[2] - middle[2]);
				for (let one = 0; one < 3; one++) {
					const at = place[triangles[corner + one]] * 3;
					normals[at] += x;
					normals[at + 1] += y;
					normals[at + 2] += z;
				}
			}
			return { grid, wide, points, place, triangles, normals };
		});
		const sign = outward < 0 ? -1 : 1;
		const kind = MATERIALS.indexOf(material);
		for (const { grid, wide, points, place, triangles, normals } of made) {
			const first = this.corners.length / STRIDE;
			for (let point = 0; point < points.length; point++) {
				const [x, y, z] = points[point];
				const at = place[point] * 3;
				const [nx, ny, nz] = [normals[at], normals[at + 1], normals[at + 2]];
				const by = sign / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1);
				this.corners.push(
					x,
					y,
					z,
					nx * by,
					ny * by,
					nz * by,
					kind,
					(point % wide) / (wide - 1),
					Math.floor(point / wide) / (grid.length - 1)
				);
			}
			for (const point of triangles) this.triangles.push(first + point);
		}
	}
}
