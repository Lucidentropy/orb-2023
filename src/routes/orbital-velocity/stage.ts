import { afterPaint } from '$lib/client/afterPaint';
import { compileProgram } from './compileProgram';
import { watchGpu } from './gpuMeter';
import { graphics } from './graphics';
import { Blasts } from './blasts';
import { Lights } from './lights';
import { ShotModels } from './shotModels';
import type { ChaseCamera } from './chaseCamera';

const SAMPLES = 4;
/**
 * Sides of the square pictures that small things are drawn in. A graphics card takes as long over
 * a picture as over all of what it's part of, so a small ship isn't drawn in one sized for the view.
 */
const PICTURE_SIDES = [256, 512, 1024];
/** How many times the canvas's pixels a picture may have before it's made again to fit. */
const ROOMY = 1.5;

/** The side of the square that a picture this size is drawn in, or null if it's too large for one. */
export const pictureSide = (columns: number, rows: number): number | null =>
	PICTURE_SIDES.find((side) => columns <= side && rows <= side) ?? null;

const IMAGE_VERTEX = `#version 300 es
/** Left, top, right and bottom, where the output goes from -1 to 1. */
uniform vec4 uPlace;
/** The same for the part of the picture, from 0 to 1. */
uniform vec4 uPart;
out vec2 vAt;
void main() {
	vec2 corner = vec2(gl_VertexID & 1, gl_VertexID >> 1);
	vAt = mix(uPart.xy, uPart.zw, corner);
	gl_Position = vec4(mix(uPlace.xy, uPlace.zw, corner), 0.0, 1.0);
}`;

const IMAGE_FRAGMENT = `#version 300 es
precision highp float;
in vec2 vAt;
uniform sampler2D uImage;
uniform float uAlpha;
out vec4 color;
void main() {
	color = texture(uImage, vAt) * uAlpha;
}`;

/** Where pictures are drawn before they go on the stage. */
interface Workbench {
	width: number;
	height: number;
	samples: number;
	/** Holds the finished picture. */
	plain: WebGLFramebuffer;
	texture: WebGLTexture;
	/** Drawn into instead when edges are smoothed, and then copied. */
	smooth: WebGLFramebuffer | null;
	buffers: WebGLRenderbuffer[];
}

interface Copy {
	texture: WebGLTexture;
	framebuffer: WebGLFramebuffer;
	width: number;
	height: number;
}

/** What shots and lights need of a camera to show in its view. */
export type EffectCamera = Pick<ChaseCamera, 'project' | 'segment' | 'rotate'>;

/** Pixels for each unit, where the units start from in pixels, and how solid things are. */
interface View {
	scale: number;
	left: number;
	top: number;
	alpha: number;
	clarity?: number;
	projection?: { camera: EffectCamera; cx: number; cy: number; pixels: number };
}

/** A framebuffer with a texture to draw into. */
export function textureTarget(
	gl: WebGL2RenderingContext,
	width: number,
	height: number,
	format: number = gl.RGBA8
): { texture: WebGLTexture; framebuffer: WebGLFramebuffer } {
	const texture = gl.createTexture();
	gl.activeTexture(gl.TEXTURE0);
	gl.bindTexture(gl.TEXTURE_2D, texture);
	gl.texStorage2D(gl.TEXTURE_2D, 1, format, width, height);
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
	const framebuffer = gl.createFramebuffer();
	gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
	gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
	gl.bindFramebuffer(gl.FRAMEBUFFER, null);
	return { texture, framebuffer };
}

/** A picture that `printLive` keeps drawing, and the pixels of the last one on their way back. */
interface LivePrint {
	canvas: HTMLCanvasElement;
	width: number;
	height: number;
	texture: WebGLTexture;
	framebuffer: WebGLFramebuffer;
	pixels: WebGLBuffer;
	bytes: Uint8Array;
	coming: WebGLSync | null;
	shown: boolean;
}

/**
 * The one WebGL canvas that everything in the game is drawn on. Copying between canvases is by far
 * the slowest thing a browser does here, so nothing else has a canvas of its own.
 *
 * Places are in CSS pixels, moved and scaled the way a 2D canvas does it. Everything that draws has
 * to call `startFull` or `startPicture` first, which undo whatever the one before it had set.
 */
