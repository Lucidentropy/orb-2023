import { CHANGELOG } from '$lib/data/orbitalVelocity/changelog';

/** Space around the contents for the frame, the title and the line at the bottom. */
export const SIDE = 130;
export const HEAD = 520;
export const FOOT = 250;
/** The most bytes the PNG takes, so it can be copied and pasted into Discord, which allows 10 MB. */
const MOST_BYTES = 8e6;
/** The most pixels the picture has and the most on a side. */
const MOST_PIXELS = 24e6;
const LONGEST = 16000;
const SHARPEST = 2;
/** How many times larger pictures are drawn before they're shrunk to fit, and the most pixels across for that. */
const FINER = 2;
const WIDEST = 8192;
/** The longest side of the sky before it's enlarged. */
const SKY = 4096;
/** How much brighter than the sky around it something is to count as a star, out of 255. */
const STAR = 14;
/** The steps the backdrop's colors go in, out of 255. */
const STEP = 3;

export const PAPER = '#efe2c0';
export const GOLD = '#e0a63e';
export const MUTED = '#b9b294';
export const ROLE = '#8fc7d6';
export const DISPLAY = "'Ropa Sans', sans-serif";
export const NAME = "'Rajdhani', 'Ropa Sans', sans-serif";

/** Lets the browser go on between steps. Frames and timers all but stop in a tab that's behind another. */
export const breathe = () =>
	new Promise<void>((resolve) => {
		const { port1, port2 } = new MessageChannel();
		port1.onmessage = () => {
			port1.close();
			resolve();
		};
		port2.postMessage(null);
	});

/** Smooths the faint grain out of a sky and leaves its stars, as grain takes up most of a PNG. */
function smooth(sky: HTMLCanvasElement): void {
	const { width, height } = sky;
	const ctx = sky.getContext('2d')!;
	const small = document.createElement('canvas');
	small.width = Math.ceil(width / 16);
	small.height = Math.ceil(height / 16);
	const soft = document.createElement('canvas');
	soft.width = width;
	soft.height = height;
	const smallCtx = small.getContext('2d')!;
	const softCtx = soft.getContext('2d')!;
	smallCtx.imageSmoothingQuality = softCtx.imageSmoothingQuality = 'high';
	smallCtx.drawImage(sky, 0, 0, small.width, small.height);
	softCtx.drawImage(small, 0, 0, width, height);
	const image = ctx.getImageData(0, 0, width, height);
	const { data } = image;
	const { data: base } = softCtx.getImageData(0, 0, width, height);
	for (let i = 0; i < data.length; i += 4) {
		const above = Math.max(data[i] - base[i], data[i + 1] - base[i + 1], data[i + 2] - base[i + 2]);
		if (above > STAR) continue;
		for (let part = i; part < i + 4; part++) data[part] = base[part];
	}
	ctx.putImageData(image, 0, 0);
}

/** Rounds the colors of a backdrop to steps too small to notice, which a PNG packs far better. */
function flatten(ctx: CanvasRenderingContext2D): void {
	const { width, height } = ctx.canvas;
	const image = ctx.getImageData(0, 0, width, height);
	const { data } = image;
	for (let i = 0; i < data.length; i++) if (i % 4 < 3) data[i] = Math.round(data[i] / STEP) * STEP;
	ctx.putImageData(image, 0, 0);
}

const encode = (canvas: HTMLCanvasElement) =>
	new Promise<Blob>((resolve, reject) =>
		canvas.toBlob(
			(blob) => (blob ? resolve(blob) : reject(new Error('The picture is too large'))),
			'image/png'
		)
	);

/** Makes a PNG of a picture, shrunk as far as it takes to stay under `MOST_BYTES`. */
async function pngOf(canvas: HTMLCanvasElement): Promise<Blob> {
	let blob = await encode(canvas);
	let shrink = 1;
	for (let tries = 0; blob.size > MOST_BYTES && tries < 4; tries++) {
		shrink *= Math.sqrt(MOST_BYTES / blob.size) * 0.97;
		const smaller = document.createElement('canvas');
		smaller.width = Math.round(canvas.width * shrink);
		smaller.height = Math.round(canvas.height * shrink);
		const ctx = smaller.getContext('2d')!;
		ctx.imageSmoothingQuality = 'high';
		ctx.drawImage(canvas, 0, 0, smaller.width, smaller.height);
		blob = await encode(smaller);
	}
	return blob;
}

