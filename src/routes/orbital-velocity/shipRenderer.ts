import { afterPaint } from '$lib/client/afterPaint';
import { exhaustSparks, exhaustTrail } from '$lib/data/orbitalVelocity/effects';
import type {
	Hardpoint,
	LinearColor,
	ModelPart,
	MountKind,
	ParticleStyle,
	ShipClass,
	ShipClassId,
	ShipExhaust,
	ShipLook,
	ShipShape,
	ShipState,
	TrailStyle
} from '$lib/types/orbitalVelocity';
import { shortestTurn } from '$lib/orbitalVelocity/flight';
import { compileProgram } from './compileProgram';
import { DAMAGE_GLSL, scarOffset } from './damage';
import type { Effects } from './effects/effects';
import { Trail } from './effects/trail';
import { buildShipMesh, deleteModel, uploadModel, type ModelMesh } from './modelMesh';
import { colorLeft, PLAIN_SUNLIGHT, type ShipLight } from './lighting';
import { SUN_GLSL, supersample, VIEW_TILT } from './view';
import { finishGpu, watchGpu } from './gpuMeter';

/** Half the drawn square, in model units. Leaves room for the light around the engines. */
const REACH = 2;
const IDLE_GLOW = 0.16;
/** Seconds for the engines to mostly light up or die down. */
const THROTTLE_TIME = 0.12;
/** Seconds to mostly roll into a turn or back out. */
const LEAN_TIME = 0.16;

const HULL_VERTEX = `#version 300 es
layout(location = 0) in vec3 aPosition;
layout(location = 1) in vec3 aNormal;
layout(location = 2) in vec3 aColor;
layout(location = 3) in vec4 aLook;
uniform mat3 uRotation;
/** Where a weapon is on the ship and how large it is. The hull itself is at 0 with a size of 1. */
uniform vec4 uMount;
/** Radians a weapon is turned from the nose. */
uniform float uAim;
out vec3 vObject;
out vec3 vObjectNormal;
out vec3 vNormal;
out vec3 vColor;
out vec4 vLook;
void main() {
	float c = cos(uAim);
	float s = sin(uAim);
	mat3 aim = mat3(c, -s, 0.0, s, c, 0.0, 0.0, 0.0, 1.0);
	vObject = aim * aPosition * uMount.w + uMount.xyz;
	vObjectNormal = aim * aNormal;
	vec3 p = uRotation * vObject;
	vNormal = uRotation * vObjectNormal;
	vColor = aColor;
	vLook = aLook;
	gl_Position = vec4(p.xy / ${REACH.toFixed(1)}, -p.z / 4.0, 1.0);
}`;

