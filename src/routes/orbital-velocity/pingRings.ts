import { afterPaint } from '$lib/client/afterPaint';
import { compileInBackground } from './compileProgram';
import { finishGpu, startGpu } from './gpuMeter';
import { isCalm } from './graphics';
import type { Ripple } from './jumpRipples';
import { PING_SQUASH, type Ping } from './pings';
import type { Stage } from './stage';

/** The most rings drawn at once. The faintest are left out. */
const MOST = 8;
/**
 * How far out a ring of strength 1 has faded away, in pixels. The ping itself goes on further. Those
 * from ships hunting the pilot show for as far as they can find them instead, to be steered clear of.
 */
const FADES = 1500;
/** How far a ring of strength 1 bends what's behind it, in pixels, and how much light it catches. */
const BEND = 20;
const SHINE = 0.3;
/**
 * The most a ring bends by for each pixel of its half thickness. Any more and what's behind it folds
 * over into mirror images. The second swell of an ore ping is steeper, so it folds sooner.
 */
const FOLDS = { plain: 0.36, ore: 0.18 };
/** The same for a dent, for each pixel of its radius. */
const DENT_FOLDS = 0.18;
/** Half the thickness of a new ring in pixels, and what it gains for each pixel it travels. */
const WIDTH = 16;
const WIDENS = 0.028;
/** The share of a ring's look that doesn't depend on its strength, so that the weakest still show. */
const EVEN = 0.6;
/** How many times its half thickness a ring reaches to either side. */
const SIDES = 3;

/** Light on a ring, for a plain ping, one for ore and one from a ship hunting the pilot. */
const TINTS = { plain: [0.5, 0.78, 1], ore: [1, 0.7, 0.3], hunts: [1, 0.3, 0.26] };

const VERTEX = `#version 300 es
void main() {
	gl_Position = vec4(vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.0 - 1.0, 0.0, 1.0);
}`;

/**
 * Each ring is a swell on the plane the ships lean in, so it's an oval on screen, thicker and brighter
 * on the side toward the viewer. It rises off that plane, which lifts what's behind its crest. Its
 * slopes push what's behind it around like a lens, and are lit from the top left, so one side catches
 * the light and the other is in shade, with a thin bright crest all the way around. A ping for ore is
 * amber, with a finer second swell behind the first.
 */
const FRAGMENT = `#version 300 es
precision highp float;
uniform sampler2D uBehind;
uniform vec2 uView;
/** Middle, radius and half thickness, in pixels from the top left. */
uniform vec4 uRings[${MOST}];
/** Pixels it bends by, how much light it catches, and 1 for a second swell or 2 for a dent. */
uniform vec3 uLooks[${MOST}];
uniform vec3 uTints[${MOST}];
uniform int uCount;
out vec4 color;
void main() {
	vec2 at = vec2(gl_FragCoord.x, uView.y - gl_FragCoord.y);
	vec2 push = vec2(0.0);
	vec3 light = vec3(0.0);
	float touched = 0.0;
	float shade = 1.0;
	for (int i = 0; i < ${MOST}; i++) {
		if (i >= uCount) break;
		vec2 away = (at - uRings[i].xy) / vec2(1.0, ${PING_SQUASH.toFixed(4)});
		float far = max(length(away), 0.001);
		vec2 heading = away / far;
		if (uLooks[i].z > 1.5) {
			vec2 spot = away / uRings[i].z;
			float uneven = sin(spot.x * 4.3 + spot.y * 2.1 + 0.8) + sin(spot.y * 5.7 - spot.x * 3.2 + 2.4);
			float share = length(spot) * (1.0 + 0.06 * uneven);
			if (share >= 1.0) continue;
			float edge = 1.0 - share * share;
			float band = (share - 0.6) / 0.3;
			float swell = exp(-band * band) * smoothstep(0.0, 0.35, 1.0 - share);
			float slope = -2.0 * band * swell;
			vec2 across = vec2(-heading.y, heading.x);
			push += (heading * (1.3 * share * edge - slope * 0.8) + across * uneven * swell * 0.6) * uLooks[i].x;
			float facing = dot(heading, vec2(-0.6, -0.8)) * slope;
			light += uTints[i] * uLooks[i].y * (swell * 0.32 + facing * 0.3);
			shade *= 1.0 - edge * edge * min(1.0, uLooks[i].y) * 0.7;
			touched = max(touched, edge);
			continue;
		}
		float near = 1.0 + heading.y * 0.4;
		float off = (far - uRings[i].z) / (uRings[i].w * near);
		if (abs(off) > ${SIDES}.0) continue;
		float height = exp(-off * off);
		float slope = -2.0 * off * height;
		if (uLooks[i].z > 0.5) {
			float second = (off + 1.7) * 2.2;
			float low = exp(-second * second) * 0.6;
			height += low;
			slope -= 2.0 * second * low;
		}
		push += (heading * slope + vec2(0.0, height * 0.7)) * uLooks[i].x * near;
		float facing = dot(heading, vec2(-0.6, -0.8)) * slope;
		light += uTints[i] * uLooks[i].y * near * (height * 0.3 + exp(-off * off * 9.0) * 0.45 + facing * 0.4);
		touched = max(touched, height);
	}
	if (touched < 0.002) discard;
	vec2 from = (at + push) / uView;
	vec2 split = push * 0.12 / uView;
	vec3 seen = vec3(
		texture(uBehind, vec2(from.x + split.x, 1.0 - from.y - split.y)).r,
		texture(uBehind, vec2(from.x, 1.0 - from.y)).g,
		texture(uBehind, vec2(from.x - split.x, 1.0 - from.y + split.y)).b
	);
	color = vec4(max(seen * shade + light, 0.0), 1.0);
}`;

