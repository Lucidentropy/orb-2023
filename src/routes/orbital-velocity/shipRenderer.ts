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
import { cropToView, drawCrop, startCrop, type Crop } from './crop';
import { DAMAGE_GLSL, scarOffset } from './damage';
import type { Effects } from './effects/effects';
import { Trail } from './effects/trail';
import { buildShipMesh, deleteModel, SHIP_FLOATS, uploadModel, type ModelMesh } from './modelMesh';
import { colorLeft, PLAIN_SUNLIGHT, type ShipLight } from './lighting';
import { SURFACE_GLSL } from './surface';
import { SUN_GLSL, supersample, VIEW_TILT } from './view';
import { finishGpu, watchGpu } from './gpuMeter';
import { nextFrame } from './pause';

/** The most canvas pixels across a ship is drawn with, unless that many of it are on screen. */
const MOST_PIXELS = 2048;
/** How much of the light around an engine has to fit in the picture, in its radii. */
const GLOW_REACH = 4.4;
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
layout(location = 4) in vec4 aFace;
uniform mat3 uRotation;
/** Half the drawn square, in model units. */
uniform float uReach;
/** Where a weapon is on the ship and how large it is. The hull itself is at 0 with a size of 1. */
uniform vec4 uMount;
/** Radians a weapon is turned from the nose. */
uniform float uAim;
out vec3 vObject;
out vec3 vObjectNormal;
out vec3 vNormal;
out vec3 vColor;
out vec4 vLook;
out vec3 vPoint;
out vec4 vFace;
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
	vPoint = p;
	vFace = aFace;
	gl_Position = vec4(p.xy / uReach, -p.z / 4.0, 1.0);
}`;

const HULL_FRAGMENT = `#version 300 es
precision highp float;
in vec3 vObject;
in vec3 vObjectNormal;
in vec3 vNormal;
in vec3 vColor;
in vec4 vLook;
in vec3 vPoint;
in vec4 vFace;
uniform vec3 uAccent;
uniform vec3 uFaction;
/** Hull panels for each unit of the model. */
uniform float uPanels;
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

${SURFACE_GLSL}

/** Where this is on the hull, with both sides of the ship the same. */
vec2 onHull() {
	vec3 side = abs(vObjectNormal);
	vec3 p = vec3(abs(vObject.x), vObject.yz);
	vec2 at = side.z > 0.6 ? p.xy : side.x > 0.6 ? p.zy : p.xz;
	return at * uPanels + vec2(0.5, 40.0);
}

/** The surface for what a part is made of. */
Surface surfaceOf(int material, vec2 at) {
	if (material == 1) return container(vFace.xy, vFace.zw);
	if (material == 0) return plates(at);
	float soft = fwidth(at.x);
	Surface s = Surface(0.0, 1.0, 1.0, vec2(0.0));
	if (material == 2) {
		s.tone += streaks(at, soft) * 0.7;
		s.shine = 1.6;
	} else s.tone += (noise(vec3(at * 1.6, 5.0)) - 0.5) * 0.6 * (1.0 - smoothstep(0.3, 1.0, soft));
	return s;
}