const HULL_FRAGMENT = `#version 300 es
precision highp float;
in vec3 vObject;
in vec3 vObjectNormal;
in vec3 vNormal;
in vec3 vColor;
in vec4 vLook;
uniform vec3 uAccent;
uniform vec3 uFlame;
uniform float uThrottle;
uniform float uPower;
uniform float uShine;
uniform float uPanelLines;
uniform float uWear;
uniform float uDamage;
uniform vec3 uScar;
/** Light from a star nearby, black where there is none. */
uniform vec3 uStarFrom;
uniform vec3 uStarLight;
out vec4 color;

${SUN_GLSL}

${DAMAGE_GLSL}

/** How much of a seam between panels is here, and how light the panel is. */
vec2 panels() {
	vec3 side = abs(vObjectNormal);
	vec2 cell = side.z > 0.6 ? vObject.xy : side.x > 0.6 ? vObject.zy : vObject.xz;
	cell *= vec2(6.0, 5.0);
	vec2 soft = fwidth(cell);
	vec2 edge = 0.5 - abs(fract(cell) - 0.5);
	vec2 seam = 1.0 - smoothstep(vec2(0.02), 0.04 + soft, edge);
	return vec2(max(seam.x, seam.y), 0.85 + 0.3 * hash(floor(cell) + 7.0));
}

void main() {
	vec3 normal = normalize(vNormal);
	vec3 base = mix(vColor, uAccent, vLook.x);
	vec2 panel = panels();
	bool painted = max(vLook.y, max(vLook.z, vLook.w)) < 0.5;
	float matte = 0.0;
	if (painted) base *= mix(1.0, panel.y * (1.0 - 0.6 * panel.x), uPanelLines);
	if (uWear > 0.0 && painted) {
		float grime = noise((vObject + uScar) * 5.0) * 0.65 + noise((vObject + uScar) * 13.0) * 0.35;
		matte = smoothstep(0.6 - 0.4 * uWear, 0.8 - 0.35 * uWear, grime) * (0.5 + 0.5 * uWear);
		vec3 gray = vec3(dot(base, vec3(0.3, 0.6, 0.1)));
		base = mix(base, mix(base, gray, 0.6) * vec3(0.4, 0.34, 0.28), matte);
	}
	float ember = 0.0;
	float inside = 0.0;
	if (uDamage > 0.0 && vLook.w < 0.5) {
		float left = strength(vObject * 0.9 + uScar) - mix(0.2, 0.49, uDamage);
		if (left < 0.0) discard;
		float burnt = 1.0 - smoothstep(0.0, 0.05 + 0.12 * uDamage, left);
		// The far side, seen through a hole.
		inside = smoothstep(0.05, 0.2, -normal.z);
		ember = 0.7 * (1.0 - smoothstep(0.0, 0.012, left)) * uPower;
		matte = max(matte, burnt);
		base = mix(base, vec3(0.012, 0.011, 0.01), burnt * 0.88);
	}
	float sun = max(dot(normal, uSun), 0.0) * (1.0 - inside);
	float shine = pow(max(dot(normal, normalize(uSun + vec3(0, 0, 1))), 0.0), 24.0);
	vec3 lit = base * (vec3(2.3, 2.15, 1.95) * uSunColor * sun + vec3(0.2, 0.24, 0.33) * (0.6 + 0.4 * normal.z));
	lit += uSunColor * shine * mix(0.08, 0.9, vLook.z) * uShine * (1.0 - matte);
	// A star is so big and close that its light wraps some way around the ship.
	float starlit = max((dot(normal, uStarFrom) + 0.25) / 1.25, 0.0) * (1.0 - inside);
	float starShine = pow(max(dot(normal, normalize(uStarFrom + vec3(0, 0, 1))), 0.0), 16.0);
	lit += uStarLight * base * (2.4 * starlit + 0.12);
	lit += uStarLight * starShine * mix(0.08, 0.7, vLook.z) * uShine * (1.0 - matte);
	lit += vec3(1.0, 0.3, 0.06) * ember;

	// The engines light up whatever is near them and facing back.
	float near = (1.0 - smoothstep(-1.1, 0.1, vObject.y)) * (0.25 + 0.75 * max(-vObjectNormal.y, 0.0));
	lit += (base + 0.04) * uFlame * near * uThrottle * 2.2;

	lit = mix(lit, vColor * mix(0.1, 1.3, uPower), vLook.y);
	lit = mix(lit, mix(uFlame, vec3(1.0), 0.25 + 0.65 * uThrottle) * (0.35 + 1.4 * uThrottle), vLook.w);
	color = vec4(pow(min(lit, 1.0), vec3(1.0 / 2.2)), 1.0);
}`;

const GLOW_VERTEX = `#version 300 es
uniform vec3 uPlace;
uniform float uRadius;
out vec2 vPoint;
void main() {
	vPoint = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.0 - 1.0;
	gl_Position = vec4((uPlace.xy + vPoint * uRadius) / ${REACH.toFixed(1)}, -uPlace.z / 4.0, 1.0);
}`;

const GLOW_FRAGMENT = `#version 300 es
precision highp float;
in vec2 vPoint;
uniform vec3 uFlame;
uniform float uStrength;
out vec4 color;
void main() {
	float light = pow(max(1.0 - length(vPoint), 0.0), 2.5);
	vec3 shown = min(pow(uFlame * light * uStrength, vec3(0.8)), 1.0);
	color = vec4(shown, max(shown.r, max(shown.g, shown.b)) * 0.7);
}`;

type Uniforms = Record<string, WebGLUniformLocation | null>;

interface ExhaustStyles {
	exhaust: ShipExhaust;
	trail: TrailStyle;
	sparks: ParticleStyle;
}

