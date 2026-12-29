export type Rgb = [number, number, number];

/** A light in a bar: where it is, how far it reaches, and how strong it is. */
export interface BarLight {
	x: number;
	y: number;
	reach: number;
	color: Rgb;
	power: number;
	/** How much of it hangs in the air, as in smoke. */
	haze?: number;
}

export const INK: Rgb = [8, 6, 16];
export const WHITE: Rgb = [255, 250, 240];

export const rgb = (hex: string): Rgb => [
	parseInt(hex.slice(1, 3), 16),
	parseInt(hex.slice(3, 5), 16),
	parseInt(hex.slice(5, 7), 16)
];

export const css = ([r, g, b]: Rgb, alpha = 1) =>
	`rgba(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)}, ${alpha})`;

export const mix = (from: Rgb, to: Rgb, part: number): Rgb => [
	from[0] + (to[0] - from[0]) * part,
	from[1] + (to[1] - from[1]) * part,
	from[2] + (to[2] - from[2]) * part
];

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(
	(step) => (step + 0.5) / 16
);

/** How far along to the next color a pixel has to be to get it, in the pattern old games used. */
export const threshold = (x: number, y: number) => BAYER[(y & 3) * 4 + (x & 3)];

export interface Sheet {
	canvas: HTMLCanvasElement;
	ctx: CanvasRenderingContext2D;
}

export function sheet(width: number, height: number): Sheet {
	const canvas = document.createElement('canvas');
	canvas.width = width;
	canvas.height = height;
	return { canvas, ctx: canvas.getContext('2d', { willReadFrequently: true })! };
}

/** Fills whole pixels, so nothing gets soft edges. */
export function box(
	ctx: CanvasRenderingContext2D,
	color: Rgb | string,
	x: number,
	y: number,
	width = 1,
	height = 1
): void {
	ctx.fillStyle = typeof color === 'string' ? color : css(color);
	ctx.fillRect(Math.round(x), Math.round(y), Math.round(width), Math.round(height));
}

/** A line of single pixels. */
export function thread(
	ctx: CanvasRenderingContext2D,
	color: Rgb | string,
	[x0, y0]: [number, number],
	[x1, y1]: [number, number]
): void {
	const steps = Math.max(1, Math.abs(Math.round(x1 - x0)), Math.abs(Math.round(y1 - y0)));
	for (let step = 0; step <= steps; step++)
		box(ctx, color, x0 + ((x1 - x0) * step) / steps, y0 + ((y1 - y0) * step) / steps);
}

/** Draws rows of letters, each a color from `colors`. Anything else is left clear. */
export function stamp(
	ctx: CanvasRenderingContext2D,
	rows: readonly string[],
	colors: Record<string, Rgb | string>,
	x: number,
	y: number
): void {
	rows.forEach((row, down) =>
		[...row].forEach((letter, across) => {
			if (letter in colors) box(ctx, colors[letter], x + across, y + down);
		})
	);
}

/** Lights what's drawn on `paint` in steps, and lays `glow` over it, which shines by itself. */
export function light(
	paint: Sheet,
	glow: Sheet,
	lights: BarLight[],
	ambient: Rgb,
	steps = 9
): ImageData {
	const { width, height } = paint.canvas;
	const seen = paint.ctx.getImageData(0, 0, width, height);
	const { data } = seen;
	const own = glow.ctx.getImageData(0, 0, width, height).data;
	const sum = new Float32Array(width * height * 3);
	const air = new Float32Array(width * height * 3);
	for (const { x, y, reach, color, power, haze = 0.08 } of lights) {
		const [r, g, b] = color.map((part) => (part / 255) * power);
		const right = Math.min(width, Math.ceil(x + reach));
		const bottom = Math.min(height, Math.ceil(y + reach));
		for (let v = Math.max(0, Math.floor(y - reach)); v < bottom; v++)
			for (let u = Math.max(0, Math.floor(x - reach)); u < right; u++) {
				const near = 1 - Math.hypot(u - x, v - y) / reach;
				if (near <= 0) continue;
				const fall = near * near;
				const at = (v * width + u) * 3;
				sum[at] += r * fall;
				sum[at + 1] += g * fall;
				sum[at + 2] += b * fall;
				const hung = fall * haze;
				air[at] += r * hung;
				air[at + 1] += g * hung;
				air[at + 2] += b * hung;
			}
	}
	for (let pixel = 0; pixel < width * height; pixel++) {
		const at = pixel * 4;
		const cut = threshold(pixel % width, Math.floor(pixel / width));
		const alpha = own[at + 3] / 255;
		for (let part = 0; part < 3; part++) {
			const lit = Math.floor((ambient[part] + sum[pixel * 3 + part]) * steps + cut) / steps;
			const hung = (Math.floor(air[pixel * 3 + part] * 24 + cut) / 24) * 255;
			const from = data[at + part] * Math.min(lit, 2.2) + hung;
			data[at + part] = from + (own[at + part] - from) * alpha;
		}
	}
	return seen;
}
