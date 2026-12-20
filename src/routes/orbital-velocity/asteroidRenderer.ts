import { afterPaint } from '$lib/client/afterPaint';
import { ROCK_HITS, ROCK_STRENGTH } from '$lib/data/orbitalVelocity/asteroids';
import { sweptAreas } from '$lib/data/orbitalVelocity/orbits';
import type { Obstacle } from '$lib/orbitalVelocity/autopilot';
import type { Asteroid, AsteroidField, StarSystem } from '$lib/types/orbitalVelocity';
import { fieldClasses, asteroidSteps, scatterAsteroids } from './asteroids';
import { compileInBackground } from './compileProgram';
import { collide, type Body } from './collisions';
import { graphics } from './graphics';
import { colorLeft, sunlightAt } from './lighting';
import { SUN_GLSL, VIEW_TILT } from './view';
import type { Pause } from './pause';
import { breakRock, movePiece, type RockPiece } from './rockPieces';
import { finishGpu, watchGpu } from './gpuMeter';

const FADE_MS = 800;
/** Rocks with a smaller radius than this aren't worth steering around. */
const IN_THE_WAY = 20;
/** The oldest pieces of broken rocks go once there are more than this. */
const MOST_PIECES = 250;
/** Pixels per second. Shots that would push a rock less than this leave it where it is. */
const LEAST_PUSH = 2;

const VERTEX = `#version 300 es
layout(location = 0) in vec3 aPosition;
layout(location = 1) in vec3 aNormal;
layout(location = 2) in float aPit;
uniform mat3 uRotation;
uniform vec2 uCenter;
uniform vec2 uHalfView;
uniform float uRadius;
out vec3 vObject;
out vec3 vNormal;
out float vPit;
void main() {
	vec3 p = uRotation * aPosition;
	vObject = aPosition;
	vNormal = aNormal;
	vPit = aPit;
	gl_Position = vec4((uCenter + p.xy * uRadius) / uHalfView, -p.z * 0.9, 1.0);
}`;

const FRAGMENT = `#version 300 es
precision highp float;
in vec3 vObject;
in vec3 vNormal;
in float vPit;
uniform mat3 uRotation;
uniform float uRadius;
uniform vec3 uColor;
out vec4 color;

${SUN_GLSL}

float hash(vec3 p) {
	p = fract(p * vec3(0.1031, 0.11369, 0.13787));
	p += dot(p, p.yxz + 19.19);
	return fract((p.x + p.y) * p.z);
}

float noise(vec3 p) {
	vec3 i = floor(p);
	vec3 f = fract(p);
	f = f * f * (3.0 - 2.0 * f);
	vec4 near = vec4(hash(i), hash(i + vec3(1, 0, 0)), hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)));
	i.z += 1.0;
	vec4 far = vec4(hash(i), hash(i + vec3(1, 0, 0)), hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)));
	vec4 m = mix(near, far, f.z);
	return mix(mix(m.x, m.y, f.x), mix(m.z, m.w, f.x), f.y);
}

float grain(vec3 p) {
	return noise(p) * 0.65 + noise(p * 2.1 + 7.0) * 0.35;
}

void main() {
	// The grain keeps the same size in pixels on every rock, so small ones don't shimmer.
	vec3 p = vObject * uRadius * 0.16 + 40.0;
	float g = grain(p);
	const float e = 0.35;
	vec3 slope = vec3(grain(p + vec3(e, 0, 0)), grain(p + vec3(0, e, 0)), grain(p + vec3(0, 0, e))) - g;
	vec3 normal = normalize(uRotation * normalize(normalize(vNormal) - slope * 1.1));

	float sun = max(dot(normal, uSun), 0.0);
	float edge = pow(1.0 - max(normal.z, 0.0), 3.0);
	vec3 rock = uColor * (0.7 + 0.6 * g) * (1.0 - 0.45 * vPit);
	vec3 light = vec3(2.1, 1.98, 1.82) * uSunColor * sun + vec3(0.05, 0.065, 0.1) + vec3(0.05, 0.08, 0.14) * edge;
	color = vec4(pow(rock * light, vec3(1.0 / 2.2)), 1.0);
}`;

const UNIFORMS = [
	'uRotation',
	'uCenter',
	'uHalfView',
	'uRadius',
	'uColor',
	'uSun',
	'uSunColor'
] as const;

