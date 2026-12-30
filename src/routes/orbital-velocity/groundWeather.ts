import { hashText, seededRandom } from '$lib/orbitalVelocity/random';
import type { LinearColor, Planet } from '$lib/types/orbitalVelocity';
import type { GroundCamera } from './groundView';

/** How often it's drawn, in ms: often enough to look smooth, and light on the battery. */
const FRAME_MS = 1000 / 40;
/** How far the bits in the air reach to each side, up and ahead, in meters. */
const AROUND = { across: 70, up: 46, near: 9, far: 110 };
/** The sheets of snow or sand that slide over the ground: how far off they are, in meters. */
const SHEETS = { near: 1.6, far: 26 };
/** The small copy of the picture that's searched for lava and bright snow. */
const SMALL = { width: 240, height: 150 };

const mix = (a: readonly number[], b: readonly number[], t: number) =>
	a.map((part, i) => part + (b[i] - part) * t);
const css = (color: readonly number[], alpha = 1) =>
	`rgb(${color.map((part) => Math.round(255 * Math.min(1, Math.max(0, part)) ** (1 / 2.2))).join(' ')} / ${alpha})`;

interface Weather {
	/** Bits in the air, and how large they are in meters. */
	bits: number;
	size: number;
	color: readonly number[];
	/** How solid each bit is. */
	solid: number;
	/** Meters a second along the ground, and up. */
	wind: number;
	rise: number;
	/** How many sheets slide over the ground, and how thick they are. */
	sheets: number;
	thick: number;
	/** Bits that glow by themselves flicker. */
	embers: boolean;
}

/** What the air carries over each kind of land. Without air nothing moves. */
function weatherOf({ surface, atmosphere }: Planet): Weather | null {
	if (!atmosphere) return null;
	const pale = mix(atmosphere.color, [1, 1, 1], 0.6);
	const strong = 0.6 + Math.min(1, atmosphere.haze) * 0.6;
	const still = { rise: 0, embers: false };
	switch (surface.type) {
		case 'ice':
			return {
				...still,
				bits: 260,
				size: 0.06,
				color: mix(pale, [1, 1, 1], 0.7),
				solid: 0.75,
				wind: 9,
				rise: -1.1,
				sheets: 22,
				thick: 0.6 * strong
			};
		case 'dunes':
			return {
				...still,
				bits: 130,
				size: 0.05,
				color: mix(surface.colors.primary, pale, 0.45),
				solid: 0.5,
				wind: 12,
				sheets: 24,
				thick: 0.55 * strong
			};
		case 'lava':
			return {
				bits: 90,
				size: 0.09,
				color: mix(surface.colors.glow, [1, 0.85, 0.6], 0.25),
				solid: 0.9,
				wind: 2.2,
				rise: 2.6,
				sheets: 9,
				thick: 0.26 * strong,
				embers: true
			};
		case 'cratered':
			return {
				...still,
				bits: 40,
				size: 0.045,
				color: mix(surface.colors.dust, pale, 0.5),
				solid: 0.35,
				wind: 5,
				sheets: 10,
				thick: 0.3 * strong
			};
		case 'terran':
			return {
				...still,
				bits: 45,
				size: 0.045,
				color: mix(pale, [1, 1, 0.9], 0.5),
				solid: 0.45,
				wind: 1.6,
				rise: 0.1,
				sheets: 9,
				thick: 0.24 * strong
			};
		default:
			return {
				...still,
				bits: 0,
				size: 0,
				color: mix(surface.colors.primary, pale, 0.6),
				solid: 0,
				wind: 14,
				sheets: 16,
				thick: 0.2
			};
	}
}

function canvasOf(width: number, height: number, willReadFrequently = false) {
	const canvas = document.createElement('canvas');
	canvas.width = width;
	canvas.height = height;
	return { canvas, ctx: canvas.getContext('2d', { willReadFrequently })! };
}

function dotOf(color: readonly number[]): HTMLCanvasElement {
	const { canvas, ctx } = canvasOf(32, 32);
	const soft = ctx.createRadialGradient(16, 16, 0, 16, 16, 16);
	soft.addColorStop(0, css(color));
	soft.addColorStop(0.35, css(color, 0.7));
	soft.addColorStop(1, css(color, 0));
	ctx.fillStyle = soft;
	ctx.fillRect(0, 0, 32, 32);
	return canvas;
}

