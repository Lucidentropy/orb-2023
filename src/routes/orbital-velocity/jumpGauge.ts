import { sectorOf } from '$lib/data/orbitalVelocity/dissonant';
import type { Jump } from '$lib/orbitalVelocity/jump';
import { distanceText } from '$lib/orbitalVelocity/units';
import type { StarSystem } from '$lib/types/orbitalVelocity';
import { SECTOR_SIZE, SECTOR_TOP, sectorColor } from './dissonance';
import { padWords } from './gamepad.svelte';
import { garbleText, writeApart, type Garbling } from './garble';
import type { HudBox, HudPalette } from './hud';

const WIDTH = 640;
const HEIGHT = 134;
/** How much of the view's height it takes up at most. */
const MOST_TALL = 0.3;
/** Any smaller and its words are hard to read. */
const SMALLEST = 0.85;
/** The least room it needs, and the width from which the destination fits over the bar. */
const LEAST = 340;
const ROOMY = 420;
const PAD = 14;
const BAR_TOP = 66;
const BAR_HEIGHT = 20;
const BAR_MIDDLE = BAR_TOP + BAR_HEIGHT / 2;
const CELL = 9;
const SLANT = 7;
/** Where the strips of faint instruments start, over the text and under the bar. */
const STRIPS = [0, 98];
const STRIP_HEIGHT = 34;

const OPEN_SECONDS = 0.35;
const CLOSE_SECONDS = 0.5;
/** Seconds after the drive is full in which it folds up. */
const FOLD = { from: 0.5, to: 0.8 };
/** Seconds it says how far it still is, and then that the ship can jump. */
const AWAY_SECONDS = 4;
const READY_SECONDS = 3;

const READOUTS = ['FLX', 'TAU', 'PHS', 'KPA', 'LTC', 'SPN', 'MFD', 'DFT', 'QNT', 'RHO'];

type GaugeBox = Omit<HudBox, 'part'>;

export interface Room {
	left: number;
	right: number;
	top: number;
	middle: number;
	/** The height of the whole view. */
	tall: number;
}

export interface JumpView {
	jump: Jump | null;
	course: StarSystem | null;
	/** Jumps left after this one. */
	later: number;
	/** How much of the way to the next system is plotted, 0 to 1. */
	plotted: number;
	/** How far the ship still has to go before it can jump. */
	away: () => number;
	/** The next system's name can't be made out, as there's no jumping to it just now. */
	garbling: Garbling | null;
}

interface Face {
	status: string;
	name: string;
	/** 0 to 1. */
	fill: number;
	percent: boolean;
	plotted: number;
	sweep: 'inward' | 'across' | null;
	leaving: boolean;
	apart?: boolean;
}

const clamp = (value: number) => Math.min(1, Math.max(0, value));
const easeOut = (t: number) => 1 - (1 - clamp(t)) ** 3;

/** Where the destination's name goes and how large it is, or null if there's no room. */
export function placeDestination(room: Room) {
	const width = Math.min(520, room.right - room.left);
	if (width < 95 || room.top + 60 > room.tall) return null;
	return {
		x: Math.max(room.left + width / 2, Math.min(room.middle, room.right - width / 2)),
		y: room.top + 16,
		width,
		size: Math.max(24, Math.min(46, room.tall * 0.066, width * 0.14))
	};
}

