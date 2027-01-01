import { cardPosition, PUCK_TABLE, type TablePoint } from '$lib/orbitalVelocity/puckTable';

import type { BarPalette } from '$lib/types/ovBars';
import { css, mix, rgb } from './barPixels';

const { length, radius, cardWidth, cardDepth } = PUCK_TABLE;
export const BOARD = { width: 480, height: 300 };
const FAR = 0.42;
const RISE = 23;
const RUN = 252;
const WIDE = 382;
const BLOCKER_HEIGHT = 17;
const GRIP_HEIGHT = BLOCKER_HEIGHT * 0.53;
const PAPER = '#e7e8e3';

function project(x: number, y: number, up = 0): TablePoint {
	const depth = y / length;
	const scale = FAR / (1 - depth * (1 - FAR));
	return {
		x: BOARD.width / 2 + WIDE * scale * (x - 0.5),
		y: RISE + RUN * depth * scale - up * scale
	};
}

function fromBoard(px: number, py: number): TablePoint {
	const t = Math.max(-0.06, Math.min(1.06, (py - RISE) / RUN));
	const depth = (t + (FAR * GRIP_HEIGHT) / RUN) / (FAR + t * (1 - FAR));
	const scale = FAR / (1 - depth * (1 - FAR));
	return { x: (px - BOARD.width / 2) / (WIDE * scale) + 0.5, y: depth * length };
}

export function slideBlocker(point: TablePoint, delta: TablePoint, widthScale = 1): TablePoint {
	const grip = project(point.x, point.y, GRIP_HEIGHT);
	return cardPosition(fromBoard(grip.x + delta.x, grip.y + delta.y), 0, widthScale);
}

function path(ctx: CanvasRenderingContext2D, points: TablePoint[]) {
	ctx.beginPath();
	points.forEach(({ x, y }, i) => {
		if (i) ctx.lineTo(Math.round(x), Math.round(y));
		else ctx.moveTo(Math.round(x), Math.round(y));
	});
}

function fill(ctx: CanvasRenderingContext2D, points: TablePoint[], ink: string) {
	path(ctx, points);
	ctx.closePath();
	ctx.fillStyle = ink;
	ctx.fill();
}

export function paintTable(ctx: CanvasRenderingContext2D, palette: BarPalette) {
	const wall = rgb(palette.wall);
	const lamp = rgb(palette.lamp);
	const neon = rgb(palette.neon);
	const second = rgb(palette.second);
	const ink = css(mix(wall, [5, 8, 12], 0.5));
	const deck = css(mix(wall, lamp, 0.11));
	const marks = css(mix(wall, lamp, 0.45));
	const left = -0.095;
	const right = 1 - left;
	const segment = (x1: number, y1: number, x2: number, y2: number) => {
		path(ctx, [project(x1, y1), project(x2, y2)]);
		ctx.stroke();
	};
	fill(
		ctx,
		[project(left, 0), project(right, 0), project(right, length), project(left, length)],
		ink
	);
	fill(ctx, [project(0, 0), project(1, 0), project(1, length), project(0, length)], deck);

	const lip = 12;
	for (const [edge, outer] of [
		[0, left],
		[1, right]
	]) {
		const upper = [
			project(edge, 0, lip),
			project(outer, 0, lip),
			project(outer, length, lip),
			project(edge, length, lip)
		];
		const light = edge === 0 ? neon : second;
		fill(
			ctx,
			[project(edge, 0), project(edge, length), upper[3], upper[0]],
			css(mix(wall, light, 0.58))
		);
		fill(ctx, upper, css(mix(wall, light, 0.24)));
		ctx.strokeStyle = css(mix(wall, light, 0.82));
		ctx.stroke();
		for (let y = 0.06; y < length; y += 0.085) {
			path(ctx, [project(edge + (outer - edge) * 0.33, y, lip), project(outer, y - 0.025, lip)]);
			ctx.strokeStyle = css(mix(wall, light, 0.51));
			ctx.stroke();
		}
	}
	ctx.strokeStyle = marks;
	ctx.setLineDash([2, 4]);
	segment(0.015, length / 2, 0.985, length / 2);
	for (const y of [0.32, length - 0.32]) {
		for (let x = 0.1; x < 0.91; x += 0.1) segment(x, y - 0.025, x, y + 0.025);
		segment(0.04, y, 0.96, y);
	}
	ctx.setLineDash([]);
	ctx.strokeStyle = marks;
	const center = length / 2;
	for (const r of [0.088, 0.045]) {
		path(ctx, [
			project(0.5, center - r),
			project(0.5 + r, center),
			project(0.5, center + r),
			project(0.5 - r, center)
		]);
		ctx.closePath();
		ctx.stroke();
	}
}

