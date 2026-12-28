import { afterPaint } from '$lib/client/afterPaint';
import {
	ASTEROID_LAYERS,
	ROCK_HITS,
	ROCK_KINDS,
	ROCK_STRENGTH
} from '$lib/data/orbitalVelocity/asteroids';
import { sweptAreas } from '$lib/data/orbitalVelocity/orbits';
import type { Obstacle } from '$lib/orbitalVelocity/autopilot';
import type { Asteroid, AsteroidField, AsteroidMaterial, StarSystem } from '$lib/types/orbitalVelocity';
import { fieldClasses, asteroidSteps, scatterAsteroids, shapeOf } from './asteroids';
import {
	sceneryHeight,
	type ChaseCamera,
	type PlanetOccluder,
	type ViewRotation
} from './chaseCamera';
import { compileInBackground } from './compileProgram';
import { collide, type Body } from './collisions';
import { patchesFor } from './crop';
import { graphics } from './graphics';
import { colorLeft, sunlightAt } from './lighting';
import { SUN_GLSL, VIEW_TILT } from './view';
import type { Pause } from './pause';
import { breakRock, movePiece, type RockPiece } from './rockPieces';
import { finishGpu, startGpu } from './gpuMeter';
import type { Stage } from './stage';

const FADE_MS = 800;
/** Rocks with a smaller radius than this aren't worth steering around. */
const IN_THE_WAY = 20;
/** The oldest pieces of broken rocks go once there are more than this. */
const MOST_PIECES = 250;
/** Pixels per second. Shots that would push a rock less than this leave it where it is. */
const LEAST_PUSH = 2;
const MOST_OCCLUDERS = 32;

const VERTEX = `#version 300 es
layout(location = 0) in vec3 aPosition;
layout(location = 1) in vec3 aNormal;
layout(location = 2) in float aPit;
layout(location = 3) in float aVein;
uniform mat3 uRotation;
uniform vec2 uCenter;
uniform vec2 uHalfView;
uniform float uRadius;
uniform float uLayer;
uniform vec2 uRockDepth;
out vec3 vChase;
out vec3 vObject;
out vec3 vNormal;
out float vPit;
out float vVein;
void main() {
	vec3 p = uRotation * aPosition;
	vObject = aPosition;
	vNormal = aNormal;
	vPit = aPit;
	vVein = aVein;
	vec2 at = uCenter + p.xy * uRadius;
	vChase = vec3(uHalfView + at * vec2(1.0, -1.0), uRockDepth.x - p.z * uRockDepth.y);
	gl_Position = vec4(at / uHalfView, -p.z * 0.3 + uLayer, 1.0);
}`;

