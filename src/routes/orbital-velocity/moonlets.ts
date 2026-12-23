import { ASTEROID_CLASSES } from '$lib/data/orbitalVelocity/asteroids';
import { seededRandom, type Random } from '$lib/orbitalVelocity/random';
import type { LinearColor, Planet } from '$lib/types/orbitalVelocity';
import { ROCK_FRAGMENT, ROCK_UNIFORMS, ROCK_VERTEX, setRotation } from './asteroidRenderer';
import { asteroidSteps, type AsteroidMesh } from './asteroids';
import { compileInBackground } from './compileProgram';
import { colorLeft, type Sunlight } from './lighting';
import type { Pause } from './pause';
import type { Stage } from './stage';
import { axisBasis, leanedAxis } from './view';

type Vec3 = [number, number, number];

const ROCK_SHAPES = 6;
const SCRAP_SHAPES = 5;
const FULL_TURN = Math.PI * 2;
/** Ones smaller than this many pixels across aren't drawn. */
const SMALLEST = 0.7;

interface Shape {
	vao: WebGLVertexArrayObject;
	buffers: WebGLBuffer[];
	count: number;
}

/** One rock or piece of wreckage. Distances are in planet radii. */
interface Moonlet {
	distance: number;
	/** Where on its path it is when the clock is at 0, and how fast it goes around. */
	start: number;
	speed: number;
	/** How far its path leans out of the plane, and around which direction in it. */
	lean: number;
	node: number;
	radius: number;
	shape: number;
	axis: Vec3;
	spin: number;
	phase: number;
	color: LinearColor;
}

function direction(random: Random): Vec3 {
	const z = random() * 2 - 1;
	const angle = random() * FULL_TURN;
	const across = Math.sqrt(1 - z * z);
	return [across * Math.cos(angle), across * Math.sin(angle), z];
}

/** Turns a point around a direction. */
function turned([x, y, z]: Vec3, [ax, ay, az]: Vec3, angle: number): Vec3 {
	const [c, s] = [Math.cos(angle), Math.sin(angle)];
	const along = (ax * x + ay * y + az * z) * (1 - c);
	return [
		x * c + (ay * z - az * y) * s + ax * along,
		y * c + (az * x - ax * z) * s + ay * along,
		z * c + (ax * y - ay * x) * s + az * along
	];
}

/** A piece of wreckage: a few plates and beams stuck together at odd angles. */
function scrapMesh(random: Random): AsteroidMesh {
	const vertices: number[] = [];
	const indices: number[] = [];
	const parts = 1 + Math.floor(random() * 3);
	for (let part = 0; part < parts; part++) {
		const half: Vec3 =
			random() < 0.4
				? [0.5 + 0.5 * random(), 0.05 + 0.07 * random(), 0.05 + 0.07 * random()]
				: [0.4 + 0.6 * random(), 0.25 + 0.45 * random(), 0.025 + 0.04 * random()];
		const around = direction(random);
		const angle = random() * FULL_TURN;
		const middle = part ? [0, 1, 2].map(() => (random() - 0.5) * 0.5) : [0, 0, 0];
		for (let face = 0; face < 6; face++) {
			const side = face >> 1;
			const out = face & 1 ? 1 : -1;
			const [u, v] = [(side + 1) % 3, (side + 2) % 3];
			const first = vertices.length / 7;
			const normal: Vec3 = [0, 0, 0];
			normal[side] = out;
			// Counterclockwise from outside, whichever way the face looks.
			for (const [a, b] of [
				[-1, -1],
				[out, -out],
				[1, 1],
				[-out, out]
			]) {
				const corner: Vec3 = [0, 0, 0];
				corner[side] = out * half[side];
				corner[u] = a * half[u];
				corner[v] = b * half[v];
				const placed = turned(corner, around, angle).map((value, i) => value + middle[i]);
				vertices.push(...placed, ...turned(normal, around, angle), 0);
			}
			indices.push(first, first + 1, first + 2, first, first + 2, first + 3);
		}
	}
	let longest = 0;
	for (let i = 0; i < vertices.length; i += 7)
		longest = Math.max(longest, Math.hypot(vertices[i], vertices[i + 1], vertices[i + 2]));
	for (let i = 0; i < vertices.length; i += 7)
		for (let axis = 0; axis < 3; axis++) vertices[i + axis] /= longest;
	return { vertices: new Float32Array(vertices), indices: new Uint16Array(indices) };
}