export class Stage {
	readonly lights: Lights;
	/** The fire and waves of explosions, and the models of missiles and mines. Neither draws until it's started. */
	readonly blasts: Blasts;
	readonly shotModels: ShotModels;
	private view: View = { scale: 1, left: 0, top: 0, alpha: 1 };
	/** One for each of `PICTURE_SIDES`, then one that grows to fit anything larger. */
	private models: (Workbench | null)[] = [];
	private flats: (Workbench | null)[] = [];
	private bench: Workbench | null = null;
	private image: WebGLProgram;
	private at: Record<string, WebGLUniformLocation | null>;
	/** A picture that's being printed, instead of the canvas. */
	private output: { framebuffer: WebGLFramebuffer; width: number; height: number } | null = null;
	private white: WebGLTexture | null = null;
	private live: LivePrint | null = null;
	/** The only part of the canvas that's drawn on for now: its left, bottom, width and height in pixels. */
	private clip: [number, number, number, number] | null = null;
	private behind: Copy | null = null;
	private kept: Copy | null = null;

	/** Returns null where there's no WebGL 2. The canvas is hidden then or once it's lost, as some browsers paint a white one. */
	static create(canvas: HTMLCanvasElement, alpha = false): Stage | null {
		const gl = canvas.getContext('webgl2', {
			alpha,
			antialias: false,
			depth: false,
			powerPreference: 'high-performance'
		});
		const hide = () => (canvas.style.visibility = 'hidden');
		canvas.addEventListener('webglcontextlost', hide);
		if (gl) return new Stage(canvas, gl);
		hide();
		return null;
	}

	private constructor(
		readonly canvas: HTMLCanvasElement,
		readonly gl: WebGL2RenderingContext
	) {
		watchGpu(gl);
		this.image = compileProgram(gl, IMAGE_VERTEX, IMAGE_FRAGMENT);
		this.at = Object.fromEntries(
			['uPlace', 'uPart', 'uAlpha'].map((name) => [name, gl.getUniformLocation(this.image, name)])
		);
		this.lights = new Lights(this);
		this.blasts = new Blasts(this);
		this.shotModels = new ShotModels(this);
	}

	get lost(): boolean {
		return this.gl.isContextLost();
	}

	/** Pixels across what's being drawn on. */
	get width(): number {
		return this.output?.width ?? this.canvas.width;
	}

	get height(): number {
		return this.output?.height ?? this.canvas.height;
	}

	/** Pixels for each unit. */
	get scale(): number {
		return this.view.scale;
	}

	/** Where the units start from, in pixels. */
	get origin(): [number, number] {
		return [this.view.left, this.view.top];
	}

	/** How solid whatever is drawn next is. */
	get alpha(): number {
		return this.view.alpha;
	}

	set alpha(alpha: number) {
		this.view.alpha = alpha;
	}

	/** Starts a frame with this many pixels for each unit. */
	begin(scale: number, left = 0, top = 0): void {
		this.view = { scale, left, top, alpha: 1 };
		const { gl } = this;
		if (!this.output) this.trim();
		this.startFull();
		gl.clearColor(0, 0, 0, 0);
		gl.clear(gl.COLOR_BUFFER_BIT);
	}

	/** Lets go of pictures made for a much larger canvas, as after the resolution is turned down. */
	private trim(): void {
		const { width, height } = this.canvas;
		for (const benches of [this.models, this.flats]) {
			const large = benches[PICTURE_SIDES.length];
			if (!large || large.width * large.height <= width * height * ROOMY) continue;
			this.discard(large);
			benches[PICTURE_SIDES.length] = null;
		}
	}

	/** Runs `draw`, then puts the place, scale and alpha back. */
	within(draw: () => void): void {
		const { view } = this;
		this.view = { ...view };
		draw();
		this.view = view;
	}

	translate(x: number, y: number): void {
		this.view.left += x * this.view.scale;
		this.view.top += y * this.view.scale;
	}

	zoom(scale: number): void {
		this.view.scale *= scale;
	}

	projectEffects(camera: EffectCamera, cx: number, cy: number): void {
		this.view.projection = { camera, cx, cy, pixels: this.view.scale };
	}