const NAMES = ['uBehind', 'uView', 'uRings', 'uLooks', 'uTints', 'uCount'];

/** Draws radar pings and jump ripples as rings that bend everything already on the stage. */
export class PingRings {
	private program: WebGLProgram | null = null;
	private at: Record<string, WebGLUniformLocation | null> = {};

	constructor(private stage: Stage) {}

	async start(): Promise<void> {
		await afterPaint();
		const { gl } = this.stage;
		const program = await compileInBackground(gl, VERTEX, FRAGMENT);
		for (const name of NAMES) this.at[name] = gl.getUniformLocation(program, name);
		this.program = program;
	}

	/** Draws the waves in view, with the system's middle at (`cx`, `cy`) in a view `w` by `h`. */
	draw(waves: Ping[], ripples: Ripple[], cx: number, cy: number, w: number, h: number): void {
		if (!this.program) return;
		const pings = waves.map((wave) => {
			const look = EVEN + (1 - EVEN) * wave.strength;
			const travelled = wave.radius / (wave.hunts ? wave.finds * 1.15 : FADES * look);
			const left = Math.max(0, 1 - travelled) ** (wave.hunts ? 0.5 : 1.3);
			const shows = left * Math.min(1, wave.radius / 60);
			const half = (WIDTH + wave.radius * WIDENS) * look;
			const { x, y, radius, ore } = wave;
			const kind = wave.hunts ? 'hunts' : ore ? 'ore' : 'plain';
			const [bend, shine] = [BEND * look, SHINE * look];
			return {
				x,
				y,
				radius,
				half,
				shows,
				bend,
				shine,
				ore,
				kind,
				dent: false
			} as const;
		});
		const swells = ripples.map(
			(ripple) => ({ ...ripple, half: 0, ore: false, kind: 'plain', dent: true }) as const
		);
		const rings = [...pings, ...swells]
			.map((ring) => ({ ...ring, x: cx + ring.x, y: cy + ring.y }))
			.filter(({ x, y, radius, half, shows, dent }) => {
				if (shows < 0.01) return false;
				const edge = half * SIDES * 1.4;
				const near = Math.hypot(Math.max(-x, 0, x - w), Math.max(-y, 0, y - h) / PING_SQUASH);
				const far = Math.hypot(Math.max(x, w - x), Math.max(y, h - y) / PING_SQUASH);
				return near < radius + edge && (dent || far > radius - edge);
			})
			.toSorted((one, other) => other.shows - one.shows)
			.slice(0, MOST);
		if (!rings.length) return;

		const { stage } = this;
		const { gl, scale, origin, width, height } = stage;
		const { at } = this;
		startGpu(gl, 'pings');
		const behind = stage.copy();
		stage.startFull();
		gl.useProgram(this.program);
		gl.bindTexture(gl.TEXTURE_2D, behind);
		gl.uniform1i(at.uBehind, 0);
		gl.uniform2f(at.uView, width, height);
		const places: number[] = [];
		const looks: number[] = [];
		const tints: number[] = [];
		let [left, top, right, bottom] = [width, height, 0, 0];
		for (const { x, y, radius, half, shows, bend, shine, ore, kind, dent } of rings) {
			const [px, py] = [x * scale + origin[0], y * scale + origin[1]];
			places.push(px, py, radius * scale, half * scale);
			const most = dent ? radius * DENT_FOLDS : half * FOLDS[ore ? 'ore' : 'plain'];
			const style = dent ? 2 : ore ? 1 : 0;
			looks.push(isCalm() ? 0 : Math.min(bend * shows, most) * scale, shine * shows, style);
			tints.push(...TINTS[kind]);
			const reach = (radius + half * SIDES * 1.4) * scale;
			left = Math.min(left, px - reach);
			right = Math.max(right, px + reach);
			top = Math.min(top, py - reach);
			bottom = Math.max(bottom, py + reach);
		}
		[left, top] = [Math.max(0, Math.floor(left)), Math.max(0, Math.floor(top))];
		[right, bottom] = [Math.min(width, Math.ceil(right)), Math.min(height, Math.ceil(bottom))];
		gl.uniform4fv(at.uRings, places);
		gl.uniform3fv(at.uLooks, looks);
		gl.uniform3fv(at.uTints, tints);
		gl.uniform1i(at.uCount, rings.length);
		gl.enable(gl.SCISSOR_TEST);
		gl.scissor(left, height - bottom, Math.max(0, right - left), Math.max(0, bottom - top));
		gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
		gl.disable(gl.SCISSOR_TEST);
		finishGpu(gl);
	}
}
