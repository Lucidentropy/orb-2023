import { compileProgram } from './compileProgram';
import { textureTarget, type Stage } from './stage';

type Point = { x: number; y: number; kind?: string; radius?: number };
export type ProjectedPoint = Point & { scale: number; depth: number };
export type PlanetOccluder = [
	x: number,
	y: number,
	radius: number,
	depth: number,
	worldRadius: number
];
type Vector = [number, number, number];
export type ViewRotation = (x: number, y: number, z: number) => Vector;
export interface ShipCameraView {
	heading: number;
	tilt: number;
	inverseDepth: number;
	rotate: ViewRotation;
}

const PITCH = Math.PI / 15;
const COS = Math.cos(PITCH);
const SIN = Math.sin(PITCH);

/** A stable display height from the rock's seeded spin phase. The collision layer stays flat. */
export function sceneryHeight({
	radius,
	phase,
	depth = 1
}: {
	radius: number;
	phase: number;
	depth?: number;
}): number {
	return Math.sign(depth - 1) * (radius * depth + 45 + (phase / (2 * Math.PI)) * 900);
}

export class ChaseCamera {
	readonly x: number;
	readonly y: number;
	readonly zoom: number;
	readonly tilt = Math.PI / 2 - PITCH;
	private readonly eye: Point;
	private readonly sin: number;
	private readonly cos: number;
	private readonly altitude: number;
	readonly focal: number;
	private readonly front: number;
	private readonly far: number;
	readonly heading: number;

	constructor(
		ship: Point & { angle: number },
		length: number,
		private readonly width: number,
		private readonly height: number,
		distance: number
	) {
		this.heading = ship.angle;
		this.sin = Math.sin(ship.angle);
		this.cos = Math.cos(ship.angle);
		this.altitude = length * 0.54 * distance;
		this.focal = Math.max(1, Math.min(height * 0.9, width * 1.2));
		this.front = length * 0.45;
		this.far = Math.max(length * 14, 1800);
		const back = length * 1.25 * distance;
		this.eye = { x: ship.x - this.sin * back, y: ship.y + this.cos * back };
		const middle = (this.far + this.front) / 2;
		this.x = this.eye.x + this.sin * middle;
		this.y = this.eye.y - this.cos * middle;
		// An overhead source rectangle enclosing the visible trapezoid on the flight plane.
		const depth = this.far * COS + this.altitude * SIN;
		const halfWidth = (depth * width) / (2 * this.focal);
		const halfLength = (this.far - this.front) / 2;
		this.zoom = Math.min(
			width / (2 * (Math.abs(this.cos) * halfWidth + Math.abs(this.sin) * halfLength)),
			height / (2 * (Math.abs(this.sin) * halfWidth + Math.abs(this.cos) * halfLength))
		);
	}

	shipView(ship: Point & { angle: number }, inverseDepth: number): ShipCameraView {
		return {
			heading: ship.angle - this.heading,
			tilt: this.tilt,
			inverseDepth,
			rotate: this.rotate
		};
	}

	readonly rotate: ViewRotation = (x, y, z) => [
		this.cos * x - this.sin * y,
		SIN * (this.sin * x + this.cos * y) + COS * z,
		-COS * (this.sin * x + this.cos * y) + SIN * z
	];

	face(place: Point, elevation = 0): ViewRotation {
		const dx = place.x - this.eye.x;
		const dy = this.eye.y - place.y;
		const range = Math.hypot(dx, dy);
		const height = this.altitude - elevation;
		const distance = Math.hypot(range, height);
		const x = range ? dx / range : this.sin;
		const y = range ? dy / range : this.cos;
		const up = distance ? height / distance : 0;
		const ahead = distance ? range / distance : 1;
		return (a, b, c) => [
			y * a - x * b,
			up * (x * a + y * b) + ahead * c,
			-ahead * (x * a + y * b) + up * c
		];
	}

	project({ x, y, kind, radius }: Point, elevation = 0): ProjectedPoint {
		const dx = x - this.eye.x;
		const dy = y - this.eye.y;
		const right = dx * this.cos + dy * this.sin;
		const forward = dx * this.sin - dy * this.cos;
		const height = this.altitude - elevation;
		const depth = forward * COS + height * SIN;
		if (depth < this.front * COS + this.altitude * SIN)
			return { x: this.width / 2 + right, y: this.height * 2, scale: 0, depth };
		const centerScale = this.focal / depth;
		// A sphere's apparent size follows distance to the eye. Inside its close range, the
		// flight plane can pass through the sphere, so cap the angle it takes up on screen.
		const scale =
			kind === 'planet' && radius
				? this.focal /
					Math.sqrt(
						Math.max((radius * 0.85) ** 2, dx * dx + dy * dy + this.altitude ** 2 - radius ** 2)
					)
				: centerScale;
		return {
			x: this.width / 2 + right * centerScale,
			y: this.height / 2 + (height * COS - forward * SIN) * centerScale,
			scale,
			depth
		};
	}

	segment(from: Point, to: Point): [ProjectedPoint, ProjectedPoint] | null {
		const a = this.project(from);
		const b = this.project(to);
		if (a.scale && b.scale) return [a, b];
		if (!a.scale && !b.scale) return null;
		const nearDepth = this.front * COS + this.altitude * SIN;
		const at = (nearDepth + 1e-6 - a.depth) / (b.depth - a.depth);
		const clipped = this.project({
			x: from.x + (to.x - from.x) * at,
			y: from.y + (to.y - from.y) * at
		});
		return a.scale ? [a, clipped] : [clipped, b];
	}