/** A planet's moonlets, the same every time for the same settings. */
function scatter({ moonlets }: Planet): Moonlet[] {
	if (!moonlets) return [];
	const { seed, count, inner, outer, size, spread, speed, scrap, colors } = moonlets;
	const random = seededRandom(seed * 7717 + 13);
	return Array.from({ length: count }, () => {
		const distance = inner + random() * (outer - inner);
		const wreck = random() < scrap;
		const shade = 0.7 + random() * 0.6;
		const shapes = wreck ? SCRAP_SHAPES : ROCK_SHAPES;
		return {
			distance,
			start: random() * FULL_TURN,
			speed: speed * (inner / distance) ** 1.5,
			lean: (random() * 2 - 1) * random() * spread * (Math.PI / 2),
			node: random() * FULL_TURN,
			// Squared, so most are small next to the few large ones.
			radius: size * (0.25 + 0.75 * random() ** 2) * (wreck ? 0.8 : 1),
			shape: (wreck ? ROCK_SHAPES : 0) + Math.floor(random() * shapes),
			axis: direction(random),
			spin: (0.15 + random() * 0.9) * (random() < 0.5 ? -1 : 1),
			phase: random() * FULL_TURN,
			color: (wreck ? colors.scrap : colors.rock).map((part) => part * shade) as LinearColor
		};
	});
}

function smoothstep(from: number, to: number, value: number): number {
	const t = Math.min(1, Math.max(0, (value - from) / (to - from)));
	return t * t * (3 - 2 * t);
}

/** Draws the rocks and wreckage that circle planets for show. Nothing else knows they're there. */
export class MoonletRenderer {
	private program: WebGLProgram | null = null;
	private uniforms = {} as Record<(typeof ROCK_UNIFORMS)[number], WebGLUniformLocation | null>;
	private shapes: Shape[] = [];
	private rotation = new Float32Array(9);
	private made = new WeakMap<Planet, { settings: Planet['moonlets']; list: Moonlet[] }>();
	private started = false;
	private ready = false;
	private disposed = false;

	constructor(private stage: Stage) {}