/** A rock that a ship ran into. */
export interface RockHit {
	rock: Asteroid;
	/** How fast they were closing in, in pixels per second. */
	speed: number;
	broke: boolean;
}

interface Shape {
	vao: WebGLVertexArrayObject;
	count: number;
}

/** Column-major rotation: a turn around `axis`, then the camera's lean. */
function setRotation(out: Float32Array, [x, y, z]: [number, number, number], angle: number): void {
	const [c, s] = [Math.cos(angle), Math.sin(angle)];
	const t = 1 - c;
	const [ct, st] = [Math.cos(VIEW_TILT), Math.sin(VIEW_TILT)];
	const column = (i: number, a: number, b: number, d: number) => {
		out[i] = a;
		out[i + 1] = b * ct + d * st;
		out[i + 2] = d * ct - b * st;
	};
	column(0, t * x * x + c, t * x * y + s * z, t * x * z - s * y);
	column(3, t * x * y - s * z, t * y * y + c, t * y * z + s * x);
	column(6, t * x * z + s * y, t * y * z - s * x, t * z * z + c);
}

/** Small pieces on their way out, which nothing hits anymore. */
const crumbling = (rock: Asteroid) => 'left' in rock && rock.left !== null;

/** A rock as something that can move. */
function asPiece(rock: Asteroid): RockPiece {
	if ('left' in rock) return rock as RockPiece;
	return { ...rock, vx: 0, vy: 0, left: null, full: rock.radius };
}

/** Draws the asteroid field in 3D on its own canvas, which the game copies in behind the ships. */
export class AsteroidRenderer {
	private canvas = document.createElement('canvas');
	private gl: WebGL2RenderingContext | null = null;
	private shapes: Shape[] = [];
	private uniforms = {} as Record<(typeof UNIFORMS)[number], WebGLUniformLocation | null>;
	private asteroids: Asteroid[];
	private pieces: RockPiece[] = [];
	/** Hull damage done so far to rocks that are still whole. */
	private wear = new WeakMap<Asteroid, number>();
	private movedAt = performance.now();
	private rotation = new Float32Array(9);
	private readyAt: number | null = null;
	private disposed = false;
	private pause: Pause = afterPaint;

	private field: AsteroidField | null;

	constructor(private system: StarSystem) {
		const { asteroids, objects } = system;
		this.field = asteroids;
		this.asteroids = asteroids ? scatterAsteroids(asteroids, sweptAreas(objects)) : [];
	}

