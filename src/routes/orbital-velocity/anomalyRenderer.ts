import type { Anomaly, AnomalyId } from '$lib/types/orbitalVelocity';
import { compileInBackground } from './compileProgram';
import { finishGpu, startGpu } from './gpuMeter';
import { isCalm } from './graphics';
import type { Stage } from './stage';

const VERTEX = `#version 300 es
/** Its middle, then half its size, where the output goes from -1 to 1. */
uniform vec4 uPlace;
out vec2 vAt;
void main() {
	vAt = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.0 - 1.0;
	gl_Position = vec4(uPlace.xy + vAt * uPlace.zw, 0.0, 1.0);
}`;

const HEAD = `#version 300 es
precision highp float;
in vec2 vAt;
uniform sampler2D uBehind;
uniform vec2 uView;
/** Pixels of the view in half of the picture. */
uniform float uUnit;
/** 0 as it starts, 1 once it's gone. */
uniform float uAge;
uniform float uAngle;
uniform float uStrength;
out vec4 color;

/** What's behind the picture, this far off in halves of it. */
vec3 behind(vec2 off) {
	return texture(uBehind, (gl_FragCoord.xy + off * uUnit) / uView).rgb;
}
`;

/** A crease that crosses the picture. What's near it on one side is mirrored from the other. */
const FOLD = `${HEAD}
void main() {
	vec2 across = vec2(cos(uAngle), sin(uAngle));
	float shown = sin(uAge * 3.14159) * (1.0 - smoothstep(0.55, 1.0, length(vAt)));
	float off = dot(vAt, across) - mix(-0.6, 0.6, uAge);
	float band = 1.0 - smoothstep(0.1, 0.3, abs(off));
	if (shown * band <= 0.002) discard;
	vec3 seen = behind(-across * 2.0 * off * band * shown * uStrength);
	float crease = exp(-abs(off) * 140.0);
	float shade = 1.0 - 0.35 * band * shown * smoothstep(0.0, 0.08, off);
	color = vec4(seen * shade + vec3(0.35, 0.6, 0.9) * crease * shown * 0.6, 1.0);
}`;

/** Something heavy that can't be seen. Whatever is right behind it is drawn out into a ring. */
const LENS = `${HEAD}
void main() {
	vec2 way = vec2(cos(uAngle), sin(uAngle));
	vec2 at = vAt - way * mix(-0.6, 0.6, uAge);
	float r = length(at);
	float shown = smoothstep(0.0, 0.18, uAge) * (1.0 - smoothstep(0.82, 1.0, uAge));
	float near = (1.0 - smoothstep(0.22, 0.4, r)) * (1.0 - smoothstep(0.8, 1.0, length(vAt)));
	if (shown * near <= 0.002) discard;
	const float RING = 0.14;
	vec2 pull = at * RING * RING / (r * r + 0.0012);
	vec3 seen = behind(-pull * near * shown * uStrength);
	float ring = (r - RING) / 0.035;
	color = vec4(seen * (1.0 + 0.5 * exp(-ring * ring) * shown), 1.0);
}`;

/** Space wound up around a point, which overshoots as it lets go and sends out one ripple. */
const WHIRLPOOL = `${HEAD}
void main() {
	float r = length(vAt);
	if (r >= 1.0) discard;
	float wound = smoothstep(0.0, 0.6, uAge);
	float loose = max(uAge - 0.7, 0.0) / 0.3;
	wound *= loose > 0.0 ? exp(-loose * 9.0) * cos(loose * 22.0) : 1.0;
	float inner = max(1.0 - r / 0.75, 0.0);
	float turn = 7.0 * wound * inner * inner * uStrength;
	float c = cos(turn), s = sin(turn);
	vec2 from = mat2(c, s, -s, c) * vAt;
	from *= 1.0 + 0.5 * abs(wound) * inner * inner * uStrength;
	float front = (r - loose * 1.05) / 0.07;
	float ripple = loose > 0.0 ? exp(-front * front) * (1.0 - loose) : 0.0;
	vec2 out1 = vAt / max(r, 0.001);
	from -= out1 * ripple * 0.09 * uStrength;
	float arms = 0.5 + 0.5 * sin(atan(vAt.y, vAt.x) * 2.0 + turn * 1.6 + r * 9.0);
	vec3 seen = behind(from - vAt);
	seen *= 1.0 - 0.5 * abs(wound) * inner * inner;
	seen += vec3(0.1, 0.2, 0.36) * abs(wound) * inner * inner * arms * smoothstep(0.0, 0.15, r) * 0.6;
	color = vec4(seen + vec3(0.12, 0.24, 0.34) * ripple * 0.6, 1.0);
}`;