void main() {
	vec3 normal = normalize(vNormal);
	int code = int(vLook.x + 0.5);
	int paint = code % 4;
	int material = code / 4;
	vec3 base = paint == 2 ? uFaction : paint == 1 ? uAccent : vColor;
	vec2 at = onHull();
	Surface surface = surfaceOf(material, at);
	vec2 rim = vFace.zw - abs(vFace.xy);
	vec2 thin = fwidth(vFace.xy) * 1.4;
	bool painted = max(vLook.y, max(vLook.z, vLook.w)) < 0.5;
	float matte = 0.0;
	float gleam = 1.0;
	if (painted) {
		vec2 laid = material == 1 ? vFace.xy : at;
		normal = tilted(normal, vPoint, laid, surface.slope * uTexture);
		base *= mix(1.0, surface.tone, uTexture);
		base *= 1.0 - 0.75 * surface.seam * (material == 1 ? uTexture : uPanelLines);
		gleam = mix(1.0, surface.shine, uTexture);
		// Paint is worn off along the edges.
		if (vFace.z > 0.0 && vFace.w > 0.0) {
			vec2 worn = 1.0 - smoothstep(vec2(0.0), thin, rim);
			base *= 1.0 + 0.4 * uTexture * max(worn.x, worn.y);
		}
	}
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
	lit += uSunColor * shine * mix(0.08, 0.9, vLook.z) * uShine * gleam * (1.0 - matte);
	// A star is so big and close that its light wraps some way around the ship.
	float starlit = max((dot(normal, uStarFrom) + 0.25) / 1.25, 0.0) * (1.0 - inside);
	float starShine = pow(max(dot(normal, normalize(uStarFrom + vec3(0, 0, 1))), 0.0), 16.0);
	lit += uStarLight * base * (2.4 * starlit + 0.12);
	lit += uStarLight * starShine * mix(0.08, 0.7, vLook.z) * uShine * gleam * (1.0 - matte);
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
uniform float uReach;
out vec2 vPoint;
void main() {
	vPoint = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.0 - 1.0;
	gl_Position = vec4((uPlace.xy + vPoint * uRadius) / uReach, -uPlace.z / 4.0, 1.0);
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
	/** Half the square it fits in however it turns, in model units. */
	reach: number;
}

/** The colors that say whose ship it is and who it flies for. */
export interface ShipPaint {
	accent: LinearColor;
	faction: LinearColor;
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

/** What a weapon looks like, pointing along y with its mounting at 0. The barrels slide back as it fires. */
const WEAPON_PARTS: Record<MountKind, { base: ModelPart[]; barrels: ModelPart[] }> = {
	gun: {
		base: [
			{
				at: [0, -0.1, 0],
				size: [0.62, 1.1, 0.5],
				color: 'plating',
				front: [0.72, 0.8],
				bevel: 0.1
			},
			{ at: [0, -0.2, 0.26], size: [0.34, 0.6, 0.12], color: 'hull', front: [0.7, 0.4] },
			{ at: [0, 0.46, 0], size: [0.42, 0.14, 0.42], color: 'trim', round: true }
		],
		barrels: [
			{
				at: [0, 0.75, 0],
				size: [0.24, 0.7, 0.24],
				color: 'trim',
				round: true,
				front: [0.85, 0.85]
			},
			{
				at: [0, 1.15, 0],
				size: [0.34, 0.3, 0.34],
				color: 'nozzles',
				round: true,
				hollow: 0.6,
				open: 'front'
			}
		]
	},
	turret: {
		base: [
			{ at: [0, 0, 0], size: [1.2, 1.2, 0.3], color: 'plating', bevel: 0.2 },
			{
				at: [0, -0.08, 0.32],
				size: [0.92, 0.94, 0.42],
				color: 'hull',
				front: [0.72, 0.7],
				bevel: 0.1
			},
			{ at: [0, -0.3, 0.55], size: [0.36, 0.3, 0.1], color: 'trim' }
		],
		barrels: [
			{ at: [0.2, 0.68, 0.34], size: [0.15, 0.7, 0.15], color: 'trim', round: true, mirror: true },
			{
				at: [0.2, 1.06, 0.34],
				size: [0.24, 0.22, 0.24],
				color: 'nozzles',
				round: true,
				mirror: true,
				hollow: 0.6,
				open: 'front'
			}
		]
	}
};

/** The ends of a weapon's barrels, which take turns firing. */
const MUZZLES: Record<MountKind, Hardpoint['at'][]> = {
	gun: [[0, 1.3, 0]],
	turret: [
		[-0.2, 1.17, 0.34],
		[0.2, 1.17, 0.34]
	]
};
/** How far barrels slide back, in the weapon's own units. */
const RECOIL = 0.3;

/** A weapon to draw on a ship. */
export interface ShownWeapon extends Hardpoint {
	/** Radians from the ship's nose. */
	aim: number;
	/** 1 just after it fired, down to 0. */
	recoil?: number;
}

/** About half the length of a weapon in pixels. They grow with the ship, but less than it does. */
export const weaponSize = (length: number) =>
	3 + Math.min(length, 300) * 0.028 + Math.max(0, length - 300) * 0.011;

/** How far a model turns to point along a heading on screen, as the lean of the view squashes it top to bottom. */
const modelHeading = (heading: number) =>
	Math.atan2(Math.sin(heading) * Math.cos(VIEW_TILT), Math.cos(heading));

/** How far a weapon turns on its ship's model to point `aim` from the ship's nose on screen. */
const modelAim = (heading: number, aim: number) =>
	aim && modelHeading(heading + aim) - modelHeading(heading);

/** Where a spot on a turned weapon is on its ship's model. */
function onWeapon(
	[x, y, z]: Hardpoint['at'],
	aim: number,
	[right, ahead, up]: Hardpoint['at'],
	scale: number
): Hardpoint['at'] {
	const [c, s] = [Math.cos(aim) * scale, Math.sin(aim) * scale];
	return [x + right * c + ahead * s, y - right * s + ahead * c, z + up * scale];
}

/** Hull panels for each unit of a ship's model. They get larger with the ship, but less than it does. */
const panelsFor = (length: number) => length / (10 + length * 0.024);

/** How far a ship reaches from its middle, the light around its engines included. */
function reachOf(mesh: Float32Array, { engines }: ShipShape): number {
	let most = 1;
	for (let i = 0; i < mesh.length; i += SHIP_FLOATS)
		most = Math.max(most, Math.hypot(mesh[i], mesh[i + 1], mesh[i + 2]));
	for (const { at, radius } of engines)
		most = Math.max(most, Math.hypot(...at) + radius * GLOW_REACH);
	return most + 0.04;
}

/** The part of a ship that shows on a 2D canvas, whatever scale that's drawn at. Null if none of it does. */
function cropFor(ctx: CanvasRenderingContext2D, x: number, y: number, size: number): Crop | null {
	const { a: scale, e, f } = ctx.getTransform();
	if (!scale) return null;
	const { width, height } = ctx.canvas;
	const across = Math.min(size * 2 * scale, Math.max(width, height));
	const smooth = Math.min(supersample(scale), Math.max(1, MOST_PIXELS / across));
	const [w, h] = [width / scale, height / scale];
	return cropToView(e / scale + x, f / scale + y, size, w, h, scale * smooth);
}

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
	private weapons!: Record<MountKind, { base: ModelMesh; barrels: ModelMesh }>;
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
			'uReach',
			'uPanels',
			'uFinish',
			'uTexture',
			'uFaction',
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
		for (const name of ['uPlace', 'uRadius', 'uReach', 'uFlame', 'uStrength'])
			this.uniforms[`glow.${name}`] = gl.getUniformLocation(this.glow, name);

		this.empty = gl.createVertexArray();
		for (const { id, look, model } of Object.values(this.ships)) {
			this.build(id, look, model);
			await nextFrame();
			if (this.disposed) return;
		}
		const { colors } = this.ships.shuttle.look;
		const mesh = (parts: ModelPart[]) =>
			uploadModel(
				gl,
				buildShipMesh({ parts, engines: [], hardpoints: { guns: [], turrets: [] } }, colors)
			);
		const weapon = (kind: MountKind) => ({
			base: mesh(WEAPON_PARTS[kind].base),
			barrels: mesh(WEAPON_PARTS[kind].barrels)
		});
		this.weapons = { gun: weapon('gun'), turret: weapon('turret') };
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
		const vertices = buildShipMesh(shape, look.colors);
		const reach = reachOf(vertices, shape);
		const built = { look, shape, reach, mesh: uploadModel(gl, vertices) };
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

	/** Where the end of a weapon's barrel is, in pixels from the middle of the ship. `shot` picks one if it has several. */
	muzzle(
		id: string,
		ship: ShipState,
		{ mount, at, aim, recoil = 0 }: ShownWeapon,
		shot: number
	): [number, number] {
		const { length } = this.ships[ship.shipClass].stats;
		const ends = MUZZLES[mount];
		const scale = weaponSize(length) / (length / 2);
		const [x, y, z] = ends[shot % ends.length];
		const end: Hardpoint['at'] = [x, y - recoil * RECOIL, z];
		return this.spot(id, ship, onWeapon(at, modelAim(ship.angle, aim), end, scale));
	}

	/** Draws a ship centred on (`x`, `y`). Returns false if it can't draw in 3D. */
	draw(
		ctx: CanvasRenderingContext2D,
		id: string,
		ship: ShipState,
		x: number,
		y: number,
		{ accent, faction }: ShipPaint,
		light: ShipLight = { sun: PLAIN_SUNLIGHT, star: null },
		weapons: ShownWeapon[] = []
	): boolean {
		const { gl, canvas } = this;
		if (this.state === 'failed' || gl?.isContextLost()) return false;
		if (!gl || this.state === 'loading') return true;
		const shipClass = this.ships[ship.shipClass];
		const { stats, exhaust } = shipClass;
		const { look, mesh, shape, reach } = this.builtFor(id, shipClass);
		const motion = this.move(id, ship, stats.turnRate);
		const size = (stats.length / 2) * reach;
		const crop = cropFor(ctx, x, y, size);
		if (!crop) return true;
		gl.depthMask(true);
		startCrop(gl, crop, gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
		this.setRotation(ship.angle, motion.lean * stats.lean);

		gl.enable(gl.DEPTH_TEST);
		gl.disable(gl.BLEND);
		gl.useProgram(this.hull);
		gl.uniformMatrix3fv(this.uniforms['hull.uRotation'], false, this.rotation);
		gl.uniform1f(this.uniforms['hull.uReach'], reach);
		gl.uniform1f(this.uniforms['hull.uPanels'], panelsFor(stats.length));
		gl.uniform3fv(this.uniforms['hull.uAccent'], accent);
		gl.uniform3fv(this.uniforms['hull.uFaction'], faction);
		gl.uniform3fv(this.uniforms['hull.uFlame'], exhaust.color);
		gl.uniform1f(this.uniforms['hull.uThrottle'], motion.throttle);
		gl.uniform1f(this.uniforms['hull.uPower'], look.powered ? 1 : 0);
		gl.uniform1f(this.uniforms['hull.uShine'], look.shine);
		gl.uniform1f(this.uniforms['hull.uPanelLines'], look.panelLines);
		gl.uniform1f(this.uniforms['hull.uFinish'], look.finish);
		gl.uniform1f(this.uniforms['hull.uTexture'], look.texture);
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
		const scale = weaponSize(stats.length) / (stats.length / 2);
		for (const { mount, at, aim: wanted, recoil = 0 } of weapons) {
			const { base, barrels } = this.weapons[mount];
			const aim = modelAim(ship.angle, wanted);
			gl.uniform1f(this.uniforms['hull.uAim'], aim);
			for (const [part, back] of [
				[base, 0],
				[barrels, recoil * RECOIL]
			] as const) {
				const place = onWeapon(at, aim, [0, -back, 0], scale);
				gl.uniform4f(this.uniforms['hull.uMount'], ...place, scale);
				gl.bindVertexArray(part.vertices);
				gl.drawArrays(gl.TRIANGLES, 0, part.count);
			}
		}

		this.drawGlow(shape, reach, exhaust, motion.throttle);
		finishGpu(gl);
		drawCrop(ctx, canvas, crop, x, y, size);
		return true;
	}

	/** Column-major: the roll (right side down when positive), the heading, then the camera's lean. */
	private setRotation(heading: number, roll: number): void {
		const [ct, st] = [Math.cos(VIEW_TILT), Math.sin(VIEW_TILT)];
		// The lean squashes the view top to bottom. This keeps the nose on screen pointing exactly where the ship flies.
		const angle = modelHeading(heading);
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

	private drawGlow(
		{ engines }: ShipShape,
		reach: number,
		exhaust: ShipExhaust,
		throttle: number
	): void {
		const gl = this.gl!;
		const at = (name: string) => this.uniforms[`glow.${name}`];
		gl.useProgram(this.glow);
		gl.bindVertexArray(this.empty);
		gl.enable(gl.BLEND);
		gl.depthMask(false);
		gl.uniform3fv(at('uFlame'), exhaust.color);
		gl.uniform1f(at('uReach'), reach);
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
