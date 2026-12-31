import { SHIPS } from '$lib/data/orbitalVelocity/ships';
import { STATIONS } from '$lib/data/orbitalVelocity/stations';
import type {
	Planet,
	ShipClassId,
	ShipLook,
	Station,
	SystemObject
} from '$lib/types/orbitalVelocity';
import { atRest, buildShipMesh, DETAIL_LEVELS, SHIP_FLOATS } from './modelMesh';
import { nextFrame } from './pause';
import { buildStationMesh, STATION_LAYOUT, STATION_PIXELS } from './stationMesh';

type Point = [number, number, number];

const STATION_FLOATS = STATION_LAYOUT.reduce((sum, size) => sum + size, 0);
/** The longest edges kept, as a small picture has no room for more. */
const MOST_EDGES = 1500;
/** Two faces that meet flatter than this (a cosine) have no edge between them. */
const FLAT = 0.9;
/** How long to work for before letting the game draw a frame. */
const WORK_MS = 2;
/** Radians it's seen from above, and how fast it turns. */
const PITCH = 0.5;
const TURN = 0.5;

/** The ends of each line, as six numbers, within 1 of the middle. The y axis points up. */
type Wire = Float32Array;

function toWire(lines: [Point, Point][]): Wire {
	const reach = Math.max(...lines.flat().map((point) => Math.hypot(...point)));
	return new Float32Array(lines.flat(2).map((part) => part / reach));
}

/** The edges of a mesh of triangles where its surface bends, the longest first. */
async function edgesOf(mesh: Float32Array, floats: number): Promise<[Point, Point][]> {
	const edges = new Map<string, { ends: [Point, Point]; normal: Point; sharp: boolean }>();
	const keyOf = (point: Point) => point.map((part) => Math.round(part * 500)).join();
	let since = performance.now();
	for (let i = 0; i < mesh.length; i += floats * 3) {
		if (performance.now() - since > WORK_MS) {
			await nextFrame();
			since = performance.now();
		}
		const [a, b, c] = [0, 1, 2].map((corner): Point => {
			const at = i + corner * floats;
			return [mesh[at], mesh[at + 1], mesh[at + 2]];
		});
		const [u, v] = [b, c].map((point) => point.map((part, axis) => part - a[axis]));
		const cross = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
		const size = Math.hypot(...cross);
		if (!size) continue;
		const normal = cross.map((part) => part / size) as Point;
		for (const ends of [
			[a, b],
			[b, c],
			[c, a]
		] as [Point, Point][]) {
			const key = ends.map(keyOf).sort().join('|');
			const known = edges.get(key);
			if (!known) edges.set(key, { ends, normal, sharp: true });
			// Faces can wind either way, so only how much they line up counts.
			else
				known.sharp = Math.abs(known.normal.reduce((sum, n, k) => sum + n * normal[k], 0)) < FLAT;
		}
	}
	const length = ([a, b]: [Point, Point]) => Math.hypot(...a.map((part, axis) => part - b[axis]));
	return [...edges.values()]
		.filter(({ sharp }) => sharp)
		.map(({ ends }) => ends)
		.sort((a, b) => length(b) - length(a))
		.slice(0, MOST_EDGES);
}

async function shipWire(id: ShipClassId, look: ShipLook): Promise<Wire> {
	const { model } = SHIPS[id];
	const edges = await edgesOf(
		buildShipMesh(atRest(model.build(look.details)), look.colors),
		SHIP_FLOATS
	);
	const upright = ([x, y, z]: Point): Point => [x, z, -y];
	return toWire(edges.map(([a, b]) => [upright(a), upright(b)]));
}

/** The triangles of a plain version of a ship: three corners each, to the right, toward the nose and up. */
export async function shipShape(id: ShipClassId, look: ShipLook): Promise<Float32Array> {
	const { model } = SHIPS[id];
	const mesh = buildShipMesh(
		atRest(model.build(look.details)),
		look.colors,
		DETAIL_LEVELS[DETAIL_LEVELS.length - 1]
	);
	const shape = new Float32Array((mesh.length / SHIP_FLOATS) * 3);
	for (let i = 0, at = 0; i < mesh.length; i += SHIP_FLOATS, at += 3)
		shape.set(mesh.subarray(i, i + 3), at);
	return shape;
}

