import { drawBrackets } from './targeting';
import { drawWire } from './wireframe';

/** The same surface and line as a window's, a little more see-through since space is behind it. */
export const HUD_PANEL = 'rgba(2, 8, 15, 0.72)';
export const HUD_LINE = 'rgba(102, 204, 255, 0.18)';
/** What each bar is drawn in. A bar that's nearly empty turns to `low`. */
export const HUD_COLORS = {
	shield: '#4da3ff',
	hull: '#ffb04d',
	fuel: '#7ee08a',
	afterburner: '#ff6a3d',
	low: '#e05a5a'
};

const PAD = 10;
const ROW = 27;
const PICTURE = 96;
/** A bar is cut into this many blocks. */
const BLOCKS = 20;
/** Below this share, a bar that warns turns red. */
const LOW = 0.25;

export interface HudBar {
	label: string;
	value: number;
	most: number;
	color: string;
	/** Shown in place of the number. */
	note?: string;
	/** Turns red when it's nearly empty. */
	warns?: boolean;
}

export interface HudTarget {
	name: string;
	detail: string;
	distance: number;
	wire: Float32Array | null;
}

/** Where the ship is headed. */
export interface HudCourse {
	destination: string;
	jumps: number;
	/** The next system on the way, where that isn't the destination. */
	next: string | null;
	/** What's left to do before the next jump. */
	status: string;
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

/** The box every instrument sits in, with the bright corner that windows have. */
export function drawBox(
	ctx: CanvasRenderingContext2D,
	{ x, y, width }: Place,
	height: number,
	lit: string
) {
	ctx.fillStyle = HUD_PANEL;
	ctx.fillRect(x, y, width, height);
	ctx.lineWidth = 1;
	ctx.strokeStyle = HUD_LINE;
	ctx.strokeRect(x + 0.5, y + 0.5, width - 1, height - 1);
	ctx.lineWidth = 2;
	ctx.strokeStyle = lit;
	ctx.beginPath();
	ctx.moveTo(x + 1, y + 9);
	ctx.lineTo(x + 1, y + 1);
	ctx.lineTo(x + 9, y + 1);
	ctx.stroke();
}

/** The small capitals that name an instrument or a bar. */
function caption(
	ctx: CanvasRenderingContext2D,
	text: string,
	x: number,
	y: number,
	{ highlight, letters }: Palette
) {
	ctx.save();
	ctx.font = `12px ${letters}`;
	ctx.letterSpacing = '1.5px';
	ctx.textAlign = 'left';
	ctx.globalAlpha = 0.75;
	ctx.fillStyle = highlight;
	ctx.fillText(text.toUpperCase(), x, y);
	ctx.restore();
}

/** A bar for each thing the pilot has to keep an eye on. Returns how tall it is. */
export function drawBars(
	ctx: CanvasRenderingContext2D,
	bars: HudBar[],
	place: Place,
	palette: Palette
): number {
	const { x, y, width } = place;
	const height = bars.length * ROW + 9;
	const inner = width - PAD * 2;
	ctx.save();
	drawBox(ctx, place, height, palette.highlight);
	bars.forEach(({ label, value, most, color, note, warns }, i) => {
		const top = y + 6 + i * ROW;
		const share = most ? Math.min(1, Math.max(0, value / most)) : 0;
		const low = !!warns && share < LOW;
		caption(ctx, label, x + PAD, top + 12, palette);
		ctx.font = `14px ${palette.letters}`;
		ctx.textAlign = 'right';
		ctx.fillStyle = low ? HUD_COLORS.low : '#fff';
		ctx.fillText(note ?? `${Math.round(value)}`, x + width - PAD, top + 12);
		ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
		ctx.fillRect(x + PAD, top + 17, inner, 5);
		ctx.fillStyle = low ? HUD_COLORS.low : color;
		ctx.fillRect(x + PAD, top + 17, inner * share, 5);
		ctx.fillStyle = 'rgba(2, 8, 15, 0.9)';
		for (let block = 1; block < BLOCKS; block++)
			ctx.fillRect(x + PAD + Math.round((inner * block) / BLOCKS), top + 17, 1, 5);
	});
	ctx.restore();
	return height;
}

const COURSE_ROW = 17;

/** The hyperspace computer: where the course ends and how many jumps are left. Returns how tall it is. */
export function drawCourse(
	ctx: CanvasRenderingContext2D,
	course: HudCourse | null,
	place: Place,
	palette: Palette
): number {
	const { x, y, width } = place;
	const { highlight, letters } = palette;
	const height = COURSE_ROW * 4 + 12;
	const line = (text: string, row: number, color: string, size = 14) => {
		ctx.fillStyle = color;
		ctx.font = `${size}px ${letters}`;
		ctx.fillText(text, x + PAD, y + 2 + row * COURSE_ROW, width - PAD * 2);
	};
	ctx.save();
	drawBox(ctx, place, height, highlight);
	caption(ctx, 'Hyperspace', x + PAD, y + 2 + COURSE_ROW, palette);
	ctx.textAlign = 'left';
	if (course) {
		const { destination, jumps, next, status } = course;
		ctx.textAlign = 'right';
		ctx.fillStyle = '#fff';
		ctx.font = `14px ${letters}`;
		ctx.fillText(`${jumps} ${jumps === 1 ? 'jump' : 'jumps'}`, x + width - PAD, y + 2 + COURSE_ROW);
		ctx.textAlign = 'left';
		line(destination, 2.15, '#fff', 17);
		line(next ? `Next: ${next}` : 'Straight there', 3.2, highlight);
		line(status, 4.2, highlight);
	} else {
		line('No course set', 2.15, '#fff', 17);
		line('M for the map', 3.2, highlight);
	}
	ctx.restore();
	return height;
}

/** What's targeted, as a turning wireframe with its name and distance. Returns how tall it is. */
export function drawTarget(
	ctx: CanvasRenderingContext2D,
	target: HudTarget | null,
	place: Place,
	palette: Palette,
	seconds: number
): number {
	const { x, y, width } = place;
	const { highlight, letters } = palette;
	const top = y + COURSE_ROW + 8;
	const height = target ? PICTURE + COURSE_ROW + 68 : COURSE_ROW * 2 + 18;
	const middle = x + width / 2;
	ctx.save();
	drawBox(ctx, place, height, highlight);
	caption(ctx, 'Target', x + PAD, y + 2 + COURSE_ROW, palette);
	if (!target) {
		ctx.fillStyle = highlight;
		ctx.font = `14px ${letters}`;
		ctx.fillText('Tab to pick one', x + PAD, y + 4 + COURSE_ROW * 2.1, width - PAD * 2);
		ctx.restore();
		return height;
	}
	const { name, detail, distance, wire } = target;
	ctx.textAlign = 'right';
	ctx.fillStyle = '#fff';
	ctx.font = `14px ${letters}`;
	ctx.fillText(
		`${Math.round(distance).toLocaleString('en-US')}`,
		x + width - PAD,
		y + 2 + COURSE_ROW
	);
	ctx.strokeStyle = highlight;
	ctx.lineWidth = 1.5;
	drawBrackets(ctx, middle, top + 6 + PICTURE / 2, PICTURE / 2, 8);
	if (wire) drawWire(ctx, wire, middle, top + 6 + PICTURE / 2, PICTURE / 2 - 6, seconds);
	ctx.textAlign = 'center';
	ctx.fillStyle = '#fff';
	ctx.font = `17px ${letters}`;
	ctx.fillText(name, middle, top + PICTURE + 26, width - PAD * 2);
	ctx.fillStyle = highlight;
	ctx.font = `14px ${letters}`;
	ctx.fillText(detail, middle, top + PICTURE + 43, width - PAD * 2);
	ctx.restore();
	return height;
}