/** A shape and mesh, and the look they were made for. */
interface BuiltShip {
	look: ShipLook;
	shape: ShipShape;
	mesh: ModelMesh;
}

interface Motion {
	at: number;
	heading: number;
	throttle: number;
	/** -1 is a full left turn, 1 a full right one. */
	lean: number;
	/** One per engine, for the shape they were made for. */
	trails: Trail[];
	trailsFor: ShipShape | null;
	/** When exhaust last came out, and the part of a spark that was left over. */
	exhaustAt: number;
	sparks: number;
}

/** What a weapon looks like, pointing along y with its mounting at 0 and 1 unit to the end of its barrel. */
const WEAPON_PARTS: Record<MountKind, ModelPart[]> = {
	gun: [
		{ at: [0, 0, 0], size: [0.5, 0.9, 0.5], color: 'plating', front: [0.7, 0.7] },
		{ at: [0, 0.6, 0], size: [0.24, 0.8, 0.24], color: 'nozzles', round: true }
	],
	turret: [
		{ at: [0, 0, 0], size: [1.1, 1.1, 0.3], color: 'plating', round: true },
		{ at: [0, 0, 0.3], size: [0.8, 0.8, 0.4], color: 'hull', front: [0.7, 0.6], drop: 0.05 },
		{ at: [0.2, 0.6, 0.3], size: [0.17, 0.8, 0.17], color: 'nozzles', round: true, mirror: true }
	]
};

/** A weapon to draw on a ship. `aim` is in radians from its nose. */
export interface ShownWeapon extends Hardpoint {
	aim: number;
}

/** Half the length of a weapon in pixels. They grow with the ship, but less than it does. */
const weaponSize = (length: number) => 3 + length * 0.028;

/** Draws ships in 3D, one at a time on a small canvas that gets copied into the game's. */
export class ShipRenderer {
	private canvas = document.createElement('canvas');
	private gl: WebGL2RenderingContext | null = null;
	private hull!: WebGLProgram;
	private glow!: WebGLProgram;
	private uniforms: Uniforms = {};
	/** By ship ID for those with a look of their own, and by class for the rest. */
	private built = new Map<string, BuiltShip>();
	private looks = new Map<string, ShipLook>();
	private empty!: WebGLVertexArrayObject;
	private weapons!: Record<MountKind, ModelMesh>;
	private rotation = new Float32Array(9);
	private motions = new Map<string, Motion>();
	private styles = new Map<ShipClassId, ExhaustStyles>();
	private state: 'loading' | 'ready' | 'failed' = 'loading';
	private disposed = false;

	constructor(private ships: Record<ShipClassId, ShipClass>) {}

	/** Whether it has finished setting up, or failed to. */
	get ready(): boolean {
		return this.state !== 'loading';
	}

	async start(): Promise<void> {
		await afterPaint();
		if (this.disposed) return;
		const gl = this.canvas.getContext('webgl2', { antialias: true });
		if (!gl) {
			this.state = 'failed';
			return;
		}
		this.gl = gl;
		watchGpu(gl, 'ships');
		try {
			this.hull = compileProgram(gl, HULL_VERTEX, HULL_FRAGMENT);
			this.glow = compileProgram(gl, GLOW_VERTEX, GLOW_FRAGMENT);
		} catch (err) {
			this.state = 'failed';
			throw err;
		}
		for (const name of [
			'uRotation',
			'uMount',
			'uAim',
			'uAccent',
			'uFlame',
			'uThrottle',
			'uPower',
			'uShine',
			'uPanelLines',
			'uWear',
			'uDamage',
			'uScar',
			'uSun',
			'uSunColor',
			'uStarFrom',
			'uStarLight'
		])
			this.uniforms[`hull.${name}`] = gl.getUniformLocation(this.hull, name);
		for (const name of ['uPlace', 'uRadius', 'uFlame', 'uStrength'])
			this.uniforms[`glow.${name}`] = gl.getUniformLocation(this.glow, name);

		this.empty = gl.createVertexArray();
		for (const { id, look, model } of Object.values(this.ships)) this.build(id, look, model);
		const { colors } = this.ships.shuttle.look;
		const mesh = (parts: ModelPart[]) =>
			uploadModel(
				gl,
				buildShipMesh({ parts, engines: [], hardpoints: { guns: [], turrets: [] } }, colors)
			);
		this.weapons = { gun: mesh(WEAPON_PARTS.gun), turret: mesh(WEAPON_PARTS.turret) };
		gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
		this.state = 'ready';
	}

