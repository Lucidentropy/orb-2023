import { CHANGELOG } from '$lib/data/orbitalVelocity/changelog';
import { SHIP_MAKERS } from '$lib/data/orbitalVelocity/makers';
import type { ShipClass } from '$lib/types/orbitalVelocity';

/** How much wider than on screen the poster's rows are, to make up for the room its captions take. */
export const POSTER_WIDER = 1.3;

/** The least width of a caption, and the space added beside and under every ship. */
const CAPTION = 310;
const ASIDE = 16;
const UNDER = 120;
/** Space around the ships for the frame, the title and the line at the bottom. */
const SIDE = 130;
const HEAD = 520;
const FOOT = 250;
/** The most bytes the PNG takes, so it can be copied and pasted into Discord, which allows 10 MB. */
const MOST_BYTES = 8e6;
/** The most pixels the picture has and the most on a side. */
const MOST_PIXELS = 24e6;
const LONGEST = 16000;
const SHARPEST = 2;
/** How many times larger ships are drawn before they're shrunk to fit, and the most pixels across for that. */
const FINER = 2;
const WIDEST = 8192;
/** The longest side of the sky before it's enlarged. */
const SKY = 4096;
/** How much brighter than the sky around it something is to count as a star, out of 255. */
const STAR = 14;
/** The steps the backdrop's colors go in, out of 255. */
const STEP = 3;

const PAPER = '#efe2c0';
const GOLD = '#e0a63e';
const MUTED = '#b9b294';
const ROLE = '#8fc7d6';
const DISPLAY = "'Ropa Sans', sans-serif";
const NAME = "'Rajdhani', 'Ropa Sans', sans-serif";

interface Reach {
	left: number;
	right: number;
	top: number;
	bottom: number;
}

interface PosterShip {
	ship: ShipClass;
	name: string;
	/** The role it was designed for, or empty. */
	purpose: string;
	/** The name of the ship it escorts. */
	lead: string;
	/** How far its picture reaches from its middle. */
	reach: Reach;
	x: number;
	y: number;
}

interface Poster {
	width: number;
	height: number;
	/** Length of a square of the grid, and how many there are between the brighter lines. */
	square: number;
	bright: number;
	groups: { name: string; lengths: string; x: number; y: number; width: number }[];
	ships: PosterShip[];
	/** Draws a ship onto a canvas of its own, at this scale. */
	print: (canvas: HTMLCanvasElement, index: number, scale: number) => void;
	/** Fills a canvas with the sky, or leaves it empty if there is none. */
	sky: (ctx: CanvasRenderingContext2D) => void;
}

/** Lets the browser go on between ships. Frames and timers all but stop in a tab that's behind another. */
const breathe = () =>
	new Promise<void>((resolve) => {
		const { port1, port2 } = new MessageChannel();
		port1.onmessage = () => {
			port1.close();
			resolve();
		};
		port2.postMessage(null);
	});

/**
 * Smooths the faint grain out of a sky and leaves its stars, as grain takes up most of a PNG.
 */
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

/** The room a ship and its caption take on the poster. */
export function posterRoom({ left, right, top, bottom }: Reach): Reach {
	const aside = Math.max(0, CAPTION - left - right) / 2 + ASIDE;
	return { left: left + aside, right: right + aside, top, bottom: bottom + UNDER };
}

const count = (value: number, noun: string) => `${value} ${noun}${value === 1 ? '' : 's'}`;
const number = (value: number) => Math.round(value).toLocaleString('en-US');

function captionOf({ ship, lead }: PosterShip): string[] {
	const { stats, specs } = ship;
	const arms = [
		specs.guns && count(specs.guns, 'gun'),
		specs.turrets && count(specs.turrets, 'turret')
	].filter(Boolean);
	return [
		lead ? `${lead} escort` : SHIP_MAKERS[ship.maker].name,
		`Length ${number(stats.length)}  ·  Speed ${number(stats.maxSpeed)}`,
		`Shield ${number(specs.shield)}  ·  Hull ${number(specs.health)}`,
		[...(arms.length ? arms : ['Unarmed']), `${number(specs.cargo)} t cargo`].join('  ·  ')
	];
}