/** Each shard is the ground nearest to one of a scatter of points, and shows space from its own place. */
const SHATTER = `${HEAD}
vec2 chance(vec2 cell) {
	vec3 q = fract(vec3(cell.xyx) * vec3(0.1031, 0.1030, 0.0973) + uAngle);
	q += dot(q, q.yzx + 33.33);
	return fract((q.xx + q.yz) * q.zy);
}
const float CELLS = 5.5;
void main() {
	// Shards are longer the further they are from where it was struck.
	vec2 p = vAt * CELLS;
	vec2 cell = floor(p);
	vec2 mine = vec2(0.0), site = vec2(0.0);
	float best = 9.0;
	for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
		vec2 c = cell + vec2(x, y);
		vec2 to = c + 0.1 + 0.8 * chance(c) - p;
		if (dot(to, to) < best) {
			best = dot(to, to);
			site = to;
			mine = c;
		}
	}
	float edge = 9.0;
	for (int y = -2; y <= 2; y++) for (int x = -2; x <= 2; x++) {
		vec2 c = mine + vec2(x, y);
		vec2 to = c + 0.1 + 0.8 * chance(c) - p;
		if (dot(to - site, to - site) > 0.0001) edge = min(edge, dot((site + to) * 0.5, normalize(to - site)));
	}
	vec2 middle = (p + site) / CELLS;
	float far = length(middle);
	// It cracks from the middle out, and mends from the outside in.
	float cracked = smoothstep(far * 0.1, far * 0.1 + 0.02, uAge);
	float mended = smoothstep(0.88 - far * 0.2, 0.97 - far * 0.12, uAge);
	float broken = cracked * (1.0 - mended) * (1.0 - smoothstep(0.6, 0.92, far));
	if (broken <= 0.002) discard;
	vec2 own = chance(mine + 51.0) - 0.5;
	float drift = broken * (0.45 + 0.55 * smoothstep(0.0, 0.6, uAge)) * uStrength;
	float tilt = own.x * 0.9 * drift;
	vec2 local = vAt - middle;
	float c = cos(tilt), s = sin(tilt);
	vec2 from = middle + mat2(c, s, -s, c) * local * (1.0 + own.y * 0.5 * drift) + own.yx * 0.22 * drift;
	vec3 seen = behind(from - vAt);
	float width = 1.5 * CELLS / uUnit;
	float line = 1.0 - smoothstep(width * 0.5, width * 1.6, edge);
	float bevel = exp(-edge * 16.0) * (0.5 + 0.5 * dot(normalize(local + 0.0001), vec2(0.6, 0.8)));
	seen *= 1.0 + own.x * 0.7 * broken;
	seen += vec3(0.2, 0.32, 0.42) * (0.05 + 0.05 * own.y) * broken;
	color = vec4(seen + vec3(0.5, 0.72, 0.9) * (line * 0.5 + bevel * 0.16) * broken, 1.0);
}`;

