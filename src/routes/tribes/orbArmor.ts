import { afterPaint } from '$lib/client/afterPaint';
import { imagePixels } from '$lib/client/imagePixels';

type Node = { parent: number; rot: number[]; pos: number[] };
type Move = { duration: number; tracks: { node: number; keys: number[][] }[] };
/**
 * `vertices` holds x, y, z, u, v, texture layer, normal x, y, z and node index for each vertex,
 * in the node's space. `stride` is how fast a planted foot passes back in the run (m/s). `fire`
 * gives the weapon, where its shot leaves the gun and where a sparkle shows, in the gun node's
 * space, pointing +y, and the shoulder that swings the gun to aim.
 */
type Armor = {
	name: string;
	nodes: Node[];
	vertices: number[];
	moves: Record<string, Move>;
	stride: number;
	/** Where the jet flame leaves the jetpack, in a node's space. */
	jet?: { node: number; at: number[] };
	fire?: {
		weapon: 'rail' | 'disc';
		node: number;
		shoulder: number;
		muzzle: number[];
		spark?: number[];
	};
};
/** The skin image holds `layers` 256×256 textures in rows of `COLUMNS`, left to right. */
type ArmorModels = {
	layers: number;
	/** Animated textures: the layers each one steps through, starting from the first. */
	cycles: number[][];
	/** The frames of the game's projectile trail. */
	trail: number[];
	/** The laser rifle's beam texture: one pulse, its bright end at u = 0. */
	laser: number;
	/** The mortar round, its explosion's frames and the shield's hit effect with its frames. */
	mortar: Shot;
	blast: number[];
	smoke: number[];
	ricochet: number[];
	shield: Shot & { frames: number[] };
	/** Projectiles and the jet flame: solid triangles and glowing ones, laid out like `vertices`. */
	disc: Shot;
	rocket: Shot;
	flame: Shot;
	/** The scout flyer with a pilot seated in it. */
	scout: Shot;
	/** The heavy transport with its pilot aboard. */
	transport: Shot;
	/** Its passenger seats (rotation, row-major 3×3, and position), and armors to fill them. */
	seats: { rot: number[]; pos: number[] }[];
	passengers: Shot[];
	armors: Armor[];
};
type Shot = { solid: number[]; glow: number[] };
/** A shot fired straight ahead; a jet jump firing a disc at the top; dodging an incoming rocket. */
type Event = 'shoot' | 'jump' | 'dodge' | 'die' | 'blast' | 'ricochet';
/** Where an armor runs, in the scene's y-up axes (metres) around the team's centre, and how far through its stride it starts. */
type Runner = {
	name: string;
	at: [number, number, number];
	phase: number;
	/** What it does now and then, one picked at random each time. */
	events: Event[];
};

const STRIDE = 10;
const LAYER = 256;
const COLUMNS = 8;
const RUN_SPEED = 0.85;
/** Facing, about the vertical: toward the camera's middle position and about 35° to its right. */
const HEADING = Math.PI - 0.61;
/**
 * The camera swings `SWING` radians either side of `SWING_CENTRE` once every `SWING_SECONDS`,
 * from the heavy's side across to the light's, staying in front of the team as it runs.
 */
const SWING_CENTRE = 0.25;
const SWING = 0.55;
const SWING_SECONDS = 24;
const CAMERA_DISTANCE = 5.9;
const CYCLE_FPS = 12;
/** Each armor fires at random, waiting between `GAP` seconds apart, the first within `FIRST`. */
const GAP = [14, 30];
const FIRST = [3, 14];
/**
 * A shot: the gun swings up to aim over `AIM_SECONDS`, holds steady, fires at `FIRE_AT`, holds,
 * then lowers by `LOWER_AT`.
 */
const AIM_SECONDS = 0.3;
const FIRE_AT = 0.6;
const HOLD_UNTIL = 1.2;
const LOWER_AT = 1.6;
/** The railgun's red weapon-fire light (`lightType` 3): radius and how long it shows. */
const RAIL_LIGHT = { color: [1, 0, 0], radius: 6, seconds: 0.35 };
/** The disc launcher's round (`DiscShell`): speed, acceleration and light, and its trail. */
const DISC_SPEED = 65;
const DISC_ACCELERATION = 5;
const DISC_LIGHT = { color: [0.4, 0.4, 1], radius: 5 };
const DISC_TRAIL = 15;
const DISC_TRAIL_WIDTH = 0.3;
/** How far the disc flies before it's gone, and how fast it spins (radians a second). */
const DISC_RANGE = 45;
const DISC_SPIN = 25;
/**
 * A jet jump: it jets up to `JUMP_HEIGHT` over `JUMP_RISE` seconds, hangs, falls from `JUMP_FALL`,
 * jets again from `JUMP_BRAKE` to land softly at `JUMP_SECONDS`. Its shot comes `JUMP_AIM`
 * seconds in, near the top.
 */
const JUMP_HEIGHT = 0.95;
const JUMP_RISE = 0.7;
const JUMP_FALL = 0.95;
const JUMP_BRAKE = 1.8;
const JUMP_SECONDS = 2.35;
const JUMP_AIM = 0.3;
/** Brakes from this height. */
const BRAKE_HEIGHT = 0.25;
/**
 * A rocket (`FlierRocket`: 65 m/s, orange light) flies at the armor's chest and passes at
 * `ROCKET_PASS` seconds; the armor strafes `DODGE` metres to its right and back.
 */
const ROCKET_SPEED = 65;
const ROCKET_PASS = 0.9;
const ROCKET_SECONDS = 1.6;
const ROCKET_LIGHT = { color: [1, 0.7, 0.5], radius: 5 };
const CHEST = 1.2;
/** It comes in this far (radians) off straight ahead, from the armor's right, so it crosses the view. */
const ROCKET_ANGLE = 0.6;
const DODGE = 1;
/**
 * Now and then a scout flies up from behind the team, `SCOUT_SPEED` faster than them, and
 * `SCOUT_VEER` metres behind them, `SCOUT_PASS` seconds in, banks into a turn of `SCOUT_TURN`
 * radians a second off to their right, climbing away.
 */
const SCOUT_GAP = [35, 70];
const SCOUT_FIRST = [8, 25];
const SCOUT_SPEED = 18;
const SCOUT_PASS = 2.5;
const SCOUT_SECONDS = 6;
const SCOUT_HEIGHT = 0.8;
const SCOUT_VEER = 18;
const SCOUT_TURN = 1.1;
const SCOUT_BANK = 0.8;
/**
 * Now and then the heavy transport flies past on whichever side of the team keeps it nearer the
 * middle of the camera's view,
 * `TRANSPORT_ASIDE` metres out and `TRANSPORT_HEIGHT` up, overtaking them by `TRANSPORT_SPEED`
 * in a straight line from `TRANSPORT_FROM` metres behind them to `TRANSPORT_TO` ahead.
 */
