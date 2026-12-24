import { afterPaint } from '$lib/client/afterPaint';
import { ROOM } from '$lib/orbitalVelocity/diceRoll';
import { compileProgram } from './compileProgram';
import type { ShownDie } from './diceBurst';

/** How far the page leans back under the dice. */
const LEAN = 0.32;
/** How far away the eye is, for each die width of the page in view. */
const AWAY = 1.6;
/** The highest a die gets at the edges of the page and still stays in view, in die widths. */
const TALLEST = 1.6;
/** How much of the canvas is above and below the middle of the throw, in die widths. */
const ABOVE = 3;
const BELOW = 2.2;
/** How rounded the edges of a die are. */
const ROUNDING = 0.11;
/** The color of a die that's about to burst. */
const HOT = [2.2, 0.85, 0.25];
/** The color of a beam that takes one away, and of the die in it. */
const BEAM = [0.55, 1, 0.9];
/** Half the long side of a portal. Half its short side is 1. */
const LONG = 1.3;
/** The symbols' texture: how many across and down, and the size of each in pixels. */
const SHEET = { across: 6, down: 3, cell: 256 };

/** Each face from 1 to 6: which way it points on the die, as in `diceRoll.ts`, and its right and down. */
const FACES = [
	{ out: [0, 0, 1], right: [1, 0, 0], down: [0, 1, 0] },
	{ out: [1, 0, 0], right: [0, 0, -1], down: [0, 1, 0] },
	{ out: [0, 1, 0], right: [1, 0, 0], down: [0, 0, -1] },
	{ out: [0, -1, 0], right: [1, 0, 0], down: [0, 0, 1] },
	{ out: [-1, 0, 0], right: [0, 0, 1], down: [0, 1, 0] },
	{ out: [0, 0, -1], right: [-1, 0, 0], down: [0, 1, 0] }
];

/** The part of the page in view, in die widths, and how large that makes everything. */
export interface DiceView {
	left: number;
	/** The width in view of the page itself, a little more than the throw takes up. */
	across: number;
	/** A die's width in pixels. */
	size: number;
	/** The canvas's height, and how much of it is above where the dice can lie, in pixels. */
	height: number;
	above: number;
}

const eyeAt = (left: number) => (ROOM.width - left) * AWAY;

/**
 * Fits a throw to a page this wide, with the page's right edge where the dice bounce off. On a narrow
 * page only the part from `leftmost`, where the last die stops, is in view, so the dice stay large.
 */
export function viewOf(width: number, leftmost: number): DiceView {
	const left = Math.min(Math.max(0, ROOM.width - width / 96), Math.max(0, leftmost - 1));
	const eye = eyeAt(left);
	const nearest = (ROOM.depth / 2) * Math.sin(LEAN) + TALLEST * Math.cos(LEAN);
	const across = ((ROOM.width - left) * eye) / (eye - nearest);
	const size = width / across;
	return {
		left,
		across,
		size,
		height: size * (ABOVE + BELOW),
		above: size * (ABOVE - ROOM.depth / 2 - 0.2)
	};
}

const PROJECT = `
uniform vec4 uView; // The middle of the page, half its width, half its height, how far the eye is.
vec4 project(vec3 at) {
	float lean = ${LEAN};
	vec2 page = vec2(at.y * cos(lean) - at.z * sin(lean), at.y * sin(lean) + at.z * cos(lean));
	float w = 1.0 - page.y / uView.w;
	float middle = ${((ABOVE - BELOW) / 2).toFixed(3)};
	return vec4(
		(at.x - uView.x) / uView.y,
		-(page.x + middle * w) / uView.z,
		-page.y * 0.1 * w,
		w
	);
}`;

