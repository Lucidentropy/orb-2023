import { compileProgram } from './compileProgram';
import type { Stage } from './stage';

/** The pad something for sale stands on, as shares of the size of its picture. */
export const PAD = {
	/** How far out the pad's edge is. */
	reach: 0.46,
	/** Lines around the pad, as shares of its reach. */
	rings: [0.42, 0.78, 1],
	/** Marks along the outer line. */
	marks: 48,
	/** How far the squares on the floor go before they've faded out. */
	squares: 0.8
};
/** How see-through the words on the wall are. */
const WALL_ALPHA = 0.08;

/** Left, top, width and height in CSS pixels of the browser's view. */
export interface Box {
	left: number;
	top: number;
	width: number;
	height: number;
}

/** Something turning in a showroom, which the game draws on its own canvas under the window. */
export interface Showing {
	/** Where its stage is, and the part of that which isn't scrolled out of view. */
	box: Box;
	shown: Box;
	/** How wide and high its picture is, and how far down the stage the middle of it is. */
	size: number;
	middle: number;
	/** The size the pad goes by, which is wider than the picture's for a ship that's wider than it's long. */
	pad: number;
	/** How far down the stage the middle of the pad is. */
	floor: number;
	angle: number;
	tilt: number;
	/** CSS colors of the stage itself, the pad's lights and the squares on the floor. */
	ground: string;
	/** It's out in space, with the sky behind it and no pad. */
	space: boolean;
	light: string;
	ink: string;
	/** How far apart the lines of the squares are, or 0 without any. */
	square: number;
	/** Large faint words behind it, and the box they're in. */
	wall: {
		text: string;
		font: string;
		size: number;
		spacing: number;
		color: string;
		box: Box;
	} | null;
	/** Draws it in the middle of a square `size` across, whose top left corner is where the stage is at. */
	draw: (size: number, angle: number, tilt: number) => void;
}

/** What's on show right now. A showroom's stage sets it every frame, and the game draws it. */
export const showroom: { now: Showing | null } = { now: null };

const VERTEX = `#version 300 es
void main() {
	gl_Position = vec4(vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.0 - 1.0, 0.0, 1.0);
}`;

const FRAGMENT = `#version 300 es
precision highp float;
/** The middle of the pad in pixels from the top left, and the height of the canvas. */
uniform vec2 uCenter;
uniform float uHeight;
/** Pixels for each CSS pixel, which is how wide a line is. */
uniform float uPixels;
/** How much the floor is squashed by the lean of the camera, and how far it has turned. */
uniform float uFlat;
uniform float uAngle;
/** In pixels: the pad's edge, the squares, and where those have faded out. */
uniform float uReach;
uniform float uSquare;
uniform float uFar;
uniform vec3 uRings;
uniform float uMarks;
uniform vec3 uLight;
uniform vec3 uInk;
out vec4 color;

const float TAU = 6.2831853;

void over(vec3 paint, float alpha) {
	color = vec4(paint * alpha, alpha) + color * (1.0 - alpha);
}

/** A line one CSS pixel wide wherever the value is a whole number. */
float line(float value) {
	float away = abs(fract(value - 0.5) - 0.5) / max(fwidth(value), 1e-6);
	return 1.0 - clamp(away / uPixels, 0.0, 1.0);
}

void main() {
	color = vec4(0.0);
	vec2 screen = vec2(gl_FragCoord.x - uCenter.x, uHeight - gl_FragCoord.y - uCenter.y);
	vec2 ground = vec2(screen.x, screen.y / uFlat);
	float out_ = length(ground);

	if (uSquare > 0.0) {
		vec2 turned = vec2(cos(uAngle), sin(uAngle));
		vec2 at = vec2(dot(ground, turned), dot(ground, vec2(-turned.y, turned.x)));
		vec2 squares = at / uSquare;
		vec2 nearest = floor(squares + 0.5);
		// Every tenth line is brighter.
		vec2 bright = mix(vec2(0.4), vec2(0.85), equal(mod(nearest, 10.0), vec2(0.0)));
		float lines = max(line(squares.x) * bright.x, line(squares.y) * bright.y);
		lines *= step(abs(at.x), uFar) * step(abs(at.y), uFar);
		over(uInk, lines * clamp((uFar - out_) / (uFar * 0.55), 0.0, 1.0));
	}

	over(uLight, 0.2 * clamp(1.0 - out_ / (uReach * 1.25), 0.0, 1.0));

	float pixel = max(fwidth(out_), 1e-6) * uPixels;
	for (int i = 0; i < 3; i++) {
		float ring = 1.0 - clamp(abs(out_ - uReach * uRings[i]) / pixel, 0.0, 1.0);
		over(uLight, ring * (i == 2 ? 0.6 : 0.22));
	}

	float mark = floor((atan(ground.y, ground.x) - uAngle) / TAU * uMarks + 0.5);
	float heading = uAngle + mark * TAU / uMarks;
	vec2 along = vec2(cos(heading), sin(heading) * uFlat);
	float aside = abs(screen.x * along.y - screen.y * along.x) / length(along) / uPixels;
	bool long_ = mod(mark, 12.0) == 0.0;
	float inside = step(uReach * (long_ ? 0.86 : 0.95), out_) * step(out_, uReach);
	float width = long_ ? 1.0 : 0.5;
	over(uLight, (1.0 - clamp(aside - width + 0.5, 0.0, 1.0)) * inside * (long_ ? 0.9 : 0.4));
}`;