const FRAGMENT = `#version 300 es
precision highp float;
in vec3 vObject;
in vec3 vNormal;
in float vPit;
in float vVein;
in vec3 vChase;
uniform int uPlanetCount;
uniform vec4 uPlanets[${MOST_OCCLUDERS}];
uniform float uPlanetRadii[${MOST_OCCLUDERS}];
uniform float uClarity;
uniform mat3 uRotation;
uniform float uRadius;
uniform vec3 uColor;
uniform vec4 uVein;
uniform vec2 uGloss;
uniform vec3 uSky;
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
	for (int i = 0; i < uPlanetCount; i++) {
		vec4 planet = uPlanets[i];
		vec2 off = (vChase.xy - planet.xy) / planet.z;
		float radiusSquared = dot(off, off);
		if (radiusSquared < 1.0) {
			float surfaceDepth = planet.w - uPlanetRadii[i] * sqrt(1.0 - radiusSquared);
			if (vChase.z > surfaceDepth) discard;
		}
	}
	// The grain keeps the same size in pixels on every rock, so small ones don't shimmer.
	vec3 p = vObject * uRadius * 0.16 + 40.0;
	float g = grain(p);
	const float e = 0.35;
	vec3 slope = vec3(grain(p + vec3(e, 0, 0)), grain(p + vec3(0, e, 0)), grain(p + vec3(0, 0, e))) - g;
	vec3 normal = normalize(uRotation * normalize(normalize(vNormal) - slope * 1.1));

	float sun = max(dot(normal, uSun), 0.0);
	float edge = pow(1.0 - max(normal.z, 0.0), 3.0);
	float vein = uVein.a * smoothstep(0.0, 0.08, vVein + (g - 0.5) * 0.5 - 0.02);
	vec3 rock = mix(uColor, uVein.rgb, vein) * (0.7 + 0.6 * g) * (1.0 - 0.45 * vPit);
	vec3 around = vec3(0.05, 0.065, 0.1) + vec3(0.05, 0.08, 0.14) * edge;
	vec3 light = vec3(2.1, 1.98, 1.82) * uSunColor * sun + around * uSky;
	vec3 lit = rock * light;
	float gloss = mix(uGloss.x, uGloss.y, vein);
	if (gloss > 0.0) {
		float glint = max(dot(normal, normalize(uSun + vec3(0.0, 0.0, 1.0))), 0.0);
		lit += (rock + 0.06) * uSunColor * gloss * (pow(glint, 28.0) * 3.5 + edge * 0.5);
	}
	color = vec4(pow(lit, vec3(1.0 / 2.2)), 1.0) * uClarity;
}`;

const UNIFORMS = [
	'uRotation',
	'uCenter',
	'uHalfView',
	'uRadius',
	'uLayer',
	'uColor',
	'uVein',
	'uGloss',
	'uSun',
	'uSunColor',
	'uSky',
	'uRockDepth',
	'uPlanetCount',
	'uPlanets[0]',
	'uPlanetRadii[0]',
	'uClarity'
] as const;

export { VERTEX as ROCK_VERTEX, FRAGMENT as ROCK_FRAGMENT, UNIFORMS as ROCK_UNIFORMS };

/** A rock that a ship ran into. */
export interface RockHit {
	rock: Asteroid;
	/** How fast they were closing in, in pixels per second. */
	speed: number;
	broke: boolean;
}

interface Shape {
	vao: WebGLVertexArrayObject;
	buffers: WebGLBuffer[];
	count: number;
}

/** Column-major rotation: a turn around `axis`, then the camera's lean. */
export function setRotation(
	out: Float32Array,
	[x, y, z]: [number, number, number],
	angle: number,
	face?: ViewRotation
): void {
	const [c, s] = [Math.cos(angle), Math.sin(angle)];
	const t = 1 - c;
	const [ct, st] = [Math.cos(VIEW_TILT), Math.sin(VIEW_TILT)];
	const column = (i: number, a: number, b: number, d: number) => {
		if (face) {
			out.set(face(a, b, d), i);
			return;
		}
		out[i] = a;
		out[i + 1] = b * ct + d * st;
		out[i + 2] = d * ct - b * st;
	};
	column(0, t * x * x + c, t * x * y + s * z, t * x * z - s * y);
	column(3, t * x * y - s * z, t * y * y + c, t * y * z + s * x);
	column(6, t * x * z + s * y, t * y * z - s * x, t * z * z + c);
}

const layerOf = ({ depth = 1 }: Asteroid) =>
	ASTEROID_LAYERS.find((layer) => layer.depth === depth) ?? ASTEROID_LAYERS[1];

/** Small pieces on their way out, which nothing hits anymore. */
const crumbling = (rock: Asteroid) => 'left' in rock && rock.left !== null;

/** A rock as something that can move. */
function asPiece(rock: Asteroid): RockPiece {
	if ('left' in rock) return rock as RockPiece;
	return { ...rock, vx: 0, vy: 0, left: null, full: rock.radius };
}