/** Draws every ship on the sheet as an old printed poster, and returns it as a PNG. */
export async function drawPoster(poster: Poster): Promise<Blob> {
	const width = poster.width + SIDE * 2;
	const height = poster.height + HEAD + FOOT;
	const scale = Math.min(
		SHARPEST,
		Math.sqrt(MOST_PIXELS / (width * height)),
		LONGEST / Math.max(width, height)
	);
	const canvas = document.createElement('canvas');
	canvas.width = Math.round(width * scale);
	canvas.height = Math.round(height * scale);
	const ctx = canvas.getContext('2d')!;
	ctx.scale(scale, scale);
	ctx.imageSmoothingQuality = 'high';
	await Promise.all([
		document.fonts.load("600 28px 'Rajdhani'"),
		document.fonts.load("28px 'Ropa Sans'")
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
	const rule = (x: number, y: number, across: number, down: number, color: string) => {
		ctx.fillStyle = color;
		ctx.fillRect(x, y, across, down);
	};

	/** Breaks a purpose that's too long for a caption into lines. */
	const wrap = (text: string) => {
		ctx.font = `22px ${DISPLAY}`;
		ctx.letterSpacing = '0.5px';
		const lines: string[] = [];
		for (const word of text.split(' ').filter(Boolean)) {
			const longer = lines.length ? `${lines.at(-1)} ${word}` : word;
			if (lines.length && ctx.measureText(longer).width <= CAPTION) lines.splice(-1, 1, longer);
			else lines.push(word);
		}
		return lines;
	};

	const middle = width / 2;
	const reach = Math.hypot(width, height) / 2;
	const dark = ctx.createRadialGradient(middle, height / 2, 0, middle, height / 2, reach);
	dark.addColorStop(0, '#0a1220');
	dark.addColorStop(1, '#000');
	ctx.fillStyle = dark;
	ctx.fillRect(0, 0, width, height);
	const sky = document.createElement('canvas');
	const skyScale = SKY / Math.max(width, height);
	sky.width = Math.round(width * skyScale);
	sky.height = Math.round(height * skyScale);
	poster.sky(sky.getContext('2d', { willReadFrequently: true })!);
	smooth(sky);
	ctx.globalAlpha = 0.6;
	ctx.drawImage(sky, 0, 0, width, height);
	ctx.globalAlpha = 1;
	flatten(ctx);
	await breathe();

	const { square, bright } = poster;
	const [gridLeft, gridTop] = [SIDE - 40, HEAD - 50];
	const [gridWidth, gridHeight] = [poster.width + 80, poster.height + 100];
	const line = (i: number) => (i % bright ? '#efe2c014' : '#efe2c030');
	for (let i = 0; i * square <= gridWidth; i++)
		rule(gridLeft + i * square, gridTop, 1, gridHeight, line(i));
	for (let i = 0; i * square <= gridHeight; i++)
		rule(gridLeft, gridTop + i * square, gridWidth, 1, line(i));

	ctx.strokeStyle = PAPER;
	ctx.lineWidth = 10;
	ctx.strokeRect(40, 40, width - 80, height - 80);
	ctx.strokeStyle = GOLD;
	ctx.lineWidth = 3;
	ctx.strokeRect(58, 58, width - 116, height - 116);

	write('ORBITAL VELOCITY', middle, 270, `190px ${DISPLAY}`, PAPER, 'center', 34);
	[GOLD, '#c4632f', '#8d3a2c'].forEach((color, i) =>
		rule(SIDE, 312 + i * 15, width - SIDE * 2, 9, color)
	);
	write('THE SHIPS, ALL AT THE SAME SCALE', middle, 420, `58px ${DISPLAY}`, GOLD, 'center', 14);

	ctx.save();
	ctx.translate(SIDE, HEAD);
	ctx.shadowBlur = 5 * scale;
	ctx.shadowColor = 'black';
	for (const { name, lengths, x, y, width: across } of poster.groups) {
		rule(x, y, across, 3, GOLD);
		write(name.toUpperCase(), x, y + 44, `38px ${DISPLAY}`, PAPER, 'left', 5);
		const after = ctx.measureText(name.toUpperCase()).width + 16;
		write(lengths, x + after, y + 44, `24px ${DISPLAY}`, MUTED, 'left', 1);
	}
	const picture = document.createElement('canvas');
	for (const [i, placed] of poster.ships.entries()) {
		const { x, y, reach, name, ship } = placed;
		const across = Math.max(reach.left + reach.right, reach.top + reach.bottom);
		const drawn = Math.max(scale, Math.min(scale * FINER, WIDEST / across));
		poster.print(picture, i, drawn);
		const [w, h] = [picture.width / drawn, picture.height / drawn];
		ctx.shadowColor = 'transparent';
		ctx.drawImage(picture, x - reach.left, y - reach.top, w, h);
		ctx.shadowColor = 'black';
		const center = x + (reach.right - reach.left) / 2;
		const under = y + reach.bottom;
		write(name, center, under + 34, `600 30px ${NAME}`, ship.special ? GOLD : PAPER, 'center', 1);
		const role = wrap(placed.purpose);
		role.forEach((text, n) =>
			write(text, center, under + 60 + n * 24, `22px ${DISPLAY}`, ROLE, 'center', 0.5)
		);
		const facts = under + 60 + role.length * 24;
		captionOf(placed).forEach((text, n) =>
			write(text, center, facts + n * 22, `20px ${DISPLAY}`, n ? PAPER : MUTED, 'center', 0.5)
		);
		await breathe();
	}
	ctx.restore();

	const base = height - 105;
	const small = `38px ${DISPLAY}`;
	const now = new Date().toLocaleString('en-US', { dateStyle: 'long', timeStyle: 'short' });
	rule(SIDE, base - 56, width - SIDE * 2, 3, GOLD);
	write(`${poster.ships.length} ships`, SIDE, base, small, PAPER, 'left', 2);
	write(`${CHANGELOG[0].version}  ·  ${now}`, middle, base, small, PAPER, 'center', 2);
	write(`Each square is ${square} across`, width - SIDE, base, small, PAPER, 'right', 2);

	return pngOf(canvas);
}