const colors = new Map<string, [number, number, number]>();
let swatch: CanvasRenderingContext2D | null = null;

/** Red, green and blue from 0 to 1 of any color CSS can name. */
function colorOf(css: string): [number, number, number] {
	const known = colors.get(css);
	if (known) return known;
	swatch ??= Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext(
		'2d',
		{ willReadFrequently: true }
	)!;
	swatch.clearRect(0, 0, 1, 1);
	swatch.fillStyle = css;
	swatch.fillRect(0, 0, 1, 1);
	const [r, g, b] = swatch.getImageData(0, 0, 1, 1).data;
	const color: [number, number, number] = [r / 255, g / 255, b / 255];
	colors.set(css, color);
	return color;
}

/** Draws what a showroom has on show straight onto the game's canvas, so no picture has to be copied out of it. */
export class ShowroomScene {
	private floor: WebGLProgram;
	private at = new Map<string, WebGLUniformLocation | null>();
	private words: { key: string; texture: WebGLTexture; width: number; height: number } | null =
		null;

	constructor(private stage: Stage) {
		this.floor = compileProgram(stage.gl, VERTEX, FRAGMENT);
	}

	/** `sky` draws the sky over the whole canvas, for something out in space. */
	draw(showing: Showing, sky: () => void): void {
		const { stage } = this;
		const { box, shown, size, middle } = showing;
		if (stage.lost || shown.width <= 0 || shown.height <= 0) return;
		const canvas = stage.canvas.getBoundingClientRect();
		const [left, top] = [box.left - canvas.left, box.top - canvas.top];
		stage.clipped(
			shown.left - canvas.left,
			shown.top - canvas.top,
			shown.width,
			shown.height,
			() => {
				stage.fill(colorOf(showing.ground), 1);
				if (showing.space) sky();
				if (showing.wall) this.drawWall(showing.wall, canvas);
				if (!showing.space) this.drawFloor(showing, left + box.width / 2, top + showing.floor);
				stage.translate(left + (box.width - size) / 2, top + middle - size / 2);
				showing.draw(size, showing.angle, showing.tilt);
			}
		);
	}

	private drawFloor(showing: Showing, x: number, y: number): void {
		const { stage, floor } = this;
		const { gl } = stage;
		const pixels = stage.scale;
		const reach = showing.pad * PAD.reach * pixels;
		stage.startFull();
		gl.useProgram(floor);
		const set = (name: string, ...values: number[]) => {
			if (!this.at.has(name)) this.at.set(name, gl.getUniformLocation(floor, name));
			const where = this.at.get(name)!;
			if (values.length === 1) gl.uniform1f(where, values[0]);
			else if (values.length === 2) gl.uniform2f(where, values[0], values[1]);
			else gl.uniform3f(where, values[0], values[1], values[2]);
		};
		set('uCenter', x * pixels, y * pixels);
		set('uHeight', stage.height);
		set('uPixels', pixels);
		set('uFlat', Math.max(0.01, Math.cos(showing.tilt)));
		set('uAngle', showing.angle);
		set('uReach', reach);
		set('uSquare', showing.square * pixels);
		set('uFar', showing.pad * PAD.squares * pixels);
		set('uRings', ...PAD.rings);
		set('uMarks', PAD.marks);
		set('uLight', ...colorOf(showing.light));
		set('uInk', ...colorOf(showing.ink));
		gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
	}

	/** The words are written once, and kept as a picture until they or their size change. */
	private drawWall(wall: NonNullable<Showing['wall']>, canvas: DOMRect): void {
		const { stage } = this;
		const { gl } = stage;
		const pixels = stage.scale;
		const key = [wall.text, wall.font, wall.size, wall.spacing, wall.color, pixels].join('|');
		if (this.words?.key !== key) {
			if (this.words) gl.deleteTexture(this.words.texture);
			const paper = document.createElement('canvas');
			const pen = paper.getContext('2d')!;
			const write = () => {
				pen.font = `${wall.size}px ${wall.font}`;
				pen.letterSpacing = `${wall.spacing}px`;
				pen.textBaseline = 'middle';
			};
			write();
			const width = Math.ceil(pen.measureText(wall.text).width) + 2;
			const height = Math.ceil(wall.size * 1.3);
			paper.width = Math.max(1, Math.ceil(width * pixels));
			paper.height = Math.max(1, Math.ceil(height * pixels));
			pen.scale(pixels, pixels);
			write();
			pen.fillStyle = wall.color;
			pen.fillText(wall.text, 1, height / 2);
			const texture = gl.createTexture();
			gl.activeTexture(gl.TEXTURE0);
			gl.bindTexture(gl.TEXTURE_2D, texture);
			gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
			gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, paper);
			gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
			gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
			gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
			gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
			this.words = { key, texture, width, height };
		}
		const { texture, width, height } = this.words;
		const { box } = wall;
		stage.alpha = WALL_ALPHA;
		// The words end at the right of their box, and their picture has its first row at the top.
		stage.put(
			texture,
			box.left + box.width - width - canvas.left,
			box.top + (box.height - height) / 2 - canvas.top,
			width,
			height,
			[0, 0, 1, 1]
		);
		stage.alpha = 1;
	}
}
