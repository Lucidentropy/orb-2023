import {
	ASTEROID_CLASSES,
	ASTEROID_CLEARANCE,
	ASTEROID_LAYERS,
	ASTEROID_MATERIALS,
	ASTEROID_THINNING,
	ASTEROIDS_PAST,
	MIXED_SHARE,
	ROCK_KINDS,
	VEINS
} from '$lib/data/orbitalVelocity/asteroids';
import type { SweptArea } from '$lib/data/orbitalVelocity/orbits';
import { WORLDS_RADIUS } from '$lib/data/orbitalVelocity/space';
import type {
	Asteroid,
	AsteroidClass,
	AsteroidField,
	AsteroidMaterial,
	AsteroidSize,
	AsteroidStyle,
	LinearColor
} from '$lib/types/orbitalVelocity';
import { between, seededRandom, type Random } from '$lib/orbitalVelocity/random';

type Vec3 = [number, number, number];

export interface AsteroidMesh {
	/** x, y, z, normal x, y, z, then how deep in a crater (0 to 1), per vertex. */
	vertices: Float32Array;
	indices: Uint16Array;
}

export interface RockMesh extends AsteroidMesh {
	veins: Float32Array;
}

const SPACING = 30;
const POINTS_PER_STEP = 900;

const wholeBetween = (random: Random, [min, max]: [number, number]) =>
	min + Math.floor(random() * (max - min + 1));
const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

function direction(random: Random): Vec3 {
	const z = random() * 2 - 1;
	const angle = random() * Math.PI * 2;
	const r = Math.sqrt(1 - z * z);
	return [r * Math.cos(angle), r * Math.sin(angle), z];
}

/** Smooth 3D gradient noise from about -1 to 1. */
function noise3(random: Random): (x: number, y: number, z: number) => number {
	const gradients = Array.from({ length: 256 }, () => direction(random));
	const order = Array.from({ length: 256 }, (_, i) => i);
	for (let i = 255; i > 0; i--) {
		const j = Math.floor(random() * (i + 1));
		[order[i], order[j]] = [order[j], order[i]];
	}
	const fade = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
	return (x, y, z) => {
		const [ix, iy, iz] = [Math.floor(x), Math.floor(y), Math.floor(z)];
		const [fx, fy, fz] = [x - ix, y - iy, z - iz];
		const [u, v, w] = [fade(fx), fade(fy), fade(fz)];
		let sum = 0;
		for (let i = 0; i < 8; i++) {
			const [dx, dy, dz] = [i & 1, (i >> 1) & 1, i >> 2];
			const g = gradients[order[(order[(order[(ix + dx) & 255] + iy + dy) & 255] + iz + dz) & 255]];
			const weight = (dx ? u : 1 - u) * (dy ? v : 1 - v) * (dz ? w : 1 - w);
			sum += weight * (g[0] * (fx - dx) + g[1] * (fy - dy) + g[2] * (fz - dz));
		}
		return sum * 1.6;
	};
}

