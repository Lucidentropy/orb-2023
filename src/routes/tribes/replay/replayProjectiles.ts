type Vec3 = [number, number, number];
export type RecordedDisc = [number, number, number, number, number, number, number, number?];
export type RecordedExplosion = [number, number, number, number];
export type ReplayJet = { origin: Vec3; direction: Vec3; strength: number };
export type BlastAsset = {
	durationMs: number;
	frames: number;
	vertices: number[];
	atlas: ImageData;
};

// DiscShell totalTime in baseProjData.cs. Paired impacts give a tighter bound.
const DISC_LIFETIME_MS = 6500;
const TRAIL_MS = 170;

const vertex = `#version 300 es
uniform mat4 viewProj;
uniform vec3 center, axisX, axisY;
out vec2 uv;
void main() {
	uv = vec2((gl_VertexID & 1) == 0 ? -1.0 : 1.0, gl_VertexID < 2 ? -1.0 : 1.0);
	gl_Position = viewProj * vec4(center + axisX * uv.x + axisY * uv.y, 1.0);
}`;

const fragment = `#version 300 es
precision mediump float;
uniform int effect;
uniform float intensity;
in vec2 uv;
out vec4 color;
void main() {
	float r = length(uv);
	if (effect == 0) {
		float glow = 1.0 - smoothstep(0.16, 1.0, r);
		float rim = smoothstep(0.25, 0.35, r) * (1.0 - smoothstep(0.53, 0.66, r));
		color = vec4(mix(vec3(0.43, 0.64, 1.0), vec3(0.88, 0.96, 1.0), rim), max(rim, glow * 0.76));
	} else if (effect == 1) {
		float along = (uv.x + 1.0) * 0.5;
		float edge = 1.0 - smoothstep(0.0, mix(0.08, 1.0, along), abs(uv.y));
		color = vec4(0.48, 0.73, 1.0, edge * along * along * 0.85);
	} else {
		float along = (uv.x + 1.0) * 0.5;
		float width = mix(0.23, 0.85, along) * (1.0 - smoothstep(0.58, 1.0, along));
		float edge = 1.0 - smoothstep(0.0, max(width, 0.01), abs(uv.y));
		float core = (1.0 - smoothstep(0.0, 0.28, along)) * edge;
		vec3 flame = mix(vec3(0.22, 0.51, 1.0), vec3(0.88, 0.98, 1.0), core);
		color = vec4(flame, intensity * edge * (1.0 - along));
	}
}`;

const blastVertex = `#version 300 es
layout(location = 0) in vec3 position;
layout(location = 1) in vec2 texcoord;
uniform mat4 viewProj;
uniform vec3 center, right, up, forward;
out vec2 uv;
void main() {
	uv = texcoord;
	vec3 world = center + right * position.x + forward * position.y + up * position.z;
	gl_Position = viewProj * vec4(world, 1.0);
}`;

const blastFragment = `#version 300 es
precision mediump float;
uniform sampler2D atlas;
uniform float frame, frameCount;
in vec2 uv;
out vec4 color;
void main() {
	vec2 texel = vec2(frame * 64.0, 0.0) + 0.5 + clamp(uv, 0.0, 1.0) * 63.0;
	color = texture(atlas, texel / vec2(frameCount * 64.0, 64.0));
}`;

type Disc = { time: number; origin: Vec3; velocity: Vec3; duration: number };
const scenePoint = (x: number, y: number, z: number): Vec3 => [x, z, -y];
const scale = (v: number[], factor: number): Vec3 => [v[0] * factor, v[1] * factor, v[2] * factor];
type PixelScale = (point: Vec3) => number;

function viewFacingSide(
	direction: Vec3,
	point: Vec3,
	eye: number[],
	right: number[],
	radius: number
) {
	const [x, y, z] = direction;
	const [dx, dy, dz] = eye.map((v, k) => v - point[k]);
	const side = [y * dz - z * dy, z * dx - x * dz, x * dy - y * dx];
	const norm = Math.hypot(...side);
	return norm > 0.0001 ? scale(side, radius / norm) : scale(right, radius);
}
const pointAt = (disc: Disc, elapsed: number): Vec3 => [
	disc.origin[0] + disc.velocity[0] * elapsed,
	disc.origin[1] + disc.velocity[1] * elapsed,
	disc.origin[2] + disc.velocity[2] * elapsed
];

