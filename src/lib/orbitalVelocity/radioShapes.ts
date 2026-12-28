export type Point = [number, number, number];

/** What a surface looks like. Colors are linear. */
export interface Paint {
	color: Point;
	/** How much it shines by itself. */
	glow?: number;
	/** 0 is chalk and 1 is polished. */
	gloss?: number;
	/** Which of the scene's beats its glow follows, if any. */
	beat?: 1 | 2 | 3;
}

/** Triangles, as floats for each corner: position, normal, color, then glow, gloss and beat. */
export type Shape = number[];
export const CORNER = 12;

const TAU = Math.PI * 2;

const minus = (a: Point, b: Point): Point => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: Point, b: Point): Point => [
	a[1] * b[2] - a[2] * b[1],
	a[2] * b[0] - a[0] * b[2],
	a[0] * b[1] - a[1] * b[0]
];
const unit = (a: Point): Point => {
	const length = Math.hypot(...a) || 1;
	return [a[0] / length, a[1] / length, a[2] / length];
};

function corner(out: Shape, at: Point, normal: Point, paint: Paint): void {
	const { color, glow = 0, gloss = 0.2, beat = 0 } = paint;
	out.push(...at, ...normal, ...color, glow, gloss, beat);
}

/** Turns a point around x, then y, then z. */
export function turned([x, y, z]: Point, [a, b, c]: Point): Point {
	[y, z] = [y * Math.cos(a) - z * Math.sin(a), y * Math.sin(a) + z * Math.cos(a)];
	[x, z] = [x * Math.cos(b) + z * Math.sin(b), z * Math.cos(b) - x * Math.sin(b)];
	return [x * Math.cos(c) - y * Math.sin(c), x * Math.sin(c) + y * Math.cos(c), z];
}

export function join(...shapes: Shape[]): Shape {
	const out: Shape = [];
	for (const shape of shapes) for (const value of shape) out.push(value);
	return out;
}

/** Scales a shape, turns it and moves it, in that order. */
export function put(shape: Shape, at: Point, turn: Point = [0, 0, 0], size = 1): Shape {
	const out = shape.slice();
	for (let i = 0; i < out.length; i += CORNER) {
		const place = turned([out[i] * size, out[i + 1] * size, out[i + 2] * size], turn);
		const normal = turned([out[i + 3], out[i + 4], out[i + 5]], turn);
		for (let axis = 0; axis < 3; axis++) {
			out[i + axis] = place[axis] + at[axis];
			out[i + 3 + axis] = normal[axis];
		}
	}
	return out;
}

/** A curved surface through the points `form` gives for u and v from 0 to 1. */
export function sheet(
	form: (u: number, v: number) => Point,
	across: number,
	down: number,
	paint: Paint | ((u: number, v: number) => Paint)
): Shape {
	const step = 0.001;
	const spots = Array.from({ length: (across + 1) * (down + 1) }, (_, i) => {
		const u = (i % (across + 1)) / across;
		const v = Math.floor(i / (across + 1)) / down;
		const [left, right] = [Math.max(0, u - step), Math.min(1, u + step)];
		const [low, high] = [Math.max(0, v - step), Math.min(1, v + step)];
		// Where a surface closes to a point, the slope is taken a little beside it.
		const [beside, along] = [Math.min(0.99, Math.max(0.01, v)), Math.min(0.99, Math.max(0.01, u))];
		const normal = unit(
			cross(
				minus(form(right, beside), form(left, beside)),
				minus(form(along, high), form(along, low))
			)
		);
		return { at: form(u, v), normal, paint: typeof paint === 'function' ? paint(u, v) : paint };
	});
	const out: Shape = [];
	for (let row = 0; row < down; row++)
		for (let column = 0; column < across; column++) {
			const first = row * (across + 1) + column;
			const next = first + across + 1;
			for (const i of [first, first + 1, next, first + 1, next + 1, next]) {
				const spot = spots[i];
				corner(out, spot.at, spot.normal, spot.paint);
			}
		}
	return out;
}

/** A box around the middle, with its edges cut off so that they catch the light. */
export function box(w: number, h: number, d: number, paint: Paint, edge = 0.02): Shape {
	const half = [w / 2, h / 2, d / 2];
	const cut = Math.min(edge, ...half.map((side) => side * 0.45));
	const out: Shape = [];
	for (let axis = 0; axis < 3; axis++)
		for (const side of [-1, 1]) {
			const [u, v] = [(axis + 1) % 3, (axis + 2) % 3];
			const lines = (at: number) => [-half[at], cut - half[at], half[at] - cut, half[at]];
			const spot = (i: number, j: number): [Point, Point] => {
				const at: Point = [0, 0, 0];
				const normal: Point = [0, 0, 0];
				const rim = (index: number) => index === 0 || index === 3;
				at[axis] = side * (half[axis] - (rim(i) || rim(j) ? cut * 0.3 : 0));
				at[u] = lines(u)[i] * (rim(i) ? 1 - (cut * 0.3) / half[u] : 1);
				at[v] = lines(v)[j] * (rim(j) ? 1 - (cut * 0.3) / half[v] : 1);
				normal[axis] = side;
				if (rim(i)) normal[u] = i ? 1 : -1;
				if (rim(j)) normal[v] = j ? 1 : -1;
				return [at, unit(normal)];
			};
			for (let i = 0; i < 3; i++)
				for (let j = 0; j < 3; j++)
					for (const [a, b] of [
						[i, j],
						[i + 1, j],
						[i, j + 1],
						[i + 1, j],
						[i + 1, j + 1],
						[i, j + 1]
					])
						corner(out, ...spot(a, b), paint);
		}
	return out;
}