const DIE_VERTEX = `#version 300 es
layout(location = 0) in vec3 aAt;
layout(location = 1) in vec3 aNormal;
layout(location = 2) in vec3 aRight;
layout(location = 3) in vec3 aDown;
layout(location = 4) in vec3 aFace;
uniform mat3 uTurn;
uniform vec3 uAt;
${PROJECT}
out vec3 vAt;
out vec3 vNormal;
out vec3 vRight;
out vec3 vDown;
out vec2 vFace;
flat out float vSide;
void main() {
	vAt = uAt + uTurn * aAt;
	vNormal = uTurn * aNormal;
	vRight = uTurn * aRight;
	vDown = uTurn * aDown;
	vFace = aFace.xy;
	vSide = aFace.z;
	gl_Position = project(vAt);
}`;

const DIE_FRAGMENT = `#version 300 es
precision highp float;
in vec3 vAt;
in vec3 vNormal;
in vec3 vRight;
in vec3 vDown;
in vec2 vFace;
flat in float vSide;
uniform sampler2D uSymbols;
uniform float uDie;
uniform vec3 uBody;
uniform vec3 uInk;
uniform vec3 uEye;
uniform float uHere;
uniform vec4 uHole; // The middle of the portal it's falling into, and the way its short side points.
uniform float uOpen;
out vec4 color;

float raised(vec2 face) {
	vec2 at = clamp((face - 0.5) / 0.72 + 0.5, 0.01, 0.99);
	float symbol = uDie * 6.0 + vSide;
	vec2 cell = vec2(mod(symbol, ${SHEET.across}.0), floor(symbol / ${SHEET.across}.0));
	return texture(uSymbols, (cell + at) / vec2(${SHEET.across}.0, ${SHEET.down}.0)).r;
}

void main() {
	// Below the page, only what's seen through the portal shows.
	if (uOpen > 0.0 && vAt.z < 0.0) {
		vec2 seen = mix(vAt, uEye, -vAt.z / (uEye.z - vAt.z)).xy - uHole.xy;
		vec2 off = vec2(dot(seen, uHole.zw), dot(seen, vec2(-uHole.w, uHole.z)) / ${LONG});
		if (length(off) > uOpen * 0.93) discard;
	}
	// The slope of the symbol's bevel, from how much of it there is on every side.
	vec2 slope = vec2(0.0);
	float around = 0.0;
	for (int i = 0; i < 12; i++) {
		float angle = float(i) * 0.5236;
		vec2 way = vec2(cos(angle), sin(angle));
		float near = raised(vFace + way * 0.009);
		float far = raised(vFace + way * 0.02);
		slope += way * (near + far);
		around += far;
	}
	slope /= 12.0;
	around /= 12.0;
	float symbol = raised(vFace);

	vec3 normal = normalize(normalize(vNormal) - (vRight * slope.x + vDown * slope.y) * 1.5);
	vec3 toEye = normalize(uEye - vAt);
	vec3 light = normalize(vec3(-0.5, -0.62, 0.95));
	vec3 fill = normalize(vec3(0.8, 0.3, 0.45));
	float lit = max(dot(normal, light), 0.0);
	float sky = 0.5 + 0.5 * normal.z;

	vec3 body = mix(uBody, uInk, symbol * 0.88);
	body *= 1.0 - 0.35 * around * (1.0 - symbol);
	vec3 shine = body * (0.16 + 0.2 * sky + 0.66 * lit + 0.16 * max(dot(normal, fill), 0.0));
	float gloss = pow(max(dot(normal, normalize(light + toEye)), 0.0), 42.0);
	float rim = pow(1.0 - max(dot(normal, toEye), 0.0), 3.0);
	shine += vec3(1.0) * gloss * 0.4 + uBody * rim * 0.16;
	shine += uBody * symbol * lit * length(slope) * 0.5;
	// Darker close to the page.
	shine *= 0.62 + 0.38 * smoothstep(0.0, 0.55, vAt.z);
	if (uOpen > 0.0) shine *= 1.0 - smoothstep(0.0, 2.4, -vAt.z);
	color = vec4(shine, 1.0) * uHere;
}`;