/** A ragged streak of blown snow or sand, thickest along its foot. */
function sheetOf(color: readonly number[], random: () => number): HTMLCanvasElement {
	const [w, h] = [256, 48];
	const { canvas, ctx } = canvasOf(w, h);
	for (let i = 0; i < 190; i++) {
		const along = random();
		const up = random() ** 2.2;
		const long = 18 + random() * 60;
		const x = (0.12 + along * 0.76) * w;
		const y = h * (0.86 - up * 0.72);
		ctx.save();
		ctx.translate(x, y);
		ctx.scale(long / 2, 2 + random() * 5);
		const alpha = 0.13 * (1 - up) * Math.sin(Math.PI * along);
		const soft = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
		soft.addColorStop(0, css(color, alpha));
		soft.addColorStop(1, css(color, 0));
		ctx.fillStyle = soft;
		ctx.beginPath();
		ctx.rect(-1, -1, 2, 2);
		ctx.fill();
		ctx.restore();
	}
	return canvas;
}

/** The parts of the picture that are lava, as a glow to lay over them. Null where there's next to none. */
function lavaIn(ctx: CanvasRenderingContext2D, glow: LinearColor): HTMLCanvasElement | null {
	const { width, height } = SMALL;
	const image = ctx.getImageData(0, 0, width, height);
	const shown = glow.map((part) => part ** (1 / 2.2));
	const length = Math.hypot(...shown);
	let found = 0;
	for (let i = 0; i < image.data.length; i += 4) {
		const part = [0, 1, 2].map((j) => image.data[i + j] / 255);
		const size = Math.hypot(...part);
		const alike = part.reduce((sum, value, j) => sum + value * shown[j], 0) / (size * length || 1);
		const vivid = Math.max(...part) - Math.min(...part);
		const own =
			i / 4 / width < height * 0.3
				? 0
				: Math.max(0, alike - 0.95) * 20 * Math.max(0, vivid - 0.42) * 2.6;
		for (let j = 0; j < 3; j++) image.data[i + j] = shown[j] * 255;
		image.data[i + 3] = Math.min(1, own) * 255;
		found += Math.min(1, own);
	}
	if (found < 20) return null;
	const { canvas, ctx: over } = canvasOf(width, height);
	over.putImageData(image, 0, 0);
	return canvas;
}

/** Bright places on the ground, where ice crystals can catch the sun, as shares of the picture. */
function glintsIn(ctx: CanvasRenderingContext2D, horizon: number, random: () => number) {
	const { width, height } = SMALL;
	const { data } = ctx.getImageData(0, 0, width, height);
	const places: { x: number; y: number; at: number; speed: number }[] = [];
	for (let i = 0; i < 1400 && places.length < 150; i++) {
		const x = random();
		const y = horizon + 0.06 + (1 - horizon - 0.06) * random();
		const from = (Math.floor(y * height) * width + Math.floor(x * width)) * 4;
		if (data[from] + data[from + 1] + data[from + 2] < 390) continue;
		places.push({ x, y, at: random() * 6.28, speed: 0.5 + random() * 1.3 });
	}
	return places;
}

/**
 * Snow, sand or embers on the wind, sheets of it sliding over the ground, and light that comes and
 * goes in lava and on snow, over a finished ground view. Returns what stops it.
 */
