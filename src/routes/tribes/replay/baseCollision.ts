type Vec3 = [number, number, number];
type Triangle = { a: Vec3; b: Vec3; c: Vec3; ab: Vec3; ac: Vec3; normal: Vec3; area: number };
type Geometry = {
	vertices: Float32Array;
	indices: Uint32Array;
	models: Record<string, { index: number; indices: number }>;
	shapes: Record<string, unknown>;
	placements: { model: string; pos: number[]; rot: number; tilt?: [number, number] }[];
};

const RADIUS = 0.4;
const CELL = 8;
const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const sub = (a: number[], b: number[]): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: Vec3, b: Vec3): Vec3 => [
	a[1] * b[2] - a[2] * b[1],
	a[2] * b[0] - a[0] * b[2],
	a[0] * b[1] - a[1] * b[0]
];
const plus = (p: number[], v: Vec3, scale: number): Vec3 => [
	p[0] + v[0] * scale,
	p[1] + v[1] * scale,
	p[2] + v[2] * scale
];
const cell = (n: number) => Math.floor(n / CELL);

function closestOnEdge(p: Vec3, a: Vec3, b: Vec3) {
	const edge = sub(b, a);
	const t = Math.min(1, Math.max(0, dot(sub(p, a), edge) / dot(edge, edge)));
	return plus(a, edge, t);
}

function closestOnTriangle(p: Vec3, triangle: Triangle) {
	const { a, b, c, ab, ac, normal, area } = triangle;
	const projected = plus(p, normal, -dot(sub(p, a), normal));
	const v = sub(projected, a);
	const s = dot(cross(v, ac), normal) / area;
	const t = dot(cross(ab, v), normal) / area;
	if (s >= 0 && t >= 0 && s + t <= 1) return projected;
	let nearest = a;
	let best = Infinity;
	for (const point of [closestOnEdge(p, a, b), closestOnEdge(p, b, c), closestOnEdge(p, c, a)]) {
		const delta = sub(p, point);
		const d = dot(delta, delta);
		if (d < best) {
			best = d;
			nearest = point;
		}
	}
	return nearest;
}