const SHADOW_VERTEX = `#version 300 es
layout(location = 0) in vec2 aAt;
uniform vec3 uAt;
uniform float uSize;
${PROJECT}
out vec2 vAt;
void main() {
	vAt = aAt;
	vec2 under = uAt.xy + vec2(0.18, 0.22) * uAt.z;
	gl_Position = project(vec3(under + aAt * (0.85 + 0.3 * uAt.z) * uSize, 0.0));
}`;

const SHADOW_FRAGMENT = `#version 300 es
precision highp float;
in vec2 vAt;
uniform vec3 uAt;
out vec4 color;
void main() {
	float dark = 1.0 - smoothstep(0.45, 1.0, length(vAt));
	color = vec4(0.0, 0.0, 0.0, dark * clamp(1.05 - uAt.z * 0.3, 0.15, 0.9));
}`;

const BEAM_VERTEX = `#version 300 es
layout(location = 0) in vec2 aAt;
uniform vec3 uAt;
${PROJECT}
out vec2 vAt;
void main() {
	vec4 foot = project(vec3(uAt.xy, 0.0));
	vec2 at = foot.xy / foot.w;
	float low = at.y - 0.6 / uView.z;
	vAt = vec2(aAt.x, (aAt.y * 0.5 + 0.5) * (1.0 - low) * uView.z);
	gl_Position = vec4(at.x + aAt.x * 0.95 / uView.y, mix(low, 1.0, aAt.y * 0.5 + 0.5), 0.0, 1.0);
}`;

const BEAM_FRAGMENT = `#version 300 es
precision highp float;
in vec2 vAt;
uniform float uBeam;
uniform float uRise;
uniform vec3 uColor;
out vec4 color;
void main() {
	float side = abs(vAt.x) / max(uBeam, 0.01);
	float foot = 0.45 * (1.0 - sqrt(max(0.0, 1.0 - side * side)));
	float inside = (1.0 - smoothstep(0.75, 1.0, side)) * smoothstep(foot, foot + 0.12, vAt.y);
	float rings = 0.75 + 0.25 * sin((vAt.y - uRise * 5.0) * 16.0);
	float strength = inside * uBeam * (0.28 + 0.3 * side * side) * rings;
	color = vec4(uColor * strength, strength);
}`;

const PORTAL_VERTEX = `#version 300 es
layout(location = 0) in vec2 aAt;
uniform vec4 uHole;
${PROJECT}
out vec2 vAt;
void main() {
	vAt = aAt * 1.4;
	vec2 off = uHole.zw * vAt.x + vec2(-uHole.w, uHole.z) * vAt.y * ${LONG};
	gl_Position = project(vec3(uHole.xy + off, 0.0));
}`;

const PORTAL_FRAGMENT = `#version 300 es
precision highp float;
in vec2 vAt;
uniform float uOpen;
uniform float uTime;
out vec4 color;
void main() {
	float angle = atan(vAt.y, vAt.x);
	float wave = sin(angle * 5.0 + uTime * 5.0) * 0.6 + sin(angle * 9.0 - uTime * 7.0) * 0.4;
	float out_ = length(vAt) - uOpen * (0.95 + 0.015 * wave);
	float hole = 1.0 - smoothstep(-0.02, 0.01, out_);
	float rim = exp(-abs(out_) * (out_ < 0.0 ? 13.0 : 24.0 - 6.0 * wave));
	float halo = exp(-max(out_, 0.0) * 8.0) * 0.35 * (1.0 - smoothstep(0.2, 0.4, out_));
	vec3 glow = vec3(1.0, 0.45, 0.08) * (rim + halo) + vec3(0.5, 0.45, 0.3) * pow(rim, 5.0);
	float fade = min(1.0, uOpen * 4.0);
	color = vec4(glow, max(hole, min(1.0, rim + halo))) * fade;
}`;