	/** The one of `things` drawn closest to a point on screen, within the `reach` it has at its scale. */
	nearest<T extends Point>(
		things: readonly T[],
		x: number,
		y: number,
		reach: (scale: number, thing: T) => number
	): T | null {
		let found: T | null = null;
		let least = Infinity;
		for (const thing of things) {
			const at = this.project(thing);
			const far = Math.hypot(x - at.x, y - at.y);
			if (!at.scale || far >= least || far > reach(at.scale, thing)) continue;
			[found, least] = [thing, far];
		}
		return found;
	}

	/** Where a star lights the sky. It slides further out the more the camera turns away, and never jumps sides. */
	glow(star: Point, reach: number): { x: number; y: number; reach: number } {
		const dx = star.x - this.eye.x;
		const dy = star.y - this.eye.y;
		const away = Math.max(1, Math.hypot(dx, dy));
		const bearing = Math.atan2(dx * this.cos + dy * this.sin, dx * this.sin - dy * this.cos);
		return {
			x: this.width / 2 + 2 * this.focal * Math.tan(bearing / 2),
			y:
				this.height / 2 +
				(this.focal * (this.altitude * COS - away * SIN)) / (away * COS + this.altitude * SIN),
			reach: (reach * this.focal) / away
		};
	}

	clarity(depth: number, amount = 0.42): number {
		const far = Math.max(0, Math.min(1, (depth - 450) / 8200));
		return 1 - amount * far * far * (3 - 2 * far);
	}

	unproject(x: number, y: number): Point {
		const down = (y - this.height / 2) / this.focal;
		const forward = Math.max(
			this.front,
			Math.min(this.far, (this.altitude * (COS - down * SIN)) / Math.max(1e-6, SIN + down * COS))
		);
		const right = ((x - this.width / 2) / this.focal) * (forward * COS + this.altitude * SIN);
		return {
			x: this.eye.x + this.cos * right + this.sin * forward,
			y: this.eye.y + this.sin * right - this.cos * forward
		};
	}

	composite(gl: WebGL2RenderingContext, program: WebGLProgram): void {
		gl.uniform4f(
			gl.getUniformLocation(program, 'uView'),
			this.width,
			this.height,
			this.focal,
			this.altitude
		);
		gl.uniform4f(
			gl.getUniformLocation(program, 'uPlane'),
			this.eye.x - this.x,
			this.eye.y - this.y,
			this.zoom,
			this.far
		);
		gl.uniform4f(gl.getUniformLocation(program, 'uAngles'), this.cos, this.sin, COS, SIN);
	}
}

const VERTEX = `#version 300 es
out vec2 vScreen;
void main() {
	vec2 corner = vec2(gl_VertexID & 1, gl_VertexID >> 1);
	vScreen = corner;
	gl_Position = vec4(corner * vec2(2.0, -2.0) + vec2(-1.0, 1.0), 0.0, 1.0);
}`;

const FRAGMENT = `#version 300 es
precision highp float;
in vec2 vScreen;
uniform sampler2D uImage;
uniform vec4 uView;
uniform vec4 uPlane;
uniform vec4 uAngles;
out vec4 color;
void main() {
	vec2 ray = (vScreen - 0.5) * uView.xy / uView.z;
	float down = uAngles.w + ray.y * uAngles.z;
	if (down <= 0.0) discard;
	float forward = uView.w * (uAngles.z - ray.y * uAngles.w) / down;
	if (forward <= 0.0 || forward >= uPlane.w) discard;
	float right = ray.x * (forward * uAngles.z + uView.w * uAngles.w);
	vec2 offset = mat2(uAngles.x, uAngles.y, uAngles.y, -uAngles.x) * vec2(right, forward);
	vec2 uv = 0.5 + (offset + uPlane.xy) * uPlane.z / uView.xy;
	if (any(lessThan(uv, vec2(0.0))) || any(greaterThan(uv, vec2(1.0)))) discard;
	color = texture(uImage, vec2(uv.x, 1.0 - uv.y)) *
		(1.0 - smoothstep(uPlane.w * 0.8, uPlane.w, forward));
}`;

export class ChaseLayer {
	private target: (ReturnType<typeof textureTarget> & { width: number; height: number }) | null =
		null;
	private readonly program: WebGLProgram;
	private restore: (() => void) | null = null;

	constructor(private readonly stage: Stage) {
		this.program = compileProgram(stage.gl, VERTEX, FRAGMENT);
	}

	begin(scale: number): void {
		const { gl, width, height } = this.stage;
		if (this.target?.width !== width || this.target.height !== height) {
			this.dispose();
			this.target = { ...textureTarget(gl, width, height), width, height };
		}
		this.restore = this.stage.redirect(this.target);
		this.stage.begin(scale);
	}

	draw(camera: ChaseCamera): void {
		this.restore?.();
		this.restore = null;
		const { gl } = this.stage;
		this.stage.startFull();
		gl.useProgram(this.program);
		gl.bindTexture(gl.TEXTURE_2D, this.target!.texture);
		camera.composite(gl, this.program);
		gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
	}

	dispose(): void {
		if (!this.target) return;
		const { gl } = this.stage;
		gl.deleteTexture(this.target.texture);
		gl.deleteFramebuffer(this.target.framebuffer);
		this.target = null;
	}
}
