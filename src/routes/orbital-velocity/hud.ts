import { drawBrackets } from './targeting';
import { drawWire } from './wireframe';

const PANEL = 'rgba(2, 7, 14, 0.6)';
const ROW = 24;
const PICTURE = 96;

export interface HudBar {
	label: string;
	value: number;
	most: number;
	color: string;
	/** Shown in place of the number. */
	note?: string;
}

export interface HudTarget {
	name: string;
	detail: string;
	distance: number;
	wire: Float32Array | null;
}

interface Place {
	x: number;
	y: number;
	width: number;
}

interface Palette {
	highlight: string;
	letters: string;
}

/** A bar for each thing the pilot has to keep an eye on. Returns how tall it is. */
export function drawBars(
	ctx: CanvasRenderingContext2D,
	bars: HudBar[],
	{ x, y, width }: Place,
	{ highlight, letters }: Palette
): number {
	const height = bars.length * ROW + 8;
	ctx.save();
	ctx.fillStyle = PANEL;
	ctx.fillRect(x, y, width, height);
	ctx.font = `14px ${letters}`;
	bars.forEach(({ label, value, most, color, note }, i) => {
		const top = y + 4 + i * ROW;
		ctx.fillStyle = highlight;
		ctx.textAlign = 'left';
		ctx.fillText(label, x + 8, top + 12);
		ctx.textAlign = 'right';
		ctx.fillText(note ?? `${Math.round(value)}`, x + width - 8, top + 12);
		const share = most ? Math.min(1, Math.max(0, value / most)) : 0;
		ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
		ctx.fillRect(x + 8, top + 16, width - 16, 4);
		ctx.fillStyle = color;
		ctx.fillRect(x + 8, top + 16, (width - 16) * share, 4);
	});
	ctx.restore();
	return height;
}

/** What's targeted, as a turning wireframe with its name and distance. Returns how tall it is. */
export function drawTarget(
	ctx: CanvasRenderingContext2D,
	{ name, detail, distance, wire }: HudTarget,
	{ x, y, width }: Place,
	{ highlight, letters }: Palette,
	seconds: number
): number {
	const height = PICTURE + 62;
	const middle = x + width / 2;
	ctx.save();
	ctx.fillStyle = PANEL;
	ctx.fillRect(x, y, width, height);
	ctx.strokeStyle = highlight;
	ctx.lineWidth = 1.5;
	drawBrackets(ctx, middle, y + 6 + PICTURE / 2, PICTURE / 2, 8);
	if (wire) drawWire(ctx, wire, middle, y + 6 + PICTURE / 2, PICTURE / 2 - 6, seconds);
	ctx.textAlign = 'center';
	ctx.fillStyle = '#fff';
	ctx.font = `16px ${letters}`;
	ctx.fillText(name, middle, y + PICTURE + 24, width - 12);
	ctx.fillStyle = highlight;
	ctx.font = `14px ${letters}`;
	ctx.fillText(detail, middle, y + PICTURE + 40, width - 12);
	ctx.fillText(`${Math.round(distance)} away`, middle, y + PICTURE + 55, width - 12);
	ctx.restore();
	return height;
}