const TRANSPORT_GAP = [50, 90];
const TRANSPORT_FIRST = [20, 40];
const TRANSPORT_SPEED = 5;
const TRANSPORT_ASIDE = 9;
const TRANSPORT_HEIGHT = 1.2;
const TRANSPORT_FROM = 35;
const TRANSPORT_TO = 15;
/** Passengers look around: each faces its own way, drifting up to `GLANCE` radians either side. */
const GLANCE = 0.5;
/** The railgun round's trail: how long it lasts, how far it reaches, its trailWidth and brightness. */
/**
 * A laser rifle shot (`sniperLaser`) from far off ahead hits an armor in the head: the beam lasts
 * `LASER_SECONDS` and its pulses repeat every `LASER_PULSE` metres. The armor plays its `die head`
 * move, the ground carries the body back out of view, and it respawns running at `RESPAWN_AT`.
 */
const LASER_SECONDS = 0.5;
const LASER_WIDTH = 0.3;
const LASER_PULSE = 3;
const LASER_FROM = 60;
const LASER_LIGHT = { color: [1, 0.25, 0.25], radius: 2 };
const HEAD = 1.75;
const GONE_AT = 4.5;
const RESPAWN_AT = 6.5;
/**
 * A smoking mortar round lying on the ground `SHELL_AHEAD` metres ahead of an armor comes towards it
 * with the ground and goes off once it is `SHELL_PAST` metres behind it. Its explosion plays over
 * `BLAST_SECONDS`, `BLAST_SIZE` metres across, and the armor dies blown back. Anyone else
 * nearby flinches and their shield flares towards it, but they keep running.
 */
const SHELL_AHEAD = 14;
const SHELL_PAST = 1.5;
const SMOKE_SIZE = 1.9;
const SMOKE_SECONDS = 0.23;
const SHELL_ASIDE = -0.5;
const BLAST_SECONDS = 0.65;
const BLAST_SIZE = 7;
const BLAST_LIGHT = { color: [1, 0.9, 0.6], radius: 8 };
const SHIELD_SECONDS = 0.5;
const FLINCH = 0.45;
/**
 * A bullet from far off ahead glances off an armor's head at `RICOCHET_HEAD` metres up: its spark
 * plays over `RICOCHET_SECONDS`, `RICOCHET_SIZE` metres across, and its shield flares `RICOCHET_SHIELD` later.
 */
const RICOCHET_HEAD = 2.1;
const RICOCHET_SECONDS = 0.33;
const RICOCHET_SIZE = 1;
const RICOCHET_SHIELD = 0.08;
const BEAM_SECONDS = 0.45;
const BEAM_LENGTH = 16;
const BEAM_WIDTH = 0.6;
const BEAM_GLOW = 2.5;
const SPARK_SECONDS = 0.2;
const SPARK_SIZE = 0.45;
/** Effects drawn without a texture use these in place of a texture layer. */
const SPARK = -1;
const GRID = -3;
/** How far the floor grid reaches from the team, in metres. */
const GRID_REACH = 30;
/** After a drag, the camera holds still this long, then eases back into its swing over `EASE_MS`. */
const HOLD_MS = 5000;
const EASE_MS = 1500;
const DRAG_RADIANS_PER_PIXEL = 0.01;
const CAMERA_HEIGHT = 1.7;
const LOOK_HEIGHT = 1.25;
/** Light and heavy, side by side across the direction they run. */
const TEAM: Runner[] = [
	{ name: 'light', at: [0.79, 0, 0.04], phase: 0.15, events: ['shoot', 'jump', 'die', 'blast'] },
	{ name: 'heavy', at: [-0.84, 0, -0.04], phase: 0.35, events: ['shoot', 'dodge', 'ricochet'] }
];

const vs = `#version 300 es
in vec3 position;
in vec3 normal;
in vec2 uv;
in float layer;
uniform mat4 viewProj;
out vec3 vUv;
out vec3 vNormal;
out vec3 vWorld;
void main() {
	vUv = vec3(uv, layer);
	vNormal = normal;
	vWorld = position;
	gl_Position = viewProj * vec4(position, 1.0);
}`;

const fs = `#version 300 es
precision highp float;
in vec3 vUv;
in vec3 vNormal;
in vec3 vWorld;
uniform highp sampler2DArray skin;
uniform vec3 light;
// Point lights from shots: position and radius, and colour.
uniform vec4 lamps[2];
uniform vec3 lampColors[2];
uniform float glow;
out vec4 color;
void main() {
	if (glow > 0.0) {
		// Effects add light, as bright as normal.z: a texture layer, or -1 sparkle, -3 floor grid.
		vec3 c;
		if (vUv.z >= 0.0) {
			c = texture(skin, vUv).rgb;
			// normal.x 1 tints it the disc's blue.
			if (vNormal.x > 0.5) c = vec3(0.45, 0.75, 1.0) * max(c.r, max(c.g, c.b)) * 1.4;
		}
		else if (vUv.z > -1.5) {
			vec2 d = abs(vUv.xy - 0.5) * 2.0;
			float star = max(0.0, 1.0 - d.x * 9.0) * max(0.0, 1.0 - d.y)
				+ max(0.0, 1.0 - d.y * 9.0) * max(0.0, 1.0 - d.x);
			float core = exp(-dot(d, d) * 14.0);
			c = vec3(0.55, 1.0, 0.55) * star + vec3(0.8, 1.0, 0.8) * core;
		} else {
			// The grid's uv is in metres along the team's axes; normal.xy is the distance from it.
			vec2 g = abs(fract(vUv.xy + 0.5) - 0.5) / fwidth(vUv.xy);
			float line = 1.0 - min(min(g.x, g.y), 1.0);
			float glowLine = 1.0 - min(min(g.x, g.y) / 4.0, 1.0);
			float fade = exp(-dot(vNormal.xy, vNormal.xy) / 120.0);
			c = (vec3(0.4, 0.8, 1.0) * line * 0.3 + vec3(0.25, 0.46, 0.65) * glowLine * 0.15) * fade;
		}
		c *= vNormal.z;
		color = vec4(c, max(c.r, max(c.g, c.b)));
		return;
	}
	vec3 n = normalize(vNormal);
	float diffuse = max(dot(n, light), 0.0);
	vec3 base = texture(skin, vUv).rgb;
	vec3 lit = vec3(0.85 + 0.4 * diffuse);
	for (int i = 0; i < 2; i++) {
		vec3 d = lamps[i].xyz - vWorld;
		float f = max(0.0, 1.0 - length(d) / lamps[i].w);
		lit += lampColors[i] * f * f * (0.4 + 0.6 * max(dot(n, normalize(d)), 0.0)) * 0.7;
	}
	color = vec4(min(base * lit, 1.0), 1.0);
}`;

function nlerp(a: number[], b: number[], f: number) {
	const sign = a.reduce((s, x, k) => s + x * b[k], 0) < 0 ? -1 : 1;
	const q = a.map((x, k) => x * (1 - f) + b[k] * sign * f);
	const len = Math.hypot(...q) || 1;
	return q.map((x) => x / len);
}

function sample(keys: number[][], t: number) {
	let i = 0;
	while (i < keys.length - 1 && keys[i + 1][0] <= t) i++;
	const a = keys[i];
	const b = keys[(i + 1) % keys.length];
	const span = (b[0] > a[0] ? b[0] : 1) - a[0];
	const f = span > 0 ? Math.min(1, Math.max(0, (t - a[0]) / span)) : 0;
	return {
		rot: nlerp(a.slice(1, 5), b.slice(1, 5), f),
		pos: [5, 6, 7].map((k) => a[k] + (b[k] - a[k]) * f)
	};
}

