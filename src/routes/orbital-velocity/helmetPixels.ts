import type { PilotHelmet } from '$lib/types/orbitalVelocity';
import type { BarPalette } from '$lib/types/ovBars';
import { INK, mix, rgb, sheet, threshold, WHITE, type Rgb } from './barPixels';
import type { HelmetPose, HelmetStudio } from './helmetRenderer';

/** The colors that catch the left, right and top edges of a helmet. */
type EdgeLights = Pick<BarPalette, 'neon' | 'second' | 'lamp'>;

/** For everywhere but in a bar, which has colors of its own. */
const LIGHTS: EdgeLights = { neon: '#5cc8ff', second: '#9a7bff', lamp: '#fff0d0' };
/** About how many pixels a helmet is drawn with from side to side. */
const ACROSS = 64;
/** Each pixel is made from this many across, so thin parts of a helmet aren't lost. */
const FINER = 4;
/** How far down a helmet's picture its shoulders start, which are out of the lamp's light. */
const SHOULDERS = 46 / 68;
export const SHADOW: Rgb = [26, 12, 52];

/** The few colors something is drawn with, from those it's made of. */
export function inksOf(colors: Rgb[]): Rgb[] {
	const ramps = colors.flatMap((color) => {
		return [
			mix(SHADOW, color, 0.16),
			mix(SHADOW, color, 0.4),
			mix(SHADOW, color, 0.7),
			color,
			mix(color, WHITE, 0.45)
		];
	});
	return [...ramps, INK, WHITE, [52, 48, 70], [104, 104, 132]];
}

const nearest = (list: Rgb[], r: number, g: number, b: number): Rgb => {
	let best = list[0];
	let least = Infinity;
	for (const ink of list) {
		const off = (ink[0] - r) ** 2 * 0.3 + (ink[1] - g) ** 2 * 0.59 + (ink[2] - b) ** 2 * 0.2;
		if (off < least) [best, least] = [ink, off];
	}
	return best;
};

/** Draws a pilot in pixel art, `size` pixels square, with colored light on the edges. */
export function pixelHelmet(
	studio: HelmetStudio,
	helmet: PilotHelmet,
	pose: HelmetPose,
	size: number,
	lights = LIGHTS
): HTMLCanvasElement {
	const large = document.createElement('canvas');
	studio.draw(large, helmet, pose, size * FINER);
	const body = lights === LIGHTS ? 0.8 : 0.62;
	const list = inksOf(Object.values(helmet.colors).map(rgb));
	return pixelate(large, size, list, lights, (y) => (y > SHOULDERS * size ? body : 0.95));
}

/** Draws a picture in pixel art, `size` pixels square, with colored light on the edges. `shade` darkens rows of it. */
export function pixelate(
	from: CanvasImageSource,
	size: number,
	list: Rgb[],
	lights = LIGHTS,
	shade: (y: number) => number = () => 0.95
): HTMLCanvasElement {
	const { canvas, ctx } = sheet(size, size);
	ctx.imageSmoothingQuality = 'high';
	ctx.drawImage(from, 0, 0, size, size);
	const image = ctx.getImageData(0, 0, size, size);
	const { data } = image;
	const seen = data.slice();
	const solid = (x: number, y: number) =>
		y >= size || (x >= 0 && x < size && y >= 0 && seen[(y * size + x) * 4 + 3] > 110);
	const thick = size > 56;
	const [neon, second, lamp] = [lights.neon, lights.second, lights.lamp].map(rgb);
	for (let y = 0; y < size; y++)
		for (let x = 0; x < size; x++) {
			const at = (y * size + x) * 4;
			let color: Rgb | null = null;
			if (solid(x, y)) {
				const jitter = (threshold(x, y) - 0.5) * 26;
				const light = shade(y);
				const [r, g, b] = [0, 1, 2].map(
					(part) => 255 * (seen[at + part] / 255) ** 1.2 * light + jitter
				);
				color = nearest(list, r, g, b);
				if (!solid(x - 1, y) || (thick && !solid(x - 2, y))) color = mix(color, neon, 0.72);
				else if (!solid(x + 1, y) || (thick && !solid(x + 2, y))) color = mix(color, second, 0.72);
				else if (!solid(x, y - 1)) color = mix(color, lamp, 0.6);
				else if (thick && !solid(x - 4, y) && threshold(x, y) < 0.5) color = mix(color, neon, 0.4);
				else if (thick && !solid(x + 4, y) && threshold(x, y) < 0.5)
					color = mix(color, second, 0.4);
			} else if (solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1) || solid(x, y + 1))
				color = INK;
			if (color) data.set(color, at);
			data[at + 3] = color ? 255 : 0;
		}
	ctx.putImageData(image, 0, 0);
	return canvas;
}

/** How many pixels of pixel art go across a square canvas on the page, and how many of its own each takes up. */
export function gridOn(onto: HTMLCanvasElement) {
	const ratio = window.devicePixelRatio || 1;
	const width = Math.round(onto.clientWidth * ratio);
	const step = Math.round(Math.max(2 * ratio, width / ACROSS));
	return { width, step, size: Math.ceil(width / step) };
}

/** Fills a canvas with pixel art that was made for its grid. */
export function layPixels(
	onto: HTMLCanvasElement,
	art: HTMLCanvasElement,
	{ width, step, size }: ReturnType<typeof gridOn>
): void {
	if (onto.width !== width) onto.width = onto.height = width;
	const ctx = onto.getContext('2d')!;
	const left = Math.round((width - size * step) / 2);
	ctx.setTransform(1, 0, 0, 1, 0, 0);
	ctx.clearRect(0, 0, width, width);
	ctx.imageSmoothingEnabled = false;
	ctx.drawImage(art, left, 0, size * step, size * step);
}

/** Fills a square canvas on the page with a pilot in pixel art, each pixel as large as the next. */
export function drawPixelHelmet(
	studio: HelmetStudio,
	onto: HTMLCanvasElement,
	helmet: PilotHelmet,
	pose: HelmetPose
): void {
	const grid = gridOn(onto);
	if (grid.width) layPixels(onto, pixelHelmet(studio, helmet, pose, grid.size), grid);
}
