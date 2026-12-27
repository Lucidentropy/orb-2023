import { toHex } from '$lib/orbitalVelocity/colors';
import { seededRandom, type Random } from '$lib/orbitalVelocity/random';
import type { LinearColor, MapNebula } from '$lib/types/orbitalVelocity';

/** A cloud on a canvas of its own, and the part of the map it covers, in map units. */
export interface NebulaPicture {
	canvas: HTMLCanvasElement;
	left: number;
	top: number;
	/** Its width and its height. */
	size: number;
}

/** Canvas pixels to a map unit. The clouds are soft, so they stay sharp enough zoomed in. */
const RESOLUTION = 0.7;
/** Cells across the noise that breaks the clouds up into wisps. */
const NOISE_SIZE = 96;

const painted = new Map<string, NebulaPicture>();

const mix = (a: LinearColor, b: LinearColor, t: number): LinearColor =>
	a.map((part, i) => part + (b[i] - part) * t) as LinearColor;

/** Roughly normal, from -1 to 1, so blobs gather toward the middle. */
const lump = (random: Random) => (random() + random() + random() - 1.5) / 1.5;

/** Smooth value noise in a few octaves, as the alpha of a small canvas. */
function noiseCanvas(random: Random): HTMLCanvasElement {
	const canvas = document.createElement('canvas');
	canvas.width = canvas.height = NOISE_SIZE;
	const ctx = canvas.getContext('2d')!;
	const image = ctx.createImageData(NOISE_SIZE, NOISE_SIZE);
	const octaves = [8, 16, 32].map((cells) => ({
		cells,
		grid: Array.from({ length: (cells + 1) * (cells + 1) }, () => random())
	}));
	const smooth = (t: number) => t * t * (3 - 2 * t);
	for (let y = 0; y < NOISE_SIZE; y++)
		for (let x = 0; x < NOISE_SIZE; x++) {
			let value = 0;
			let total = 0;
			octaves.forEach(({ cells, grid }, i) => {
				const [fx, fy] = [(x / NOISE_SIZE) * cells, (y / NOISE_SIZE) * cells];
				const [ix, iy] = [Math.floor(fx), Math.floor(fy)];
				const [tx, ty] = [smooth(fx - ix), smooth(fy - iy)];
				const at = (cx: number, cy: number) => grid[cy * (cells + 1) + cx];
				const top = at(ix, iy) + (at(ix + 1, iy) - at(ix, iy)) * tx;
				const bottom = at(ix, iy + 1) + (at(ix + 1, iy + 1) - at(ix, iy + 1)) * tx;
				const weight = 1 / (i + 1);
				value += (top + (bottom - top) * ty) * weight;
				total += weight;
			});
			// Ridged a little, so the gas has edges rather than just getting thinner.
			const ridged = 1 - Math.abs(value / total - 0.5) * 2;
			const at = (y * NOISE_SIZE + x) * 4;
			image.data[at + 3] = Math.round((0.25 + 0.75 * ridged ** 1.6) * 255);
		}
	ctx.putImageData(image, 0, 0);
	return canvas;
}

function paintNebula(nebula: MapNebula): NebulaPicture {
	const random = seededRandom(nebula.seed * 4421);
	const size = nebula.radius * nebula.stretch * 2.9;
	const [cornerX, cornerY] = [nebula.x - size / 2, nebula.y - size / 2];
	const canvas = document.createElement('canvas');
	canvas.width = canvas.height = Math.ceil(size * RESOLUTION);
	const ctx = canvas.getContext('2d')!;
	ctx.globalCompositeOperation = 'lighter';
	const [cos, sin] = [Math.cos(nebula.angle), Math.sin(nebula.angle)];
	const toCanvas = (along: number, across: number) => {
		const x = nebula.x + along * cos - across * sin;
		const y = nebula.y + along * sin + across * cos;
		return [(x - cornerX) * RESOLUTION, (y - cornerY) * RESOLUTION];
	};
	const blob = (x: number, y: number, radius: number, color: LinearColor, alpha: number) => {
		const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
		const hex = toHex(color.map((part) => Math.min(1, part)) as LinearColor);
		gradient.addColorStop(
			0,
			hex +
				Math.round(alpha * 255)
					.toString(16)
					.padStart(2, '0')
		);
		gradient.addColorStop(1, hex + '00');
		ctx.fillStyle = gradient;
		ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
	};
	const r = nebula.radius * RESOLUTION;
	for (let i = 0; i < 70; i++) {
		const [x, y] = toCanvas(
			lump(random) * nebula.radius * nebula.stretch,
			lump(random) * nebula.radius
		);
		blob(
			x,
			y,
			r * (0.18 + random() * 0.4),
			mix(nebula.color, nebula.accent, random() ** 2),
			0.06 + random() * 0.07
		);
	}
	for (let i = 0; i < 14; i++) {
		const [x, y] = toCanvas(
			lump(random) * nebula.radius * nebula.stretch * 0.5,
			lump(random) * nebula.radius * 0.5
		);
		blob(
			x,
			y,
			r * (0.05 + random() * 0.12),
			mix(nebula.color, [1, 1, 1], 0.35),
			0.08 + random() * 0.1
		);
	}
	const noise = noiseCanvas(random);
	ctx.globalCompositeOperation = 'destination-in';
	ctx.imageSmoothingEnabled = true;
	const [left, top] = toCanvas(-nebula.radius * nebula.stretch * 1.3, -nebula.radius * 1.3);
	ctx.save();
	ctx.translate(left, top);
	ctx.rotate(nebula.angle);
	const span = nebula.radius * RESOLUTION * 2.6;
	ctx.drawImage(noise, 0, 0, span * nebula.stretch, span);
	ctx.restore();
	return { canvas, left: cornerX, top: cornerY, size };
}

/** A nebula's picture, made once and kept. */
export function nebulaPicture(nebula: MapNebula): NebulaPicture {
	const known = painted.get(nebula.id);
	if (known) return known;
	const picture = paintNebula(nebula);
	painted.set(nebula.id, picture);
	return picture;
}