	setClarity(clarity: number): void {
		this.view.clarity = clarity;
	}

	get effectRotation() {
		return this.view.projection?.camera.rotate;
	}

	get perspectiveEffects(): boolean {
		return !!this.view.projection;
	}

	effectPoint(x: number, y: number): { x: number; y: number; scale: number } {
		const { projection, scale, left, top } = this.view;
		if (!projection) return { x: x * scale + left, y: y * scale + top, scale };
		const { camera, cx, cy, pixels } = projection;
		const point = camera.project({ x: x + left / scale - cx, y: y + top / scale - cy });
		return { x: point.x * pixels, y: point.y * pixels, scale: point.scale * pixels };
	}

	effectLine(
		x0: number,
		y0: number,
		x1: number,
		y1: number
	): [number, number, number, number, number] | null {
		const { projection, scale, left, top } = this.view;
		if (!projection)
			return [x0 * scale + left, y0 * scale + top, x1 * scale + left, y1 * scale + top, scale];
		const { camera, cx, cy, pixels } = projection;
		const x = left / scale - cx;
		const y = top / scale - cy;
		const segment = camera.segment({ x: x0 + x, y: y0 + y }, { x: x1 + x, y: y1 + y });
		if (!segment) return null;
		const [a, b] = segment;
		return [
			a.x * pixels,
			a.y * pixels,
			b.x * pixels,
			b.y * pixels,
			((2 * a.scale * b.scale) / (a.scale + b.scale)) * pixels
		];
	}

	private reset(): void {
		const { gl } = this;
		gl.disable(gl.SCISSOR_TEST);
		gl.disable(gl.DEPTH_TEST);
		gl.disable(gl.CULL_FACE);
		gl.enable(gl.BLEND);
		gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
		gl.depthMask(true);
		gl.activeTexture(gl.TEXTURE0);
		gl.bindVertexArray(null);
	}

	/** Gets ready to draw straight onto all of the stage. */
	startFull(): void {
		const { gl } = this;
		this.reset();
		gl.bindFramebuffer(gl.FRAMEBUFFER, this.output?.framebuffer ?? null);
		gl.viewport(0, 0, this.width, this.height);
		if (this.clip && !this.output) {
			gl.enable(gl.SCISSOR_TEST);
			gl.scissor(...this.clip);
		}
	}

	/**
	 * Runs `draw` with only a box of the canvas drawn on, such as a picture's place in a window. The
	 * box is in CSS pixels from the canvas's top left corner.
	 */
	clipped(x: number, y: number, w: number, h: number, draw: () => void): void {
		const pixels = this.canvas.width / (this.canvas.clientWidth || 1);
		const [left, right] = [Math.round(x * pixels), Math.round((x + w) * pixels)];
		const [top, bottom] = [Math.round(y * pixels), Math.round((y + h) * pixels)];
		this.clip = [left, this.canvas.height - bottom, right - left, bottom - top];
		try {
			this.within(draw);
		} finally {
			this.clip = null;
			this.startFull();
		}
	}

	/**
	 * Gets ready to draw a picture of this many pixels, to put on the stage with `paint`. It's in the
	 * top left corner of something larger, whose height is returned. Models get depth and smooth edges.
	 */
	startPicture(columns: number, rows: number, models: boolean): number {
		const { gl } = this;
		this.reset();
		const samples = models && graphics.smoothing ? SAMPLES : 0;
		const benches = models ? this.models : this.flats;
		const side = pictureSide(columns, rows);
		const slot = side ? PICTURE_SIDES.indexOf(side) : PICTURE_SIDES.length;
		const old = benches[slot];
		let bench = old;
		if (!old || old.width < columns || old.height < rows || old.samples !== samples) {
			const grown = old?.samples === samples ? old : null;
			if (old) this.discard(old);
			bench = this.build(
				side ?? Math.max(columns, grown?.width ?? 0),
				side ?? Math.max(rows, grown?.height ?? 0),
				samples,
				models
			);
			benches[slot] = bench;
		}
		this.bench = bench;
		const { smooth, plain, height } = bench!;
		gl.bindFramebuffer(gl.FRAMEBUFFER, smooth ?? plain);
		gl.viewport(0, height - rows, columns, rows);
		gl.enable(gl.SCISSOR_TEST);
		// A little more than is drawn, as scaling the picture blends in the pixels just outside it.
		gl.scissor(0, Math.max(0, height - rows - 2), columns + 2, rows + 2);
		gl.clearColor(0, 0, 0, 0);
		gl.clear(models ? gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT : gl.COLOR_BUFFER_BIT);
		gl.scissor(0, height - rows, columns, rows);
		if (models) {
			gl.enable(gl.DEPTH_TEST);
			gl.disable(gl.BLEND);
		}
		return height;
	}