	/** Generates the rocks a few at a time. Without WebGL 2 the game simply has no asteroids. */
	async start(pause: Pause): Promise<void> {
		this.pause = pause;
		const { field } = this;
		if (!field) return;
		await this.pause();
		if (this.disposed) return;
		const gl = this.canvas.getContext('webgl2', { antialias: true });
		if (!gl) return;
		this.gl = gl;
		watchGpu(gl, 'asteroids');
		const program = await compileInBackground(gl, VERTEX, FRAGMENT);
		if (this.disposed) return;
		gl.useProgram(program);
		for (const name of UNIFORMS) this.uniforms[name] = gl.getUniformLocation(program, name);
		gl.enable(gl.DEPTH_TEST);
		gl.enable(gl.CULL_FACE);

		for (const type of fieldClasses(field)) {
			for (let i = 0; i < type.shapes; i++) {
				await this.pause();
				if (this.disposed) return;
				const steps = asteroidSteps(field.seed * 1000 + this.shapes.length, type);
				let step = steps.next();
				while (!step.done) {
					if (this.pause.gentle) await this.pause();
					step = steps.next();
				}
				const mesh = step.value;
				if (this.disposed) return;
				const vao = gl.createVertexArray();
				gl.bindVertexArray(vao);
				gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
				gl.bufferData(gl.ARRAY_BUFFER, mesh.vertices, gl.STATIC_DRAW);
				gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
				gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.indices, gl.STATIC_DRAW);
				[3, 3, 1].forEach((size, location) => {
					gl.enableVertexAttribArray(location);
					gl.vertexAttribPointer(location, size, gl.FLOAT, false, 28, location * 12);
				});
				this.shapes.push({ vao, count: mesh.indices.length });
			}
		}
		this.readyAt = performance.now();
	}

	/** Copies the asteroids around (`x`, `y`), the middle of the view, onto a 2D canvas `w` by `h` CSS pixels. Returns how many were in view. */
	draw(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): number {
		const { gl, canvas, uniforms } = this;
		this.movePieces();
		if (!graphics.asteroids || !gl || this.readyAt === null || gl.isContextLost()) return 0;
		const visible = [...this.asteroids, ...this.pieces].filter(
			(a) => Math.abs(a.x - x) < w / 2 + a.radius && Math.abs(a.y - y) < h / 2 + a.radius
		);
		if (!visible.length) return 0;

		if (canvas.width !== ctx.canvas.width || canvas.height !== ctx.canvas.height) {
			canvas.width = ctx.canvas.width;
			canvas.height = ctx.canvas.height;
		}
		gl.viewport(0, 0, canvas.width, canvas.height);
		gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
		gl.uniform2f(uniforms.uHalfView, w / 2, h / 2);
		// The wall clock, so everyone sees a rock at about the same point in its turn.
		const seconds = Date.now() / 1000;
		for (const a of visible) {
			const shape = this.shapes[a.shape];
			setRotation(this.rotation, a.axis, (a.phase + a.spin * seconds) % (Math.PI * 2));
			gl.uniformMatrix3fv(uniforms.uRotation, false, this.rotation);
			gl.uniform2f(uniforms.uCenter, a.x - x, y - a.y);
			gl.uniform1f(uniforms.uRadius, a.radius);
			gl.uniform3fv(uniforms.uColor, a.color);
			const sun = sunlightAt(this.system, a);
			gl.uniform3fv(uniforms.uSun, sun.from);
			gl.uniform3fv(uniforms.uSunColor, colorLeft(sun));
			gl.bindVertexArray(shape.vao);
			gl.drawElements(gl.TRIANGLES, shape.count, gl.UNSIGNED_SHORT, 0);
		}

		finishGpu(gl);
		ctx.globalAlpha = Math.min(1, (performance.now() - this.readyAt) / FADE_MS);
		ctx.drawImage(canvas, 0, 0, w, h);
		ctx.globalAlpha = 1;
		return visible.length;
	}

	/** The rocks that can be seen and touched. */
	private get rocks(): Asteroid[] {
		const shown = graphics.asteroids && this.readyAt !== null && this.field;
		return shown ? [...this.asteroids, ...this.pieces] : [];
	}

	/** The rock at a place in the system. */
	rockAt(x: number, y: number): Asteroid | null {
		return this.rocks.findLast((a) => Math.hypot(a.x - x, a.y - y) < a.radius * 0.9) ?? null;
	}

	/** Breaks a rock into pieces. */
	break(rock: Asteroid): void {
		this.remove(rock);
		this.pieces.push(...breakRock(rock, (radius) => this.shapeFor(radius)));
		this.pieces.splice(0, this.pieces.length - MOST_PIECES);
	}

	/** Puts a piece that can move in place of a rock that couldn't. */
	private loosen(rock: Asteroid, piece: RockPiece): void {
		if (piece === rock) return;
		this.remove(rock);
		this.pieces.push(piece);
		this.wear.set(piece, this.wear.get(rock) ?? 0);
	}

	/** The first rock on the way from one place to another, and where its surface is met. */
	strike(
		x0: number,
		y0: number,
		x1: number,
		y1: number
	): { rock: Asteroid; at: { x: number; y: number } } | null {
		const [dx, dy] = [x1 - x0, y1 - y0];
		const length = Math.hypot(dx, dy) || 1;
		let first = Infinity;
		let hit: Asteroid | null = null;
		for (const rock of this.rocks) {
			if (crumbling(rock)) continue;
			// The same size as rocks look, which are rarely as round as their radius.
			const radius = rock.radius * 0.85;
			const [rx, ry] = [rock.x - x0, rock.y - y0];
			if (Math.abs(rx) > length + radius || Math.abs(ry) > length + radius) continue;
			const along = (rx * dx + ry * dy) / length;
			const off = Math.abs(rx * dy - ry * dx) / length;
			if (off > radius) continue;
			const depth = Math.sqrt(radius ** 2 - off ** 2);
			const at = Math.max(0, along - depth);
			if (at > length || along + depth < 0 || at >= first) continue;
			first = at;
			hit = rock;
		}
		const share = first / length;
		return hit && { rock: hit, at: { x: x0 + dx * share, y: y0 + dy * share } };
	}

	/** The rock whose surface is closest to a place, no further away than `range`. */
	nearest(x: number, y: number, range: number): Asteroid | null {
		let best: Asteroid | null = null;
		let distance = range;
		for (const rock of this.rocks) {
			if (crumbling(rock)) continue;
			const away = Math.hypot(rock.x - x, rock.y - y) - rock.radius;
			if (away < distance) [best, distance] = [rock, away];
		}
		return best;
	}

	/** Wears a rock down, and breaks it once it has had enough. `push` is in tons times pixels per second. Returns whether it broke. */
	damage(rock: Asteroid, amount: number, push: { x: number; y: number }): boolean {
		const mass = ROCK_HITS.density * rock.radius ** 3;
		let hurt = rock;
		if (Math.hypot(push.x, push.y) / mass > LEAST_PUSH) {
			const piece = asPiece(rock);
			piece.vx += push.x / mass;
			piece.vy += push.y / mass;
			this.loosen(rock, piece);
			hurt = piece;
		}
		const worn = (this.wear.get(hurt) ?? 0) + amount;
		this.wear.set(hurt, worn);
		if (worn < ROCK_STRENGTH.share * rock.radius ** ROCK_STRENGTH.growth) return false;
		this.break(hurt);
		return true;
	}

	private remove(rock: Asteroid): void {
		this.asteroids = this.asteroids.filter((a) => a !== rock);
		this.pieces = this.pieces.filter((a) => a !== rock);
	}

	/** Bounces a ship off the rocks it touches, and breaks those it hits hard enough for its weight. */
	hit(ship: Body): RockHit[] {
		const hits: RockHit[] = [];
		for (const rock of this.rocks) {
			const reach = rock.radius + ship.radius;
			if (Math.abs(rock.x - ship.x) > reach || Math.abs(rock.y - ship.y) > reach) continue;
			// Crumbling pieces are about to be gone.
			const piece = asPiece(rock);
			if (piece.left !== null) continue;
			const body = { ...piece, mass: ROCK_HITS.density * piece.radius ** 3 };
			const speed = collide(ship, body);
			if (speed === null) continue;
			const { x, y, vx, vy } = body;
			Object.assign(piece, { x, y, vx, vy });
			this.loosen(rock, piece);
			const force = speed * Math.sqrt(ship.mass / (ship.mass + body.mass));
			const broke = force > ROCK_HITS.breakSpeed;
			if (broke) this.break(piece);
			hits.push({ rock: piece, speed, broke });
		}
		return hits;
	}

	/** The closest large rock along a line from (`x`, `y`) in the direction (`dx`, `dy`), up to `room` to either side of it. */
	inTheWay(
		x: number,
		y: number,
		dx: number,
		dy: number,
		length: number,
		room: number
	): Obstacle | null {
		let closest: Asteroid | null = null;
		let distance = length;
		for (const rock of this.rocks) {
			if (rock.radius < IN_THE_WAY) continue;
			const [rx, ry] = [rock.x - x, rock.y - y];
			const along = rx * dx + ry * dy;
			if (along <= 0 || along >= distance) continue;
			if (Math.abs(dx * ry - dy * rx) > rock.radius + room) continue;
			closest = rock;
			distance = along;
		}
		return closest;
	}

	/** One of the shapes of the smallest size class that a radius fits in. */
	private shapeFor(radius: number): number {
		let first = 0;
		let pick = 0;
		for (const { shapes, radius: range } of fieldClasses(this.field!)) {
			if (first === 0 || radius <= range[1]) pick = first + Math.floor(Math.random() * shapes);
			first += shapes;
		}
		return pick;
	}

	private movePieces(): void {
		const now = performance.now();
		const dt = Math.min(0.1, (now - this.movedAt) / 1000);
		this.movedAt = now;
		this.pieces = this.pieces.filter((piece) => movePiece(piece, dt));
	}

	/** Draws some of the field, to get the graphics card going. */
	rehearse(ctx: CanvasRenderingContext2D, w: number, h: number): void {
		const [rock] = this.asteroids;
		if (rock) this.draw(ctx, rock.x, rock.y, w, h);
	}

	dispose(): void {
		this.disposed = true;
		void afterPaint().then(() => this.gl?.getExtension('WEBGL_lose_context')?.loseContext());
	}
}