	/** Gives one ship a look of its own, until it leaves. */
	dress(id: string, look: ShipLook): void {
		this.looks.set(id, look);
	}

	lookOf(id: string, shipClass: ShipClassId): ShipLook {
		return this.looks.get(id) ?? this.ships[shipClass].look;
	}

	private builtFor(id: string, { id: shipClass, look, model }: ShipClass): BuiltShip {
		const own = this.looks.get(id);
		return own ? this.build(id, own, model) : this.build(shipClass, look, model);
	}

	/** The shape and mesh for a look, made again when it's replaced. */
	private build(key: string, look: ShipLook, model: ShipClass['model']): BuiltShip {
		const old = this.built.get(key);
		if (old?.look === look) return old;
		const gl = this.gl!;
		if (old) deleteModel(gl, old.mesh);
		const same = old && JSON.stringify(old.look.details) === JSON.stringify(look.details);
		const shape = same ? old.shape : model.build(look.details);
		const built = { look, shape, mesh: uploadModel(gl, buildShipMesh(shape, look.colors)) };
		this.built.set(key, built);
		return built;
	}

	/** Eases a ship's engines and roll. Both follow from its updates, so other players' ships get them too. */
	private move(id: string, ship: ShipState, turnRate: number): Motion {
		const now = performance.now();
		const motion = this.motions.get(id) ?? {
			at: now,
			heading: ship.angle,
			throttle: 0,
			lean: 0,
			trails: [],
			trailsFor: null,
			exhaustAt: now,
			sparks: 0
		};
		const seconds = (now - motion.at) / 1000;
		if (seconds > 0) {
			const turning = shortestTurn(motion.heading, ship.angle) / seconds / turnRate;
			const ease = (time: number) => 1 - Math.exp(-seconds / time);
			motion.throttle += ((ship.thrust ? 1 : 0) - motion.throttle) * ease(THROTTLE_TIME);
			motion.lean += (Math.max(-1, Math.min(1, turning)) - motion.lean) * ease(LEAN_TIME);
			motion.at = now;
			motion.heading = ship.angle;
		}
		this.motions.set(id, motion);
		return motion;
	}

	/** Forgets ships that have left. */
	keep(ids: Set<string>): void {
		for (const id of this.motions.keys()) if (!ids.has(id)) this.motions.delete(id);
		for (const id of this.looks.keys()) {
			if (ids.has(id)) continue;
			this.looks.delete(id);
			const built = this.built.get(id);
			if (built) deleteModel(this.gl!, built.mesh);
			this.built.delete(id);
		}
	}

	/** The effect styles for a class, made again when its exhaust is replaced. */
	private stylesFor({ id, exhaust }: ShipClass): ExhaustStyles {
		let styles = this.styles.get(id);
		if (styles?.exhaust !== exhaust) {
			styles = { exhaust, trail: exhaustTrail(exhaust), sparks: exhaustSparks(exhaust) };
			this.styles.set(id, styles);
		}
		return styles;
	}