function icosphere(detail: number): { points: Vec3[]; indices: number[] } {
	const t = (1 + Math.sqrt(5)) / 2;
	const unit = (p: Vec3): Vec3 => {
		const length = Math.hypot(...p);
		return [p[0] / length, p[1] / length, p[2] / length];
	};
	const corners: Vec3[] = [
		[-1, t, 0],
		[1, t, 0],
		[-1, -t, 0],
		[1, -t, 0],
		[0, -1, t],
		[0, 1, t],
		[0, -1, -t],
		[0, 1, -t],
		[t, 0, -1],
		[t, 0, 1],
		[-t, 0, -1],
		[-t, 0, 1]
	];
	const points = corners.map(unit);
	// prettier-ignore
	let indices = [
		0, 11, 5, 0, 5, 1, 0, 1, 7, 0, 7, 10, 0, 10, 11, 1, 5, 9, 5, 11, 4, 11, 10, 2, 10, 7, 6, 7, 1, 8,
		3, 9, 4, 3, 4, 2, 3, 2, 6, 3, 6, 8, 3, 8, 9, 4, 9, 5, 2, 4, 11, 6, 2, 10, 8, 6, 7, 9, 8, 1
	];
	for (let step = 0; step < detail; step++) {
		const middles = new Map<number, number>();
		const middle = (a: number, b: number) => {
			const key = Math.min(a, b) * 65536 + Math.max(a, b);
			let index = middles.get(key);
			if (index === undefined) {
				const [p, q] = [points[a], points[b]];
				index = points.push(unit([p[0] + q[0], p[1] + q[1], p[2] + q[2]])) - 1;
				middles.set(key, index);
			}
			return index;
		};
		const next: number[] = [];
		for (let i = 0; i < indices.length; i += 3) {
			const [a, b, c] = [indices[i], indices[i + 1], indices[i + 2]];
			const [ab, bc, ca] = [middle(a, b), middle(b, c), middle(c, a)];
			next.push(a, ab, ca, b, bc, ab, c, ca, bc, ab, bc, ca);
		}
		indices = next;
	}
	return { points, indices };
}

function softMin(a: number, b: number, k: number): number {
	const h = Math.max(k - Math.abs(a - b), 0) / k;
	return Math.min(a, b) - h * h * k * 0.25;
}

const STYLES: Record<
	AsteroidStyle,
	Partial<Pick<AsteroidClass, 'lumps' | 'cuts' | 'craters' | 'squash'>> & {
		edge?: number;
		deep?: number;
		lobes?: boolean;
	}
> = {
	lumpy: {},
	smooth: { lumps: [0.2, 0.35], cuts: [0, 1], craters: [10, 18], squash: [0.65, 0.9], deep: 0.45 },
	faceted: { lumps: [0.1, 0.2], cuts: [16, 24], craters: [0, 0], squash: [0.45, 0.75], edge: 0.012 },
	double: { lumps: [0.15, 0.3], cuts: [0, 2], squash: [0.75, 0.95], lobes: true },
	slab: { squash: [0.26, 0.4] },
	long: { lumps: [0.25, 0.45], squash: [0.28, 0.4] }
};

function lobed(x: number): number {
	const reach = (at: number, size: number) =>
		x * at + Math.sqrt(Math.max(0, size ** 2 - at ** 2 * (1 - x * x)));
	return Math.max(reach(0.46, 0.6), reach(-0.42, 0.5)) * 1.25;
}

/**
 * Builds one random rock of a size class: a sphere that gets lumps, sheared faces, craters and a squash.
 * Yields between parts of the work, for whoever wants a break there.
 */