/** A solid cube with rounded edges, as [place, normal, right, down, place on the face, face]. */
function dieMesh(): { points: Float32Array; order: Uint16Array } {
	const flat = 0.5 - ROUNDING;
	const curve = Array.from({ length: 9 }, (_, step) => flat + (ROUNDING * step) / 8);
	const lines = [...curve.map((at) => -at).reverse(), ...curve];
	const points: number[] = [];
	const order: number[] = [];
	FACES.forEach(({ out, right, down }, side) => {
		const first = points.length / 15;
		lines.forEach((v, row) =>
			lines.forEach((u, column) => {
				const cube = out.map((part, axis) => part * 0.5 + right[axis] * u + down[axis] * v);
				const inner = cube.map((part) => Math.max(-flat, Math.min(flat, part)));
				const away = cube.map((part, axis) => part - inner[axis]);
				const length = Math.hypot(...away);
				const normal = away.map((part) => part / length);
				const at = inner.map((part, axis) => part + normal[axis] * ROUNDING);
				points.push(...at, ...normal, ...right, ...down, u + 0.5, v + 0.5, side);
				if (!row || !column) return;
				const here = first + row * lines.length + column;
				const over = here - lines.length;
				order.push(over - 1, over, here - 1, over, here, here - 1);
			})
		);
	});
	return { points: new Float32Array(points), order: new Uint16Array(order) };
}

/** Draws the symbols' own pictures side by side, in white. */
async function symbolSheet(symbols: SVGElement[]): Promise<HTMLCanvasElement> {
	const { across, down, cell } = SHEET;
	const sheet = document.createElement('canvas');
	sheet.width = across * cell;
	sheet.height = down * cell;
	const ctx = sheet.getContext('2d')!;
	await Promise.all(
		symbols.map(async (symbol, index) => {
			const copy = symbol.cloneNode(true) as SVGElement;
			copy.removeAttribute('class');
			copy.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
			copy.setAttribute('width', `${cell}`);
			copy.setAttribute('height', `${cell}`);
			copy.setAttribute('color', 'white');
			const image = new Image();
			image.src = `data:image/svg+xml,${encodeURIComponent(new XMLSerializer().serializeToString(copy))}`;
			await image.decode();
			ctx.drawImage(image, (index % across) * cell, Math.floor(index / across) * cell, cell, cell);
		})
	);
	return sheet;
}

/** A CSS color of an element as red, green and blue from 0 to 1. */
function colorOf(element: Element, name: string): number[] {
	const ctx = document.createElement('canvas').getContext('2d')!;
	ctx.fillStyle = getComputedStyle(element).getPropertyValue(name).trim();
	ctx.fillRect(0, 0, 1, 1);
	return [...ctx.getImageData(0, 0, 1, 1).data.slice(0, 3)].map((part) => part / 255);
}

export interface DiceModels {
	draw(dice: ShownDie[], view: DiceView): void;
	dispose(): void;
}