export function blowOver(
	canvas: HTMLCanvasElement,
	picture: CanvasImageSource,
	planet: Planet,
	{ across, horizon, eye }: GroundCamera
): () => void {
	const ctx = canvas.getContext('2d')!;
	const { width: w, height: h } = canvas;
	const random = seededRandom(hashText(`weather:${planet.id}`));
	const weather = weatherOf(planet);
	const { surface } = planet;
	const small = canvasOf(SMALL.width, SMALL.height, true).ctx;
	small.drawImage(picture, 0, 0, SMALL.width, SMALL.height);
	const lava = surface.type === 'lava' ? lavaIn(small, surface.colors.glow) : null;
	const glints = surface.type === 'ice' ? glintsIn(small, horizon, random) : [];
	if (!weather && !lava && !glints.length) return () => {};

	const meter = w / 2 / across;
	const toward = random() < 0.5 ? -1 : 1;
	const spark = dotOf([1, 1, 1]);
	const dot = weather && dotOf(weather.color);
	const sheets = weather ? [0, 1, 2].map(() => sheetOf(weather.color, random)) : [];
	const bits = Array.from({ length: weather?.bits ?? 0 }, () => ({
		x: random() * 2 - 1,
		y: random(),
		z: random(),
		size: 0.5 + random(),
		sway: random() * 6.28
	}));
	const slides = Array.from({ length: weather?.sheets ?? 0 }, (_, i) => ({
		x: random(),
		// Closer together far off, where they take less of the picture.
		z: eye * SHEETS.near * (SHEETS.far / SHEETS.near) ** ((i + random()) / (weather?.sheets ?? 1)),
		size: 0.7 + random() * 0.9,
		speed: 0.75 + random() * 0.5,
		at: random() * 6.28,
		look: i % 3
	}));

	function draw(seconds: number) {
		ctx.clearRect(0, 0, w, h);
		const gust = 1 + 0.35 * Math.sin(seconds * 0.31) + 0.2 * Math.sin(seconds * 0.83 + 2);
		if (lava) {
			ctx.globalCompositeOperation = 'lighter';
			ctx.globalAlpha = 0.17 + 0.1 * Math.sin(seconds * 0.9) + 0.05 * Math.sin(seconds * 2.3 + 1);
			ctx.drawImage(lava, 0, 0, w, h);
			ctx.globalCompositeOperation = 'source-over';
		}
		for (const { x, y, at, speed } of glints) {
			const light = Math.max(0, Math.sin(seconds * speed + at)) ** 24;
			if (light < 0.03) continue;
			const size = (1.2 + 2.6 * light) * (0.6 + y) * (w / 900);
			ctx.globalAlpha = light * 0.9;
			ctx.drawImage(spark, x * w - size, y * h - size, size * 2, size * 2);
		}
		if (!weather || !dot) return;
		const blown = seconds * weather.wind * toward;
		for (const { x, z, size, speed, at, look } of slides) {
			const long = ((1.5 * z ** 0.5 * eye ** 0.5 * size * meter) / z) * 2.4;
			const high = long * (0.1 + 0.05 * Math.sin(at));
			const span = w + long * 2;
			const moved = (blown * speed * 1.4 * meter) / z;
			const px = ((((x * span + moved) % span) + span) % span) - long;
			const py = h * horizon + (eye / z) * meter;
			ctx.globalAlpha =
				weather.thick * gust * (0.55 + 0.45 * Math.sin(seconds * 0.37 * speed + at));
			ctx.drawImage(sheets[look], px - long / 2, py - high, long, high * 1.1);
		}
		const { across: wide, up, near, far } = AROUND;
		const [vx, vy] = [weather.wind * toward * gust, weather.rise];
		for (const { x, y, z, size, sway } of bits) {
			const deep = near + z * z * (far - near);
			const side = Math.min(wide, deep * across * 1.3);
			const swing = Math.sin(seconds * 1.3 + sway) * 0.5;
			const bx =
				(((((x + 1) * side + blown * (0.8 + size * 0.3) + swing) % (2 * side)) + 2 * side) %
					(2 * side)) -
				side;
			const tall = Math.min(up, deep * 0.9);
			const by =
				((((y * tall + seconds * vy * size + swing * 0.4) % tall) + tall) % tall) - tall * 0.5;
			const px = w / 2 + (bx / deep) * meter;
			const py = h * horizon - (by / deep) * meter;
			const wideness = Math.max(0.7 * (w / 1000), (weather.size * size * meter) / deep);
			// Fast ones blur along their way, as they do on a photo.
			const long = wideness + ((Math.abs(vx) * 0.006) / deep) * meter;
			const flicker = weather.embers ? 0.55 + 0.45 * Math.sin(seconds * 7 * size + sway * 3) : 1;
			ctx.globalAlpha = weather.solid * flicker * Math.min(1, deep / 12) * (1 - z * 0.45);
			ctx.setTransform(1, (-vy / (Math.abs(vx) + 0.01)) * toward * 0.5, 0, 1, px, py);
			ctx.drawImage(dot, -long, -wideness, long * 2, wideness * 2);
		}
		ctx.setTransform(1, 0, 0, 1, 0, 0);
		ctx.globalAlpha = 1;
	}

	let last = 0;
	let frame = requestAnimationFrame(function next(now) {
		frame = requestAnimationFrame(next);
		if (now - last < FRAME_MS - 4) return;
		last = now;
		draw(now / 1000);
	});
	return () => cancelAnimationFrame(frame);
}