export function* asteroidSteps(
	seed: number,
	size: AsteroidClass,
	style: AsteroidStyle = 'lumpy'
): Generator<void, RockMesh> {
	const { edge = 0.06, deep = 1, lobes = false, ...changes } = STYLES[style];
	const type = { ...size, ...changes };
	const random = seededRandom(seed);
	const noise = noise3(random);
	const { points, indices } = icosphere(type.detail);

	const lumps = between(random, type.lumps);
	const cuts = Array.from({ length: wholeBetween(random, type.cuts) }, () => ({
		normal: direction(random),
		distance: 0.68 + random() * 0.24
	}));
	const craters = Array.from({ length: wholeBetween(random, type.craters) }, () => {
		const size = 0.16 + random() ** 2.5 * 0.45;
		return { center: direction(random), size, depth: size * (0.34 + random() * 0.2) * deep };
	});
	const short = between(random, type.squash);
	const wide = style === 'long' ? short * 1.2 : short + random() * (1 - short);
	const scale: Vec3 = [1, wide, short];

	const pits: number[] = [];
	const veins: number[] = [];
	let longest = 0;
	const shape = (p: Vec3): Vec3 => {
		let r = lobes ? lobed(p[0]) : 1;
		r += noise(p[0] * 1.2, p[1] * 1.2, p[2] * 1.2) * lumps;
		r += noise(p[0] * 2.7 + 9, p[1] * 2.7, p[2] * 2.7) * lumps * 0.35;
		r += (0.5 - Math.abs(noise(p[0] * 5 + 31, p[1] * 5, p[2] * 5))) * lumps * 0.12;

		for (const cut of cuts) {
			const facing = dot(p, cut.normal);
			if (facing > 0.1) r = softMin(r, cut.distance / facing, edge);
		}

		let pit = 0;
		for (const crater of craters) {
			const x = Math.acos(Math.min(1, Math.max(-1, dot(p, crater.center)))) / crater.size;
			if (x > 1.6) continue;
			const bowl = x < 1 ? (1 - x * x) ** 1.2 : 0;
			r += crater.depth * (0.3 * Math.exp(-(((x - 1) / 0.22) ** 2)) - bowl);
			pit = Math.max(pit, bowl);
		}
		pits.push(pit);
		veins.push(noise(p[0] * 1.9 + 53, p[1] * 1.9, p[2] * 1.9));

		r = Math.max(r, 0.25);
		const point: Vec3 = [p[0] * r * scale[0], p[1] * r * scale[1], p[2] * r * scale[2]];
		longest = Math.max(longest, Math.hypot(...point));
		return point;
	};
	const shaped: Vec3[] = [];
	for (const point of points) {
		if (shaped.length % POINTS_PER_STEP === 0) yield;
		shaped.push(shape(point));
	}
	yield;

	const normals = shaped.map((): Vec3 => [0, 0, 0]);
	for (let i = 0; i < indices.length; i += 3) {
		const corners = [indices[i], indices[i + 1], indices[i + 2]];
		const [a, b, c] = corners.map((index) => shaped[index]);
		const [ux, uy, uz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
		const [vx, vy, vz] = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
		for (const index of corners) {
			normals[index][0] += uy * vz - uz * vy;
			normals[index][1] += uz * vx - ux * vz;
			normals[index][2] += ux * vy - uy * vx;
		}
	}

	const vertices = new Float32Array(shaped.length * 7);
	shaped.forEach((p, i) => {
		const length = Math.hypot(...normals[i]) || 1;
		const position = p.map((value) => value / longest);
		const normal = normals[i].map((value) => value / length);
		vertices.set([...position, ...normal, pits[i]], i * 7);
	});
	return { vertices, veins: new Float32Array(veins), indices: new Uint16Array(indices) };
}

/** Builds a rock in one go. */
export function generateAsteroid(
	seed: number,
	type: AsteroidClass,
	style?: AsteroidStyle
): AsteroidMesh {
	const steps = asteroidSteps(seed, type, style);
	let step = steps.next();
	while (!step.done) step = steps.next();
	return step.value;
}

/** The size classes a field uses, largest first. Their shapes are numbered end to end in this order. */
export function fieldClasses(field: AsteroidField): (AsteroidClass & { count: number })[] {
	return (Object.keys(ASTEROID_CLASSES) as AsteroidSize[])
		.filter((size) => field.counts[size] > 0)
		.map((size) => ({ ...ASTEROID_CLASSES[size], count: field.counts[size] }));
}

const layersOf = ({ layers }: AsteroidField) =>
	ASTEROID_LAYERS.map((layer) => ({ ...layer, share: layer.share * (layers?.[layer.id] ?? 1) }));

const totalOf = (layers: { share: number }[]) =>
	layers.reduce((sum, { share }) => sum + share, 0);

function pickLayer(random: Random, layers: typeof ASTEROID_LAYERS): (typeof layers)[number] {
	let left = random() * totalOf(layers);
	for (const layer of layers) {
		left -= layer.share;
		if (left < 0) return layer;
	}
	return layers[layers.length - 1];
}

function pickMaterial(random: Random, materials: AsteroidField['materials']): AsteroidMaterial {
	const shares = Object.entries(materials) as [AsteroidMaterial, number][];
	let left = random() * shares.reduce((sum, [, share]) => sum + share, 0);
	for (const [material, share] of shares) {
		left -= share;
		if (left < 0) return material;
	}
	return shares[0]?.[0] ?? 'stone';
}

export function shapeOf(random: Random, { styles }: AsteroidClass, material: AsteroidMaterial) {
	const suits = [...styles.keys()].filter((i) => ROCK_KINDS[material].styles.includes(styles[i]));
	const from = suits.length ? suits : [...styles.keys()];
	return from[Math.floor(random() * from.length)];
}

function shaded(material: AsteroidMaterial, shade: number, gray: number): LinearColor {
	const color = ASTEROID_MATERIALS[material];
	const dull = color[0] * 0.2126 + color[1] * 0.7152 + color[2] * 0.0722;
	return color.map((part) => (part + (dull - part) * gray) * shade) as LinearColor;
}

/** Scatters asteroids over the system's layers without overlaps in a layer, clear of the obstacles and with few near stars and planets. `shape` indexes the classes' shapes end to end. */
export function scatterAsteroids(field: AsteroidField, obstacles: SweptArea[]): Asteroid[] {
	if (field.placed) return field.placed;
	const random = seededRandom(field.seed);
	const farthest = Math.max(0, ...obstacles.map(({ x, y, radius }) => Math.hypot(x, y) + radius));
	const [inner, outer] = field.belt ?? [0, Math.max(WORLDS_RADIUS, farthest + ASTEROIDS_PAST)];
	const asteroids: Asteroid[] = [];
	const layers = layersOf(field);
	const total = totalOf(layers);
	let firstShape = 0;
	for (const type of fieldClasses(field)) {
		for (let i = 0; i < Math.round(type.count * total); i++) {
			// Squared, so small ones of each class are the most common.
			const radius = type.radius[0] + random() ** 2 * (type.radius[1] - type.radius[0]);
			const inside = field.belt ? inner + radius : 0;
			const outside = outer - radius;
			if (inside > outside) continue;
			const layer = pickLayer(random, layers);
			for (let attempt = 0; attempt < 20; attempt++) {
				const angle = random() * Math.PI * 2;
				const distance = Math.sqrt(between(random, [inside ** 2, outside ** 2]));
				const x = Math.cos(angle) * distance;
				const y = Math.sin(angle) * distance;
				let chance = 1;
				for (const p of obstacles) {
					const edge = p.radius + radius + ASTEROID_CLEARANCE;
					const thinned = p.world && !field.belt && attempt < ASTEROID_THINNING.tries;
					const reach = thinned ? ASTEROID_THINNING.base + p.radius * ASTEROID_THINNING.share : 0;
					const away = (p.x - x) ** 2 + (p.y - y) ** 2;
					if (away >= (edge + reach) ** 2) continue;
					const gap = Math.sqrt(away) - edge;
					chance = gap < 0 ? 0 : Math.min(chance, (gap / reach) ** 2);
					if (!chance) break;
				}
				if (chance < 1 && random() >= chance) continue;
				const crowded = asteroids.some(
					(a) =>
						a.depth === layer.depth &&
						(a.x - x) ** 2 + (a.y - y) ** 2 < (a.radius + radius + SPACING) ** 2
				);
				if (crowded) continue;

				const material = pickMaterial(random, field.materials);
				const other =
					random() < MIXED_SHARE && pickMaterial(random, { ...VEINS, ...field.materials });
				const mixed = other && other !== material ? other : null;
				const shade = (0.8 + random() * 0.4) * layer.shade;
				asteroids.push({
					x,
					y,
					radius,
					shape: firstShape + shapeOf(random, type, material),
					axis: direction(random),
					spin: between(random, type.spin) * (random() < 0.5 ? -1 : 1),
					phase: random() * Math.PI * 2,
					color: shaded(material, shade, layer.gray),
					material,
					...(mixed && { mixed, vein: shaded(mixed, shade, layer.gray) }),
					depth: layer.depth
				});
				break;
			}
		}
		firstShape += type.shapes;
	}
	return asteroids;
}