	private build(width: number, height: number, samples: number, depth: boolean): Workbench {
		const { gl } = this;
		const { texture, framebuffer: plain } = textureTarget(gl, width, height);
		const buffers: WebGLRenderbuffer[] = [];
		const attach = (format: number, point: number) => {
			const buffer = gl.createRenderbuffer();
			buffers.push(buffer);
			gl.bindRenderbuffer(gl.RENDERBUFFER, buffer);
			gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, format, width, height);
			gl.framebufferRenderbuffer(gl.FRAMEBUFFER, point, gl.RENDERBUFFER, buffer);
		};
		const smooth = samples ? gl.createFramebuffer() : null;
		gl.bindFramebuffer(gl.FRAMEBUFFER, smooth ?? plain);
		if (smooth) attach(gl.RGBA8, gl.COLOR_ATTACHMENT0);
		if (depth) attach(gl.DEPTH_COMPONENT24, gl.DEPTH_ATTACHMENT);
		return { width, height, samples, plain, texture, smooth, buffers };
	}

	private discard({ plain, texture, smooth, buffers }: Workbench): void {
		const { gl } = this;
		gl.deleteFramebuffer(plain);
		gl.deleteFramebuffer(smooth);
		gl.deleteTexture(texture);
		for (const buffer of buffers) gl.deleteRenderbuffer(buffer);
	}

	/** Smooths the edges in the picture that was just drawn, where they are. */
	private finish(columns: number, rows: number): Workbench {
		const { gl } = this;
		const bench = this.bench!;
		const { width, height, smooth, plain } = bench;
		if (smooth) {
			gl.disable(gl.SCISSOR_TEST);
			gl.bindFramebuffer(gl.READ_FRAMEBUFFER, smooth);
			gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, plain);
			const area = [
				0,
				Math.max(0, height - rows - 2),
				Math.min(width, columns + 2),
				height
			] as const;
			gl.blitFramebuffer(...area, ...area, gl.COLOR_BUFFER_BIT, gl.NEAREST);
		}
		return bench;
	}

	/** Puts the picture that was just drawn at (`x`, `y`), stretched to `w` by `h`. */
	paint(columns: number, rows: number, x: number, y: number, w: number, h: number): void {
		const { width, height, texture } = this.finish(columns, rows);
		this.put(texture, x, y, w, h, [0, 1, columns / width, 1 - rows / height]);
	}

	/**
	 * Puts squares cut out of the picture that was just drawn all over the stage, `cell` pixels to a
	 * side. Each of `cells` is where its left top corner is in the picture, and then on the canvas.
	 */
	paintCells(
		columns: number,
		rows: number,
		cell: number,
		cells: [number, number, number, number][]
	): void {
		const { width, height, texture } = this.finish(columns, rows);
		const { scale, left, top } = this.view;
		const side = cell / scale;
		for (const [u, v, x, y] of cells)
			this.put(texture, (x - left) / scale, (y - top) / scale, side, side, [
				u / width,
				1 - v / height,
				(u + cell) / width,
				1 - (v + cell) / height
			]);
	}

	/** Draws a texture, or `part` of it: its left, top, right and bottom, where up is 1. */
	put(
		texture: WebGLTexture,
		x: number,
		y: number,
		w: number,
		h: number,
		part = [0, 1, 1, 0]
	): void {
		const { gl, at, width, height } = this;
		const { scale, left, top, alpha, clarity = 1 } = this.view;
		this.startFull();
		gl.useProgram(this.image);
		gl.bindTexture(gl.TEXTURE_2D, texture);
		const across = (value: number) => ((value * scale + left) / width) * 2 - 1;
		const down = (value: number) => 1 - ((value * scale + top) / height) * 2;
		gl.uniform4f(at.uPlace, across(x), down(y), across(x + w), down(y + h));
		gl.uniform4fv(at.uPart, part);
		gl.uniform1f(at.uAlpha, alpha * clarity);
		gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
	}

	/** Covers the whole stage with a color, as shown on screen. */
	fill(color: [number, number, number], alpha: number): void {
		const { gl } = this;
		this.startFull();
		gl.useProgram(this.image);
		gl.bindTexture(gl.TEXTURE_2D, this.blank());
		gl.uniform4f(this.at.uPlace, -1, 1, 1, -1);
		gl.uniform4f(this.at.uPart, 0, 0, 1, 1);
		gl.uniform1f(this.at.uAlpha, alpha);
		gl.blendColor(...color, 1);
		gl.blendFunc(gl.CONSTANT_COLOR, gl.ONE_MINUS_SRC_ALPHA);
		gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
	}

	private blank(): WebGLTexture {
		if (this.white) return this.white;
		const { gl } = this;
		const { texture, framebuffer } = textureTarget(gl, 1, 1);
		gl.bindTexture(gl.TEXTURE_2D, texture);
		const white = new Uint8Array([255, 255, 255, 255]);
		gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, white);
		this.startFull();
		gl.deleteFramebuffer(framebuffer);
		gl.useProgram(this.image);
		gl.bindTexture(gl.TEXTURE_2D, texture);
		return (this.white = texture);
	}

	/** A copy of everything on the stage so far, for things that bend what's behind them. */
	copy(): WebGLTexture {
		this.behind = this.copyTo(this.behind);
		return this.behind.texture;
	}

	/**
	 * Copies the stage into `old`, or into a new one if that has another size. Blitting keeps it on the
	 * graphics card, while `copyTexSubImage2D` can be very slow in Firefox on Linux.
	 */
	private copyTo(old: Copy | null): Copy {
		const { gl, width, height } = this;
		let copy = old;
		if (copy?.width !== width || copy.height !== height) {
			if (copy) this.drop(copy);
			copy = { ...textureTarget(gl, width, height), width, height };
		}
		this.startFull();
		gl.disable(gl.SCISSOR_TEST);
		gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, copy.framebuffer);
		const all = [0, 0, width, height] as const;
		gl.blitFramebuffer(...all, ...all, gl.COLOR_BUFFER_BIT, gl.NEAREST);
		this.startFull();
		return copy;
	}

	private drop({ texture, framebuffer }: Copy): void {
		this.gl.deleteFramebuffer(framebuffer);
		this.gl.deleteTexture(texture);
	}

	/** Keeps a copy of everything on the stage so far, for `putBack` in later frames. */
	keep(): void {
		this.kept = this.copyTo(this.kept);
	}

	putBack(): void {
		const { kept } = this;
		if (!kept) return;
		this.within(() => {
			this.view = { scale: 1, left: 0, top: 0, alpha: 1 };
			this.put(kept.texture, 0, 0, kept.width, kept.height);
		});
	}

	/** Lets go of what `keep` kept. */
	forget(): void {
		if (this.kept) this.drop(this.kept);
		this.kept = null;
	}

	redirect(target: NonNullable<Stage['output']>): () => void {
		const { output, view } = this;
		this.output = target;
		return () => {
			this.output = output;
			this.view = view;
		};
	}

	/**
	 * Draws something out of sight, then puts it on a 2D canvas, at the scale that has. With `glowing`
	 * light that's on nothing solid shows too.
	 */
	print(ctx: CanvasRenderingContext2D, draw: () => void, glowing = false): void {
		const { gl, view } = this;
		const { width, height } = ctx.canvas;
		if (!width || !height || this.lost) return;
		const { texture, framebuffer } = textureTarget(gl, width, height);
		this.output = { framebuffer, width, height };
		const { a, e, f } = ctx.getTransform();
		this.begin(a, e, f);
		draw();
		this.startFull();
		const bytes = new Uint8Array(width * height * 4);
		gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, bytes);
		ctx.putImageData(upright(bytes, width, height, glowing), 0, 0);
		this.output = null;
		this.view = view;
		gl.bindFramebuffer(gl.FRAMEBUFFER, null);
		gl.deleteFramebuffer(framebuffer);
		gl.deleteTexture(texture);
	}

	/**
	 * The same for a picture that's drawn again every frame. It shows up a frame or so later, as
	 * waiting for the graphics card would hold up the page. Returns whether the canvas has one yet.
	 * Only one canvas at a time can have this.
	 */
	printLive(ctx: CanvasRenderingContext2D, draw: () => void): boolean {
		const { gl, view } = this;
		const { canvas } = ctx;
		const { width, height } = canvas;
		if (!width || !height || this.lost) return false;
		if (this.live?.canvas !== canvas || this.live.width !== width || this.live.height !== height) {
			this.dropLive();
			const pixels = gl.createBuffer()!;
			gl.bindBuffer(gl.PIXEL_PACK_BUFFER, pixels);
			gl.bufferData(gl.PIXEL_PACK_BUFFER, width * height * 4, gl.STREAM_READ);
			gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
			this.live = {
				...textureTarget(gl, width, height),
				canvas,
				width,
				height,
				pixels,
				bytes: new Uint8Array(width * height * 4),
				coming: null,
				shown: false
			};
		}
		const { live } = this;
		if (live.coming) {
			if (gl.clientWaitSync(live.coming, 0, 0) === gl.TIMEOUT_EXPIRED) return live.shown;
			gl.deleteSync(live.coming);
			live.coming = null;
			gl.bindBuffer(gl.PIXEL_PACK_BUFFER, live.pixels);
			gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, live.bytes);
			gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
			ctx.putImageData(upright(live.bytes, width, height, false), 0, 0);
			live.shown = true;
		}
		this.output = { framebuffer: live.framebuffer, width, height };
		const { a, e, f } = ctx.getTransform();
		this.begin(a, e, f);
		draw();
		this.startFull();
		gl.bindBuffer(gl.PIXEL_PACK_BUFFER, live.pixels);
		gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, 0);
		gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
		live.coming = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
		gl.flush();
		this.output = null;
		this.view = view;
		gl.bindFramebuffer(gl.FRAMEBUFFER, null);
		return live.shown;
	}

	private dropLive(): void {
		const { gl, live } = this;
		if (!live) return;
		gl.deleteSync(live.coming);
		gl.deleteBuffer(live.pixels);
		gl.deleteFramebuffer(live.framebuffer);
		gl.deleteTexture(live.texture);
		this.live = null;
	}

	/** Lets go of everything that was made with it. */
	dispose(): void {
		void afterPaint().then(() => this.gl.getExtension('WEBGL_lose_context')?.loseContext());
	}
}