/** The destination takes over once the charge gauge has folded away. */
export function drawJumpDestination(
	ctx: CanvasRenderingContext2D,
	jump: Jump,
	room: Room,
	{ ink, outline, letters }: HudPalette
): boolean {
	let shown = 0;
	if (jump.phase === 'launch') shown = easeOut((jump.launchProgress - 0.46) / 0.31);
	else if (jump.phase === 'tunnel') shown = 1;
	else if (jump.phase === 'arrive') shown = 1 - easeOut(jump.opening.inner / 0.85);
	const place = placeDestination(room);
	if (shown <= 0 || !place) return false;
	const { x, y, width, size } = place;
	ctx.save();
	ctx.globalAlpha = shown;
	ctx.textAlign = 'center';
	ctx.textBaseline = 'top';
	ctx.fillStyle = ink;
	ctx.strokeStyle = outline;
	ctx.lineWidth = 3;
	ctx.lineJoin = 'round';
	const label = jump.gated ? 'IN TRANSIT TO' : 'JUMPING TO';
	ctx.font = `11px ${letters}`;
	ctx.letterSpacing = '3px';
	ctx.strokeText(label, x, room.top, width);
	ctx.fillText(label, x, room.top, width);
	ctx.font = `${size}px ${letters}`;
	ctx.letterSpacing = '0px';
	ctx.strokeText(jump.to.name, x, y, width);
	ctx.fillText(jump.to.name, x, y, width);
	const sector = sectorOf(jump.to.id);
	if (sector) {
		ctx.font = `${size * SECTOR_SIZE}px ${letters}`;
		ctx.fillStyle = sectorColor(sector);
		ctx.strokeText(sector.name, x, y + size * SECTOR_TOP, width);
		ctx.fillText(sector.name, x, y + size * SECTOR_TOP, width);
	}
	ctx.restore();
	return true;
}

/** The same made-up number from 0 to 1 for the same two numbers. */
function noise(one: number, other: number): number {
	const value = Math.sin(one * 127.1 + other * 311.7) * 43758.5453;
	return value - Math.floor(value);
}

const nameOf = ({ name }: StarSystem, later: number) =>
	later > 0 ? `${name} · ${later} more after that` : name;

function faceOf({ jump, plotted, later }: JumpView): Face | null {
	if (!jump || jump.gated) return null;
	const face = {
		name: nameOf(jump.to, later),
		fill: jump.charge,
		percent: true,
		plotted,
		sweep: null,
		leaving: false
	};
	switch (jump.phase) {
		case 'reverse':
		case 'brake':
			return { ...face, status: 'Slowing down', sweep: 'inward' };
		case 'turn':
			return { ...face, status: 'Turning', sweep: 'across' };
		case 'charge':
			return { ...face, status: jump.waiting ? 'Plotting the jump' : 'Charging' };
		case 'launch':
			return { ...face, status: 'Jumping', leaving: true };
		default:
			return null;
	}
}

export const gaugeFits = ({ left, right }: Pick<Room, 'left' | 'right'>) => right - left >= LEAST;

function placeGauge(room: Room, size: number): GaugeBox | null {
	if (!gaugeFits(room)) return null;
	const { left, right, top, middle, tall } = room;
	const wide = right - left;
	const most = Math.min(size, Math.max(1, wide / WIDTH), (tall * MOST_TALL) / HEIGHT);
	const scale = Math.max(SMALLEST, most);
	const width = Math.min(WIDTH * scale, wide);
	const x = Math.max(left, Math.min(middle - width / 2, right - width));
	return { x, y: top, width, height: HEIGHT * scale };
}

const fades = new Map<string, HTMLCanvasElement>();

/** The soft dark patch behind it, drawn once and stretched. */
function fadeOf(color: string): HTMLCanvasElement {
	const made = fades.get(color);
	if (made) return made;
	const canvas = document.createElement('canvas');
	canvas.width = canvas.height = 64;
	const ctx = canvas.getContext('2d')!;
	const fade = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
	fade.addColorStop(0, color);
	fade.addColorStop(1, 'transparent');
	ctx.fillStyle = fade;
	ctx.fillRect(0, 0, 64, 64);
	fades.set(color, canvas);
	return canvas;
}