function terrainStop(disc: Disc, ground: (x: number, y: number) => number) {
	const aboveGround = (elapsed: number) => {
		const [x, height, z] = pointAt(disc, elapsed);
		return height > ground(x, -z);
	};
	// About two meters per step at typical disc speed, below a Broadside terrain square.
	for (let at = 32; at <= DISC_LIFETIME_MS; at += 32) {
		if (aboveGround(at)) continue;
		let lo = at - 32;
		let hi = at;
		while (hi - lo > 1) {
			const mid = (lo + hi) / 2;
			if (aboveGround(mid)) lo = mid;
			else hi = mid;
		}
		return hi;
	}
	return DISC_LIFETIME_MS;
}

function firstAfter<T>(entries: T[], time: number, timestamp: (entry: T) => number) {
	let lo = 0;
	let hi = entries.length;
	while (lo < hi) {
		const mid = (lo + hi) >> 1;
		if (timestamp(entries[mid]) < time) lo = mid + 1;
		else hi = mid;
	}
	return lo;
}

type MakeProgram = (gl: WebGL2RenderingContext, vertex: string, fragment: string) => WebGLProgram;

export function createBlastDraw(
	gl: WebGL2RenderingContext,
	makeProgram: MakeProgram,
	explosions: RecordedExplosion[],
	asset: BlastAsset
) {
	const program = makeProgram(gl, blastVertex, blastFragment);
	const vao = gl.createVertexArray();
	gl.bindVertexArray(vao);
	gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
	gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(asset.vertices), gl.STATIC_DRAW);
	gl.enableVertexAttribArray(0);
	gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 20, 0);
	gl.enableVertexAttribArray(1);
	gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 20, 12);
	gl.bindVertexArray(null);

	const texture = gl.createTexture();
	gl.activeTexture(gl.TEXTURE5);
	gl.bindTexture(gl.TEXTURE_2D, texture);
	gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, asset.atlas);
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
	const uniform = (name: string) => gl.getUniformLocation(program, name);
	const viewProj = uniform('viewProj');
	const center = uniform('center');
	const spinRight = uniform('right');
	const spinUp = uniform('up');
	const viewForward = uniform('forward');
	const atlas = uniform('atlas');
	const frame = uniform('frame');
	const frameCount = uniform('frameCount');

	return (
		time: number,
		matrix: Float32Array,
		right: number[],
		up: number[],
		forward: number[],
		metersPerPixel: PixelScale
	) => {
		gl.useProgram(program);
		gl.bindVertexArray(vao);
		gl.activeTexture(gl.TEXTURE5);
		gl.bindTexture(gl.TEXTURE_2D, texture);
		gl.uniformMatrix4fv(viewProj, false, matrix);
		gl.uniform3fv(viewForward, forward);
		gl.uniform1i(atlas, 5);
		gl.uniform1f(frameCount, asset.frames);
		for (
			let i = firstAfter(explosions, time - asset.durationMs, (blast) => blast[0]);
			i < explosions.length;
			i++
		) {
			const [at, x, y, z] = explosions[i];
			if (at > time) break;
			const age = (time - at) / asset.durationMs;
			// rocketExp spins each instance once. Use the event index for the same spin after seeking.
			const angle = i * 2.399963;
			const c = Math.cos(angle);
			const s = Math.sin(angle);
			const pos = scenePoint(x, y, z);
			// Preserve the mesh and its depth testing, with a minimum projected size at a distance.
			const size = Math.max(1, 2.4 * metersPerPixel(pos));
			gl.uniform3fv(center, pos);
			gl.uniform3fv(
				spinRight,
				right.map((v, k) => size * (v * c + up[k] * s))
			);
			gl.uniform3fv(
				spinUp,
				up.map((v, k) => size * (v * c - right[k] * s))
			);
			gl.uniform1f(frame, Math.min(asset.frames - 1, Math.floor(age * asset.frames)));
			gl.drawArrays(gl.TRIANGLES, 0, asset.vertices.length / 5);
		}
	};
}