/** Draws the asteroid field in 3D. */
export class AsteroidRenderer {
	private program: WebGLProgram | null = null;
	private shapes: Shape[] = [];
	private uniforms = {} as Record<(typeof UNIFORMS)[number], WebGLUniformLocation | null>;
	/** The rocks level with the ships, which can be hit. */
	private asteroids: Asteroid[];
	/** The rocks behind and in front of the ships, far to near. */
	private scenery: Asteroid[];
	private pieces: RockPiece[] = [];
	/** Hull damage done so far to rocks that are still whole. */
	private wear = new WeakMap<Asteroid, number>();
	private movedAt = performance.now();
	private rotation = new Float32Array(9);
	private readyAt: number | null = null;
	private disposed = false;
	private pause: Pause = afterPaint;

	private field: AsteroidField | null;

	constructor(
		private stage: Stage,
		private system: StarSystem
	) {
		const { asteroids, objects } = system;
		this.field = asteroids;
		const all = asteroids ? scatterAsteroids(asteroids, sweptAreas(objects)) : [];
		const depth = (a: Asteroid) => a.depth ?? 1;
		this.asteroids = all.filter((a) => depth(a) === 1);
		this.scenery = all.filter((a) => depth(a) !== 1).sort((a, b) => depth(a) - depth(b));
	}