async function stationWire({ stationClass, counts }: Station): Promise<Wire> {
	const { model } = STATIONS[stationClass];
	const source = { parts: model.parts(counts), detail: model.detail };
	const edges: [Point, Point][] = [];
	for (const spins of [false, true]) {
		const mesh = await buildStationMesh(source, spins, nextFrame, STATION_PIXELS.at(-1));
		edges.push(...(await edgesOf(mesh, STATION_FLOATS)));
	}
	return toWire(edges);
}

/** A globe, with the rings if it has any. */
function planetWire(rings: Planet['rings']): Wire {
	const steps = 28;
	const circle = (place: (angle: number) => Point) =>
		Array.from({ length: steps }, (_, i): [Point, Point] => [
			place((i / steps) * Math.PI * 2),
			place(((i + 1) / steps) * Math.PI * 2)
		]);
	const level = (radius: number, y: number) =>
		circle((angle) => [Math.cos(angle) * radius, y, Math.sin(angle) * radius]);
	const around = [-2, -1, 0, 1, 2].flatMap((i) =>
		level(Math.cos((i * Math.PI) / 6), Math.sin((i * Math.PI) / 6))
	);
	const across = [0, 1, 2, 3, 4].flatMap((i) => {
		const [c, s] = [Math.cos((i * Math.PI) / 5), Math.sin((i * Math.PI) / 5)];
		return circle((angle) => [Math.cos(angle) * c, Math.sin(angle), Math.cos(angle) * s]);
	});
	const flat = rings ? [rings.inner, rings.outer].flatMap((radius) => level(radius, 0)) : [];
	return toWire([...around, ...across, ...flat]);
}

/** Turning line drawings of whatever is targeted. Each is made the first time it's needed. */
export class Wireframes {
	private wires = new Map<string, Wire | null>();

	private get(key: string, make: () => Promise<Wire>): Wire | null {
		const known = this.wires.get(key);
		if (known !== undefined) return known;
		this.wires.set(key, null);
		make()
			.then((wire) => this.wires.set(key, wire))
			.catch((err) => console.error('[orbital-velocity] wireframe failed:', err));
		return null;
	}

	ship(id: ShipClassId, look: ShipLook): Wire | null {
		return this.get(`${id} ${JSON.stringify(look.details)}`, () => shipWire(id, look));
	}

	/** For `drawTopView`. */
	shape(id: ShipClassId, look: ShipLook): Float32Array | null {
		return this.get(`shape ${id} ${JSON.stringify(look.details)}`, () => shipShape(id, look));
	}

	object(object: SystemObject): Wire | null {
		if (object.kind === 'station') {
			const key = `${object.stationClass} ${JSON.stringify(object.counts)}`;
			return this.get(key, () => stationWire(object));
		}
		const rings = object.kind === 'planet' ? object.rings : null;
		const key = `planet ${rings?.inner} ${rings?.outer}`;
		return this.get(key, async () => planetWire(rings));
	}
}

/** A crate: a cube, with a smaller square on each side. */
export const CRATE_WIRE: Wire = toWire(
	[0, 1, 2].flatMap((axis) =>
		[-1, 1].flatMap((side) =>
			[1, 0.6].flatMap((half) =>
				[0, 1, 2, 3].map((corner): [Point, Point] => {
					const at = (turn: number): Point => {
						const point: Point = [0, 0, 0];
						point[axis] = side;
						point[(axis + 1) % 3] = turn % 4 < 2 ? half : -half;
						point[(axis + 2) % 3] = (turn + 1) % 4 < 2 ? half : -half;
						return point;
					};
					return [at(corner), at(corner + 1)];
				})
			)
		)
	)
);

/** Draws a wireframe around (`x`, `y`), reaching `size` from it. `seconds` turns it. */
export function drawWire(
	ctx: CanvasRenderingContext2D,
	wire: Wire,
	x: number,
	y: number,
	size: number,
	seconds: number
): void {
	const [c, s] = [Math.cos(seconds * TURN + 0.6), Math.sin(seconds * TURN + 0.6)];
	const [cp, sp] = [Math.cos(PITCH), Math.sin(PITCH)];
	const place = (i: number): Point => {
		const [px, py, pz] = [wire[i], wire[i + 1], wire[i + 2]];
		const [across, deep] = [px * c + pz * s, pz * c - px * s];
		return [x + across * size, y - (py * cp - deep * sp) * size, deep * cp + py * sp];
	};
	const [near, far] = [new Path2D(), new Path2D()];
	for (let i = 0; i < wire.length; i += 6) {
		const [x0, y0, z0] = place(i);
		const [x1, y1, z1] = place(i + 3);
		const path = z0 + z1 < 0 ? far : near;
		path.moveTo(x0, y0);
		path.lineTo(x1, y1);
	}
	ctx.save();
	const { globalAlpha } = ctx;
	ctx.lineWidth = 0.8;
	ctx.globalAlpha = globalAlpha * 0.22;
	ctx.stroke(far);
	ctx.globalAlpha = globalAlpha * 0.85;
	ctx.stroke(near);
	ctx.restore();
}