/** Spins a line of [radius, height] points around the y axis. Each stretch of it has a hard edge. */
export function lathe(profile: [number, number][], paint: Paint, around = 28): Shape {
	return join(
		...profile.slice(1).map((to, i) => {
			const from = profile[i];
			return sheet(
				(u, v) => {
					const radius = from[0] + (to[0] - from[0]) * v;
					const height = from[1] + (to[1] - from[1]) * v;
					return [Math.cos(u * TAU) * radius, height, Math.sin(u * TAU) * radius];
				},
				around,
				1,
				paint
			);
		})
	);
}

/** A closed cylinder around the y axis, with `h` its height. */
export const drum = (radius: number, h: number, paint: Paint, around = 24): Shape =>
	lathe(
		[
			[0, -h / 2],
			[radius * 0.96, -h / 2],
			[radius, -h / 2 + radius * 0.04],
			[radius, h / 2 - radius * 0.04],
			[radius * 0.96, h / 2],
			[0, h / 2]
		],
		paint,
		around
	);

export const ball = (
	radius: number,
	paint: Paint | ((u: number, v: number) => Paint),
	detail = 20
): Shape =>
	sheet(
		(u, v) => [
			Math.cos(u * TAU) * Math.sin(v * Math.PI) * radius,
			Math.cos(v * Math.PI) * radius,
			Math.sin(u * TAU) * Math.sin(v * Math.PI) * radius
		],
		detail,
		Math.ceil(detail / 2),
		paint
	);

/** A round tube along a line. `form` gives the line's points for 0 to 1. */
export function tube(
	form: (at: number) => Point,
	radius: number,
	paint: Paint,
	steps = 24,
	sides = 8
): Shape {
	return sheet(
		(u, v) => {
			const at = form(v);
			const way = unit(minus(form(Math.min(1, v + 0.002)), form(Math.max(0, v - 0.002))));
			const side = unit(cross(way, Math.abs(way[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]));
			const up = cross(side, way);
			const [x, y] = [Math.cos(u * TAU) * radius, Math.sin(u * TAU) * radius];
			return [
				at[0] + side[0] * x + up[0] * y,
				at[1] + side[1] * x + up[1] * y,
				at[2] + side[2] * x + up[2] * y
			];
		},
		sides,
		steps,
		paint
	);
}

export const rod = (from: Point, to: Point, radius: number, paint: Paint): Shape =>
	tube(
		(at) => [
			from[0] + (to[0] - from[0]) * at,
			from[1] + (to[1] - from[1]) * at,
			from[2] + (to[2] - from[2]) * at
		],
		radius,
		paint,
		1
	);

/** A hoop that faces z. `part` is how much of it there is, from the right and up. */
export const hoop = (radius: number, thick: number, paint: Paint, part = 1): Shape =>
	tube(
		(at) => [Math.cos(at * TAU * part) * radius, Math.sin(at * TAU * part) * radius, 0],
		thick,
		paint,
		32
	);

/** A flat outline in x and y that bulges out everywhere, `d` thick, with its middle inside it. */
export function cutout(outline: [number, number][], d: number, paint: Paint): Shape {
	const out: Shape = [];
	const middle = [0, 1].map(
		(axis) => outline.reduce((sum, at) => sum + at[axis], 0) / outline.length
	);
	outline.forEach(([x, y], i) => {
		const [nx, ny] = outline[(i + 1) % outline.length];
		for (const z of [-d / 2, d / 2])
			for (const at of [[...middle], [x, y], [nx, ny]])
				corner(out, [at[0], at[1], z], [0, 0, Math.sign(z)], paint);
		const normal = unit([ny - y, x - nx, 0]);
		for (const [px, py, z] of [
			[x, y, -d],
			[nx, ny, -d],
			[x, y, d],
			[nx, ny, -d],
			[nx, ny, d],
			[x, y, d]
		])
			corner(out, [px, py, z / 2], normal, paint);
	});
	return out;
}

/** A soft dark patch on a floor: its middle in x and z, and its size. */
export type Shade = [x: number, z: number, radius: number];

/** A floor in x and z that's darker under what stands on it. `planks` is how wide its boards are. */
export function floor(w: number, d: number, paint: Paint, shades: Shade[] = [], planks = 0): Shape {
	return sheet(
		(u, v) => [(u - 0.5) * w, 0, (v - 0.5) * d],
		72,
		48,
		(u, v) => {
			const [x, z] = [(u - 0.5) * w, (v - 0.5) * d];
			let light = 1;
			for (const [sx, sz, radius] of shades) {
				const away = Math.hypot(x - sx, z - sz) / radius;
				light *= 1 - 0.75 * Math.exp(-away * away * 2);
			}
			if (planks) {
				const board = Math.floor(z / planks);
				light *=
					0.82 + 0.3 * Math.abs(Math.sin(board * 12.99 + Math.floor(x / 2.3 + board * 0.37)));
			}
			const [r, g, b] = paint.color;
			return { ...paint, color: [r * light, g * light, b * light] };
		}
	);
}