	/**
	 * Adds a ship's exhaust to this frame's effects. It drifts back from the ship rather than from where
	 * the ship was, so it looks the same at any speed and only bends when the ship turns.
	 */
	exhaust(effects: Effects, id: string, ship: ShipState): void {
		if (this.state !== 'ready' || !effects.sees(ship.x, ship.y)) return;
		const shipClass = this.ships[ship.shipClass];
		const { stats, exhaust } = shipClass;
		const { shape } = this.builtFor(id, shipClass);
		const styles = this.stylesFor(shipClass);
		const motion = this.move(id, ship, stats.turnRate);
		if (motion.trailsFor !== shape) {
			motion.trails = shape.engines.map(() => new Trail(styles.trail));
			motion.trailsFor = shape;
		}
		this.setRotation(ship.angle, motion.lean * stats.lean);
		const now = performance.now();
		const scale = stats.length / 2;
		const boost = ship.boost ? 1.7 : 1;
		const speed = (exhaust.length * scale * boost) / exhaust.life;
		const [backX, backY] = this.place([0, -speed, 0]);
		const strength =
			motion.throttle < 0.01
				? 0
				: motion.throttle * boost * (1 + (Math.random() * 2 - 1) * exhaust.flicker);

		const seconds = Math.min(0.1, (now - motion.exhaustAt) / 1000);
		motion.exhaustAt = now;
		motion.sparks += seconds * exhaust.sparks * motion.throttle * boost;
		const sparks = Math.floor(motion.sparks);
		motion.sparks -= sparks;
		// A jumping ship moves too fast for its sparks to be seen.
		const sparking = sparks > 0 && Math.hypot(ship.vx, ship.vy) <= stats.maxSpeed * 1.8;

		shape.engines.forEach(({ at, radius }, i) => {
			// Starts a little inside the engine, so no gap shows while turning.
			const [x, y] = this.place([at[0], at[1] + radius * 0.8, at[2]]);
			const trail = motion.trails[i];
			trail.style = styles.trail;
			trail.push(now, x * scale, -y * scale, backX, -backY, strength);
			if (trail.lit) effects.trail(trail, ship.x, ship.y, radius * scale, exhaust.color);
			if (!sparking) return;
			effects.burst(styles.sparks, {
				x: ship.x + x * scale,
				y: ship.y - y * scale,
				vx: ship.vx,
				vy: ship.vy,
				heading: Math.atan2(backX, backY),
				color: exhaust.sparkColor,
				count: sparks,
				speed: Math.hypot(backX, backY),
				size: Math.sqrt((radius * scale) / 2),
				over: seconds
			});
		});
	}

	/** Where a place on a ship's model is on screen, in pixels from the middle of the ship. */
	spot(id: string, ship: ShipState, [x, y, z]: Hardpoint['at']): [number, number] {
		const { stats } = this.ships[ship.shipClass];
		const { lean } = this.move(id, ship, stats.turnRate);
		this.setRotation(ship.angle, lean * stats.lean);
		const [px, py] = this.place([x, y, z]);
		return [(px * stats.length) / 2, (-py * stats.length) / 2];
	}

	/** Draws a ship centred on (`x`, `y`) in CSS pixels. Returns false if it can't draw in 3D. */
	draw(
		ctx: CanvasRenderingContext2D,
		id: string,
		ship: ShipState,
		x: number,
		y: number,
		dpr: number,
		accent: LinearColor,
		light: ShipLight = { sun: PLAIN_SUNLIGHT, star: null },
		weapons: ShownWeapon[] = []
	): boolean {
		const { gl, canvas } = this;
		if (this.state === 'failed' || gl?.isContextLost()) return false;
		if (!gl || this.state === 'loading') return true;
		const shipClass = this.ships[ship.shipClass];
		const { stats, exhaust } = shipClass;
		const { look, mesh, shape } = this.builtFor(id, shipClass);
		const motion = this.move(id, ship, stats.turnRate);
		const size = (stats.length / 2) * REACH;
		const pixels = Math.ceil(size * 2 * dpr * supersample(dpr));
		// The canvas only ever grows, as resizing it for every ship is slow.
		if (canvas.height < pixels) canvas.width = canvas.height = pixels;
		gl.viewport(0, canvas.height - pixels, pixels, pixels);
		// A little more than is drawn, as scaling the copy blends in the pixels just outside it.
		gl.enable(gl.SCISSOR_TEST);
		gl.scissor(0, canvas.height - pixels - 2, pixels + 2, pixels + 2);
		this.setRotation(ship.angle, motion.lean * stats.lean);

		gl.enable(gl.DEPTH_TEST);
		gl.depthMask(true);
		gl.disable(gl.BLEND);
		gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
		gl.useProgram(this.hull);
		gl.uniformMatrix3fv(this.uniforms['hull.uRotation'], false, this.rotation);
		gl.uniform3fv(this.uniforms['hull.uAccent'], accent);
		gl.uniform3fv(this.uniforms['hull.uFlame'], exhaust.color);
		gl.uniform1f(this.uniforms['hull.uThrottle'], motion.throttle);
		gl.uniform1f(this.uniforms['hull.uPower'], look.powered ? 1 : 0);
		gl.uniform1f(this.uniforms['hull.uShine'], look.shine);
		gl.uniform1f(this.uniforms['hull.uPanelLines'], look.panelLines);
		gl.uniform1f(this.uniforms['hull.uWear'], look.wear);
		gl.uniform1f(this.uniforms['hull.uDamage'], look.damage);
		gl.uniform3fv(this.uniforms['hull.uScar'], scarOffset(look.seed));
		gl.uniform3fv(this.uniforms['hull.uSun'], light.sun.from);
		gl.uniform3fv(this.uniforms['hull.uSunColor'], colorLeft(light.sun));
		gl.uniform3fv(this.uniforms['hull.uStarFrom'], light.star?.from ?? [0, 0, 1]);
		gl.uniform3fv(this.uniforms['hull.uStarLight'], light.star?.color ?? [0, 0, 0]);
		gl.uniform4f(this.uniforms['hull.uMount'], 0, 0, 0, 1);
		gl.uniform1f(this.uniforms['hull.uAim'], 0);
		gl.bindVertexArray(mesh.vertices);
		gl.drawArrays(gl.TRIANGLES, 0, mesh.count);
		for (const { mount, at, aim } of weapons) {
			const scale = weaponSize(stats.length) / (stats.length / 2);
			gl.uniform4f(this.uniforms['hull.uMount'], ...at, scale);
			gl.uniform1f(this.uniforms['hull.uAim'], aim);
			gl.bindVertexArray(this.weapons[mount].vertices);
			gl.drawArrays(gl.TRIANGLES, 0, this.weapons[mount].count);
		}

		this.drawGlow(shape, exhaust, motion.throttle);
		finishGpu(gl);
		ctx.drawImage(canvas, 0, 0, pixels, pixels, x - size, y - size, size * 2, size * 2);
		return true;
	}