export function createProjectileRenderer(
	gl: WebGL2RenderingContext,
	makeProgram: MakeProgram,
	spawns: RecordedDisc[],
	explosions: RecordedExplosion[],
	ground: (x: number, y: number) => number,
	blastAsset: BlastAsset | null,
	hasPlayers: boolean,
	discModels: boolean,
	grenades: RecordedExplosion[] = [],
	grenadeAsset: BlastAsset | null = null,
	otherBlasts: { events: RecordedExplosion[]; asset: BlastAsset | null }[] = []
) {
	if (!spawns.length && !explosions.length && !hasPlayers) return null;
	const drawOthers = otherBlasts.flatMap(({ events, asset }) =>
		asset && events.length ? [createBlastDraw(gl, makeProgram, events, asset)] : []
	);
	const discs = spawns.map(([time, x, y, z, vx, vy, vz, impactMs]) => {
		const disc: Disc = {
			time,
			origin: scenePoint(x, y, z),
			velocity: scale(scenePoint(vx, vy, vz), 0.001),
			duration: DISC_LIFETIME_MS
		};
		disc.duration = impactMs ?? terrainStop(disc, ground);
		return disc;
	});
	const program = makeProgram(gl, vertex, fragment);
	const vao = gl.createVertexArray();
	const uniform = (name: string) => gl.getUniformLocation(program, name);
	const viewProj = uniform('viewProj');
	const center = uniform('center');
	const axisX = uniform('axisX');
	const axisY = uniform('axisY');
	const effect = uniform('effect');
	const intensity = uniform('intensity');
	const drawBlast =
		blastAsset && explosions.length
			? createBlastDraw(gl, makeProgram, explosions, blastAsset)
			: null;
	const drawGrenades =
		grenadeAsset && grenades.length
			? createBlastDraw(gl, makeProgram, grenades, grenadeAsset)
			: null;
	const drawQuad = (p: Vec3, x: Vec3, y: Vec3, kind: number, alpha = 1) => {
		gl.uniform3fv(center, p);
		gl.uniform3fv(axisX, x);
		gl.uniform3fv(axisY, y);
		gl.uniform1i(effect, kind);
		gl.uniform1f(intensity, alpha);
		gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
	};

	function draw(
		time: number,
		matrix: Float32Array,
		eye: number[],
		right: number[],
		up: number[],
		forward: number[],
		projectedWidth: number,
		jets: ReplayJet[]
	) {
		const metersPerPixel = (point: Vec3) => {
			const depth = forward.reduce((sum, dir, k) => sum + dir * (point[k] - eye[k]), 0);
			return (2 * Math.max(0, depth)) / projectedWidth;
		};
		gl.useProgram(program);
		gl.uniformMatrix4fv(viewProj, false, matrix);
		gl.bindVertexArray(vao);
		gl.enable(gl.BLEND);
		gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
		gl.depthMask(false);
		for (let i = firstAfter(discs, time - DISC_LIFETIME_MS, (d) => d.time); i < discs.length; i++) {
			const disc = discs[i];
			const elapsed = time - disc.time;
			if (elapsed < 0) break;
			if (elapsed >= disc.duration || discModels) continue;
			const head = pointAt(disc, elapsed);
			const halfTrail = Math.min(elapsed, TRAIL_MS) / 2;
			const mid = pointAt(disc, elapsed - halfTrail);
			const pixel = metersPerPixel(head);
			drawQuad(
				mid,
				scale(disc.velocity, halfTrail),
				viewFacingSide(disc.velocity, mid, eye, right, Math.max(0.16, 1.5 * pixel)),
				1
			);
			drawQuad(
				head,
				scale(right, Math.max(0.55, 5 * pixel)),
				scale(up, Math.max(0.25, 3 * pixel)),
				0
			);
		}
		jets.forEach(({ origin, direction, strength }, i) => {
			const flicker = 1 + 0.13 * Math.sin(time * 0.115 + i * 4);
			const half = (0.225 + 0.275 * strength) * flicker;
			const center: Vec3 = [
				origin[0] + direction[0] * half,
				origin[1] + direction[1] * half,
				origin[2] + direction[2] * half
			];
			const side = viewFacingSide(direction, center, eye, right, 0.26 + strength * 0.09);
			drawQuad(center, scale(direction, half), side, 2, strength);
		});
		drawBlast?.(time, matrix, right, up, forward, metersPerPixel);
		drawGrenades?.(time, matrix, right, up, forward, metersPerPixel);
		for (const drawBlasts of drawOthers)
			drawBlasts(time, matrix, right, up, forward, metersPerPixel);
		gl.depthMask(true);
		gl.disable(gl.BLEND);
	}
	return { draw, flights: discs };
}