function rotation([x, y, z, w]: number[]) {
	return [
		1 - 2 * (y * y + z * z),
		2 * (x * y - z * w),
		2 * (x * z + y * w),
		2 * (x * y + z * w),
		1 - 2 * (x * x + z * z),
		2 * (y * z - x * w),
		2 * (x * z - y * w),
		2 * (y * z + x * w),
		1 - 2 * (x * x + y * y)
	];
}

/** A rotation (row-major 3×3) turning unit vector `a` onto unit vector `b`, scaled by `f`. */
function turnOnto(a: number[], b: number[], f: number) {
	const axis = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
	const sin = Math.hypot(...axis);
	const angle = Math.atan2(sin, a[0] * b[0] + a[1] * b[1] + a[2] * b[2]) * f;
	if (sin < 1e-6) return [1, 0, 0, 0, 1, 0, 0, 0, 1];
	const [x, y, z] = axis.map((v) => v / sin);
	const h = Math.sin(angle / 2);
	return rotation([x * h, y * h, z * h, Math.cos(angle / 2)]);
}

const multiply = (a: number[], b: number[]) =>
	[0, 1, 2].flatMap((row) =>
		[0, 1, 2].map(
			(col) => a[row * 3] * b[col] + a[row * 3 + 1] * b[3 + col] + a[row * 3 + 2] * b[6 + col]
		)
	);
const transpose = (m: number[]) => [m[0], m[3], m[6], m[1], m[4], m[7], m[2], m[5], m[8]];

/**
 * Each node's world rotation (row-major 3×3) and position, blending in each move at its `t` (0 to
 * 1) by its weight. With `aim` above 0 the shoulder turns the gun that far toward pointing straight
 * ahead, level.
 */
function pose(model: Armor, moves: [Move | undefined, number, number][], aim = 0) {
	const local: { rot: number[]; pos: number[]; m?: number[] }[] = model.nodes.map((n) => ({
		rot: n.rot,
		pos: n.pos
	}));
	// Node 0 carries the move's ground travel; skip it so the armor stays in place.
	for (const [move, t, weight] of moves)
		for (const track of move?.tracks ?? []) {
			if (track.node <= 0 || weight <= 0) continue;
			const key = sample(track.keys, t);
			const was = local[track.node];
			local[track.node] =
				weight >= 1
					? key
					: {
							rot: nlerp(was.rot, key.rot, weight),
							pos: was.pos.map((x, k) => x + (key.pos[k] - x) * weight)
						};
		}
	let world = solveAll(model, local);
	const fire = model.fire;
	if (aim > 0 && fire) {
		const gun = world[fire.node].r;
		const swing = turnOnto([gun[1], gun[4], gun[7]], [0, 1, 0], aim);
		const parent = model.nodes[fire.shoulder].parent;
		const above = parent < 0 ? [1, 0, 0, 0, 1, 0, 0, 0, 1] : world[parent].r;
		local[fire.shoulder] = {
			...local[fire.shoulder],
			m: multiply(transpose(above), multiply(swing, world[fire.shoulder].r))
		};
		world = solveAll(model, local);
	}
	return world;
}

function solveAll(model: Armor, local: { rot: number[]; pos: number[]; m?: number[] }[]) {
	const world: { r: number[]; p: number[] }[] = [];
	const solve = (i: number): { r: number[]; p: number[] } => {
		if (world[i]) return world[i];
		const r = local[i].m ?? rotation(local[i].rot);
		const p = local[i].pos;
		const parent = model.nodes[i].parent;
		if (parent < 0) return (world[i] = { r, p });
		const up = solve(parent);
		const m = (row: number, col: number) =>
			up.r[row * 3] * r[col] + up.r[row * 3 + 1] * r[3 + col] + up.r[row * 3 + 2] * r[6 + col];
		const tr = (row: number) =>
			up.p[row] + up.r[row * 3] * p[0] + up.r[row * 3 + 1] * p[1] + up.r[row * 3 + 2] * p[2];
		return (world[i] = {
			r: [0, 1, 2].flatMap((row) => [0, 1, 2].map((col) => m(row, col))),
			p: [tr(0), tr(1), tr(2)]
		});
	};
	return model.nodes.map((_, i) => solve(i));
}

function perspective(fov: number, aspect: number, near: number, far: number) {
	const f = 1 / Math.tan(fov / 2);
	return [
		f / aspect,
		0,
		0,
		0,
		0,
		f,
		0,
		0,
		0,
		0,
		(far + near) / (near - far),
		-1,
		0,
		0,
		(2 * far * near) / (near - far),
		0
	];
}

/** A view matrix (column-major) for a camera at `eye` looking at `target`, y up. */
function lookAt(eye: number[], target: number[]) {
	const f = target.map((x, k) => x - eye[k]);
	const fl = Math.hypot(...f);
	const [fx, fy, fz] = f.map((x) => x / fl);
	let [rx, , rz] = [-fz, 0, fx];
	const rl = Math.hypot(rx, rz);
	[rx, rz] = [rx / rl, rz / rl];
	const [ux, uy, uz] = [-rz * fy, rz * fx - rx * fz, rx * fy];
	const dot = (a: number[]) => a[0] * eye[0] + a[1] * eye[1] + a[2] * eye[2];
	return [
		rx,
		ux,
		-fx,
		0,
		0,
		uy,
		-fy,
		0,
		rz,
		uz,
		-fz,
		0,
		-dot([rx, 0, rz]),
		-dot([ux, uy, uz]),
		dot([fx, fy, fz]),
		1
	];
}

function compile(gl: WebGL2RenderingContext) {
	const program = gl.createProgram();
	for (const [type, src] of [
		[gl.VERTEX_SHADER, vs],
		[gl.FRAGMENT_SHADER, fs]
	] as const) {
		const shader = gl.createShader(type)!;
		gl.shaderSource(shader, src);
		gl.compileShader(shader);
		gl.attachShader(program, shader);
	}
	gl.linkProgram(program);
	if (!gl.getProgramParameter(program, gl.LINK_STATUS))
		throw new Error(gl.getProgramInfoLog(program) ?? '');
	return program;
}

/**
 * Draws Orb's light and heavy armors running together in place on `canvas`, in the
 * game's z-up axes turned to y-up. Returns a function that stops it.
 */