	/** Generates the rocks a few at a time. */
	async start(pause: Pause): Promise<void> {
		this.pause = pause;
		const { field } = this;
		if (!field) return;
		await this.pause();
		if (this.disposed) return;
		const { gl } = this.stage;
		const program = await compileInBackground(gl, VERTEX, FRAGMENT);
		if (this.disposed) return;
		this.program = program;
		for (const name of UNIFORMS) this.uniforms[name] = gl.getUniformLocation(program, name);

		for (const type of fieldClasses(field)) {
			for (let i = 0; i < type.shapes; i++) {
				await this.pause();
				if (this.disposed) return;
				const steps = asteroidSteps(
					field.seed * 1000 + this.shapes.length,
					type,
					type.styles[i]
				);
				let step = steps.next();
				while (!step.done) {
					if (this.pause.gentle) await this.pause();
					step = steps.next();
				}
				const mesh = step.value;
				if (this.disposed) return;
				const vao = gl.createVertexArray();
				gl.bindVertexArray(vao);
				const buffers = [gl.createBuffer(), gl.createBuffer(), gl.createBuffer()];
				gl.bindBuffer(gl.ARRAY_BUFFER, buffers[0]);
				gl.bufferData(gl.ARRAY_BUFFER, mesh.vertices, gl.STATIC_DRAW);
				gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, buffers[1]);
				gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.indices, gl.STATIC_DRAW);
				[3, 3, 1].forEach((size, location) => {
					gl.enableVertexAttribArray(location);
					gl.vertexAttribPointer(location, size, gl.FLOAT, false, 28, location * 12);
				});
				gl.bindBuffer(gl.ARRAY_BUFFER, buffers[2]);
				gl.bufferData(gl.ARRAY_BUFFER, mesh.veins, gl.STATIC_DRAW);
				gl.enableVertexAttribArray(3);
				gl.vertexAttribPointer(3, 1, gl.FLOAT, false, 0, 0);
				gl.bindVertexArray(null);
				this.shapes.push({ vao, buffers, count: mesh.indices.length });
			}
		}
		this.readyAt = performance.now();
	}

	/**
	 * Draws the asteroids around (`x`, `y`), the middle of a view `w` by `h` CSS pixels: those behind
	 * and level with the ships, or with `front` those in front of them. Returns how many were in it.
	 */
	draw(
		x: number,
		y: number,
		w: number,
		h: number,
		front = false,
		camera?: ChaseCamera,
		occluders: PlanetOccluder[] = []
	): number {
		const { stage, uniforms } = this;
		const { gl, width, height } = stage;
		if (!front) this.movePieces();
		if (!graphics.asteroids || this.readyAt === null) return 0;
		const layered = front
			? this.scenery.filter((a) => a.depth! > 1)
			: [...this.scenery.filter((a) => a.depth! < 1), ...this.asteroids, ...this.pieces];
		const visible = [];
		for (const rock of layered) {
			const depth = rock.depth ?? 1;
			const elevation = camera ? sceneryHeight(rock) : 0;
			const projected = camera?.project(rock, elevation);
			const dx = projected ? projected.x - w / 2 : (rock.x - x) * depth;
			const dy = projected ? projected.y - h / 2 : (rock.y - y) * depth;
			const radius = rock.radius * depth * (projected?.scale ?? 1);
			if (!radius || Math.abs(dx) >= w / 2 + radius || Math.abs(dy) >= h / 2 + radius) continue;
			visible.push({ rock, dx, dy, radius, elevation, depth: projected?.depth ?? 0 });
		}
		if (!visible.length) return 0;

		startGpu(gl, 'asteroids');
		const scale = width / w;
		const patches = patchesFor(
			stage,
			visible.map(({ dx, dy, radius }) => [
				(w / 2 + dx) * scale,
				(h / 2 + dy) * scale,
				radius * scale
			])
		);
		// The wall clock, so everyone sees a rock at about the same point in its turn.
		const seconds = Date.now() / 1000;
		const fade = Math.min(1, (performance.now() - this.readyAt) / FADE_MS);
		const occluding = occluders.slice(0, MOST_OCCLUDERS);
		const planets = occluding.flatMap(([x, y, radius, depth]) => [x, y, radius, depth]);
		const planetRadii = occluding.map((planet) => planet[4]);
		for (const { left, top, columns, rows, members } of patches) {
			const tall = stage.startPicture(columns, rows, true);
			gl.viewport(-left, tall + top - height, width, height);
			gl.enable(gl.CULL_FACE);
			gl.useProgram(this.program);
			gl.uniform2f(uniforms.uHalfView, w / 2, h / 2);
			gl.uniform1i(uniforms.uPlanetCount, planets.length / 4);
			if (planets.length && camera) {
				gl.uniform4fv(uniforms['uPlanets[0]'], planets);
				gl.uniform1fv(uniforms['uPlanetRadii[0]'], planetRadii);
			}
			for (const member of members) {
				const { rock: a, dx, dy, radius, elevation, depth: cameraDepth } = visible[member];
				const shape = this.shapes[a.shape];
				const face = camera?.face(a, elevation);
				setRotation(this.rotation, a.axis, (a.phase + a.spin * seconds) % (Math.PI * 2), face);
				gl.uniformMatrix3fv(uniforms.uRotation, false, this.rotation);
				const depth = a.depth ?? 1;
				gl.uniform2f(uniforms.uCenter, dx, -dy);
				gl.uniform1f(uniforms.uRadius, radius);
				if (planets.length) gl.uniform2f(uniforms.uRockDepth, cameraDepth, a.radius * depth);
				gl.uniform1f(uniforms.uClarity, camera?.clarity(cameraDepth) ?? 1);
				// Keeps rocks of different layers from cutting into each other where they overlap.
				gl.uniform1f(uniforms.uLayer, depth < 1 ? 0.6 : depth > 1 ? -0.6 : 0);
				gl.uniform3fv(uniforms.uColor, a.color);
				const [red, green, blue] = a.vein ?? a.color;
				gl.uniform4f(uniforms.uVein, red, green, blue, a.vein ? 1 : 0);
				const { gloss } = ROCK_KINDS[a.material ?? 'stone'];
				gl.uniform2f(uniforms.uGloss, gloss, a.mixed ? ROCK_KINDS[a.mixed].gloss : gloss);
				const sun = sunlightAt(this.system, a);
				gl.uniform3fv(uniforms.uSun, face ? face(...sun.from) : sun.from);
				gl.uniform3fv(
					uniforms.uSunColor,
					colorLeft(sun).map((part) => part * layerOf(a).sunlight)
				);
				gl.uniform3fv(uniforms.uSky, sun.sky);
				gl.bindVertexArray(shape.vao);
				gl.drawElements(gl.TRIANGLES, shape.count, gl.UNSIGNED_SHORT, 0);
			}
			stage.alpha = front ? fade * layerOf(visible[members[0]].rock).opacity : fade;
			stage.paint(columns, rows, left / scale, top / scale, columns / scale, rows / scale);
		}
		stage.alpha = 1;
		finishGpu(gl);
		return visible.length;
	}

	/** The rocks that can be seen and touched. */
	private get rocks(): Asteroid[] {
		const shown = graphics.asteroids && this.readyAt !== null && this.field;
		return shown ? [...this.asteroids, ...this.pieces] : [];
	}

	/** Whether a rock is still in one piece. */
	has(rock: Asteroid): boolean {
		return (
			!crumbling(rock) && (this.asteroids.includes(rock) || this.pieces.some((a) => a === rock))
		);
	}

	/** The rock at a place in the system. */
	rockAt(x: number, y: number): Asteroid | null {
		return this.rocks.findLast((a) => Math.hypot(a.x - x, a.y - y) < a.radius * 0.9) ?? null;
	}

	/** The rock drawn at a point on screen in the chase camera. */
	rockUnder(camera: ChaseCamera, x: number, y: number): Asteroid | null {
		return camera.nearest(this.rocks, x, y, (scale, { radius }) => radius * scale * 0.9);
	}

	/** Puts other rocks in place of all there are. Their shapes have to be ones the field already has. */
	replace(rocks: Asteroid[]): void {
		this.asteroids = rocks;
		this.pieces = [];
	}

	/** Breaks a rock into pieces. */
	break(rock: Asteroid): void {
		this.remove(rock);
		this.pieces.push(...breakRock(rock, (...piece) => this.shapeFor(...piece)));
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

	/** Every rock whose surface is within `range` of a place. */
	within(x: number, y: number, range: number): Asteroid[] {
		return this.rocks.filter(
			(rock) => !crumbling(rock) && Math.hypot(rock.x - x, rock.y - y) - rock.radius < range
		);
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
		const { tough } = ROCK_KINDS[rock.material ?? 'stone'];
		if (worn < tough * ROCK_STRENGTH.share * rock.radius ** ROCK_STRENGTH.growth) return false;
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
			const { vx: shipVx, vy: shipVy } = ship;
			const speed = collide(ship, body);
			if (speed === null) continue;
			const { x, y, vx, vy } = body;
			Object.assign(piece, { x, y, vx, vy });
			this.loosen(rock, piece);
			const force = speed * Math.sqrt(ship.mass / (ship.mass + body.mass));
			const broke = force > ROCK_HITS.breakSpeed;
			if (broke) {
				this.break(piece);
				ship.vx = shipVx + (ship.vx - shipVx) * ROCK_HITS.brokenPush;
				ship.vy = shipVy + (ship.vy - shipVy) * ROCK_HITS.brokenPush;
			}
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

	/** One of the shapes of the smallest size class that a radius fits in, of those that suit its material. */
	private shapeFor(radius: number, material: AsteroidMaterial): number {
		let first = 0;
		let pick = 0;
		for (const type of fieldClasses(this.field!)) {
			if (first === 0 || radius <= type.radius[1])
				pick = first + shapeOf(Math.random, type, material);
			first += type.shapes;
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
	rehearse(w: number, h: number): void {
		const [rock] = this.asteroids;
		if (rock) this.draw(rock.x, rock.y, w, h);
	}

	dispose(): void {
		this.disposed = true;
		const { gl } = this.stage;
		for (const { vao, buffers } of this.shapes) {
			gl.deleteVertexArray(vao);
			for (const buffer of buffers) gl.deleteBuffer(buffer);
		}
		this.shapes = [];
		this.readyAt = null;
	}
}