/** Breaks text into lines no wider than `across` in the font that's set. */
export function wrapText(ctx: CanvasRenderingContext2D, text: string, across: number): string[] {
	const lines: string[] = [];
	for (const word of text.split(' ').filter(Boolean)) {
		const longer = lines.length ? `${lines.at(-1)} ${word}` : word;
		if (lines.length && ctx.measureText(longer).width <= across) lines.splice(-1, 1, longer);
		else lines.push(word);
	}
	return lines;
}

export type Poster = Awaited<ReturnType<typeof startPoster>>;

/**
 * Starts a poster with `width` by `height` of room for its contents, on a dark sky. `sky` fills a
 * canvas with the sky, or leaves it empty.
 */
export async function startPoster(
	width: number,
	height: number,
	sky: (ctx: CanvasRenderingContext2D) => void
) {
	const across = width + SIDE * 2;
	const down = height + HEAD + FOOT;
	const scale = Math.min(
		SHARPEST,
		Math.sqrt(MOST_PIXELS / (across * down)),
		LONGEST / Math.max(across, down)
	);
	const canvas = document.createElement('canvas');
	canvas.width = Math.round(across * scale);
	canvas.height = Math.round(down * scale);
	const ctx = canvas.getContext('2d')!;
	ctx.scale(scale, scale);
	ctx.imageSmoothingQuality = 'high';
	await Promise.all([
		document.fonts.load("600 28px 'Rajdhani'"),
		document.fonts.load("28px 'Ropa Sans'"),
		document.fonts.load("italic 28px 'Ropa Sans'")
	]).catch(() => {});

	const write = (
		text: string,
		x: number,
		y: number,
		font: string,
		color: string,
		align: CanvasTextAlign = 'center',
		spacing = 0
	) => {
		ctx.font = font;
		ctx.fillStyle = color;
		ctx.textAlign = align;
		ctx.letterSpacing = `${spacing}px`;
		// The space after the last letter would push centered text aside.
		ctx.fillText(text, align === 'center' ? x + spacing / 2 : x, y);
	};
	const rule = (x: number, y: number, wide: number, tall: number, color: string) => {
		ctx.fillStyle = color;
		ctx.fillRect(x, y, wide, tall);
	};

	const middle = across / 2;
	const dark = ctx.createRadialGradient(
		middle,
		down / 2,
		0,
		middle,
		down / 2,
		Math.hypot(across, down) / 2
	);
	dark.addColorStop(0, '#0a1220');
	dark.addColorStop(1, '#000');
	ctx.fillStyle = dark;
	ctx.fillRect(0, 0, across, down);
	const backdrop = document.createElement('canvas');
	const skyScale = SKY / Math.max(across, down);
	backdrop.width = Math.round(across * skyScale);
	backdrop.height = Math.round(down * skyScale);
	sky(backdrop.getContext('2d', { willReadFrequently: true })!);
	smooth(backdrop);
	ctx.globalAlpha = 0.6;
	ctx.drawImage(backdrop, 0, 0, across, down);
	ctx.globalAlpha = 1;
	flatten(ctx);
	await breathe();

	return {
		ctx,
		scale,
		width: across,
		height: down,
		write,
		rule,

		/** The frame, and a title and subtitle at the top. */
		frame(title: string, subtitle: string) {
			ctx.strokeStyle = PAPER;
			ctx.lineWidth = 10;
			ctx.strokeRect(40, 40, across - 80, down - 80);
			ctx.strokeStyle = GOLD;
			ctx.lineWidth = 3;
			ctx.strokeRect(58, 58, across - 116, down - 116);
			write(title, middle, 270, `190px ${DISPLAY}`, PAPER, 'center', 34);
			[GOLD, '#c4632f', '#8d3a2c'].forEach((color, i) =>
				rule(SIDE, 312 + i * 15, across - SIDE * 2, 9, color)
			);
			write(subtitle, middle, 420, `58px ${DISPLAY}`, GOLD, 'center', 14);
		},

		/** How much larger to draw a picture `size` long before it's shrunk onto the poster. */
		finer: (size: number) => Math.max(scale, Math.min(scale * FINER, WIDEST / size)),

		/** The line at the bottom, with the game's version and the time in the middle. */
		footer(left: string, right: string) {
			const base = down - 105;
			const small = `38px ${DISPLAY}`;
			const now = new Date().toLocaleString('en-US', { dateStyle: 'long', timeStyle: 'short' });
			rule(SIDE, base - 56, across - SIDE * 2, 3, GOLD);
			write(left, SIDE, base, small, PAPER, 'left', 2);
			write(`${CHANGELOG[0].version}  ·  ${now}`, middle, base, small, PAPER, 'center', 2);
			write(right, across - SIDE, base, small, PAPER, 'right', 2);
		},

		png: () => pngOf(canvas)
	};
}