/** The view from above is worked out this many times finer than it's shown. */
const FINER = 2;
/** A drop this deep, as a share of the ship's size, gets a line inside the outline. */
const LEDGE = 0.02;
/** How strong the ship's surface and the lines on it are, next to its outline. */
const SURFACE = 0.14;
const INSIDE = 0.75;

/** Pictures kept of each shape: the pilot's ship and a target of the same class can differ. */
const KEPT_VIEWS = 2;
const topViews = new WeakMap<Float32Array, Map<string, HTMLCanvasElement>>();

/** The lowest and highest place on each axis of a shape from `shipShape`, seen from above. */
function boundsOf(shape: Float32Array): [low: number[], high: number[]] {
	const [low, high] = [
		[Infinity, Infinity],
		[-Infinity, -Infinity]
	];
	for (let i = 0; i < shape.length; i += 3)
		for (const axis of [0, 1]) {
			low[axis] = Math.min(low[axis], shape[i + axis]);
			high[axis] = Math.max(high[axis], shape[i + axis]);
		}
	return [low, high];
}

/** How high a shape from `shipShape` is at each pixel, with a margin of 3 around it. */
function heightsOf(shape: Float32Array, fit: [number, number], noseDown: boolean) {
	const [low, high] = boundsOf(shape);
	const [across, along] = [high[0] - low[0] || 1, high[1] - low[1] || 1];
	const size = Math.min(fit[0] / across, fit[1] / along);
	const [width, height] = [Math.ceil(across * size) + 6, Math.ceil(along * size) + 6];
	const heights = new Float32Array(width * height).fill(-Infinity);
	const px = (at: number) => 3 + (noseDown ? high[0] - shape[at] : shape[at] - low[0]) * size;
	const py = (at: number) =>
		3 + (noseDown ? shape[at + 1] - low[1] : high[1] - shape[at + 1]) * size;
	for (let i = 0; i < shape.length; i += 9) {
		const [ax, bx, cx] = [px(i), px(i + 3), px(i + 6)];
		const [ay, by, cy] = [py(i), py(i + 3), py(i + 6)];
		const area = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
		if (Math.abs(area) < 1e-6) continue;
		const right = Math.ceil(Math.max(ax, bx, cx));
		const bottom = Math.ceil(Math.max(ay, by, cy));
		for (let y = Math.floor(Math.min(ay, by, cy)); y < bottom; y++)
			for (let x = Math.floor(Math.min(ax, bx, cx)); x < right; x++) {
				const [mx, my] = [x + 0.5, y + 0.5];
				const a = ((bx - mx) * (cy - my) - (by - my) * (cx - mx)) / area;
				const b = ((cx - mx) * (ay - my) - (cy - my) * (ax - mx)) / area;
				if (a < 0 || b < 0 || a + b > 1) continue;
				const up = a * shape[i + 2] + b * shape[i + 5] + (1 - a - b) * shape[i + 8];
				if (up > heights[y * width + x]) heights[y * width + x] = up;
			}
	}
	return { heights, width, height, ledge: Math.max(across, along) * LEDGE };
}

/** The outline of a ship from above, with a line wherever its surface drops, in white. */
function traceTop(shape: Float32Array, fit: [number, number], noseDown: boolean) {
	const { heights, width, height, ledge } = heightsOf(shape, fit, noseDown);
	const canvas = document.createElement('canvas');
	canvas.width = width;
	canvas.height = height;
	const pen = canvas.getContext('2d');
	if (!pen) return canvas;
	const image = pen.createImageData(width, height);
	const beside = [1, -1, width, -width];
	const near = [...beside, 2, -2, width * 2, width * -2];
	for (let y = 2; y < height - 2; y++)
		for (let x = 2; x < width - 2; x++) {
			const at = y * width + x;
			const up = heights[at];
			if (up === -Infinity) continue;
			const edge = near.some((step) => heights[at + step] === -Infinity);
			const drops = !edge && beside.some((step) => up - heights[at + step] > ledge);
			image.data.fill(255, at * 4, at * 4 + 3);
			image.data[at * 4 + 3] = 255 * (edge ? 1 : drops ? INSIDE : SURFACE);
		}
	pen.putImageData(image, 0, 0);
	return canvas;
}