export function paintBlocker(
	ctx: CanvasRenderingContext2D,
	{ x, y }: TablePoint,
	own: boolean,
	controlled: boolean,
	accent: string,
	widthScale = 1
) {
	const first = x - (cardWidth * widthScale) / 2;
	const last = x + (cardWidth * widthScale) / 2;
	const back = y - cardDepth / 2;
	const front = y + cardDepth / 2;
	const tall = BLOCKER_HEIGHT;
	const upper = [
		project(first, back, tall),
		project(last, back, tall),
		project(last, front, tall),
		project(first, front, tall)
	];
	const light = rgb(accent);
	const paper = rgb(PAPER);
	const edge = rgb('#151726');
	fill(
		ctx,
		[project(first, front), project(last, front), upper[2], upper[3]],
		css(mix(light, paper, own ? 0.65 : 0.46))
	);
	ctx.strokeStyle = css(edge);
	ctx.stroke();
	fill(ctx, upper, css(mix(light, paper, controlled ? 0.4 : 0.15)));
	ctx.strokeStyle = css(edge);
	ctx.stroke();
	// Print a split chevron across the card face and three pips across its edge.
	const inset = 0.021;
	const mid = (back + front) / 2;
	ctx.strokeStyle = css(mix(light, edge, 0.6));
	for (const tip of [first + inset, last - inset]) {
		const inside = tip + Math.sign(x - tip) * 0.032;
		path(ctx, [
			project(inside, back + 0.006, tall),
			project(tip, mid, tall),
			project(inside, front - 0.006, tall)
		]);
		ctx.stroke();
	}
	for (const offset of [-0.018, 0, 0.018]) {
		path(ctx, [project(x + offset - 0.003, front, 9), project(x + offset + 0.003, front, 9)]);
		ctx.strokeStyle = css(mix(light, paper, controlled ? 0.8 : 0.55));
		ctx.stroke();
	}
	path(ctx, [project(first + inset, front, 4), project(last - inset, front, 4)]);
	ctx.strokeStyle = css(mix(light, edge, 0.55));
	ctx.stroke();
}

export function paintPuckTrail(
	ctx: CanvasRenderingContext2D,
	trail: readonly (TablePoint & { at: number })[],
	now: number,
	windowMs: number,
	speed: number,
	palette: BarPalette
) {
	const strength = Math.min(0.94, 0.17 + speed * 0.14);
	const neon = rgb(palette.neon);
	const second = rgb(palette.second);
	const white = rgb(PAPER);
	ctx.save();
	ctx.lineCap = 'round';
	for (let i = 1; i < trail.length; i++) {
		const past = trail[i - 1];
		const current = trail[i];
		const span = Math.hypot(current.x - past.x, current.y - past.y);
		if (span < 0.001 || span > 0.35) continue;
		const fade = Math.sqrt(Math.max(0, 1 - (now - past.at) / windowMs));
		const alpha = fade * strength;
		const pulse = (1 - Math.cos((past.at * 2 * Math.PI) / 680)) / 2;
		const color = mix(neon, second, pulse);
		path(ctx, [project(past.x, past.y, 4), project(current.x, current.y, 4)]);
		ctx.lineWidth = 2 + alpha * 4;
		ctx.strokeStyle = css(color, alpha * 0.72);
		ctx.stroke();
		ctx.lineWidth = 1.4;
		ctx.strokeStyle = css(mix(color, white, 0.46), alpha);
		ctx.stroke();
	}
	ctx.restore();
}

export function paintPuck(
	ctx: CanvasRenderingContext2D,
	{ x, y }: TablePoint,
	accent: string,
	power: number
) {
	const home = project(x, y);
	const rx = project(x + radius, y).x - home.x;
	const ry = Math.max(2, (project(x, y + radius).y - project(x, y - radius).y) / 2);
	const top = project(x, y, 7).y;
	const glow = rgb(accent);
	const x0 = Math.round(home.x);
	const y0 = Math.round(top);
	const widest = Math.round(rx);
	const shallow = Math.round(ry);

	ctx.beginPath();
	ctx.ellipse(x0, y0, widest + 3, shallow + 2, 0, 0, Math.PI * 2);
	ctx.fillStyle = css(glow, 0.16 + power * 0.2);
	ctx.fill();
	ctx.beginPath();
	ctx.ellipse(x0, Math.round(home.y), widest, shallow, 0, 0, Math.PI * 2);
	ctx.fillStyle = css(mix(glow, rgb(PAPER), 0.64));
	ctx.fill();
	ctx.beginPath();
	ctx.ellipse(x0, y0, widest, shallow, 0, 0, Math.PI * 2);
	ctx.fillStyle = css(mix(glow, rgb('#121927'), 0.76));
	ctx.fill();
	ctx.strokeStyle = css(mix(glow, rgb(PAPER), 0.43));
	ctx.stroke();
	ctx.beginPath();
	ctx.ellipse(x0, y0, Math.max(1, widest * 0.48), Math.max(1, shallow * 0.43), 0, 0, Math.PI * 2);
	ctx.fillStyle = PAPER;
	ctx.fill();
}