/** A strip of faint instruments, all made up, which run faster as the drive fills. */
function drawNoise(
	ctx: CanvasRenderingContext2D,
	width: number,
	strip: number,
	flow: number,
	charge: number,
	color: string,
	letters: string
) {
	const inner = width - PAD * 2;
	const middle = width / 2;
	const top = STRIPS[strip];
	const under = strip === 1;
	const seed = strip * 40;
	const turned = under ? 1 : -1;
	ctx.fillStyle = ctx.strokeStyle = color;
	ctx.lineWidth = 1;

	ctx.globalAlpha = 0.3;
	const shift = (flow * 14) % 40;
	for (let x = -shift, i = 0; x < inner; x += 8, i++) {
		const long = i % 5 ? 3 : 6;
		const at = under ? PAD + x : width - PAD - x;
		if (x >= 0) ctx.fillRect(at, under ? top + STRIP_HEIGHT - long : top, 1, long);
	}

	const bars = Math.floor((inner * 0.42) / 4);
	ctx.globalAlpha = 0.28;
	for (let i = 0; i < bars; i++) {
		const hump = Math.sin(((i + 0.5) / bars) * Math.PI);
		const pace = 1.3 + noise(i, seed + 1) * 3;
		const wobble = 0.5 + 0.5 * Math.sin(flow * pace + noise(i, seed + 2) * 9);
		const tall = 2 + hump * wobble * (6 + charge * 14);
		const y = under ? top + STRIP_HEIGHT - 8 - tall : top + 8;
		ctx.fillRect(middle - bars * 2 + i * 4, y, 2.5, tall);
	}

	for (const [turns, speed, alpha] of [
		[7, 2.1, 0.3],
		[11, -3.4, 0.18]
	]) {
		ctx.globalAlpha = alpha;
		ctx.beginPath();
		for (let i = 0; i <= 50; i++) {
			const along = i / 50;
			const swing = Math.sin(along * turns * 5 + turned * flow * speed);
			const tall = Math.sin(along * Math.PI) * (3 + charge * 8);
			ctx.lineTo(PAD + along * inner, top + 17 + swing * tall);
		}
		ctx.stroke();
	}

	for (const side of [0, 1]) {
		const x = side ? width - PAD - 13 : PAD + 13;
		for (let i = 0; i < 3; i++) {
			const from = turned * flow * (i % 2 ? -1.1 : 0.7) * (i + 1) + side * 2 + strip;
			ctx.globalAlpha = 0.34 - i * 0.07;
			ctx.beginPath();
			ctx.arc(x, top + 17, 13 - i * 4, from, from + 1.6 + i * 1.1);
			ctx.stroke();
		}
	}

	ctx.font = `9px ${letters}`;
	ctx.textAlign = 'left';
	const columns = width >= ROOMY ? 2 : 1;
	for (let i = 0; i < columns * 4; i++) {
		const column = Math.floor(i / 4);
		const row = Math.floor((i % 4) / 2);
		const x = i % 2 ? width - PAD - 22 - (column + 1) * 56 : PAD + 34 + column * 56;
		const y = top + 14 + row * 12;
		const tick = Math.floor(flow * (1.5 + noise(i, seed + 3) * 2.5));
		const value = noise(i + seed, tick);
		const label = READOUTS[(i + strip * 4 + Math.floor(tick / 9)) % READOUTS.length];
		const hex = Math.floor(value * 0xffffff).toString(16);
		const text = column
			? hex.toUpperCase().padStart(6, '0')
			: `${label} ${(value * 99).toFixed(2)}`;
		ctx.globalAlpha = 0.22 + noise(tick, i + seed) * 0.22;
		ctx.fillText(text, x, y, 46);
		if (column) continue;
		ctx.globalAlpha = 0.2;
		ctx.fillRect(x, y + 1.5, 46 * noise(i + seed + 5, tick), 1);
	}
}

function cellPath(ctx: CanvasRenderingContext2D, x: number) {
	ctx.moveTo(x + SLANT, BAR_TOP);
	ctx.lineTo(x + SLANT + CELL - 2.5, BAR_TOP);
	ctx.lineTo(x + CELL - 2.5, BAR_TOP + BAR_HEIGHT);
	ctx.lineTo(x, BAR_TOP + BAR_HEIGHT);
	ctx.closePath();
}