export function createBaseCollision(data: Geometry) {
	const grid = new Map<string, Triangle[]>();
	const columnLevels = new Map<string, [number, number]>();
	for (const { model, pos, rot, tilt: [pitch, roll] = [0, 0] } of data.placements) {
		// The interior meshes describe the architecture. Articulated props are separate shapes.
		if (data.shapes[model]) continue;
		const { index, indices } = data.models[model];
		const c = Math.cos(-rot);
		const s = Math.sin(-rot);
		const cp = Math.cos(pitch);
		const sp = Math.sin(pitch);
		const cr = Math.cos(roll);
		const sr = Math.sin(roll);
		const vertex = (i: number): Vec3 => {
			const at = data.indices[i] * 12;
			const x = data.vertices[at];
			const y = data.vertices[at + 1];
			const z = data.vertices[at + 2];
			// Match the model shader's game-axis tilt, then turn around vertical.
			const tx = x * cr + y * sr;
			const height = y * cr - x * sr;
			const ty = height * cp - z * sp;
			const tz = z * cp + height * sp;
			return [pos[0] + tx * c - tz * s, pos[2] + ty, -pos[1] + tx * s + tz * c];
		};
		for (let i = index; i + 2 < index + indices; i += 3) {
			const a = vertex(i);
			const b = vertex(i + 1);
			const c = vertex(i + 2);
			const ab = sub(b, a);
			const ac = sub(c, a);
			const axis = cross(ab, ac);
			const area = Math.hypot(...axis);
			if (area < 0.00001) continue;
			const normal = plus([0, 0, 0], axis, 1 / area);
			const triangle = { a, b, c, ab, ac, normal, area };
			const [x0, y0, z0] = a.map((v, k) => cell(Math.min(v, b[k], c[k]) - RADIUS));
			const [x1, y1, z1] = a.map((v, k) => cell(Math.max(v, b[k], c[k]) + RADIUS));
			for (let x = x0; x <= x1; x++) {
				for (let z = z0; z <= z1; z++) {
					const column = `${x},${z}`;
					const levels = columnLevels.get(column);
					if (levels) {
						levels[0] = Math.min(levels[0], y0);
						levels[1] = Math.max(levels[1], y1);
					} else columnLevels.set(column, [y0, y1]);
				}
				for (let y = y0; y <= y1; y++) {
					for (let z = z0; z <= z1; z++) {
						const key = `${x},${y},${z}`;
						const triangles = grid.get(key);
						if (triangles) triangles.push(triangle);
						else grid.set(key, [triangle]);
					}
				}
			}
		}
	}

	function contact(p: Vec3) {
		const triangles = grid.get(`${cell(p[0])},${cell(p[1])},${cell(p[2])}`);
		if (!triangles) return;
		let nearest = RADIUS ** 2;
		let hit: { delta: Vec3; normal: Vec3; distance: number } | undefined;
		for (const triangle of triangles) {
			const delta = sub(p, closestOnTriangle(p, triangle));
			const distanceSquared = dot(delta, delta);
			if (distanceSquared >= nearest) continue;
			nearest = distanceSquared;
			hit = { delta, normal: triangle.normal, distance: Math.sqrt(distanceSquared) };
		}
		return hit;
	}

	return {
		/** Whether a point is inside a base wall or floor's collision radius. */
		touches: (p: Vec3) => contact(p) !== undefined,
		/** A vertical ray intersects architecture above the camera, including open-sided roofs. */
		hasCover([x, y, z]: number[]) {
			const gx = cell(x);
			const gz = cell(z);
			const levels = columnLevels.get(`${gx},${gz}`);
			if (!levels) return false;
			for (let level = Math.max(cell(y), levels[0]); level <= levels[1]; level++) {
				for (const { a, ab, ac } of grid.get(`${gx},${level},${gz}`) ?? []) {
					const determinant = ab[0] * ac[2] - ab[2] * ac[0];
					if (Math.abs(determinant) < 0.00001) continue;
					const dx = x - a[0];
					const dz = z - a[2];
					const u = (dx * ac[2] - dz * ac[0]) / determinant;
					const v = (ab[0] * dz - ab[2] * dx) / determinant;
					if (u < 0 || v < 0 || u + v > 1) continue;
					if (a[1] + u * ab[1] + v * ac[1] > y + 0.02) return true;
				}
			}
			return false;
		},
		hasSupport(x: number, y: number, z: number) {
			const key = (level: number) => `${cell(x)},${level},${cell(z)}`;
			for (let level = cell(y - 0.7); level <= cell(y + 0.2); level++) {
				for (const triangle of grid.get(key(level)) ?? []) {
					const { a, normal } = triangle;
					if (Math.abs(normal[1]) < 0.5) continue;
					const surface = a[1] - ((x - a[0]) * normal[0] + (z - a[2]) * normal[2]) / normal[1];
					if (surface < y - 0.7 || surface > y + 0.2) continue;
					const p: Vec3 = [x, surface, z];
					const delta = sub(p, closestOnTriangle(p, triangle));
					if (dot(delta, delta) < 0.000001) return true;
				}
			}
			return false;
		},
		slide(from: number[], to: number[], floor: (p: Vec3) => number) {
			const delta = sub(to, from);
			const steps = Math.max(1, Math.ceil(Math.hypot(...delta) / (RADIUS * 0.5)));
			let p = plus(from, delta, 0);
			for (let i = 0; i < steps; i++) {
				let next = plus(p, delta, 1 / steps);
				for (let attempt = 0; attempt < 4; attempt++) {
					next[1] = Math.max(next[1], floor(next));
					const hit = contact(next);
					if (!hit) break;
					if (hit.distance > 0.0001) {
						next = plus(next, hit.delta, (RADIUS + 0.001) / hit.distance - 1);
					} else {
						next = plus(next, hit.normal, dot(delta, hit.normal) > 0 ? -RADIUS : RADIUS);
					}
				}
				next[1] = Math.max(next[1], floor(next));
				if (!contact(next)) p = next;
			}
			return p;
		},
		shorten(target: number[], eye: number[]) {
			const delta = sub(eye, target);
			const steps = Math.max(1, Math.ceil(Math.hypot(...delta) / (RADIUS * 0.5)));
			let last = plus(target, delta, 0);
			for (let i = 1; i <= steps; i++) {
				const next = plus(target, delta, i / steps);
				if (contact(next)) return last;
				last = next;
			}
			return last;
		}
	};
}