export async function showOrbArmors(
	canvas: HTMLCanvasElement,
	modelUrl: string,
	skinUrl: string,
	/** How far right to draw the team, as a fraction of the canvas width, such as when its left side is covered. */
	shift: () => number = () => 0
) {
	await afterPaint();
	if (!canvas.isConnected) return () => {};
	const gl = canvas.getContext('webgl2', {
		alpha: true,
		antialias: true,
		premultipliedAlpha: true
	});
	if (!gl) return () => {};
	const [model, skin] = await Promise.all([
		fetch(modelUrl).then((r) => {
			if (!r.ok) throw new Error(`Armor model ${r.status}`);
			return r.json() as Promise<ArmorModels>;
		}),
		new Promise<HTMLImageElement>((resolve, reject) => {
			const img = new Image();
			img.onload = () => resolve(img);
			img.onerror = reject;
			img.src = skinUrl;
		})
	]);
	await afterPaint();

	const program = compile(gl);
	gl.useProgram(program);
	const cycleOf = new Map(model.cycles.map((cycle) => [cycle[0], cycle]));
	const animated: [number, number[]][] = [];
	const runners = TEAM.flatMap((runner) => {
		const armor = model.armors.find((a) => a.name === runner.name);
		return armor ? [{ ...runner, armor, count: armor.vertices.length / STRIDE }] : [];
	});
	const count = runners.reduce((sum, r) => sum + r.count, 0);
	const posed = new Float32Array(count * 9);
	let first = 0;
	for (const r of runners) {
		for (let i = 0; i < r.count; i++)
			for (let k = 0; k < 3; k++)
				posed[(first + i) * 9 + 6 + k] = r.armor.vertices[i * STRIDE + 3 + k];
		for (let i = 0; i < r.count; i++) {
			const cycle = cycleOf.get(r.armor.vertices[i * STRIDE + 5]);
			if (cycle) animated.push([first + i, cycle]);
		}
		first += r.count;
	}
	const vao = gl.createVertexArray();
	gl.bindVertexArray(vao);
	const buffer = gl.createBuffer();
	gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
	gl.bufferData(gl.ARRAY_BUFFER, posed.byteLength, gl.DYNAMIC_DRAW);
	for (const [name, size, offset] of [
		['position', 3, 0],
		['normal', 3, 12],
		['uv', 2, 24],
		['layer', 1, 32]
	] as const) {
		const at = gl.getAttribLocation(program, name);
		gl.enableVertexAttribArray(at);
		gl.vertexAttribPointer(at, size, gl.FLOAT, false, 36, offset);
	}

	// Effects: solid discs first, then added light: the floor grid, and per runner a trail, a
	// sparkle and a disc's glow.
	const size = (list: number[]) => list.length / STRIDE;
	const solidRoom =
		runners.length * (size(model.disc.solid) + size(model.rocket.solid)) +
		size(model.scout.solid) +
		size(model.transport.solid) +
		size(model.mortar.solid) +
		model.seats.length * Math.max(0, ...model.passengers.map((p) => size(p.solid)));
	const glowRoom =
		6 +
		size(model.scout.glow) +
		size(model.transport.glow) +
		6 +
		size(model.shield.glow) +
		runners.length *
			(12 + size(model.disc.glow) + size(model.rocket.glow) + size(model.flame.glow));
	const effects = new Float32Array((solidRoom + glowRoom) * 9);
	// The floor passes at the runners' average foot speed; each runs at the rate that plants its
	// feet at that speed, so neither slides.
	const groundSpeed =
		(runners.reduce((sum, r) => sum + r.armor.stride, 0) / (runners.length || 1)) * RUN_SPEED;
	const blastAt = (SHELL_AHEAD + SHELL_PAST) / groundSpeed;
	const shieldFrames = model.shield.frames.map((layer) => ({
		solid: [],
		glow: model.shield.glow.map((v, i) => (i % STRIDE === 5 ? layer : v))
	}));
	const shots = runners.map(() => ({
		at: -Infinity,
		next: NaN,
		kind: 'shoot' as Event,
		from: [0, 0, 0],
		dir: [0, 0, 0]
	}));
	const between = ([low, high]: number[]) => low + Math.random() * (high - low);
	const flyby = { at: -Infinity, next: NaN };
	const transport = {
		at: -Infinity,
		next: NaN,
		side: 1,
		riders: [] as { kind: number; facing: number; phase: number }[]
	};
	const lampAt = gl.getUniformLocation(program, 'lamps');
	const lampColor = gl.getUniformLocation(program, 'lampColors');
	const effectsVao = gl.createVertexArray();
	gl.bindVertexArray(effectsVao);
	const effectsBuffer = gl.createBuffer();
	gl.bindBuffer(gl.ARRAY_BUFFER, effectsBuffer);
	gl.bufferData(gl.ARRAY_BUFFER, effects.byteLength, gl.DYNAMIC_DRAW);
	for (const [name, size, offset] of [
		['position', 3, 0],
		['normal', 3, 12],
		['uv', 2, 24],
		['layer', 1, 32]
	] as const) {
		const at = gl.getAttribLocation(program, name);
		gl.enableVertexAttribArray(at);
		gl.vertexAttribPointer(at, size, gl.FLOAT, false, 36, offset);
	}

	const texture = gl.createTexture();
	gl.bindTexture(gl.TEXTURE_2D_ARRAY, texture);
	gl.texStorage3D(gl.TEXTURE_2D_ARRAY, Math.log2(LAYER) + 1, gl.RGBA8, LAYER, LAYER, model.layers);
	const pixels = imagePixels(skin);
	gl.pixelStorei(gl.UNPACK_ROW_LENGTH, skin.width);
	gl.pixelStorei(gl.UNPACK_IMAGE_HEIGHT, skin.height);
	for (let i = 0; i < model.layers; i++) {
		gl.pixelStorei(gl.UNPACK_SKIP_PIXELS, (i % COLUMNS) * LAYER);
		gl.pixelStorei(gl.UNPACK_SKIP_ROWS, Math.floor(i / COLUMNS) * LAYER);
		gl.texSubImage3D(
			gl.TEXTURE_2D_ARRAY,
			0,
			0,
			0,
			i,
			LAYER,
			LAYER,
			1,
			gl.RGBA,
			gl.UNSIGNED_BYTE,
			pixels
		);
	}
	gl.pixelStorei(gl.UNPACK_ROW_LENGTH, 0);
	gl.pixelStorei(gl.UNPACK_IMAGE_HEIGHT, 0);
	gl.pixelStorei(gl.UNPACK_SKIP_PIXELS, 0);
	gl.pixelStorei(gl.UNPACK_SKIP_ROWS, 0);
	gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
	gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
	gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

	const viewProj = gl.getUniformLocation(program, 'viewProj');
	const glow = gl.getUniformLocation(program, 'glow');
	gl.uniform3f(gl.getUniformLocation(program, 'light'), 0.45, 0.6, 0.66);
	gl.enable(gl.DEPTH_TEST);
	gl.enable(gl.CULL_FACE);
	gl.frontFace(gl.CW);

	const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
	let frame = 0;
	let visible = true;
	const observer = new IntersectionObserver(([entry]) => {
		visible = entry.isIntersecting;
		if (visible && !frame) frame = requestAnimationFrame(draw);
	});
	observer.observe(canvas);

	// Dragging turns the camera around the team at the same distance.
	let yaw = SWING_CENTRE;
	let held: number | null = null;
	let dragX: number | null = null;
	let releasedAt = 0;
	const redraw = () => {
		if (!frame) frame = requestAnimationFrame(draw);
	};
	const grab = (e: PointerEvent) => {
		if (e.button !== 0) return;
		dragX = e.clientX;
		held = yaw;
		canvas.setPointerCapture(e.pointerId);
	};
	const drag = (e: PointerEvent) => {
		if (dragX === null || held === null) return;
		held -= (e.clientX - dragX) * DRAG_RADIANS_PER_PIXEL;
		dragX = e.clientX;
		redraw();
	};
	const release = () => {
		if (dragX === null) return;
		dragX = null;
		releasedAt = performance.now();
	};
	canvas.addEventListener('pointerdown', grab);
	canvas.addEventListener('pointermove', drag);
	canvas.addEventListener('pointerup', release);
	canvas.addEventListener('pointercancel', release);

	function draw(now: number) {
		frame = 0;
		if (!gl) return;
		const dpr = Math.min(devicePixelRatio, 2);
		const w = Math.round(canvas.clientWidth * dpr);
		const h = Math.round(canvas.clientHeight * dpr);
		if (canvas.width !== w || canvas.height !== h) [canvas.width, canvas.height] = [w, h];
		gl.viewport(0, 0, w, h);

		const seconds = still ? 0 : now / 1000;
		const step = Math.floor(seconds * CYCLE_FPS);
		const swing = SWING_CENTRE + SWING * Math.sin((seconds / SWING_SECONDS) * Math.PI * 2);
		const since = performance.now() - releasedAt - HOLD_MS;
		if (held === null) yaw = swing;
		else if (dragX !== null || since < 0) yaw = held;
		else if (since < EASE_MS) {
			const gap = Math.atan2(Math.sin(swing - held), Math.cos(swing - held));
			const f = since / EASE_MS;
			yaw = held + gap * f * f * (3 - 2 * f);
		} else [held, yaw] = [null, swing];
		const eye = [CAMERA_DISTANCE * Math.sin(yaw), CAMERA_HEIGHT, CAMERA_DISTANCE * Math.cos(yaw)];

		const [c, s] = [Math.cos(HEADING), Math.sin(HEADING)];
		let first = 0;
		let solidCount = 0;
		let effectCount = solidRoom;
		const lamps: number[] = [];
		const colors: number[] = [];
		const quad = (
			corners: number[][],
			layer: number,
			bright: number,
			uvs = [
				[0, 0],
				[1, 0],
				[1, 1],
				[0, 1]
			],
			extra?: number[]
		) => {
			for (const k of [0, 1, 2, 0, 2, 3])
				effects.set(
					[...corners[k], ...(extra ?? [corners[k][0], corners[k][2]]), bright, ...uvs[k], layer],
					effectCount++ * 9
				);
		};
		// The grid's uv is in metres along the runners' sideways and forward axes.
		const right = [c, 0, s];
		const ahead = [s, 0, -c];
		const scroll = (seconds * groundSpeed) % 1;
		const floor = [
			[-1, -1],
			[1, -1],
			[1, 1],
			[-1, 1]
		].map(([a, b]) => [a * GRID_REACH, 0, b * GRID_REACH]);
		quad(
			floor,
			GRID,
			1,
			floor.map((p) => [
				p[0] * right[0] + p[2] * right[2],
				p[0] * ahead[0] + p[2] * ahead[2] + scroll
			])
		);
		// A flat strip from `from` to `to` turned to face the camera, its texture's dense bottom
		// edge at `from`.
		const streak = (
			from: number[],
			to: number[],
			width: number,
			bright: number,
			tint = 0,
			// A layer to tile along the strip, `repeat` times from `from`, instead of the trail.
			tiled?: { layer: number; repeat: number; shift: number }
		) => {
			const along = to.map((x, k) => x - from[k]);
			const view = eye.map((x, k) => x - from[k]);
			let side = [
				along[1] * view[2] - along[2] * view[1],
				along[2] * view[0] - along[0] * view[2],
				along[0] * view[1] - along[1] * view[0]
			];
			const sl = Math.hypot(...side) || 1;
			side = side.map((x) => (x / sl) * (width / 2));
			quad(
				[
					from.map((x, k) => x - side[k]),
					from.map((x, k) => x + side[k]),
					to.map((x, k) => x + side[k]),
					to.map((x, k) => x - side[k])
				],
				tiled ? tiled.layer : (model.trail[step % model.trail.length] ?? 0),
				bright,
				tiled
					? [
							[tiled.shift, 0],
							[tiled.shift, 1],
							[tiled.shift + tiled.repeat, 1],
							[tiled.shift + tiled.repeat, 0]
						]
					: [
							[0, 1],
							[1, 1],
							[1, 0],
							[0, 0]
						],
				[tint, 0]
			);
		};
		// A square of `size` metres facing the camera.
		const billboard = (at: number[], size: number, layer: number, bright: number) => {
			const toEye = eye.map((x, k) => x - at[k]);
			const tl = Math.hypot(...toEye);
			const [ex, ey, ez] = toEye.map((x) => x / tl);
			const across = [ez, 0, -ex].map((x) => x / (Math.hypot(ez, ex) || 1));
			const rise = [
				ey * across[2] - ez * across[1],
				ez * across[0] - ex * across[2],
				ex * across[1] - ey * across[0]
			];
			const h = size / 2;
			quad(
				[
					[-1, -1],
					[1, -1],
					[1, 1],
					[-1, 1]
				].map(([a, b]) => at.map((x, k) => x + (across[k] * a + rise[k] * b) * h)),
				layer,
				bright,
				undefined,
				[0, 0]
			);
		};
		const cross = (a: number[], b: number[]) => [
			a[1] * b[2] - a[2] * b[1],
			a[2] * b[0] - a[0] * b[2],
			a[0] * b[1] - a[1] * b[0]
		];
		// A shape at `at` with its x, y and z axes along the scene directions `ex`, `ey`, `ez`.
		const place3d = (
			part: Shot,
			at: number[],
			ex: number[],
			ey: number[],
			ez: number[],
			bright = 1,
			// Moves the shape within its own space first: a rotation (row-major 3×3) and offset.
			within?: { rot: number[]; pos: number[] }
		) => {
			const inner = (q: number[], move: boolean) =>
				within
					? [0, 1, 2].map(
							(r) =>
								within.rot[r * 3] * q[0] +
								within.rot[r * 3 + 1] * q[1] +
								within.rot[r * 3 + 2] * q[2] +
								(move ? within.pos[r] : 0)
						)
					: q;
			const put = (list: number[], solid: boolean) => {
				for (let v = 0; v < list.length; v += STRIDE) {
					const [x, y, z, u, w, layer, nx, ny, nz] = list.slice(v, v + 9);
					const along = (q: number[]) =>
						[0, 1, 2].map((k) => ex[k] * q[0] + ey[k] * q[1] + ez[k] * q[2]);
					const normal = solid ? along(inner([nx, ny, nz], false)) : [0, 0, bright];
					const into = solid ? solidCount++ : effectCount++;
					const p = along(inner([x, y, z], true)).map((q, k) => q + at[k]);
					effects.set([...p, ...normal, u, w, layer], into * 9);
				}
			};
			put(part.solid, true);
			put(part.glow, false);
		};
		const up = [0, 1, 0];
		const ramp = (x: number, from: number, to: number) =>
			ease(Math.min(1, Math.max(0, (x - from) / (to - from))));
		const ease = (f: number) => f * f * (3 - 2 * f);
		runners.forEach((runner, index) => {
			const { armor } = runner;
			const run = armor.moves.run;
			const rate = groundSpeed / (armor.stride || groundSpeed);
			const t = run ? ((seconds * rate) / run.duration + runner.phase) % 1 : 0;
			const state = shots[index];
			if (still || !armor.fire) state.next = Infinity;
			else if (isNaN(state.next) || seconds < state.at)
				[state.at, state.next] = [-Infinity, seconds + between(FIRST)];
			if (seconds >= state.next) {
				[state.at, state.next] = [seconds, seconds + between(GAP)];
				const events = runner.events.filter((e) => e !== 'jump' || armor.jet);
				state.kind = events[Math.floor(Math.random() * events.length)] ?? 'shoot';
			}
			const since = seconds - state.at;
			const { kind } = state;
			// The time into the aim-and-fire, if this event fires.
			const age = kind === 'shoot' ? since : kind === 'jump' ? since - JUMP_AIM : Infinity;
			let lift = 0;
			let jetting = 0;
			let falling = 0;
			let strafe = 0;
			let sideways = 0;
			if (kind === 'jump' && since < JUMP_SECONDS) {
				lift =
					since < JUMP_RISE
						? JUMP_HEIGHT * ease(since / JUMP_RISE)
						: since < JUMP_FALL
							? JUMP_HEIGHT
							: since < JUMP_BRAKE
								? JUMP_HEIGHT -
									(JUMP_HEIGHT - BRAKE_HEIGHT) *
										((since - JUMP_FALL) / (JUMP_BRAKE - JUMP_FALL)) ** 2
								: BRAKE_HEIGHT * (1 - ease((since - JUMP_BRAKE) / (JUMP_SECONDS - JUMP_BRAKE)));
				jetting = Math.max(
					ramp(since, 0, 0.15) * (1 - ramp(since, JUMP_RISE - 0.05, JUMP_RISE + 0.1)),
					ramp(since, JUMP_BRAKE - 0.15, JUMP_BRAKE) *
						(1 - ramp(since, JUMP_SECONDS - 0.15, JUMP_SECONDS))
				);
				falling =
					ramp(since, JUMP_RISE, JUMP_RISE + 0.15) *
					(1 - ramp(since, JUMP_BRAKE - 0.15, JUMP_BRAKE));
			}
			const deathAt = kind === 'die' ? 0 : kind === 'blast' ? blastAt : NaN;
			const dead = since - deathAt;
			const dying = dead >= 0 && dead < RESPAWN_AT ? ramp(dead, 0, 0.15) : 0;
			const gone = dead >= GONE_AT && dead < RESPAWN_AT;
			const death = armor.moves[kind === 'blast' ? 'die blown back' : 'die head'];
			// Someone else's mortar round going off nearby, and how long ago.
			const blasted = shots.findIndex((other, i) => i !== index && other.kind === 'blast');
			const heard = blasted < 0 ? NaN : seconds - shots[blasted].at - blastAt;
			const flinch = heard >= 0 ? FLINCH * (ramp(heard, 0, 0.08) - ramp(heard, 0.25, 0.7)) : 0;
			if (kind === 'dodge') {
				strafe = DODGE * (ramp(since, 0.15, 0.6) - ramp(since, 1.1, 1.8));
				sideways = ramp(since, 0.1, 0.25) * (1 - ramp(since, 0.55, 0.75));
			}
			const aim =
				age < AIM_SECONDS
					? ease(age / AIM_SECONDS)
					: age < HOLD_UNTIL
						? 1
						: age < LOWER_AT
							? 1 - ease((age - HOLD_UNTIL) / (LOWER_AT - HOLD_UNTIL))
							: 0;
			const loop = (move: Move | undefined, speed = 1) =>
				move ? ((seconds * speed) / move.duration) % 1 : 0;
			const nodes = pose(
				armor,
				[
					[run, t, 1 - dying],
					[death, Math.min(Math.max(dead, 0) / (death?.duration ?? 1), 0.999), dying],
					[armor.moves['die back'], 0.06, flinch],
					// Played backwards, the strafe left move steps to the right, as in the game.
					[armor.moves['side left'], 1 - loop(armor.moves['side left'], rate), sideways],
					[armor.moves.jet, loop(armor.moves.jet), jetting],
					[armor.moves.fall, loop(armor.moves.fall), falling]
				],
				aim
			);
			const ahead = [s, 0, -c];
			// Once dead it stops running, so the ground carries it back.
			const slid = dying > 0 ? groundSpeed * dead : 0;
			const ox = runner.at[0] + c * strafe - ahead[0] * slid;
			const oy = runner.at[1] + lift;
			const oz = runner.at[2] + s * strafe - ahead[2] * slid;
			if (kind === 'blast' && since < blastAt + BLAST_SECONDS) {
				// The round lies on the ground, so it comes at the runner at the ground's speed.
				const near = SHELL_AHEAD - groundSpeed * since;
				const at = [
					runner.at[0] + ahead[0] * near + c * SHELL_ASIDE,
					0.12,
					runner.at[2] + ahead[2] * near + s * SHELL_ASIDE
				];
				if (since < blastAt) {
					place3d(model.mortar, at, [c, 0, s], ahead, up);
					const frame = Math.floor((since / SMOKE_SECONDS) * model.smoke.length);
					billboard(
						[at[0], SMOKE_SIZE * 0.4, at[2]],
						SMOKE_SIZE,
						model.smoke[frame % model.smoke.length] ?? 0,
						1.2
					);
				} else {
					const age = (since - blastAt) / BLAST_SECONDS;
					const frame =
						model.blast[Math.min(model.blast.length - 1, Math.floor(age * model.blast.length))];
					const centre = [at[0], BLAST_SIZE * 0.35, at[2]];
					billboard(centre, BLAST_SIZE, frame ?? 0, 1.6);
					lamps.push(...centre, BLAST_LIGHT.radius);
					colors.push(...BLAST_LIGHT.color.map((x) => x * (1 - age)));
				}
			}
			// Where a shot comes from, along the ground, when the shield takes it.
			const incoming = [ahead[0] * 0.9 + c * 0.35, 0, ahead[2] * 0.9 + s * 0.35];
			if (kind === 'ricochet' && since < RICOCHET_SECONDS) {
				const frame = Math.floor((since / RICOCHET_SECONDS) * model.ricochet.length);
				const at = [ox + incoming[0] * 0.25, oy + RICOCHET_HEAD, oz + incoming[2] * 0.25];
				billboard(at, RICOCHET_SIZE, model.ricochet[frame] ?? 0, 1.5);
				lamps.push(...at, 1);
				colors.push(1, 1, 1);
			}
			const struck = kind === 'ricochet' ? since - RICOCHET_SHIELD : heard;
			if (struck >= 0 && struck < SHIELD_SECONDS) {
				const other = runners[blasted];
				const from =
					kind === 'ricochet' || !other
						? incoming
						: [
								other.at[0] + ahead[0] * -SHELL_PAST + c * SHELL_ASIDE - ox,
								0,
								other.at[2] + ahead[2] * -SHELL_PAST + s * SHELL_ASIDE - oz
							];
				const length = Math.hypot(from[0], from[2]) || 1;
				const towards = [from[0] / length, 0, from[2] / length];
				const frame = shieldFrames[Math.floor((struck / SHIELD_SECONDS) * shieldFrames.length)];
				if (frame)
					place3d(
						frame,
						[ox + towards[0] * 0.5, oy + 1.2, oz + towards[2] * 0.5],
						cross(up, towards),
						towards,
						up,
						0.6 * (1 - struck / SHIELD_SECONDS)
					);
			}
			if (kind === 'die' && since < LASER_SECONDS) {
				const head = [ox, oy + HEAD, oz];
				const towards = [ahead[0] * 0.9 + c * 0.35, 0.12, ahead[2] * 0.9 + s * 0.35];
				const length = Math.hypot(...towards);
				const from = head.map((x, k) => x + (towards[k] / length) * LASER_FROM);
				const fade = Math.pow(1 - since / LASER_SECONDS, 1.5);
				streak(head, from, LASER_WIDTH, fade * BEAM_GLOW, 0, {
					layer: model.laser,
					repeat: LASER_FROM / LASER_PULSE,
					shift: since * 4
				});
				lamps.push(...head, LASER_LIGHT.radius);
				colors.push(...LASER_LIGHT.color.map((x) => x * fade));
			}
			// A point in a node's space, in the scene.
			const place = (node: number, [x, y, z]: number[]) => {
				const { r, p } = nodes[node];
				const wx = r[0] * x + r[1] * y + r[2] * z + p[0];
				const wy = r[3] * x + r[4] * y + r[5] * z + p[1];
				const wz = r[6] * x + r[7] * y + r[8] * z + p[2];
				return [c * wx + s * wy + ox, wz + oy, s * wx - c * wy + oz];
			};
			const shot = age - FIRE_AT;
			const fire = armor.fire;
			if (fire && shot >= 0 && shot < 0.05) {
				// The round leaves along the gun as it fires.
				state.from = place(fire.node, fire.muzzle);
				const tip = place(fire.node, [fire.muzzle[0], fire.muzzle[1] + 1, fire.muzzle[2]]);
				state.dir = tip.map((x, k) => x - state.from[k]);
			}
			const fade = (span: number) => Math.pow(1 - shot / span, 1.5);
			if (fire?.weapon === 'rail' && shot >= 0 && shot < BEAM_SECONDS) {
				const { node, muzzle, spark } = fire;
				const from = place(node, muzzle);
				const tip = place(node, [muzzle[0], muzzle[1] + 1, muzzle[2]]);
				const to = from.map((x, k) => x + (tip[k] - x) * BEAM_LENGTH);
				streak(from, to, BEAM_WIDTH, fade(BEAM_SECONDS) * BEAM_GLOW);
				if (shot < RAIL_LIGHT.seconds) {
					lamps.push(...from, RAIL_LIGHT.radius);
					colors.push(...RAIL_LIGHT.color.map((x) => x * fade(RAIL_LIGHT.seconds)));
				}
				if (spark && shot < SPARK_SECONDS) {
					const at = place(node, spark);
					const toEye = eye.map((x, k) => x - at[k]);
					const tl = Math.hypot(...toEye);
					const [ex, ey, ez] = toEye.map((x) => x / tl);
					const across = [ez, 0, -ex].map((x) => x / (Math.hypot(ez, ex) || 1));
					const up = [
						ey * across[2] - ez * across[1],
						ez * across[0] - ex * across[2],
						ex * across[1] - ey * across[0]
					];
					const h = SPARK_SIZE / 2;
					quad(
						[
							[-1, -1],
							[1, -1],
							[1, 1],
							[-1, 1]
						].map(([a, b]) => at.map((x, k) => x + (across[k] * a + up[k] * b) * h)),
						SPARK,
						fade(SPARK_SECONDS) * 1.4
					);
				}
			}
			if (fire?.weapon === 'disc' && shot >= 0) {
				// It keeps half the runner's speed, so it pulls away from them a little slower.
				const flown = (DISC_SPEED - groundSpeed / 2) * shot + (DISC_ACCELERATION / 2) * shot * shot;
				if (flown < DISC_RANGE) {
					const at = state.from.map((x, k) => x + state.dir[k] * flown);
					const tail = state.from.map((x, k) => x + state.dir[k] * Math.max(0, flown - DISC_TRAIL));
					const spin = shot * DISC_SPIN;
					const [sc, ss] = [Math.cos(spin), Math.sin(spin)];
					place3d(model.disc, at, [sc, 0, -ss], [-ss, 0, -sc], up);
					streak(at, tail, DISC_TRAIL_WIDTH, BEAM_GLOW, 1);
					lamps.push(...at, DISC_LIGHT.radius);
					colors.push(...DISC_LIGHT.color);
				}
			}
			if (armor.jet && jetting > 0.2) {
				// The flame points down its +z, out of the bottom of the pack.
				const down = [0, -1, 0];
				const flicker = jetting * (0.85 + 0.3 * Math.random());
				place3d(
					model.flame,
					place(armor.jet.node, armor.jet.at),
					cross(ahead, down),
					ahead,
					down,
					flicker
				);
			}
			if (kind === 'dodge' && since < ROCKET_SECONDS) {
				// It flies at the chest of where the armor was when it came, from ahead and to its right.
				const closing = ROCKET_SPEED + groundSpeed;
				const right = [c, 0, s];
				const from = ahead.map(
					(x, k) => x * Math.cos(ROCKET_ANGLE) + right[k] * Math.sin(ROCKET_ANGLE)
				);
				const back = from.map((x) => -x);
				const at = [
					runner.at[0] + from[0] * closing * (ROCKET_PASS - since),
					runner.at[1] + CHEST,
					runner.at[2] + from[2] * closing * (ROCKET_PASS - since)
				];
				place3d(model.rocket, at, cross(back, up), back, up);
				lamps.push(...at, ROCKET_LIGHT.radius);
				colors.push(...ROCKET_LIGHT.color);
			}
			for (let i = 0; i < runner.count; i++) {
				const v = i * STRIDE;
				const { r, p } = nodes[armor.vertices[v + 9]];
				const [x, y, z] = gone ? [0, 0, 0] : armor.vertices.slice(v, v + 3);
				const [nx, ny, nz] = armor.vertices.slice(v + 6, v + 9);
				const wx = r[0] * x + r[1] * y + r[2] * z + p[0];
				const wy = r[3] * x + r[4] * y + r[5] * z + p[1];
				const wz = r[6] * x + r[7] * y + r[8] * z + p[2];
				const mx = r[0] * nx + r[1] * ny + r[2] * nz;
				const my = r[3] * nx + r[4] * ny + r[5] * nz;
				const mz = r[6] * nx + r[7] * ny + r[8] * nz;
				// Game x, y, z become x, z, -y, turned to the heading and moved into place.
				posed.set(
					[
						c * wx + s * wy + ox,
						wz + oy,
						s * wx - c * wy + oz,
						c * mx + s * my,
						mz,
						s * mx - c * my
					],
					(first + i) * 9
				);
			}
			first += runner.count;
		});
		if (still) flyby.next = Infinity;
		else if (isNaN(flyby.next) || seconds < flyby.at)
			[flyby.at, flyby.next] = [-Infinity, seconds + between(SCOUT_FIRST)];
		if (seconds >= flyby.next) [flyby.at, flyby.next] = [seconds, seconds + between(SCOUT_GAP)];
		const flown = seconds - flyby.at;
		if (flown < SCOUT_SECONDS) {
			const right = [c, 0, s];
			const ahead = [s, 0, -c];
			const at = (u: number) => {
				const past = Math.max(0, u - SCOUT_PASS);
				const turn = Math.min(Math.PI / 2, SCOUT_TURN * past);
				const radius = SCOUT_SPEED / SCOUT_TURN;
				const straight = Math.max(0, past - Math.PI / 2 / SCOUT_TURN) * SCOUT_SPEED;
				const along =
					-SCOUT_VEER + (u < SCOUT_PASS ? SCOUT_SPEED * (u - SCOUT_PASS) : radius * Math.sin(turn));
				const aside = 0.6 + radius * (1 - Math.cos(turn)) + straight;
				const height = SCOUT_HEIGHT + 1 - Math.min(u, SCOUT_PASS) / SCOUT_PASS + 0.4 * past * past;
				return [0, 1, 2].map((k) => ahead[k] * along + right[k] * aside + up[k] * height);
			};
			const here = at(flown);
			const next = at(flown + 0.01);
			const ey = next.map((x, k) => x - here[k]);
			const el = Math.hypot(...ey);
			const forward = ey.map((x) => x / el);
			const lift = up.map((x, k) => x - forward[k] * forward[1]);
			const ll = Math.hypot(...lift);
			const ez0 = lift.map((x) => x / ll);
			const ex0 = cross(forward, ez0);
			// It banks its right wing down into the turn.
			const bank = SCOUT_BANK * ramp(flown, SCOUT_PASS - 0.5, SCOUT_PASS + 0.5);
			const [bc, bs] = [Math.cos(bank), Math.sin(bank)];
			place3d(
				model.scout,
				here,
				ex0.map((x, k) => x * bc - ez0[k] * bs),
				forward,
				ez0.map((x, k) => x * bc + ex0[k] * bs)
			);
		}
		if (still) transport.next = Infinity;
		else if (isNaN(transport.next) || seconds < transport.at)
			[transport.at, transport.next] = [-Infinity, seconds + between(TRANSPORT_FIRST)];
		if (seconds >= transport.next) {
			[transport.at, transport.next] = [seconds, seconds + between(TRANSPORT_GAP)];
			// Of the two sides, take the one whose path, a little behind the team, is nearer straight
			// ahead of the camera.
			const look = eye.map((x, k) => [0, LOOK_HEIGHT, 0][k] - x);
			const facing = (side: number) => {
				const p = [0, 1, 2].map(
					(k) => -10 * ahead[k] + TRANSPORT_ASIDE * side * right[k] + TRANSPORT_HEIGHT * up[k]
				);
				const d = p.map((x, k) => x - eye[k]);
				return (d[0] * look[0] + d[1] * look[1] + d[2] * look[2]) / Math.hypot(...d);
			};
			transport.side = facing(1) >= facing(-1) ? 1 : -1;
			transport.riders = model.seats.map(() => ({
				kind: Math.floor(Math.random() * model.passengers.length),
				facing: Math.random() * Math.PI * 2,
				phase: Math.random() * Math.PI * 2
			}));
		}
		const along = -TRANSPORT_FROM + TRANSPORT_SPEED * (seconds - transport.at);
		if (along < TRANSPORT_TO) {
			const aside = TRANSPORT_ASIDE * transport.side;
			const at = [0, 1, 2].map(
				(k) => ahead[k] * along + right[k] * aside + up[k] * TRANSPORT_HEIGHT
			);
			const across = cross(ahead, up);
			place3d(model.transport, at, across, ahead, up);
			transport.riders.forEach((rider, i) => {
				const seat = model.seats[i];
				const passenger = model.passengers[rider.kind];
				if (!seat || !passenger) return;
				const turn = rider.facing + GLANCE * Math.sin(seconds * 0.6 + rider.phase);
				const [tc, ts] = [Math.cos(turn), Math.sin(turn)];
				const facing = [tc, -ts, 0, ts, tc, 0, 0, 0, 1];
				const rot = [0, 1, 2].flatMap((r) =>
					[0, 1, 2].map((col) =>
						[0, 1, 2].reduce((sum, k) => sum + seat.rot[r * 3 + k] * facing[k * 3 + col], 0)
					)
				);
				place3d(passenger, at, across, ahead, up, 1, { rot, pos: seat.pos });
			});
		}
		while (lamps.length < 8) {
			lamps.push(0, 0, 0, 1);
			colors.push(0, 0, 0);
		}
		gl.uniform4fv(lampAt, lamps.slice(0, 8));
		gl.uniform3fv(lampColor, colors.slice(0, 6));
		for (const [i, cycle] of animated) posed[i * 9 + 8] = cycle[step % cycle.length];
		gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
		gl.bufferSubData(gl.ARRAY_BUFFER, 0, posed);

		const proj = perspective(0.6, w / Math.max(h, 1), 0.1, 90);
		// Shifting the lens moves the team across the canvas without turning the camera.
		proj[8] = -2 * shift();
		const view = lookAt(eye, [0, LOOK_HEIGHT, 0]);
		const vp = new Float32Array(16);
		for (let col = 0; col < 4; col++)
			for (let row = 0; row < 4; row++)
				for (let k = 0; k < 4; k++) vp[col * 4 + row] += proj[k * 4 + row] * view[col * 4 + k];
		gl.uniformMatrix4fv(viewProj, false, vp);

		gl.clearColor(0, 0, 0, 0);
		gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
		gl.bindVertexArray(vao);
		gl.uniform1f(glow, 0);
		gl.drawArrays(gl.TRIANGLES, 0, count);
		{
			gl.bindVertexArray(effectsVao);
			gl.bindBuffer(gl.ARRAY_BUFFER, effectsBuffer);
			gl.bufferSubData(gl.ARRAY_BUFFER, 0, effects, 0, effectCount * 9);
			if (solidCount) gl.drawArrays(gl.TRIANGLES, 0, solidCount);
			gl.enable(gl.BLEND);
			gl.blendFunc(gl.ONE, gl.ONE);
			gl.depthMask(false);
			gl.disable(gl.CULL_FACE);
			gl.uniform1f(glow, 1);
			gl.drawArrays(gl.TRIANGLES, solidRoom, effectCount - solidRoom);
			gl.disable(gl.BLEND);
			gl.depthMask(true);
			gl.enable(gl.CULL_FACE);
			gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
		}
		if (visible && (!still || dragX !== null)) frame = requestAnimationFrame(draw);
	}
	frame = requestAnimationFrame(draw);

	return () => {
		cancelAnimationFrame(frame);
		observer.disconnect();
		canvas.removeEventListener('pointerdown', grab);
		canvas.removeEventListener('pointermove', drag);
		canvas.removeEventListener('pointerup', release);
		canvas.removeEventListener('pointercancel', release);
		gl.deleteBuffer(buffer);
		gl.deleteBuffer(effectsBuffer);
		gl.deleteVertexArray(effectsVao);
		gl.deleteTexture(texture);
		gl.deleteVertexArray(vao);
		gl.deleteProgram(program);
	};
}