	/** Makes the shapes, which every planet's moonlets share. */
	async start(pause: Pause): Promise<void> {
		if (this.started) return;
		this.started = true;
		const { gl } = this.stage;
		await pause();
		if (this.disposed) return;
		const program = await compileInBackground(gl, ROCK_VERTEX, ROCK_FRAGMENT);
		if (this.disposed) return;
		this.program = program;
		for (const name of ROCK_UNIFORMS) this.uniforms[name] = gl.getUniformLocation(program, name);
		for (let i = 0; i < ROCK_SHAPES + SCRAP_SHAPES; i++) {
			await pause();
			if (this.disposed) return;
			let mesh: AsteroidMesh;
			if (i < ROCK_SHAPES) {
				const steps = asteroidSteps(9000 + i, ASTEROID_CLASSES.medium);
				let step = steps.next();
				while (!step.done) {
					if (pause.gentle) await pause();
					step = steps.next();
				}
				mesh = step.value;
			} else mesh = scrapMesh(seededRandom(9100 + i));
			if (this.disposed) return;
			const vao = gl.createVertexArray();
			gl.bindVertexArray(vao);
			const buffers = [gl.createBuffer(), gl.createBuffer()];
			gl.bindBuffer(gl.ARRAY_BUFFER, buffers[0]);
			gl.bufferData(gl.ARRAY_BUFFER, mesh.vertices, gl.STATIC_DRAW);
			gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, buffers[1]);
			gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.indices, gl.STATIC_DRAW);
			[3, 3, 1].forEach((size, location) => {
				gl.enableVertexAttribArray(location);
				gl.vertexAttribPointer(location, size, gl.FLOAT, false, 28, location * 12);
			});
			gl.bindVertexArray(null);
			this.shapes.push({ vao, buffers, count: mesh.indices.length });
		}
		this.ready = true;
	}

	private listFor(planet: Planet): Moonlet[] {
		const made = this.made.get(planet);
		if (made?.settings === planet.moonlets) return made.list;
		const list = scatter(planet);
		this.made.set(planet, { settings: planet.moonlets, list });
		return list;
	}

	/**
	 * Draws a planet's moonlets in a view `w` by `h` whose middle is at (`x`, `y`) in the system:
	 * those on the far side of the planet, to go under it, or with `front` those on the near side.
	 */
	draw(
		planet: Planet,
		x: number,
		y: number,
		w: number,
		h: number,
		sun: Sunlight,
		front: boolean,
		pause: Pause
	): void {
		const { moonlets } = planet;
		if (!moonlets) return;
		if (!this.ready) return void this.start(pause);
		const { stage, uniforms } = this;
		const { gl } = stage;
		const axis = leanedAxis(axisBasis(planet.axis, planet.turn), moonlets.tilt, moonlets.angle);
		const across = Math.hypot(axis[0], axis[1]);
		const side = across > 0.001 ? [axis[1] / across, -axis[0] / across, 0] : [1, 0, 0];
		const other = [
			axis[1] * side[2] - axis[2] * side[1],
			axis[2] * side[0] - axis[0] * side[2],
			axis[0] * side[1] - axis[1] * side[0]
		];
		// The wall clock, so everyone sees them in the same places.
		const seconds = Date.now() / 1000;
		const light = colorLeft(sun);
		const scale = stage.width / w;
		const [cx, cy] = [planet.x - x, y - planet.y];

		const shown: { one: Moonlet; at: Vec3; radius: number; lit: number }[] = [];
		const box = { left: Infinity, right: -Infinity, bottom: Infinity, top: -Infinity };
		for (const one of this.listFor(planet)) {
			const radius = one.radius * planet.radius;
			if (radius * scale * 2 < SMALLEST) continue;
			const angle = (one.start + one.speed * seconds) % FULL_TURN;
			const [c, s] = [Math.cos(angle), Math.sin(angle) * Math.cos(one.lean)];
			const [nc, ns] = [Math.cos(one.node), Math.sin(one.node)];
			const flat = [c * nc - s * ns, c * ns + s * nc, Math.sin(angle) * Math.sin(one.lean)];
			const at = [0, 1, 2].map(
				(i) => (side[i] * flat[0] + other[i] * flat[1] + axis[i] * flat[2]) * one.distance
			) as Vec3;
			if (at[2] >= 0 !== front) continue;
			const reach = one.radius;
			// Wholly behind the planet.
			if (!front && Math.hypot(at[0], at[1]) + reach < 1) continue;
			const [px, py] = [cx + at[0] * planet.radius, cy + at[1] * planet.radius];
			if (Math.abs(px) > w / 2 + radius || Math.abs(py) > h / 2 + radius) continue;
			// The planet's own shadow, as on its rings.
			const along = at[0] * sun.from[0] + at[1] * sun.from[1] + at[2] * sun.from[2];
			const off = Math.hypot(...at.map((part, i) => part - sun.from[i] * along));
			shown.push({ one, at, radius, lit: along < 0 ? smoothstep(0.96, 1.03, off) : 1 });
			box.left = Math.min(box.left, px - radius);
			box.right = Math.max(box.right, px + radius);
			box.bottom = Math.min(box.bottom, py - radius);
			box.top = Math.max(box.top, py + radius);
		}
		if (!shown.length) return;

		// Only the box they're in is drawn, in pixels from the view's top left.
		const left = Math.max(0, Math.floor((box.left + w / 2) * scale) - 1);
		const top = Math.max(0, Math.floor((h / 2 - box.top) * scale) - 1);
		const columns = Math.min(stage.width, Math.ceil((box.right + w / 2) * scale) + 1) - left;
		const rows = Math.min(stage.height, Math.ceil((h / 2 - box.bottom) * scale) + 1) - top;
		if (columns <= 0 || rows <= 0) return;
		const tall = stage.startPicture(columns, rows, true);
		gl.viewport(-left, tall + top - stage.height, stage.width, stage.height);
		gl.enable(gl.CULL_FACE);
		gl.useProgram(this.program);
		gl.uniform2f(uniforms.uHalfView, w / 2, h / 2);
		gl.uniform3fv(uniforms.uSun, sun.from);
		for (const { one, at, radius, lit } of shown) {
			const shape = this.shapes[one.shape];
			setRotation(this.rotation, one.axis, (one.phase + one.spin * seconds) % FULL_TURN);
			gl.uniformMatrix3fv(uniforms.uRotation, false, this.rotation);
			gl.uniform2f(uniforms.uCenter, cx + at[0] * planet.radius, cy + at[1] * planet.radius);
			gl.uniform1f(uniforms.uRadius, radius);
			// Nearer ones cover those further away.
			gl.uniform1f(uniforms.uLayer, (-at[2] / moonlets.outer) * 0.6);
			gl.uniform3fv(uniforms.uColor, one.color);
			gl.uniform3f(uniforms.uSunColor, light[0] * lit, light[1] * lit, light[2] * lit);
			gl.bindVertexArray(shape.vao);
			gl.drawElements(gl.TRIANGLES, shape.count, gl.UNSIGNED_SHORT, 0);
		}
		stage.paint(columns, rows, left / scale, top / scale, columns / scale, rows / scale);
	}

	dispose(): void {
		this.disposed = true;
		this.ready = false;
		const { gl } = this.stage;
		for (const { vao, buffers } of this.shapes) {
			gl.deleteVertexArray(vao);
			for (const buffer of buffers) gl.deleteBuffer(buffer);
		}
		this.shapes = [];
		// The program stays: it's shared with everything else on this canvas that draws rocks.
		this.program = null;
	}
}