	/** Column-major: the roll (right side down when positive), the heading, then the camera's lean. */
	private setRotation(heading: number, roll: number): void {
		const [ct, st] = [Math.cos(VIEW_TILT), Math.sin(VIEW_TILT)];
		// The lean squashes the view top to bottom. This keeps the nose on screen pointing exactly where the ship flies.
		const angle = Math.atan2(Math.sin(heading) * ct, Math.cos(heading));
		const [c, s] = [Math.cos(angle), Math.sin(angle)];
		const [cr, sr] = [Math.cos(roll), Math.sin(roll)];
		const [right, up] = [
			[c, -s * ct, s * st],
			[0, st, ct]
		];
		this.rotation.set([
			...right.map((value, i) => value * cr - up[i] * sr),
			s,
			c * ct,
			-c * st,
			...right.map((value, i) => value * sr + up[i] * cr)
		]);
	}

	private place([x, y, z]: readonly number[]): [number, number, number] {
		const r = this.rotation;
		return [
			r[0] * x + r[3] * y + r[6] * z,
			r[1] * x + r[4] * y + r[7] * z,
			r[2] * x + r[5] * y + r[8] * z
		];
	}

	private drawGlow({ engines }: ShipShape, exhaust: ShipExhaust, throttle: number): void {
		const gl = this.gl!;
		const at = (name: string) => this.uniforms[`glow.${name}`];
		gl.useProgram(this.glow);
		gl.bindVertexArray(this.empty);
		gl.enable(gl.BLEND);
		gl.depthMask(false);
		gl.uniform3fv(at('uFlame'), exhaust.color);
		const strength = IDLE_GLOW + (1 - IDLE_GLOW) * throttle;
		gl.disable(gl.DEPTH_TEST);
		for (const { at: engine, radius } of engines) {
			gl.uniform3fv(at('uPlace'), this.place(engine));
			gl.uniform1f(at('uRadius'), radius * (2.2 + 2.6 * throttle));
			gl.uniform1f(at('uStrength'), exhaust.glow * strength * 0.55 * (0.88 + Math.random() * 0.24));
			gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
		}
	}

	dispose(): void {
		this.disposed = true;
		void afterPaint().then(() => this.gl?.getExtension('WEBGL_lose_context')?.loseContext());
	}
}