/**
 * The jump drive getting ready: a bar across the view that fills. It also shows how far the ship
 * still has to go, once the pilot has tried to jump too close to something.
 */
export class JumpGauge {
	private face: Face | null = null;
	private jump: Jump | null = null;
	private last = 0;
	private opened = 0;
	private launched = 0;
	private closing = 0;
	private calledOff = false;
	/** The course the pilot tried to jump on, since when, how far it was and since when it's clear. */
	private tried: { course: StarSystem; at: number; from: number; clear: number } | null = null;
	/** How far the background has run, which speeds up with the charge. */
	private flow = 0;

	/** Shows how far the ship still has to go to jump. */
	tooClose(course: StarSystem) {
		this.tried = { course, at: 0, from: 0, clear: 0 };
	}

	/** Draws it and returns where, or null if there's nothing to show or no room. */
	draw(
		ctx: CanvasRenderingContext2D,
		view: JumpView,
		room: Room,
		size: number,
		palette: HudPalette,
		/** In seconds. */
		now: number,
		calm: boolean
	): GaugeBox | null {
		const face = this.follow(view, now, calm);
		const box = face && placeGauge(room, size);
		if (!box) return null;
		const scale = box.height / HEIGHT;
		ctx.save();
		ctx.translate(box.x, box.y);
		ctx.scale(scale, scale);
		this.paint(ctx, face, box.width / scale, palette, now, calm);
		ctx.restore();
		return box;
	}

	/** What to show now. Keeps the last of it for as long as the gauge takes to close. */
	private follow(view: JumpView, now: number, calm: boolean): Face | null {
		const passed = now - this.last;
		this.last = now;
		const { jump } = view;
		if (jump || passed > 1) this.tried = null;
		const face = jump ? faceOf(view) : this.range(view, now);
		if (!calm) this.flow += Math.min(passed, 0.1) * (1 + (face?.percent ? face.fill * 5 : 0));
		if (face) {
			if (!this.face || this.closing) this.opened = now;
			if (!face.leaving) this.launched = 0;
			else if (!this.launched) this.launched = now;
			this.closing = 0;
			this.jump = jump;
			this.face = face;
			return calm || !face.leaving || now - this.launched < FOLD.to ? face : null;
		}
		if (!this.face) return null;
		if (!this.closing) {
			this.closing = now;
			this.calledOff = !!this.jump && !jump;
			if (calm || passed > 1 || this.face.leaving) this.face = null;
		} else if (now - this.closing > CLOSE_SECONDS) this.face = null;
		return this.face;
	}

	private range({ course, later, away, garbling }: JumpView, now: number): Face | null {
		const { tried } = this;
		if (!tried) return null;
		if (tried.course !== course) return (this.tried = null);
		const left = Math.ceil(away());
		const name = nameOf(course, later);
		const face = {
			name: garbling ? garbleText(name, garbling) : name,
			apart: !!garbling,
			percent: false,
			plotted: 0,
			sweep: null,
			leaving: false
		};
		if (left) {
			tried.at ||= now;
			tried.from = Math.max(tried.from, left);
			tried.clear = 0;
			if (now - tried.at > AWAY_SECONDS) return null;
			return {
				...face,
				status: `${distanceText(left)} to jump range`,
				fill: 1 - left / tried.from
			};
		}
		if (garbling) return { ...face, status: 'No lock on destination', fill: 1 };
		tried.clear ||= now;
		if (now - tried.clear > READY_SECONDS) return (this.tried = null);
		return { ...face, status: padWords('Ready to jump (J)'), fill: 1 };
	}