/** A solid pixel's alpha, in the byte order of every computer that runs browsers. */
const OPAQUE = 0xff000000;

/**
 * WebGL's pixels start at the bottom and are darkened by their alpha, unlike those of an image. Light
 * has no alpha, so with `glowing` it gets as much as it's bright.
 */
function upright(bytes: Uint8Array, width: number, height: number, glowing: boolean): ImageData {
	const image = new ImageData(width, height);
	const { data } = image;
	const whole = new Uint32Array(bytes.buffer);
	const wholeTo = new Uint32Array(data.buffer);
	for (let row = 0; row < height; row++) {
		let from = (height - 1 - row) * width * 4;
		let to = row * width * 4;
		for (let i = 0; i < width; i++, from += 4, to += 4) {
			const alpha = glowing
				? Math.max(bytes[from], bytes[from + 1], bytes[from + 2], bytes[from + 3])
				: bytes[from + 3];
			if (!alpha) continue;
			if (alpha === 255) {
				wholeTo[to >> 2] = whole[from >> 2] | OPAQUE;
				continue;
			}
			const solid = 255 / alpha;
			data[to] = bytes[from] * solid;
			data[to + 1] = bytes[from + 1] * solid;
			data[to + 2] = bytes[from + 2] * solid;
			data[to + 3] = alpha;
		}
	}
	return image;
}