/** Gets the dice ready to be drawn on a canvas, or null where there's no WebGL. */
export async function diceModels(
	canvas: HTMLCanvasElement,
	symbols: SVGElement[]
): Promise<DiceModels | null> {
	await afterPaint();
	const sheet = await symbolSheet(symbols);
	await afterPaint();
	if (!canvas.isConnected) return null;
	const gl = canvas.getContext('webgl2', { antialias: true, alpha: true });
	if (!gl) return null;

	const die = compileProgram(gl, DIE_VERTEX, DIE_FRAGMENT);
	const shadow = compileProgram(gl, SHADOW_VERTEX, SHADOW_FRAGMENT);
	const light = compileProgram(gl, BEAM_VERTEX, BEAM_FRAGMENT);
	const hole = compileProgram(gl, PORTAL_VERTEX, PORTAL_FRAGMENT);
	const uniform = (program: WebGLProgram, name: string) => gl.getUniformLocation(program, name);

	const mesh = dieMesh();
	const solid = gl.createVertexArray();
	gl.bindVertexArray(solid);
	gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
	gl.bufferData(gl.ARRAY_BUFFER, mesh.points, gl.STATIC_DRAW);
	for (let part = 0; part < 5; part++) {
		gl.enableVertexAttribArray(part);
		gl.vertexAttribPointer(part, 3, gl.FLOAT, false, 60, part * 12);
	}
	gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
	gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.order, gl.STATIC_DRAW);

	const ground = gl.createVertexArray();
	gl.bindVertexArray(ground);
	gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
	gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
	gl.enableVertexAttribArray(0);
	gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

	gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
	gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, sheet);
	gl.generateMipmap(gl.TEXTURE_2D);
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

	const body = colorOf(canvas, '--orb-link').map((part) => part * 0.62 + 0.36);
	const ink = colorOf(canvas, '--orb-bg-mid');
	gl.enable(gl.BLEND);
	gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

	return {
		draw(dice, { left, across, size, height }) {
			const sharp = Math.min(2, window.devicePixelRatio || 1);
			const [wide, high] = [across * size * sharp, height * sharp].map(Math.round);
			if (canvas.width !== wide) canvas.width = wide;
			if (canvas.height !== high) canvas.height = high;
			gl.viewport(0, 0, wide, high);
			gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
			const middle = (left + ROOM.width) / 2;
			const eye = eyeAt(left);
			const use = (program: WebGLProgram) => {
				gl.useProgram(program);
				gl.uniform4f(uniform(program, 'uView'), middle, across / 2, (ABOVE + BELOW) / 2, eye);
			};

			use(shadow);
			gl.disable(gl.DEPTH_TEST);
			gl.bindVertexArray(ground);
			for (const { at, size: part = 1, here = 1 } of dice) {
				gl.uniform1f(uniform(shadow, 'uSize'), part * here);
				gl.uniform3fv(uniform(shadow, 'uAt'), at);
				if (at[2] > 0) gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
			}

			for (const { portal } of dice) {
				if (!portal) continue;
				use(hole);
				gl.uniform4f(uniform(hole, 'uHole'), ...portal.at, ...portal.way);
				gl.uniform1f(uniform(hole, 'uOpen'), portal.open);
				gl.uniform1f(uniform(hole, 'uTime'), (performance.now() / 1000) % 1000);
				gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
			}

			use(die);
			gl.enable(gl.DEPTH_TEST);
			gl.bindVertexArray(solid);
			gl.uniform3fv(uniform(die, 'uInk'), ink);
			gl.uniform3f(uniform(die, 'uEye'), middle, eye * Math.sin(LEAN), eye * Math.cos(LEAN));
			for (const { at, turn, kind, size: part = 1, heat = 0, beam = 0, here = 1, portal } of dice) {
				if (!here) continue;
				const glow = body
					.map((color, index) => color + (HOT[index] - color) * heat)
					.map((color, index) => color + BEAM[index] * beam * (1.2 - here * 0.8));
				gl.uniform1f(uniform(die, 'uHere'), here);
				gl.uniform1f(uniform(die, 'uOpen'), portal?.open ?? 0);
				if (portal) gl.uniform4f(uniform(die, 'uHole'), ...portal.at, ...portal.way);
				gl.uniform3fv(uniform(die, 'uBody'), glow);
				gl.uniform3fv(uniform(die, 'uAt'), at);
				gl.uniformMatrix3fv(
					uniform(die, 'uTurn'),
					false,
					turn.flat().map((way) => way * part)
				);
				gl.uniform1f(uniform(die, 'uDie'), kind);
				gl.drawElements(gl.TRIANGLES, mesh.order.length, gl.UNSIGNED_SHORT, 0);
			}

			for (const { at, beam = 0, here = 1 } of dice) {
				if (!beam) continue;
				use(light);
				gl.disable(gl.DEPTH_TEST);
				gl.bindVertexArray(ground);
				gl.uniform3fv(uniform(light, 'uAt'), at);
				gl.uniform3fv(uniform(light, 'uColor'), BEAM);
				gl.uniform1f(uniform(light, 'uBeam'), beam);
				gl.uniform1f(uniform(light, 'uRise'), 1 - here);
				gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
			}
		},
		dispose() {
			afterPaint().then(() => gl.getExtension('WEBGL_lose_context')?.loseContext());
		}
	};
}