	private paint(
		ctx: CanvasRenderingContext2D,
		face: Face,
		width: number,
		palette: HudPalette,
		now: number,
		calm: boolean
	) {
		const { panel, highlight, ink, low, letters, outline } = palette;
		const { fill, percent, name } = face;
		const close = this.closing ? clamp((now - this.closing) / CLOSE_SECONDS) : 0;
		const red = !!this.closing && this.calledOff;
		const since = this.launched && !calm ? now - this.launched : 0;
		const fold = clamp((since - FOLD.from) / (FOLD.to - FOLD.from));
		const color = red ? low : highlight;
		const middle = width / 2;

		const open = calm ? 1 : easeOut((now - this.opened) / OPEN_SECONDS) * (1 - close ** 2);
		const flicker = red && close > 0.12 && close < 0.3 ? 0.35 : 1;
		if (fold) {
			ctx.translate(0, BAR_MIDDLE);
			ctx.scale(1, 1 - fold ** 2 * 0.97);
			ctx.translate(0, -BAR_MIDDLE);
		}
		const shade = flicker * (1 - fold);

		ctx.globalAlpha = clamp(open);
		ctx.drawImage(fadeOf(panel), width * -0.15, HEIGHT * -0.35, width * 1.3, HEIGHT * 1.7);
		if (open < 1) {
			ctx.beginPath();
			ctx.rect(middle - (width / 2) * open, 0, width * open, HEIGHT);
			ctx.clip();
		}
		for (const strip of STRIPS.keys())
			drawNoise(ctx, width, strip, this.flow, percent ? fill : 0, color, letters);
		this.paintBar(ctx, face, width, color, now, calm, shade);

		const roomy = width >= ROOMY;
		const beside = middle - PAD - 44;
		const write = (
			text: string,
			x: number,
			y: number,
			size: number,
			tone: string,
			most: number
		) => {
			ctx.font = `${size}px ${letters}`;
			ctx.fillStyle = tone;
			ctx.strokeText(text, x, y, most);
			ctx.fillText(text, x, y, most);
		};
		ctx.globalAlpha = shade;
		ctx.strokeStyle = outline;
		ctx.lineWidth = 3;
		ctx.lineJoin = 'round';
		ctx.textAlign = 'left';
		const status = red ? 'Jump called off' : face.status;
		write(status, PAD, 58, 17, color, roomy ? beside : width - PAD * 2 - 64);
		ctx.textAlign = roomy ? 'center' : 'right';
		const share = `${Math.floor(fill * 100)}%`;
		if (percent) write(share, roomy ? middle : width - PAD, 59, 26, ink, 80);
		ctx.textAlign = roomy ? 'right' : 'center';
		const [x, y, tall, most] = roomy
			? [width - PAD, 58, 17, beside]
			: [middle, 106, 15, width - PAD * 2];
		write(name, x, y, tall, ink, most);
		if (face.apart) writeApart(ctx, name, x, y, 1.5, ink, most);
	}

	private paintBar(
		ctx: CanvasRenderingContext2D,
		{ fill, plotted, sweep }: Face,
		width: number,
		color: string,
		now: number,
		calm: boolean,
		shade: number
	) {
		const inner = width - PAD * 2 - SLANT;
		const count = Math.floor(inner / CELL);
		const from = PAD + (inner - count * CELL) / 2;
		const lit = fill * count;
		const paint = (first: number, end: number, alpha: number) => {
			ctx.globalAlpha = alpha * shade;
			ctx.beginPath();
			for (let i = first; i < end; i++) cellPath(ctx, from + i * CELL);
			ctx.fill();
		};
		ctx.fillStyle = color;
		paint(0, count, 0.12);
		const loaded = Math.floor(plotted * count);
		if (loaded > lit) paint(Math.ceil(lit), loaded, 0.2);

		for (let i = 0; i < lit; i++) paint(i, i + 1, (0.45 + 0.55 * (i / lit)) * Math.min(1, lit - i));

		if (calm || !sweep || this.closing) return;
		const along = (((now - this.opened) * 1.1) % 1) * 1.3 - 0.15;
		for (let i = 0; i < count; i++) {
			const spot = (i + 0.5) / count;
			const at = sweep === 'across' ? spot : 1 - Math.abs(spot * 2 - 1);
			const near = 1 - Math.abs(at - along) / 0.14;
			if (near > 0) paint(i, i + 1, near * 0.45);
		}
	}
}