/** Draws a ship from above around (`x`, `y`) in one solid color, nose up, for a picture too small for lines. */
export function drawSilhouette(
	ctx: CanvasRenderingContext2D,
	shape: Float32Array,
	x: number,
	y: number,
	width: number,
	height: number,
	color: string
): void {
	const fine = ctx.getTransform().a * FINER * 2;
	const top = heightsOf(shape, [width * fine, height * fine], false);
	const canvas = document.createElement('canvas');
	canvas.width = top.width;
	canvas.height = top.height;
	const pen = canvas.getContext('2d');
	if (!pen) return;
	const image = pen.createImageData(top.width, top.height);
	top.heights.forEach((up, at) => {
		if (up !== -Infinity) image.data[at * 4 + 3] = 255;
	});
	pen.putImageData(image, 0, 0);
	pen.globalCompositeOperation = 'source-in';
	pen.fillStyle = color;
	pen.fillRect(0, 0, canvas.width, canvas.height);
	const [wide, tall] = [canvas.width / fine, canvas.height / fine];
	ctx.imageSmoothingQuality = 'high';
	ctx.drawImage(canvas, x - wide / 2, y - tall / 2, wide, tall);
}

/**
 * Draws a ship's outline from above around (`x`, `y`), nose up or down, as big as fits in `width` by
 * `height`. `colors` are for its stern, middle and bow. The last pictures of a shape are kept.
 */
export function drawTopView(
	ctx: CanvasRenderingContext2D,
	shape: Float32Array,
	x: number,
	y: number,
	width: number,
	height: number,
	colors: [string, string, string],
	noseDown: boolean
): void {
	const { a: zoom, e, f } = ctx.getTransform();
	const key = [width, height, zoom, noseDown, ...colors].join();
	const views = topViews.get(shape) ?? new Map<string, HTMLCanvasElement>();
	topViews.set(shape, views);
	let canvas = views.get(key);
	if (!canvas) {
		const fine = zoom * FINER;
		const traced = traceTop(shape, [width * fine, height * fine], noseDown);
		canvas = document.createElement('canvas');
		canvas.width = Math.ceil(traced.width / FINER);
		canvas.height = Math.ceil(traced.height / FINER);
		const pen = canvas.getContext('2d');
		if (!pen) return;
		pen.drawImage(traced, 0, 0, traced.width / FINER, traced.height / FINER);
		pen.globalCompositeOperation = 'source-atop';
		const [wide, third] = [canvas.width, canvas.height / 3];
		const down = noseDown ? colors : colors.toReversed();
		down.forEach((color, band) => {
			pen.fillStyle = color;
			pen.fillRect(0, Math.round(band * third), wide, Math.ceil(third) + 1);
		});
	} else views.delete(key);
	views.set(key, canvas);
	if (views.size > KEPT_VIEWS) views.delete(views.keys().next().value!);
	ctx.drawImage(
		canvas,
		(Math.round(x * zoom + e - canvas.width / 2) - e) / zoom,
		(Math.round(y * zoom + f - canvas.height / 2) - f) / zoom,
		canvas.width / zoom,
		canvas.height / zoom
	);
}

/** Draws a ship's outline nose up in the middle of a square picture, and returns where places on its model are in it. */
export function drawOutline(
	ctx: CanvasRenderingContext2D,
	shape: Float32Array,
	size: number,
	color: string,
	places: (readonly number[])[]
): [number, number][] {
	const [low, high] = boundsOf(shape);
	const room = size * 0.9;
	const scale = Math.min(room / (high[0] - low[0]), room / (high[1] - low[1]));
	drawTopView(ctx, shape, size / 2, size / 2, room, room, [color, color, color], false);
	return places.map(([x, y]) => [
		size / 2 + (x - (low[0] + high[0]) / 2) * scale,
		size / 2 - (y - (low[1] + high[1]) / 2) * scale
	]);
}