/** The V behind something that's swimming along just out of sight, and the bulge it pushes ahead. */
const WAKE = `${HEAD}
float height(vec2 p) {
	vec2 way = vec2(cos(uAngle), sin(uAngle));
	vec2 off = p - way * mix(-0.85, 1.1, uAge);
	float back = -dot(off, way);
	float side = abs(dot(off, vec2(-way.y, way.x)));
	float bulge = exp(-(back * back * 90.0 + side * side * 260.0)) * 1.3;
	if (back <= 0.0) return bulge;
	float wide = 0.025 + back * 0.07;
	float arm = (side - back * 0.34) / wide;
	float calm = exp(-back * 1.3) * smoothstep(0.0, 0.08, back);
	float arms = exp(-arm * arm) * cos((back * 0.55 + side) * 62.0);
	float between = (1.0 - smoothstep(-1.5, 0.5, arm)) * cos(back * 48.0) * 0.3;
	return bulge + (arms + between) * calm;
}
void main() {
	float shown = smoothstep(0.0, 0.08, uAge) * (1.0 - smoothstep(0.88, 1.0, uAge))
		* (1.0 - smoothstep(0.65, 1.0, length(vAt)));
	if (shown <= 0.002) discard;
	// Flattened like anything lying in the plane of the system.
	vec2 p = vAt * vec2(1.0, 1.22);
	const float e = 0.004;
	float here = height(p);
	vec2 slope = vec2(height(p + vec2(e, 0.0)) - here, height(p + vec2(0.0, e)) - here) / e;
	if (dot(slope, slope) < 0.0004) discard;
	vec3 seen = behind(-slope * 0.0011 * shown * uStrength);
	float light = dot(slope, vec2(-0.5, 0.85)) * 0.011 * shown;
	seen *= 1.0 + clamp(light, -0.5, 0.8);
	color = vec4(seen + vec3(0.1, 0.22, 0.32) * (max(light, 0.0) * 1.5 + max(here, 0.0) * 0.3 * shown), 1.0);
}`;

type Drawn = Exclude<AnomalyId, 'whale' | 'echo'>;

/** How each is drawn. `reach` is how far its picture goes from its middle, in pixels. */
const LOOKS: Record<Drawn, { fragment: string; reach: number }> = {
	fold: { fragment: FOLD, reach: 1000 },
	lens: { fragment: LENS, reach: 1000 },
	whirlpool: { fragment: WHIRLPOOL, reach: 650 },
	shatter: { fragment: SHATTER, reach: 800 },
	wake: { fragment: WAKE, reach: 1300 }
};
const NAMES = ['uPlace', 'uBehind', 'uView', 'uUnit', 'uAge', 'uAngle', 'uStrength'];

interface Painter {
	program: WebGLProgram;
	at: Record<string, WebGLUniformLocation | null>;
}

/** Draws the anomalies that bend whatever is behind them. Each shader is made when it first happens. */
export class AnomalyRenderer {
	private painters = new Map<Drawn, Painter | null>();

	constructor(private stage: Stage) {}

	private async make(id: Drawn): Promise<void> {
		this.painters.set(id, null);
		const { gl } = this.stage;
		const program = await compileInBackground(gl, VERTEX, LOOKS[id].fragment);
		const at = Object.fromEntries(
			NAMES.map((name) => [name, gl.getUniformLocation(program, name)])
		);
		this.painters.set(id, { program, at });
	}

	/** Draws one as it is at `age`, 0 to 1, in a view `w` by `h` whose system origin is at (`cx`, `cy`). */
	draw(
		id: Drawn,
		{ x, y, angle }: Anomaly,
		age: number,
		cx: number,
		cy: number,
		w: number,
		h: number
	): void {
		const { stage } = this;
		if (!this.painters.has(id))
			this.make(id).catch((err) => {
				if (!stage.lost) console.error(`[orbital-velocity] ${id} failed:`, err);
			});
		const painter = this.painters.get(id);
		const { reach } = LOOKS[id];
		const [px, py] = [cx + x, cy + y];
		if (!painter || px + reach < 0 || py + reach < 0 || px - reach > w || py - reach > h) return;
		const { gl } = stage;
		const { program, at } = painter;
		startGpu(gl, 'anomalies');
		const behind = stage.copy();
		stage.startFull();
		const { scale, origin, width, height } = stage;
		gl.useProgram(program);
		gl.bindTexture(gl.TEXTURE_2D, behind);
		gl.uniform1i(at.uBehind, 0);
		gl.uniform2f(at.uView, width, height);
		gl.uniform4f(
			at.uPlace,
			((px * scale + origin[0]) / width) * 2 - 1,
			1 - ((py * scale + origin[1]) / height) * 2,
			((reach * scale) / width) * 2,
			((reach * scale) / height) * 2
		);
		gl.uniform1f(at.uUnit, reach * scale);
		gl.uniform1f(at.uAge, age);
		gl.uniform1f(at.uAngle, angle);
		gl.uniform1f(at.uStrength, isCalm() ? 0.25 : 1);
		gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
		finishGpu(gl);
	}
}
